"use client";
import { z } from "zod";
import { useAuth } from "@/lib/context/AuthContext";
import { useSessionDraft } from "@/lib/trainer/use-session-draft";
import Link from "next/link";
import Image from "next/image";
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Trash2 } from "lucide-react";
import { trainingExercise } from "@/lib/program/exercises";
import {
  ROUTINES,
  defaultPrescription,
  estimateMinutes,
  routineExercises,
} from "@/lib/trainer/routines";
import {
  equipmentLabels,
  type Prescription,
  type ProgramDay,
} from "@/lib/program/types";
import { StartSession } from "@/components/consumer/StartSession";
import { useProgram } from "@/components/consumer/ProgramProvider";
import { useWorkoutState } from "@/components/workout/WorkoutProvider";
import { PageHeading, field, secondary } from "@/components/consumer/ui";
const builderDraftSchema = z.object({
  title: z.string().max(100),
  rows: z
    .array(
      z.object({
        exerciseId: z.string().refine((id) => Boolean(trainingExercise(id))),
        sets: z.number().min(0).max(999),
        target: z.string().max(40),
        restSeconds: z.number().min(0).max(999),
      }),
    )
    .max(12)
    .refine(
      (rows) => new Set(rows.map((r) => r.exerciseId)).size === rows.length,
    ),
});

export function SessionBuilder({
  routineId,
  exerciseIds,
}: {
  routineId?: string;
  exerciseIds: string[];
}) {
  const { program } = useProgram();
  const { user } = useAuth();
  const workout = useWorkoutState();
  const routine = ROUTINES.find((r) => r.id === routineId);
  const initialRows: Prescription[] = (
    routine
      ? routineExercises(routine).map((e) => e.id)
      : [...new Set(exerciseIds)]
  )
    .slice(0, 12)
    .filter((id) => trainingExercise(id))
    .map((id) => ({
      ...defaultPrescription(id, program?.preferences.experience),
      target:
        trainingExercise(id)?.measure === "seconds" ? "30 sec" : "12 reps",
    }));
  const initialTitle = (
    routine?.title ||
    (initialRows.length === 1
      ? trainingExercise(initialRows[0].exerciseId)?.name
      : "My workout") ||
    "My workout"
  ).slice(0, 100);
  const [draft, setDraft, draftReady] = useSessionDraft(
    user
      ? `ironsync:builder:${user.id}:${routineId || exerciseIds.join(",")}`
      : null,
    builderDraftSchema,
    { title: initialTitle, rows: initialRows },
  );
  const { rows, title } = draft;
  const setRows = (action: React.SetStateAction<Prescription[]>) =>
    setDraft((previous) => ({
      ...previous,
      rows: typeof action === "function" ? action(previous.rows) : action,
    }));
  const setTitle = (title: string) =>
    setDraft((previous) => ({ ...previous, title }));
  const required = [
    ...new Set(
      rows.flatMap((row) => trainingExercise(row.exerciseId)?.equipment || []),
    ),
  ];
  const missing = required.filter(
    (item) => !program?.preferences.equipment.includes(item),
  );
  const valid =
    title.trim().length > 0 &&
    title.length <= 100 &&
    rows.length > 0 &&
    rows.every(
      (r) =>
        Number.isInteger(r.sets) &&
        r.sets >= 1 &&
        r.sets <= 5 &&
        /^\d+(?:–\d+)? (?:sec|reps)$/.test(r.target) &&
        Number(r.target.match(/\d+/g)?.at(-1)) >=
          (trainingExercise(r.exerciseId)?.measure === "seconds" ? 5 : 1) &&
        Number(r.target.match(/\d+/g)?.at(-1)) <= 300 &&
        Number.isInteger(r.restSeconds) &&
        r.restSeconds >= 20 &&
        r.restSeconds <= 300,
    );
  const day: ProgramDay = {
    weekday: new Date().getDay(),
    title: title.trim(),
    kind: "training",
    minutes: estimateMinutes(rows),
    exercises: rows,
  };
  function update(index: number, patch: Partial<Prescription>) {
    setRows((previous) =>
      previous.map((row, i) => (i === index ? { ...row, ...patch } : row)),
    );
  }
  function reorder(index: number, delta: number) {
    setRows((previous) => {
      const next = [...previous];
      [next[index], next[index + delta]] = [next[index + delta], next[index]];
      return next;
    });
  }
  if (!draftReady) return <p className="py-8 text-sm text-primary-muted" role="status">Restoring your workout setup…</p>;
  return (
    <>
      <Link
        href={
          routine ? `/dashboard/explore/${routine.focus}` : "/dashboard/explore"
        }
        className="-ml-2 mb-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-primary-muted hover:bg-surface-hover hover:text-primary"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        Back
      </Link>
      <PageHeading eyebrow="Make it yours" title="Review workout" description="Adjust sets, reps and rest, reorder or remove movements, then start." />
      {workout.draft?.session.status === "active" && (
        <div className="mb-5 rounded-2xl border border-warning/30 bg-warning-muted p-4 text-sm" role="status">
          <strong>You have a workout in progress.</strong>
          <p className="mt-2">
            Continue and finish it before starting this one. Your current sets
            stay saved.
          </p>
          <Link
            className="mt-3 inline-flex min-h-11 items-center font-bold text-accent"
            href="/dashboard/workout"
          >
            Continue current workout →
          </Link>
        </div>
      )}
      <label className="block text-sm font-semibold">
        Workout name
        <input
          className={field}
          value={title}
          maxLength={100}
          onChange={(e) => setTitle(e.target.value)}
        />
      </label>
      {routine && (
        <p className="my-4 text-sm leading-relaxed text-primary-muted">
          {routine.description}
        </p>
      )}
      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="space-y-3">
          {rows.map((row, index) => {
            const e = trainingExercise(row.exerciseId)!;
            const timed = e.measure === "seconds";
            const count = row.target.includes("–")
              ? row.target.split("–")[1].split(" ")[0]
              : row.target.split(" ")[0];
            return (
              <article
                key={row.exerciseId}
                className="rounded-2xl border border-border bg-surface p-4 shadow-card"
              >
                <div className="flex items-center gap-3">
                  <Image
                    src={e.images[0]}
                    width={64}
                    height={64}
                    alt=""
                    className="exercise-image h-16 w-16 rounded-xl bg-white object-contain"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-accent">
                      {String(index + 1).padStart(2, "0")} · {e.muscle}
                    </p>
                    <Link
                      href={`/dashboard/exercise/${e.id}`}
                      className="mt-1 block text-sm font-bold underline-offset-4 hover:underline"
                    >
                      {e.name}
                    </Link>
                    <p className="mt-1 text-xs capitalize text-primary-muted">
                      {e.level}
                    </p>
                  </div>
                  <button
                    aria-label={`Remove ${e.name}`}
                    onClick={() =>
                      setRows((p) => p.filter((_, i) => i !== index))
                    }
                    className="flex h-11 w-11 items-center justify-center rounded-full text-primary-muted"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2">
                  <label className="text-xs font-semibold text-primary-muted">
                    Sets
                    <input
                      aria-label={`Sets for ${e.name}`}
                      className={field + " !text-sm"}
                      type="number"
                      min={1}
                      max={5}
                      value={row.sets || ""}
                      onChange={(event) =>
                        update(index, { sets: Number(event.target.value) })
                      }
                    />
                  </label>
                  <label className="text-xs font-semibold text-primary-muted">
                    {timed ? "Seconds" : "Target reps"}
                    <input
                      aria-label={`${timed ? "Seconds" : "Target reps"} for ${e.name}`}
                      className={field + " !text-sm"}
                      type="number"
                      min={1}
                      max={300}
                      value={count}
                      onChange={(event) =>
                        update(index, {
                          target: `${event.target.value} ${timed ? "sec" : "reps"}`,
                        })
                      }
                    />
                  </label>
                  <label className="text-xs font-semibold text-primary-muted">
                    Rest (sec)
                    <input
                      aria-label={`Rest for ${e.name}`}
                      className={field + " !text-sm"}
                      type="number"
                      min={20}
                      max={300}
                      value={row.restSeconds || ""}
                      onChange={(event) =>
                        update(index, {
                          restSeconds: Number(event.target.value),
                        })
                      }
                    />
                  </label>
                </div>
                <div className="mt-2 flex justify-end gap-2">
                  <button
                    aria-label={`Move ${e.name} up`}
                    disabled={index === 0}
                    onClick={() => reorder(index, -1)}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-border disabled:opacity-25"
                  >
                    <ArrowUp size={16} />
                  </button>
                  <button
                    aria-label={`Move ${e.name} down`}
                    disabled={index === rows.length - 1}
                    onClick={() => reorder(index, 1)}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-border disabled:opacity-25"
                  >
                    <ArrowDown size={16} />
                  </button>
                </div>
              </article>
            );
          })}
          {!rows.length && (
            <div className="rounded-2xl border border-dashed border-border p-8 text-center">
              <p className="font-semibold">Choose an exercise to begin.</p>
              <Link className={secondary + " mt-4"} href="/dashboard/explore">
                <Plus size={17} />
                Explore exercises
              </Link>
            </div>
          )}
        </div>
        <aside className="h-fit rounded-2xl border border-border bg-surface p-5 shadow-card lg:sticky lg:top-24">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            Session overview
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold leading-none">{rows.length} exercises</h2>
          <p className="mt-2 text-sm text-primary-muted">
            About {day.minutes} min · {rows.reduce((sum, r) => sum + r.sets, 0)}{" "}
            working sets
          </p>
          <p className="mt-4 text-xs leading-relaxed text-primary-muted">
            Includes a preparation step and cooldown. Warm up for a few minutes
            and use light practice sets before loading a movement. Log the reps
            you actually complete.
          </p>
          <p className="mt-4 text-xs leading-relaxed">
            <strong>Equipment:</strong>{" "}
            {required.map((e) => equipmentLabels[e]).join(", ") || "Bodyweight"}
          </p>
          {missing.length > 0 && (
            <p className="mt-3 rounded-xl bg-surface-elevated p-3 text-xs leading-relaxed">
              Outside your saved setup:{" "}
              {missing.map((e) => equipmentLabels[e]).join(", ")}. Check that it
              is available before starting.
            </p>
          )}
          {program?.preferences.needsProfessionalGuidance && (
            <p className="mt-3 text-xs leading-relaxed text-primary-muted">
              Use only movements agreed with your trainer or clinician. This is
              a self-selected routine.
            </p>
          )}
          {!valid && rows.length > 0 && (
            <p role="alert" className="mt-3 text-xs font-semibold text-danger">
              Use a workout name, 1–5 sets, 1–300 reps/seconds and 20–300
              seconds of rest.
            </p>
          )}
          <StartSession
            day={day}
            disabled={!valid}
            allowReplace
            className="mt-5"
          />
        </aside>
      </div>
    </>
  );
}
