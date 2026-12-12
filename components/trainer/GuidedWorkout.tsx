"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCheck,
  ChevronLeft,
  Cloud,
  Dumbbell,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  X, Smile, BicepsFlexed, Flame } from "lucide-react";
import {
  useWorkoutState,
  useWorkoutStore,
} from "@/components/workout/WorkoutProvider";
import { WorkoutWorkspace } from "@/components/workout/WorkoutWorkspace";
import { ExerciseGuide } from "@/components/consumer/ExerciseGuide";
import { primary, secondary } from "@/components/consumer/ui";
import { trainingExercise } from "@/lib/program/exercises";
import {
  coachFor,
  coachProgress,
  clockAt,
  playerCoach,
  currentStep,
  nextPosition,
  targetSeconds,
  transition,
  type CoachAction,
} from "@/lib/trainer/engine";
import { TrainerHero } from "./TrainerHero";
import { workoutTotals, type Workout } from "@/lib/workouts/model";
import { ExerciseMedia } from "./ExerciseMedia";
import { WorkoutSound, useWorkoutSound } from "./WorkoutSound";

const time = (seconds: number) =>
  `${Math.floor(Math.max(0, seconds) / 60)}:${String(Math.floor(Math.max(0, seconds) % 60)).padStart(2, "0")}`;
const phaseLabel = {
  overview: "Your session",
  prepare: "Get ready",
  work: "Let’s move",
  rest: "Take a breath",
  paused: "Workout paused",
  review: "Session review",
};

export function GuidedWorkout() {
  const state = useWorkoutState();
  if (!state.ready)
    return (
      <p role="status" className="p-8">
        Restoring your workout…
      </p>
    );
  const session = state.draft?.session;
  // Keep the existing custom-workout editor and historical records usable.
  if (!session?.exercises.length || !session.coach)
    return (
      <div className="mx-auto max-w-4xl p-5">
        <Link href="/dashboard" className={secondary}>
          <ArrowLeft size={16} /> Back to Train
        </Link>
        <div className="mt-6">
          <WorkoutWorkspace />
        </div>
      </div>
    );
  return <CoachPlayer key={session.id} />;
}

function CoachPlayer() {
  const store = useWorkoutStore();
  const state = useWorkoutState();
  const router = useRouter();
  const session = state.draft!.session;
  const [now, setNow] = useState(Date.now());
  const [error, setError] = useState("");
  const [ending, setEnding] = useState(false);
  const [feedback, setFeedback] = useState<"easy" | "right" | "hard" | null>(
    session.coach?.feedback || null,
  );
  const checkpoint = useRef(0);
  // Only locally initiated transitions may run a timer. A focus refresh can
  // import a running snapshot from another device; it must remain paused here.
  const ownedMutation = useRef<string | null>(null);
  const unlockAudio = useRef<() => void>(() => {});

  useEffect(() => {
    const current = store.getSnapshot().draft?.session;
    if (state.blocked && current?.coach?.runningSince) {
      store.edit(transition(current, { type: "pause" }));
      ownedMutation.current = null;
    }
  }, [state.blocked, store]);

  const act = useCallback(
    (action: CoachAction) => {
      const snapshot = store.getSnapshot();
      if (snapshot.blocked || !snapshot.draft) return;
      if (!["tick", "pause", "recover", "overview"].includes(action.type)) unlockAudio.current();
      setError("");
      try {
        const stamp = Date.now();
        const before = snapshot.draft.session;
        const ownsClock = ownedMutation.current === snapshot.draft.mutationId;
        const base = ownsClock
          ? before
          : {
              ...before,
              coach: playerCoach(before, false, stamp),
              restEndsAt: null,
            };
        const next = transition(base, action, stamp);
        if (JSON.stringify(next) !== JSON.stringify(snapshot.draft.session))
          store.edit(next);
        ownedMutation.current = store.getSnapshot().draft!.mutationId;
        checkpoint.current = stamp;
        setNow(stamp);
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Could not save. Please retry.",
        );
      }
    },
    [store],
  );

  useEffect(() => {
    const timer = setInterval(() => {
      const current = store.getSnapshot();
      const stamp = Date.now();
      if (current.blocked || !current.draft || document.hidden) return;
      if (ownedMutation.current !== current.draft.mutationId) return;
      const s = current.draft.session;
      const c = clockAt(s, stamp);
      if (s.status !== "active" || !c.runningSince) return;
      setNow(stamp);
      const timed = s.exercises[c.exerciseIndex]?.measure === "seconds";
      if (
        stamp - checkpoint.current >= 5000 ||
        (c.remainingMs === 0 && (c.phase !== "work" || timed))
      )
        act({ type: "tick" });
    }, 250);
    const pause = () => {
      const draft = store.getSnapshot().draft;
      const current = draft?.session;
      if (
        ownedMutation.current === draft?.mutationId &&
        current?.status === "active" &&
        ["prepare", "work", "rest"].includes(coachFor(current).phase)
      )
        act({ type: "pause" });
    };
    const visibility = () => {
      if (document.hidden) pause();
    };
    const back = (event: Event) => {
      event.preventDefault();
      const draft = store.getSnapshot().draft;
      const current = draft?.session;
      if (
        ownedMutation.current === draft?.mutationId &&
        current &&
        ["prepare", "work", "rest"].includes(coachFor(current).phase)
      )
        pause();
      else router.push("/dashboard");
    };
    window.addEventListener("pagehide", pause);
    window.addEventListener("ironsync:back", back);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      clearInterval(timer);
      pause();
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("ironsync:back", back);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [act, router, store]);

  const { exercise, set } = currentStep(session);
  const ownsClock = ownedMutation.current === state.draft!.mutationId;
  const c = playerCoach(session, ownsClock, now);
  const progress = coachProgress(session);
  const finished = session.status === "completed";
  const reviewing = c.phase === "review" || ending;
  const resting = c.phase === "rest" && !reviewing;
  const timed = exercise.measure === "seconds";
  const guide = trainingExercise(exercise.catalogId || "");
  const next = nextPosition(session);
  const nextExercise = next ? session.exercises[next.exerciseIndex] : null;
  const history = state.history.filter(
    (row) =>
      row.session.status === "completed" &&
      row.session.id !== session.id &&
      row.session.unit === session.unit,
  );
  const previous = history
    .flatMap((row) => row.session.exercises)
    .find(
      (e) =>
        e.catalogId === exercise.catalogId && e.sets.some((s) => s.completed),
    )
    ?.sets.find((s) => s.completed);
  const seconds = Math.ceil(c.remainingMs / 1000);
  const total = workoutTotals(session);
  const sound = useWorkoutSound({
    phase: c.phase,
    step: `${session.id}:${exercise.id}:${set.id}`,
    seconds,
    timed,
    active: ownsClock && !state.blocked && !reviewing && ["prepare", "work", "rest"].includes(c.phase),
    finished,
  });
  unlockAudio.current = sound.unlock;

  function leave() {
    if (ownsClock) act({ type: "pause" });
    void store.sync();
    router.push("/dashboard");
  }
  function edit(field: "weight" | "reps", value: string) {
    if (set.completed || state.blocked) return;
    const number = value === "" ? null : Number(value);
    if (
      number !== null &&
      (!Number.isFinite(number) ||
        number < 0 ||
        number > 1000 ||
        (field === "reps" && !Number.isInteger(number)))
    ) {
      setError("Use 0–1000 for weight and whole numbers for reps or seconds.");
      return;
    }
    setError("");
    const draft = structuredClone(store.getSnapshot().draft!.session);
    draft.exercises[c.exerciseIndex].sets[c.setIndex][field] = number;
    store.edit(draft);
    ownedMutation.current = store.getSnapshot().draft!.mutationId;
  }
  function exportCopy() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(session, null, 2)], {
        type: "application/json",
      }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `ironsync-${session.id}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const saveLabel = state.blocked
    ? "Choose a saved version"
    : state.storageError
      ? "Device save unavailable"
      : ownsClock && ["prepare", "work", "rest"].includes(c.phase) && !state.error
        ? "Saved on device · cloud sync enabled"
      : state.draft?.dirty
        ? state.saving
          ? "Saving to cloud…"
          : "Saved on device · sync pending"
        : "Saved to your account";

  return (
    <main
      className="coach-page min-h-dvh bg-background text-primary"
    >
      <header className="mx-auto flex max-w-5xl items-center gap-3 px-4 pb-3 pt-[max(env(safe-area-inset-top),1rem)] sm:px-8">
        <button
          aria-label={
            c.phase === "paused" || reviewing || c.phase === "overview"
              ? "Back to Train"
              : "Pause workout"
          }
          onClick={() =>
            c.phase === "paused" || reviewing || c.phase === "overview"
              ? leave()
              : act({ type: "pause" })
          }
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-current/15"
        >
          <X size={20} />
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] opacity-65">
            IronSync coach
          </p>
          <p className="truncate text-sm font-semibold">{session.title}</p>
        </div>
        <WorkoutSound sound={sound} />
      </header>
      <div className="mx-auto max-w-5xl px-5 sm:px-8">
        <div
          className="h-1 overflow-hidden rounded-full bg-surface-elevated"
        >
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${(100 * progress.done) / progress.total}%` }}
          />
        </div>
        <div
          role="status"
          className="mt-3 flex min-h-5 items-center justify-between gap-2 text-[11px] text-primary-muted"
        >
          <span className="flex items-center gap-1.5"><Cloud size={13} />{saveLabel}</span>
          <span className="shrink-0 tabular-nums">{progress.done}/{progress.total} sets</span>
        </div>
        {(state.error || state.storageError || state.blocked) && (
          <div
            className="mt-4 rounded-2xl border border-border bg-accent-muted p-4 text-sm text-primary"
            role="alert"
          >
            <p>{state.storageError || state.error}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {state.blocked ? (
                <>
                  {!state.conflict && (
                    <button className={secondary} onClick={() => {
                      try { ownedMutation.current = null; store.restoreDeviceCopy(); }
                      catch (e) { setError(e instanceof Error ? e.message : "Download a backup before recovering."); }
                    }}>Restore device copy</button>
                  )}
                  {state.conflict && (
                    <button
                      className={secondary}
                      onClick={() => {
                        try {
                          ownedMutation.current = null;
                          store.useCloudVersion();
                        } catch (e) {
                          setError(
                            e instanceof Error
                              ? e.message
                              : "Could not recover. Download a backup first.",
                          );
                        }
                      }}
                    >
                      Use cloud copy
                    </button>
                  )}
                  {state.conflict?.session.id === session.id &&
                    state.conflict.session.status === "active" && (
                      <button
                        className={secondary}
                        onClick={() => {
                          ownedMutation.current = null;
                          store.keepDeviceVersion();
                        }}
                      >
                        Keep this device’s copy
                      </button>
                    )}
                </>
              ) : (
                <button className={secondary} onClick={() => void store.sync()}>
                  Retry sync
                </button>
              )}
              <button className={secondary} onClick={exportCopy}>
                Download backup
              </button>
            </div>
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="mt-3 rounded-xl bg-danger-muted p-3 text-sm font-semibold text-danger"
          >
            {error}
          </p>
        )}
      </div>

      {c.phase === "overview" && !reviewing ? (
        <div className="mx-auto grid max-w-5xl gap-7 px-5 pb-10 pt-6 sm:px-8 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <h1 className="sr-only">Your workout overview</h1>
            <TrainerHero
              eyebrow="One set at a time"
              title={
                <>
                  Ready.
                  <br />
                  Set. Move.
                </>
              }
            />
            <div className="mt-6 flex gap-5 text-sm text-primary-muted">
              <span className="flex items-center gap-2">
                <Dumbbell size={16} />
                {session.exercises.length} movements
              </span>
              <span className="flex items-center gap-2">
                <CheckCheck size={16} />
                {progress.total} sets
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-primary-muted">
              Warm up for a few minutes, then use light practice sets before
              loaded movements. Your coach takes you through one set at a time.
            </p>
            <button
              className={primary + " mt-6 w-full"}
              disabled={state.blocked}
              onClick={() => act({ type: "start" })}
            >
              <Play size={18} /> Let’s begin{" "}
              <ArrowRight size={18} className="ml-auto" />
            </button>
          </div>
          <div>
            <h2 className="mb-2 text-lg font-bold">Your workout</h2>
            {session.exercises.map((e, i) => (
              <div key={e.id}>
                {(i === 0 || e.stage !== session.exercises[i - 1].stage) && (
                  <p className="pb-2 pt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-primary-muted">
                    {e.stage || "Training"}
                  </p>
                )}
                <ExerciseGuide
                  exerciseId={e.catalogId || ""}
                  className="flex w-full items-center gap-4 border-b border-border py-3 text-left"
                >
                  <MovementThumb exercise={e} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{e.name}</p>
                    <p className="mt-1 text-xs text-primary-muted">
                      {e.sets.length} {e.sets.length === 1 ? "set" : "sets"} ·{" "}
                      {e.target || "Your pace"}
                    </p>
                  </div>
                  <ArrowRight size={16} className="text-primary-muted" />
                </ExerciseGuide>
              </div>
            ))}
          </div>
        </div>
      ) : reviewing ? (
        <div className="mx-auto max-w-lg px-5 pb-10 pt-9 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-accent-muted text-accent">
            <CheckCheck size={36} />
          </div>
          <p className="mt-5 text-xs font-bold uppercase tracking-widest text-accent">
            {finished ? (state.draft?.dirty ? "Saved on this device · syncing" : "Workout saved") : "Take a moment"}
          </p>
          <h1 className="mt-2 font-display text-5xl font-bold leading-none tracking-tight">
            {progress.done === progress.total
              ? "You showed up. You did it."
              : "Every bit of work counts."}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-primary-muted">
            {progress.done === progress.total
              ? "All your sets are recorded."
              : `${progress.done} of ${progress.total} sets recorded. This will appear as a partial session.`}
          </p>
          <div className="my-7 grid grid-cols-3 divide-x divide-border rounded-2xl border border-border bg-surface py-5">
            <Stat value={String(progress.done)} label="Sets logged" />
            <Stat value={time(total.seconds)} label="Active time" />
            <Stat value={String(total.reps)} label="Reps" />
          </div>
          {!finished ? (
            <>
              <h2 className="text-lg font-bold">How did it feel?</h2>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {(["easy", "right", "hard"] as const).map((value, i) => (
                  <button
                    key={value}
                    aria-pressed={feedback === value}
                    onClick={() => setFeedback(value)}
                    className={
                      secondary +
                      " flex-col !px-2 " +
                      (feedback === value
                        ? "!border-brand !bg-accent-muted !text-primary ring-1 ring-brand"
                        : "")
                    }
                  >
                    {(() => { const Icon = [Smile, BicepsFlexed, Flame][i]; return <Icon size={22} aria-hidden="true" />; })()}
                    {["Easy", "Just right", "Hard"][i]}
                  </button>
                ))}
              </div>
              <button
                className={primary + " mt-6 w-full"}
                disabled={!progress.done || state.blocked}
                onClick={() => {
                  act({ type: "finish", feedback });
                  setEnding(false);
                  void store.sync();
                }}
              >
                Save{" "}
                {progress.done === progress.total
                  ? "workout"
                  : "partial session"}
                <Check size={18} />
              </button>
              <button
                className={secondary + " mt-3 w-full"}
                onClick={() => {
                  if (c.phase === "review") act({ type: "revisit" });
                  setEnding(false);
                }}
              >
                Back to workout
              </button>
              {!progress.done && (
                <button
                  className="mt-3 min-h-11 text-sm underline"
                  onClick={leave}
                >
                  Save for later
                </button>
              )}
            </>
          ) : (
            <>
              <Link href="/dashboard/calendar" className={primary + " w-full"}>
                View your progress <ArrowRight size={17} />
              </Link>
              <Link href="/dashboard" className={secondary + " mt-3 w-full"}>
                Back to Train
              </Link>
              {c.feedback && (
                <p className="mt-4 text-xs text-primary-muted">
                  Your feedback:{" "}
                  {c.feedback === "right" ? "Just right" : c.feedback}. Saved
                  with this session.
                </p>
              )}
            </>
          )}
        </div>
      ) : c.phase === "paused" ? (
        <div className="mx-auto max-w-md px-5 pb-10 pt-10 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-accent-muted text-accent">
            <Pause size={32} />
          </div>
          <h1 className="mt-6 font-display text-5xl font-bold leading-none">Take your time</h1>
          <p className="mt-3 text-sm leading-relaxed text-primary-muted">
            Your workout is paused at {exercise.name}, set {c.setIndex + 1}.
            Your saved sets are right here.
          </p>
          <button
            className={primary + " mt-8 w-full"}
            disabled={state.blocked}
            onClick={() => act({ type: "resume" })}
          >
            <Play size={18} /> Continue workout
          </button>
          <button
            className={secondary + " mt-3 w-full"}
            disabled={state.blocked}
            onClick={() => act({ type: "restart" })}
          >
            <RotateCcw size={16} /> Restart this timer
          </button>
          <button className={secondary + " mt-3 w-full"} onClick={leave}>
            Save & leave
          </button>
          <button
            className="mt-5 min-h-11 text-sm text-primary-muted underline underline-offset-4"
            onClick={() => setEnding(true)}
          >
            End session early
          </button>
        </div>
      ) : resting ? (
        <div className="mx-auto mt-6 max-w-md rounded-3xl bg-ink px-5 pb-8 pt-5 text-center text-on-ink">
          {nextExercise && (
            <div className="mb-5 overflow-hidden rounded-3xl bg-white p-4 text-left text-[#14110F]">
              <div className="mx-auto max-w-[210px]">
                <ExerciseMedia
                  exerciseId={nextExercise.catalogId || ""}
                  compact
                  playing={false}
                />
              </div>
              <p className="mt-2 text-[11px] font-bold uppercase tracking-widest text-[#57534E]">
                Up next · Set {next!.setIndex + 1} of {nextExercise.sets.length}
              </p>
              <div className="mt-1 flex items-baseline justify-between gap-3">
                <h2 className="font-bold">{nextExercise.name}</h2>
                <p className="shrink-0 text-xs text-[#57534E]">
                  {nextExercise.target || "Your pace"}
                </p>
              </div>
            </div>
          )}
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand">
            Set saved. Nice work.
          </p>
          <h1 className="mt-3 font-display text-4xl font-bold">Take a breath</h1>
          <p
            className="my-4 font-display text-[104px] font-bold leading-none tracking-tight tabular-nums"
            role="timer"
            aria-label={`${seconds} seconds rest remaining`}
          >
            {time(seconds)}
          </p>
          <div className="flex justify-center gap-3">
            <button
              className="flex min-h-12 items-center rounded-full border border-white/35 px-7 text-sm font-semibold"
              onClick={() => act({ type: "rest", seconds: seconds + 20 })}
            >
              +20 sec
            </button>
            <button
              className="flex min-h-12 items-center gap-2 rounded-full bg-brand px-7 text-sm font-bold text-on-brand"
              onClick={() => act({ type: "skipRest" })}
            >
              Skip rest <SkipForward size={16} />
            </button>
          </div>
          <button
            className="mx-auto mt-5 flex min-h-11 items-center gap-2 text-sm font-semibold"
            onClick={() => act({ type: "pause" })}
          >
            <Pause size={17} /> Pause
          </button>
        </div>
      ) : (
        <div className="mx-auto grid max-w-5xl gap-5 px-5 pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-5 sm:px-8 lg:grid-cols-2 lg:items-center lg:gap-12">
          <div className="mx-auto w-full max-w-[260px] lg:max-w-none">
            <ExerciseMedia
              exerciseId={exercise.catalogId || ""}
              playing={!state.blocked}
            />
          </div>
          <section className="min-w-0 text-center lg:text-left">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
              {phaseLabel[c.phase]} · {exercise.stage || "Training"} · Set{" "}
              {c.setIndex + 1}/{exercise.sets.length}
            </p>
            <h1 className="mt-2 font-display text-4xl font-bold leading-none tracking-tight sm:text-5xl">
              {exercise.name}
            </h1>
            <p className="mt-2 text-sm text-primary-muted">
              {guide?.cue ||
                "Move at your own pace and use a comfortable load."}
            </p>
            {c.phase === "prepare" ? (
              <>
                <p
                  className="my-3 font-display text-8xl font-bold tracking-tight tabular-nums text-accent"
                  role="timer"
                >
                  {seconds}
                </p>
                <button
                  className={primary + " w-full"}
                  disabled={state.blocked}
                  onClick={() => act({ type: "skipPrepare" })}
                >
                  <Play size={18} /> I’m ready
                </button>
              </>
            ) : (
              <>
                {timed && (
                  <p
                    className="mb-2 mt-4 font-display text-7xl font-bold tabular-nums"
                    role="timer"
                  >
                    {time(seconds)}
                  </p>
                )}
                <div className="mt-4 flex items-start justify-center gap-3">
                  <label className="min-w-0 flex-1 text-left text-xs font-medium text-primary-muted">
                    {timed ? "Seconds performed" : "Reps performed"}
                    <input
                      type="number"
                      inputMode="numeric"
                      min="1"
                      max="1000"
                      step="1"
                      disabled={set.completed || state.blocked}
                      value={set.reps ?? ""}
                      placeholder={String(timed ? targetSeconds(exercise) : exercise.target?.match(/\d+/)?.[0] || "10")}
                      onChange={(e) => edit("reps", e.target.value)}
                      className="mt-2 min-h-14 w-full rounded-2xl border border-border bg-surface p-3 text-center font-display text-3xl font-bold text-primary outline-none placeholder:text-primary-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/30"
                    />
                  </label>
                  {!timed && (
                    <label className="min-w-0 flex-1 text-left text-xs font-medium text-primary-muted">
                      Weight ({session.unit})
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max="1000"
                        step="0.25"
                        disabled={set.completed || state.blocked}
                        value={set.weight ?? ""}
                        placeholder={guide && guide.equipment.length === 0 ? "0" : previous?.weight?.toString() || "0"}
                        onChange={(e) => edit("weight", e.target.value)}
                        className="mt-2 min-h-14 w-full rounded-2xl border border-border bg-surface p-3 text-center font-display text-3xl font-bold text-primary outline-none placeholder:text-primary-muted focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/30"
                      />
                    </label>
                  )}
                </div>
                <p className="mt-2 text-[11px] text-primary-muted">
                  {previous
                    ? `Last time: ${previous.reps} ${timed ? "sec" : `reps · ${previous.weight} ${session.unit}`}`
                    : timed
                      ? "Confirm only the time you actually performed."
                      : "Use 0 for bodyweight. Log the load you used."}
                </p>
                <button
                  className={primary + " mt-4 w-full"}
                  disabled={state.blocked}
                  onClick={() =>
                    set.completed
                      ? act({ type: "skip" })
                      : act({
                          type: "record",
                          weight: timed
                            ? 0
                            : (set.weight ??
                              (guide?.equipment.length === 0 ? 0 : NaN)),
                          reps:
                            set.reps ?? (timed ? targetSeconds(exercise) : 0),
                        })
                  }
                >
                  {set.completed
                    ? "Already logged · Next"
                    : timed
                      ? "Confirm & continue"
                      : "Log set & rest"}
                  <Check size={18} />
                </button>
              </>
            )}
            <div className="mt-3 grid grid-cols-3 gap-1">
              <button
                className="flex min-h-12 items-center justify-center gap-1 text-xs text-primary-muted disabled:opacity-30"
                disabled={
                  state.blocked || (c.exerciseIndex === 0 && c.setIndex === 0)
                }
                onClick={() => act({ type: "previous" })}
              >
                <ChevronLeft size={15} /> Previous
              </button>
              <button
                className="flex min-h-12 items-center justify-center gap-1 text-xs font-semibold"
                onClick={() => act({ type: "pause" })}
              >
                <Pause size={15} /> Pause
              </button>
              <button
                className="flex min-h-12 items-center justify-center gap-1 text-xs text-primary-muted"
                disabled={state.blocked}
                onClick={() => act({ type: "skip" })}
              >
                Skip set <SkipForward size={15} />
              </button>
            </div>
            {guide && (
              <ExerciseGuide
                exerciseId={guide.id}
                onOpen={() => act({ type: "pause" })}
                className="min-h-11 text-xs font-semibold text-accent underline underline-offset-4"
              >
                How to do this exercise
              </ExerciseGuide>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-display text-3xl font-bold tabular-nums">{value}</p>
      <p className="mt-1 text-[11px] text-primary-muted">{label}</p>
    </div>
  );
}
function MovementThumb({
  exercise,
}: {
  exercise: Workout["exercises"][number];
}) {
  const guide = trainingExercise(exercise.catalogId || "");
  return (
    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white">
      {guide ? (
        <Image
          src={guide.images[0]}
          width={80}
          height={80}
          alt=""
          className="exercise-image h-full w-full object-contain"
        />
      ) : (
        <Dumbbell className="text-accent" aria-hidden="true" />
      )}
    </div>
  );
}
