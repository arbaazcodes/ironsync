import { newWorkout, workoutSchema, type Workout } from "@/lib/workouts/model";
import type { CoachState } from "./schema";

export type CoachAction =
  | {
      type:
        | "start"
        | "pause"
        | "resume"
        | "recover"
        | "tick"
        | "skip"
        | "skipRest"
        | "skipPrepare"
        | "restart"
        | "previous"
        | "overview"
        | "revisit";
    }
  | { type: "rest"; seconds: number }
  | { type: "record"; weight: number; reps: number }
  | { type: "finish"; feedback: "easy" | "right" | "hard" | null };
const running = (phase: CoachState["phase"]) =>
  ["prepare", "work", "rest"].includes(phase);
export function coachFor(session: Workout): CoachState {
  if (session.coach) return session.coach;
  const exerciseIndex = Math.max(
    0,
    session.exercises.findIndex((e) => e.sets.some((s) => !s.completed)),
  );
  const setIndex = Math.max(
    0,
    session.exercises[exerciseIndex]?.sets.findIndex((s) => !s.completed) ?? 0,
  );
  return {
    version: 1,
    phase: session.status === "completed" ? "review" : "overview",
    resumePhase: "prepare",
    exerciseIndex,
    setIndex,
    remainingMs: 10000,
    elapsedMs: 0,
    restMs: 0,
    runningSince: null,
    skippedSetIds: [],
    feedback: null,
  };
}
export function currentStep(session: Workout) {
  const coach = coachFor(session);
  const exercise = session.exercises[coach.exerciseIndex];
  return { coach, exercise, set: exercise?.sets[coach.setIndex] };
}
export function targetSeconds(exercise: Workout["exercises"][number]) {
  return (
    exercise.durationSeconds ||
    Math.max(
      5,
      Math.min(3600, Number(exercise.target?.match(/\d+/)?.[0]) || 30),
    )
  );
}
export function nextPosition(session: Workout) {
  const c = coachFor(session);
  for (let ei = c.exerciseIndex; ei < session.exercises.length; ei++) {
    const exercise = session.exercises[ei];
    for (
      let si = ei === c.exerciseIndex ? c.setIndex + 1 : 0;
      si < exercise.sets.length;
      si++
    ) {
      const set = exercise.sets[si];
      if (!set.completed && !c.skippedSetIds.includes(set.id))
        return { exerciseIndex: ei, setIndex: si };
    }
  }
  return null;
}
export function coachProgress(session: Workout) {
  const sets = session.exercises.flatMap((e) => e.sets);
  const c = coachFor(session);
  return {
    total: sets.length,
    done: sets.filter((s) => s.completed).length,
    skipped: sets.filter((s) => !s.completed && c.skippedSetIds.includes(s.id))
      .length,
  };
}

/** Derive display time without writing every animation frame to storage/cloud. */
export function clockAt(session: Workout, now = Date.now()) {
  const c = { ...coachFor(session) };
  if (!c.runningSince || !running(c.phase)) return c;
  const delta = Math.max(0, now - Date.parse(c.runningSince));
  if (c.phase === "work") {
    const timed = session.exercises[c.exerciseIndex]?.measure === "seconds";
    c.elapsedMs = Math.min(
      604800000,
      c.elapsedMs + (timed ? Math.min(delta, c.remainingMs) : delta),
    );
    if (timed) c.remainingMs = Math.max(0, c.remainingMs - delta);
  } else {
    if (c.phase === "rest")
      c.restMs = Math.min(604800000, c.restMs + Math.min(delta, c.remainingMs));
    c.remainingMs = Math.max(0, c.remainingMs - delta);
  }
  c.runningSince = new Date(now).toISOString();
  return c;
}

/** Opening or receiving another device's running snapshot never starts this device's clock. */
export function playerCoach(
  session: Workout,
  runningLocally: boolean,
  now = Date.now(),
): CoachState {
  const c = coachFor(session);
  if (!runningLocally && running(c.phase)) {
    return {
      ...c,
      phase: "paused",
      resumePhase: c.phase as CoachState["resumePhase"],
      runningSince: null,
    };
  }
  return clockAt(session, now);
}

/** Pure, validated state transition. All work is persisted by the existing WorkoutStore. */
export function transition(
  session: Workout,
  action: CoachAction,
  now = Date.now(),
): Workout {
  if (session.status !== "active") return session;
  const next = structuredClone(session);
  // Recovery never interprets time while the app was dead as performed exercise.
  const c =
    action.type === "recover" ? { ...coachFor(next) } : clockAt(next, now);
  next.coach = c;
  const stamp = new Date(now).toISOString();
  const exercise = next.exercises[c.exerciseIndex];
  const set = exercise?.sets[c.setIndex];
  if (!exercise || !set) return session;
  const enter = (phase: CoachState["phase"], ms = 0) => {
    c.phase = phase;
    c.remainingMs = ms;
    c.runningSince = running(phase) ? stamp : null;
    next.restEndsAt =
      phase === "rest" ? new Date(now + ms).toISOString() : null;
  };
  const work = () =>
    enter(
      "work",
      exercise.measure === "seconds" ? targetSeconds(exercise) * 1000 : 0,
    );
  const advance = () => {
    const pos = nextPosition(next);
    if (pos) {
      Object.assign(c, pos);
      enter("prepare", 5000);
    } else enter("review");
  };
  const afterSet = () => {
    if (!nextPosition(next)) enter("review");
    else
      enter(
        "rest",
        (exercise.stage === "warmup" || exercise.stage === "cooldown"
          ? 10
          : exercise.restSeconds || 90) * 1000,
      );
  };
  switch (action.type) {
    case "start":
      if (c.phase === "overview") enter("prepare", 10000);
      break;
    case "pause":
    case "recover":
      if (running(c.phase)) {
        c.resumePhase = c.phase as CoachState["resumePhase"];
        c.phase = "paused";
        c.runningSince = null;
        next.restEndsAt = null;
      }
      break;
    case "resume":
      if (c.phase === "paused") enter(c.resumePhase, c.remainingMs);
      break;
    case "overview":
      if (running(c.phase)) {
        c.resumePhase = c.phase as CoachState["resumePhase"];
        c.phase = "paused";
        c.runningSince = null;
      }
      next.restEndsAt = null;
      break;
    case "skipPrepare":
      if (c.phase === "prepare") work();
      break;
    case "skipRest":
      if (c.phase === "rest") advance();
      break;
    case "rest":
      if (c.phase === "rest") {
        c.remainingMs = Math.min(300000, Math.max(0, action.seconds * 1000));
        next.restEndsAt = new Date(now + c.remainingMs).toISOString();
      }
      break;
    case "tick":
      if (c.remainingMs === 0) {
        if (c.phase === "prepare") work();
        // Timer ending asks for confirmation; it never claims the user exercised.
        else if (c.phase === "work" && exercise.measure === "seconds")
          c.runningSince = null;
        else if (c.phase === "rest") advance();
      }
      break;
    case "record":
      if (c.phase !== "work" || set.completed) return session;
      if (
        !Number.isFinite(action.weight) ||
        action.weight < 0 ||
        action.weight > 1000 ||
        !Number.isInteger(action.reps) ||
        action.reps < 1 ||
        action.reps > 1000
      )
        throw Error(
          "Enter a weight from 0 to 1000 and 1–1000 whole reps or seconds.",
        );
      Object.assign(set, {
        weight: action.weight,
        reps: action.reps,
        completed: true,
      });
      c.skippedSetIds = c.skippedSetIds.filter((id) => id !== set.id);
      afterSet();
      break;
    case "skip":
      if (!["work", "prepare"].includes(c.phase)) return session;
      if (!set.completed && !c.skippedSetIds.includes(set.id))
        c.skippedSetIds.push(set.id);
      advance();
      break;
    case "previous":
      if (!["work", "prepare", "paused"].includes(c.phase)) return session;
      if (c.setIndex > 0) c.setIndex--;
      else if (c.exerciseIndex > 0) {
        c.exerciseIndex--;
        c.setIndex = next.exercises[c.exerciseIndex].sets.length - 1;
      }
      enter("prepare", 5000);
      break;
    case "restart":
      // Reset only this timer. Keep any completed set and its actual values.
      enter("prepare", 10000);
      break;
    case "revisit": {
      if (c.phase !== "review") return session;
      const ei = next.exercises.findIndex((e) =>
        e.sets.some((s) => !s.completed),
      );
      if (ei >= 0) {
        c.exerciseIndex = ei;
        c.setIndex = next.exercises[ei].sets.findIndex((s) => !s.completed);
        c.skippedSetIds = c.skippedSetIds.filter(
          (id) => id !== next.exercises[ei].sets[c.setIndex].id,
        );
      }
      enter("prepare", 5000);
      break;
    }
    case "finish": {
      const progress = coachProgress(next);
      if (!progress.done)
        throw Error(
          "Log at least one set before ending this session. You can save it for later instead.",
        );
      c.feedback = action.feedback;
      next.status = "completed";
      next.completedAt = stamp;
      next.outcome = progress.done === progress.total ? "complete" : "partial";
      enter("review");
      break;
    }
  }
  return workoutSchema.parse(next);
}

export function guidedWorkout(
  title: string,
  exercises: NonNullable<Parameters<typeof newWorkout>[1]>,
  scheduledFor: string,
) {
  const session = newWorkout(title, [
    {
      name: "Arm circles",
      catalogId: "arm-circles",
      measure: "seconds",
      target: "30 sec",
      sets: 1,
      restSeconds: 20,
    },
    ...exercises,
    {
      name: "Recovery breathing",
      catalogId: "recovery-breathing",
      measure: "seconds",
      target: "30 sec",
      sets: 1,
      restSeconds: 20,
    },
  ]);
  session.scheduledFor = scheduledFor;
  session.exercises[0].stage = "warmup";
  session.exercises[session.exercises.length - 1].stage = "cooldown";
  session.exercises.slice(1, -1).forEach((e) => {
    e.stage = "training";
  });
  session.coach = coachFor(session);
  return workoutSchema.parse(session);
}
