"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Play } from "lucide-react";
import { useProgram } from "./ProgramProvider";
import { useWorkoutState, useWorkoutStore } from "@/components/workout/WorkoutProvider";
import { dateInZone, type ProgramDay } from "@/lib/program/types";
import { guidedWorkout } from "@/lib/trainer/engine";
import { primary, secondary } from "./ui";

/** Load movement details when a session is started, not on every home visit. */
export function StartSession({ day, className = "", disabled = false, allowReplace = false }: {
  day: ProgramDay;
  className?: string;
  disabled?: boolean;
  allowReplace?: boolean;
}) {
  const store = useWorkoutStore();
  const state = useWorkoutState();
  const { program } = useProgram();
  const router = useRouter();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const mounted = useRef(false);
  const pending = useRef(false);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const active = state.draft?.session.status === "active";
  const canReplace = active && !state.draft!.session.exercises.some(e => e.sets.some(s => s.completed));

  async function open(replace = false) {
    if (pending.current || disabled) return;
    if (!replace && store.getSnapshot().draft?.session.status === "active") {
      router.push("/dashboard/workout");
      return;
    }
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const { trainingExercise } = await import("@/lib/program/exercises");
      if (!mounted.current) return;
      // Another action may have restored a session while the catalog loaded.
      if (!replace && store.getSnapshot().draft?.session.status === "active") {
        router.push("/dashboard/workout");
        return;
      }
      const scheduledFor = dateInZone(new Date(), program?.preferences.timeZone || "UTC");
      const workout = guidedWorkout(day.title, day.exercises.map(p => {
        const exercise = trainingExercise(p.exerciseId);
        if (!exercise) throw new Error("An exercise in this routine is unavailable. Choose another routine.");
        return { name: exercise.name, catalogId: exercise.id, sets: p.sets, measure: exercise.measure, target: p.target, restSeconds: p.restSeconds };
      }), scheduledFor);
      if (replace) store.replaceUnstarted(workout);
      else store.start({ ...workout, scheduledFor });
      router.push("/dashboard/workout");
    } catch (cause) {
      if (mounted.current) setError(cause instanceof Error ? cause.message : "Could not open your workout. Please retry.");
    } finally {
      pending.current = false;
      if (mounted.current) setBusy(false);
    }
  }

  return <div className={className}>
    <button className={primary + " w-full"}
      disabled={disabled || busy || !state.ready || !day.exercises.length || (!active && (state.blocked || Boolean(state.draft?.dirty)))}
      aria-busy={busy} onClick={() => void open()}>
      <Play className="h-4 w-4" aria-hidden="true" />
      {busy ? "Opening workout…" : active ? "Continue workout" : "Start workout"}
      <ArrowRight className="ml-auto h-4 w-4" aria-hidden="true" />
    </button>
    {canReplace && allowReplace && <button
      disabled={disabled || busy || !state.ready || state.blocked || !day.exercises.length}
      className={secondary + " mt-3 w-full"} onClick={() => void open(true)}>
      Use this plan instead · no sets logged
    </button>}
    {state.draft?.dirty && !active && <p className="mt-2 text-xs text-primary-muted">Sync your previous workout before starting another.</p>}
    {error && <p role="alert" className="mt-2 rounded-xl bg-danger-muted p-3 text-sm font-semibold text-danger">{error}</p>}
  </div>;
}
