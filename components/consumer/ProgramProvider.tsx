"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { useAuth } from "@/lib/context/AuthContext";
import type { Preferences, ProgramRecord, MealEdit } from "@/lib/program/types";
import { compactProgramHistory } from "@/lib/program/history";
type State = {
  programs: ProgramRecord[];
  revision: number;
  overrides: Record<string, "skipped" | "planned">;
};
interface Value extends State {
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  save: (preferences: Preferences) => Promise<void>;
  markDay: (day: string, status: "skipped" | "planned") => Promise<void>;
  editMeal: (edit: MealEdit) => Promise<void>;
}
const Context = createContext<Value | null>(null);
const initial: State = { programs: [], revision: 0, overrides: {} };
export function ProgramProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  return (
    <AccountProgram key={user?.id || "guest"} owner={user?.id}>
      {children}
    </AccountProgram>
  );
}
function AccountProgram({
  owner,
  children,
}: {
  owner?: string;
  children: React.ReactNode;
}) {
  const [state, setState] = useState<State>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const requests = useRef(0);
  const current = useRef<State>(initial);
  const mutation = useRef<AbortController | null>(null);
  const mounted = useRef(false);
  const deferredRefresh = useRef(false);
  const lastRefresh = useRef(0);
  const invalidate = useCallback(() => { requests.current++; }, []);
  const commit = useCallback((next: State) => {
    current.current = next;
    setState(next);
  }, []);
  const refresh = useCallback(async (background = false) => {
    if (mutation.current) { deferredRefresh.current = true; return; }
    const request = ++requests.current;
    if (!owner) { setLoading(false); return; }
    setError("");
    try {
      const response = await fetch("/api/program", {
        cache: "no-store", signal: AbortSignal.timeout(12000),
      });
      const result = await response.json();
      if (request !== requests.current || !mounted.current) return;
      if (!response.ok) throw new Error(result.error || "Your plan could not be loaded.");
      commit({ ...result, programs: compactProgramHistory(result.programs) });
      lastRefresh.current = Date.now();
    } catch (e) {
      if (request !== requests.current || !mounted.current) return;
      if (background && current.current.programs.length) return;
      setError(e instanceof Error && e.name === "TimeoutError"
        ? "Your plan is taking longer than expected to load. Please try again."
        : e instanceof Error ? e.message : "Your plan could not be loaded.");
    } finally {
      if (request === requests.current && mounted.current) setLoading(false);
    }
  }, [owner, commit]);
  useEffect(() => {
    mounted.current = true;
    void refresh();
    const onStorage = (event: StorageEvent) => {
      if (event.key === `ironsync:program-updated:${owner}`) void refresh(true);
    };
    const onFocus = () => {
      if (document.visibilityState === "visible" && Date.now() - lastRefresh.current > 10000) void refresh(true);
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      mounted.current = false;
      invalidate();
      mutation.current?.abort();
      mutation.current = null;
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [owner, refresh, invalidate]);
  async function mutate(path: string, method: string, payload: object, apply: (result: { record: ProgramRecord; revision: number }) => State) {
    if (!owner || !mounted.current) throw new Error("Sign in before saving changes.");
    if (mutation.current) throw new Error("Please wait for your current change to finish saving.");
    const controller = new AbortController();
    mutation.current = controller;
    invalidate();
    const timeout = setTimeout(() => controller.abort(), 12000);
    try {
      const response = await fetch(path, { method, signal: controller.signal,
        headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Your change could not be saved.");
      if (!mounted.current || mutation.current !== controller) return;
      commit(apply(result));
      setError(""); setLoading(false);
      lastRefresh.current = Date.now();
      try { localStorage.setItem(`ironsync:program-updated:${owner}`, crypto.randomUUID()); } catch {}
    } catch (e) {
      if (controller.signal.aborted) throw new Error("Saving took too long. Reload your plan before retrying to check whether the change was saved.");
      throw e;
    } finally {
      clearTimeout(timeout);
      if (mutation.current === controller) {
        mutation.current = null;
        if (mounted.current && deferredRefresh.current) { deferredRefresh.current = false; void refresh(true); }
      }
    }
  }
  const appendRecord = (result: { record: ProgramRecord; revision: number }): State => ({
    ...current.current,
    revision: result.revision,
    programs: compactProgramHistory([result.record, ...current.current.programs]),
  });
  async function save(preferences: Preferences) {
    await mutate("/api/program", "POST", { preferences, expectedRevision: current.current.revision }, appendRecord);
  }
  async function markDay(day: string, status: "skipped" | "planned") {
    await mutate("/api/program/day", "PUT", { day, status }, () => ({
      ...current.current, overrides: { ...current.current.overrides, [day]: status },
    }));
  }
  async function editMeal(edit: MealEdit) {
    await mutate("/api/program/nutrition", "POST", { edit, expectedRevision: current.current.revision }, appendRecord);
  }
  return (
    <Context.Provider
      value={{ ...state, loading, error, refresh, save, markDay, editMeal }}
    >
      {children}
    </Context.Provider>
  );
}
export function useProgram() {
  const context = useContext(Context);
  if (!context) throw new Error("ProgramProvider required");
  return { ...context, program: context.programs[0]?.program || null };
}
