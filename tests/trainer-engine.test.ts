import { afterEach, describe, expect, it } from "vitest";
import {
  clockAt,
  playerCoach,
  coachProgress,
  guidedWorkout,
  transition,
} from "@/lib/trainer/engine";
import { newWorkout, workoutSchema, workoutTotals } from "@/lib/workouts/model";
import { WorkoutStore, type WorkoutTransport } from "@/lib/workouts/store";
import { calendarDay } from "@/lib/program/calendar";

const start = Date.now();
const fixture = () =>
  guidedWorkout(
    "Strength A",
    [
      {
        name: "Squat",
        catalogId: "bodyweight-squat",
        sets: 2,
        target: "8–12 reps",
        restSeconds: 90,
      },
    ],
    "2026-10-26",
  );
const active = () =>
  transition(
    transition(fixture(), { type: "start" }, start),
    { type: "skipPrepare" },
    start,
  );
const stores: WorkoutStore[] = [];
afterEach(() => {
  stores.forEach((s) => s.dispose());
  stores.length = 0;
});

describe("guided trainer", () => {
  it("keeps an imported running snapshot paused until this device explicitly resumes", () => {
    const s = transition(active(), { type: "tick" }, start + 5000);
    const remoteView = playerCoach(s, false, start + 86400000);
    expect(remoteView.phase).toBe("paused");
    expect(remoteView.resumePhase).toBe("work");
    expect(remoteView.elapsedMs).toBe(5000);
    expect(remoteView.remainingMs).toBe(25000);
    expect(s.coach?.phase).toBe("work");
    expect(playerCoach(s, true, start + 6000).remainingMs).toBe(24000);
    const resumed = transition(
      { ...s, coach: remoteView },
      { type: "resume" },
      start + 86400000,
    );
    expect(clockAt(resumed, start + 86401000).elapsedMs).toBe(6000);
  });
  it("creates real warmup, work and cooldown steps without modifying the supplied plan", () => {
    const s = fixture();
    expect(s.exercises.map((e) => e.stage)).toEqual([
      "warmup",
      "training",
      "cooldown",
    ]);
    expect(coachProgress(s)).toEqual({ total: 4, done: 0, skipped: 0 });
    expect(workoutSchema.safeParse(s).success).toBe(true);
  });
  it("ends a timed demonstration without claiming that a set was performed", () => {
    const s = transition(active(), { type: "tick" }, start + 60000);
    expect(s.coach?.phase).toBe("work");
    expect(s.coach?.runningSince).toBeNull();
    expect(s.coach?.elapsedMs).toBe(30000);
    expect(coachProgress(s).done).toBe(0);
    expect(s.exercises[0].sets[0].completed).toBe(false);
  });
  it("logs actual seconds once, handles extra rest, and moves to the next set", () => {
    const s = transition(
      active(),
      { type: "record", weight: 0, reps: 24 },
      start + 24000,
    );
    expect(s.coach?.phase).toBe("rest");
    expect(s.exercises[0].sets[0].reps).toBe(24);
    const duplicate = transition(
      s,
      { type: "record", weight: 0, reps: 24 },
      start + 24001,
    );
    expect(duplicate).toEqual(s);
    const extended = transition(
      s,
      { type: "rest", seconds: 30 },
      start + 24000,
    );
    const next = transition(extended, { type: "tick" }, start + 54000);
    expect(next.coach?.exerciseIndex).toBe(1);
    expect(next.coach?.phase).toBe("prepare");
    expect(next.coach?.restMs).toBe(30000);
    expect(next.coach?.elapsedMs).toBe(24000);
  });
  it("does not count preparation, background time, or time while the app was closed as exercise", () => {
    const prepared = transition(
      transition(fixture(), { type: "start" }, start),
      { type: "tick" },
      start + 20000,
    );
    expect(prepared.coach?.elapsedMs).toBe(0);
    const paused = transition(prepared, { type: "pause" }, start + 23000);
    const resumed = transition(paused, { type: "resume" }, start + 3600000);
    expect(clockAt(resumed, start + 3601000).elapsedMs).toBe(4000);
    const checkpoint = transition(resumed, { type: "tick" }, start + 3601000);
    const recovered = transition(
      checkpoint,
      { type: "recover" },
      start + 86400000,
    );
    expect(recovered.coach?.phase).toBe("paused");
    expect(recovered.coach?.elapsedMs).toBe(4000);
    expect(recovered.coach?.remainingMs).toBe(26000);
  });
  it("preserves completed sets on restart and does not log skipped sets", () => {
    let s = transition(
      active(),
      { type: "record", weight: 0, reps: 30 },
      start + 30000,
    );
    s = transition(s, { type: "skipRest" }, start + 31000);
    s = transition(s, { type: "skip" }, start + 32000);
    expect(coachProgress(s)).toEqual({ total: 4, done: 1, skipped: 1 });
    expect(s.coach?.setIndex).toBe(1);
    s = transition(s, { type: "restart" }, start + 33000);
    expect(s.exercises[0].sets[0].completed).toBe(true);
    expect(s.coach?.remainingMs).toBe(10000);
  });
  it("records decimal weights and actual reps; finishing early is partial in the calendar", () => {
    let s = transition(active(), { type: "skip" }, start);
    s = transition(s, { type: "skipPrepare" }, start);
    s = transition(s, { type: "record", weight: 22.5, reps: 8 }, start + 20000);
    s = transition(s, { type: "finish", feedback: "hard" }, start + 25000);
    expect(s.outcome).toBe("partial");
    expect(s.coach?.feedback).toBe("hard");
    expect(workoutTotals(s)).toMatchObject({
      sets: 1,
      reps: 8,
      volume: 180,
      seconds: 20,
    });
    expect(
      calendarDay("2026-10-26", "2026-10-26", [], [s], {}, "UTC").state,
    ).toBe("partial");
    expect(transition(s, { type: "restart" }, start + 40000)).toEqual(s);
  });
  it("can revisit skipped work from review and finish a fully performed session", () => {
    let s = transition(fixture(), { type: "start" }, start);
    for (let i = 0; i < 4; i++) s = transition(s, { type: "skip" }, start);
    expect(s.coach?.phase).toBe("review");
    expect(() =>
      transition(s, { type: "finish", feedback: null }, start),
    ).toThrow("Log at least one");
    for (let i = 0; i < 4; i++) {
      s = transition(s, { type: "revisit" }, start);
      s = transition(s, { type: "skipPrepare" }, start);
      s = transition(s, { type: "record", weight: 0, reps: 10 }, start);
    }
    s = transition(s, { type: "finish", feedback: "right" }, start + 1000);
    expect(s.outcome).toBe("complete");
    expect(s.coach?.skippedSetIds).toEqual([]);
    expect(
      calendarDay("2026-10-26", "2026-10-26", [], [s], {}, "UTC").state,
    ).toBe("completed");
  });
  it("rejects malformed values and preserves legacy saved workouts", () => {
    expect(() =>
      transition(active(), { type: "record", weight: -1, reps: 10 }, start),
    ).toThrow();
    expect(() =>
      transition(active(), { type: "record", weight: 0, reps: 1.5 }, start),
    ).toThrow();
    const legacy = newWorkout("Old log", [{ name: "Bench", sets: 1 }]);
    expect(workoutSchema.parse(legacy).coach).toBeUndefined();
    const bad = fixture();
    bad.coach!.skippedSetIds = [crypto.randomUUID()];
    expect(workoutSchema.safeParse(bad).success).toBe(false);
  });
  it("restores the exact coach position, inputs and saved sets offline and syncs them after reconnect", async () => {
    const disk = new Map<string, string>();
    const storage = {
      getItem: (key: string) => disk.get(key) || null,
      setItem: (key: string, value: string) => {
        disk.set(key, value);
      },
    };
    let online = false;
    const saved: Parameters<WorkoutTransport["save"]>[0][] = [];
    const api: WorkoutTransport = {
      list: async () => [],
      save: async (input) => {
        if (!online) throw Error("Offline");
        saved.push(structuredClone(input));
        return {
          session: input.session,
          mutationId: input.mutationId,
          revision: input.expectedRevision + 1,
        };
      },
    };
    const first = new WorkoutStore("test-user", storage, api);
    stores.push(first);
    await first.initialize();
    const s = transition(
      active(),
      { type: "record", weight: 0, reps: 25 },
      start + 25000,
    );
    first.start(s);
    await first.sync();
    const second = new WorkoutStore("test-user", storage, api);
    stores.push(second);
    await second.initialize();
    expect(second.getSnapshot().draft!.session).toEqual(s);
    second.edit(
      transition(
        second.getSnapshot().draft!.session,
        { type: "recover" },
        start + 999999,
      ),
    );
    expect(second.getSnapshot().draft!.session.coach?.resumePhase).toBe("rest");
    online = true;
    await second.sync();
    expect(second.getSnapshot().draft?.dirty).toBe(false);
    expect(saved.at(-1)?.session.coach?.phase).toBe("paused");
    expect(saved.at(-1)?.session.exercises[0].sets[0].reps).toBe(25);
  });
});
