"use client";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";
import { trainingExercise } from "@/lib/program/exercises";
import { equipmentLabels } from "@/lib/program/types";
import { ExerciseMedia } from "./ExerciseMedia";
import { primary } from "@/components/consumer/ui";
export function ExerciseDetail({
  exerciseId,
  publicView = false,
}: {
  exerciseId: string;
  publicView?: boolean;
}) {
  const e = trainingExercise(exerciseId);
  if (!e) return null;
  return (
    <>
      <Link
        href={publicView ? "/exercises" : "/dashboard/explore"}
        className="mb-6 inline-flex min-h-11 items-center gap-2 text-sm text-primary-muted"
      >
        <ArrowLeft size={17} />
        Exercise library
      </Link>
      <div className="grid items-start gap-7 md:grid-cols-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            {e.muscle} · {e.level}
          </p>
          <h1 className="mb-5 mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {e.name}
          </h1>
          <ExerciseMedia exerciseId={e.id} />
          <p className="mt-3 text-xs text-primary-muted">
            Static reference images · switch positions to inspect the movement
          </p>
        </div>
        <div>
          <section className="rounded-2xl border border-border bg-surface p-5">
            <h2 className="text-lg font-bold">Before you start</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs text-primary-muted">Equipment</dt>
                <dd className="mt-1 font-semibold">
                  {e.equipment
                    .map((item) => equipmentLabels[item])
                    .join(" + ") || "Bodyweight"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-primary-muted">Primary muscles</dt>
                <dd className="mt-1 capitalize">
                  {e.primaryMuscles?.join(", ") || e.muscle}
                </dd>
              </div>
              {Boolean(e.secondaryMuscles?.length) && (
                <div>
                  <dt className="text-xs text-primary-muted">
                    Supporting muscles
                  </dt>
                  <dd className="mt-1 capitalize">
                    {e.secondaryMuscles!.join(", ")}
                  </dd>
                </div>
              )}
            </dl>
            {e.equipmentNote && (
              <p className="mt-3 text-xs leading-relaxed text-primary-muted">
                {e.equipmentNote}
              </p>
            )}
          </section>
          <h2 className="mb-4 mt-7 text-xl font-bold">How to perform it</h2>
          <ol className="space-y-4">
            {e.steps.map((step, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surface-elevated text-xs font-bold">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          <p className="mt-5 rounded-xl border-l-2 border-[#d91f35] bg-surface-elevated p-4 text-sm leading-relaxed">
            {e.cue}
          </p>
          <Link
            href={`/dashboard/session?exercises=${e.id}`}
            className={primary + " mt-6 w-full"}
          >
            {publicView ? "Use in a workout" : "Set up this exercise"}
            <ArrowRight size={17} />
          </Link>
          <p className="mt-3 text-xs leading-relaxed text-primary-muted">
            Choose your sets and targets next. Stop if a movement causes pain;
            ask a qualified trainer about unfamiliar or advanced movements.
          </p>
          <details className="mt-6 border-t border-border pt-4">
            <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-xs font-semibold">
              <BookOpen size={15} />
              Image & instruction source
            </summary>
            <p className="mt-2 text-xs leading-relaxed text-primary-muted">
              {e.sourceId === "ironsync-original"
                ? "Original IronSync illustration and written guidance."
                : "Public-domain Free Exercise DB reference. Imported content has not been individually reviewed by a qualified trainer."}
            </p>
            {e.sourceId !== "ironsync-original" && (
              <a
                href={`https://github.com/yuhonas/free-exercise-db/tree/f00c92c7dcf1216a928a52c3706c7ce8e2f71ed5/exercises/${encodeURIComponent(e.sourceId)}.json`}
                target="_blank"
                rel="noreferrer"
                className="mt-2 inline-flex min-h-11 items-center text-xs underline"
              >
                View source record
              </a>
            )}
          </details>
        </div>
      </div>
    </>
  );
}
