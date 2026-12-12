import { z } from "zod";
import {
  type Workout,
  type RemoteWorkout,
  type SaveWorkout,
  workoutSchema,
  remoteWorkoutSchema,
  saveWorkoutSchema,
} from "./model";

const draftSchema = z.object({
  version: z.literal(1),
  ownerId: z.string(),
  session: workoutSchema,
  revision: z.number().int().min(0),
  mutationId: z.string().uuid(),
  dirty: z.boolean(),
  pending: saveWorkoutSchema.nullable(),
});
export type WorkoutDraft = z.infer<typeof draftSchema>;
export interface WorkoutTransport {
  list(): Promise<RemoteWorkout[]>;
  save(input: SaveWorkout): Promise<RemoteWorkout>;
}
export class WorkoutConflict extends Error {
  constructor(public remote: RemoteWorkout | null) {
    super(remote ? "This workout changed elsewhere. Choose which version to keep." : "The cloud copy is unavailable. Restore the saved device copy as a separate session.");
  }
}
interface StoreState {
  draft: WorkoutDraft | null;
  ready: boolean;
  saving: boolean;
  error: string;
  storageError: string;
  blocked: boolean;
  conflict: RemoteWorkout | null;
  history: RemoteWorkout[];
}
export const workoutStorageKey = (owner: string) =>
  "ironsync_workout_v1:" + owner;

export class WorkoutStore {
  private state: StoreState = {
    draft: null,
    ready: false,
    saving: false,
    error: "",
    storageError: "",
    blocked: false,
    conflict: null,
    history: [],
  };
  private listeners = new Set<() => void>();
  private initialization: Promise<void> | null = null;
  private syncing: Promise<void> | null = null;
  private refreshSequence = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private key: string;
  constructor(
    private owner: string,
    private storage: Pick<Storage, "getItem" | "setItem">,
    private transport: WorkoutTransport,
  ) {
    this.key = workoutStorageKey(owner);
  }
  getSnapshot = () => this.state;
  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };
  private emit(patch: Partial<StoreState>) {
    this.state = { ...this.state, ...patch };
    this.listeners.forEach((listener) => listener());
  }
  private persist(draft: WorkoutDraft) {
    let storageError = "";
    try {
      this.storage.setItem(this.key, JSON.stringify(draft));
    } catch {
      storageError =
        "Device storage is unavailable. Keep this page open until cloud saving succeeds.";
    }
    this.emit({ draft, storageError });
  }
  initialize() {
    if (!this.initialization) this.initialization = this.load();
    return this.initialization;
  }
  private async load() {
    let raw: string | null = null;
    try {
      raw = this.storage.getItem(this.key);
      if (raw) {
        const draft = draftSchema.parse(JSON.parse(raw));
        if (draft.ownerId !== this.owner) throw new Error("Wrong owner");
        this.emit({ draft });
      }
    } catch {
      // Keep the unreadable copy: a later persist() overwrites this key, and it may hold unsynced sets.
      if (raw)
        try {
          this.storage.setItem(`${this.key}:backup:unreadable-${Date.now()}`, raw);
        } catch {}
      this.emit({
        storageError:
          "The device draft could not be read. Cloud recovery will be attempted.",
      });
    }
    try {
      const history = await this.transport.list();
      this.emit({ history });
      if (!this.state.draft?.dirty) {
        const remote =
          history.find((row) => row.session.status === "active") ||
          history.find(
            (row) => row.session.id === this.state.draft?.session.id,
          ) ||
          history[0];
        if (remote) this.acceptRemote(remote);
      }
    } catch {
      this.emit({
        error:
          "Cloud workouts are unavailable. Device edits will sync when the connection returns.",
      });
    }
    this.emit({ ready: true });
    if (this.state.draft?.dirty) await this.sync();
  }
  private acceptRemote(remote: RemoteWorkout) {
    this.persist({
      version: 1,
      ownerId: this.owner,
      session: remote.session,
      revision: remote.revision,
      mutationId: remote.mutationId,
      pending: null,
      dirty: false,
    });
  }
  start(session: Workout) {
    if (
      !this.state.ready ||
      this.state.draft?.dirty ||
      this.state.draft?.session.status === "active"
    )
      throw new Error(
        "Finish and sync your current workout before starting another.",
      );
    this.persist({
      version: 1,
      ownerId: this.owner,
      session: workoutSchema.parse(session),
      revision: 0,
      mutationId: crypto.randomUUID(),
      pending: null,
      dirty: true,
    });
    this.emit({ error: "", conflict: null, blocked: false });
    this.schedule();
  }
  edit(session: Workout) {
    const draft = this.state.draft;
    if (
      !draft ||
      draft.session.status !== "active" ||
      session.id !== draft.session.id
    )
      return;
    this.persist({
      ...draft,
      session: workoutSchema.parse(session),
      mutationId: crypto.randomUUID(),
      dirty: true,
    });
    this.schedule();
  }
  replaceUnstarted(session: Workout) {
    const draft = this.state.draft;
    if (
      !this.state.ready ||
      this.state.blocked ||
      !draft ||
      draft.session.status !== "active" ||
      draft.session.exercises.some((e) => e.sets.some((s) => s.completed))
    )
      throw new Error(
        "Only a workout with no completed sets can be replaced. Finish your current session first.",
      );
    const replacement = workoutSchema.parse({
      ...session,
      id: draft.session.id,
      startedAt: draft.session.startedAt,
    });
    // Keep a recovery copy of any entered but unconfirmed values.
    try {
      this.storage.setItem(
        this.key + ":backup:" + draft.mutationId,
        JSON.stringify(draft),
      );
    } catch {
      throw new Error(
        "Device storage is unavailable. Keep your current workout until you can save a backup.",
      );
    }
    this.edit(replacement);
  }
  private schedule() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      void this.sync();
    }, 400);
  }
  sync(): Promise<void> {
    if (this.syncing) return this.syncing;
    this.syncing = this.flush().finally(() => {
      this.syncing = null;
    });
    return this.syncing;
  }
  private async flush() {
    if (!this.state.ready || this.state.blocked || !this.state.draft?.dirty)
      return;
    this.emit({ saving: true, error: "" });
    try {
      while (this.state.draft?.dirty && !this.state.blocked) {
        const draft = this.state.draft;
        // Persist the exact in-flight operation BEFORE sending it. A refresh replays the
        // same mutation ID, even if more edits were made while its response was pending.
        const pending = draft.pending || {
          session: draft.session,
          expectedRevision: draft.revision,
          mutationId: draft.mutationId,
        };
        this.persist({ ...draft, pending });
        const remote = await this.transport.save(pending);
        const current = this.state.draft!;
        if (current.session.id !== remote.session.id)
          throw new Error("Unexpected workout response");
        const dirty = current.mutationId !== pending.mutationId;
        this.persist({
          ...current,
          revision: remote.revision,
          dirty,
          pending: null,
        });
        this.emit({
          history: [
            remote,
            ...this.state.history.filter(
              (row) => row.session.id !== remote.session.id,
            ),
          ].slice(0, 50),
        });
      }
    } catch (error) {
      if (error instanceof WorkoutConflict)
        this.emit({ blocked: true, conflict: error.remote });
      this.emit({
        error:
          error instanceof Error
            ? error.message
            : "Cloud saving failed. Your device draft is preserved.",
      });
    } finally {
      this.emit({ saving: false });
    }
  }
  useCloudVersion() {
    if (!this.state.conflict || !this.state.draft) return;
    // Preserve the losing version for support/recovery; never silently discard dirty sets.
    try {
      this.storage.setItem(
        this.key + ":backup:" + this.state.draft.mutationId,
        JSON.stringify(this.state.draft),
      );
    } catch {
      throw new Error(
        "Export the device copy before replacing it; storage is unavailable.",
      );
    }
    this.acceptRemote(this.state.conflict);
    this.emit({ blocked: false, conflict: null, error: "" });
  }
  restoreDeviceCopy() {
    const { blocked, conflict, draft } = this.state;
    if (!blocked || conflict || !draft) return;
    try {
      this.storage.setItem(this.key + ":backup:" + draft.mutationId, JSON.stringify(draft));
    } catch {
      throw new Error("Download your backup before recovering; device storage is unavailable.");
    }
    this.persist({ ...draft, session: workoutSchema.parse({ ...draft.session, id: crypto.randomUUID() }), revision: 0, pending: null, mutationId: crypto.randomUUID(), dirty: true });
    this.emit({ blocked: false, conflict: null, error: "", history: this.state.history.filter((row) => row.session.id !== draft.session.id) });
    this.schedule();
  }
  keepDeviceVersion() {
    const { conflict, draft } = this.state;
    if (
      !conflict ||
      !draft ||
      conflict.session.id !== draft.session.id ||
      conflict.session.status !== "active"
    )
      return;
    this.persist({
      ...draft,
      revision: conflict.revision,
      pending: null,
      mutationId: crypto.randomUUID(),
      dirty: true,
    });
    this.emit({ blocked: false, conflict: null, error: "" });
    this.schedule();
  }
  async refresh() {
    const sequence = ++this.refreshSequence;
    if (this.state.draft?.dirty) {
      await this.sync();
      return;
    }
    const requestedMutation = this.state.draft?.mutationId;
    try {
      const history = await this.transport.list();
      if (sequence !== this.refreshSequence) return;
      // A refresh may finish after a newer local edit has already synced.
      // Keep the newest confirmed revisions instead of rolling history back.
      const latest = new Map(history.map((row) => [row.session.id, row]));
      for (const row of this.state.history) {
        const fetched = latest.get(row.session.id);
        if (!fetched || row.revision > fetched.revision) latest.set(row.session.id, row);
      }
      this.emit({ history: [...latest.values()].sort((a, b) => b.session.startedAt.localeCompare(a.session.startedAt)).slice(0, 50), error: "" });
      const remote =
        history.find((row) => row.session.status === "active") ||
        history.find((row) => row.session.id === this.state.draft?.session.id);
      const current = this.state.draft;
      if (remote && !current?.dirty && current?.mutationId === requestedMutation &&
        (remote.session.id !== current?.session.id || remote.revision >= current.revision))
        this.acceptRemote(remote);
    } catch {
      if (sequence !== this.refreshSequence) return;
      this.emit({
        error: "Cloud refresh failed. Your device copy is still available.",
      });
    }
  }
  dispose() {
    if (this.timer) clearTimeout(this.timer);
  }
}

async function callApi(method: "GET" | "PUT", body?: SaveWorkout) {
  let response: Response;
  try {
    response = await fetch("/api/workouts", {
      method,
      cache: "no-store",
      credentials: "same-origin",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw new Error("No connection to the cloud. Your sets are saved on this device.");
  }
  // A gateway or proxy error page is HTML, not JSON: never show its parse error.
  const result = (await response.json().catch(() => null)) as
    | { error?: string; remote?: unknown; sessions?: unknown }
    | null;
  if (response.status === 409)
    throw new WorkoutConflict(
      result?.remote ? remoteWorkoutSchema.parse(result.remote) : null,
    );
  if (!response.ok || !result)
    throw new Error(result?.error || "Cloud saving failed. Retry shortly.");
  return result;
}
export const workoutTransport: WorkoutTransport = {
  list: async () =>
    z.array(remoteWorkoutSchema).parse((await callApi("GET")).sessions),
  save: async (input) => remoteWorkoutSchema.parse(await callApi("PUT", input)),
};
