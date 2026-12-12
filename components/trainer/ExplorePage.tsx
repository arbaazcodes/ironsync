"use client";
import { z } from "zod";
import { useSessionDraft } from "@/lib/trainer/use-session-draft";
import { Dumbbell } from "lucide-react";
import { ROUTINES } from "@/lib/trainer/routine-catalog";
import { BodyPartGrid } from "./BodyPartGrid";
import dynamic from "next/dynamic";
import { PageHeading, segment, segmentTrack } from "@/components/consumer/ui";

const ExerciseLibrary = dynamic(() => import("./ExerciseLibrary").then(m => m.ExerciseLibrary), {
  loading: () => <p role="status" className="min-h-48 py-8 text-sm text-primary-muted">Opening exercises…</p>,
});
const viewSchema = z.enum(["workouts", "exercises"]);
export function ExplorePage({ exerciseCount }: { exerciseCount: number }) {
  const [view, setView, ready] = useSessionDraft("ironsync:explore-view:v1", viewSchema, "workouts");
  return (
    <>
      <PageHeading eyebrow={`${exerciseCount} movements · ${ROUTINES.length} workouts`} title="Explore" description="Guided workouts by body part, or browse every movement." />
      <div
        className={segmentTrack + " mb-5 grid-cols-2"}
        role="group"
        aria-label="Explore view"
      >
        {(["workouts", "exercises"] as const).map((value) => (
          <button
            key={value}
            disabled={!ready}
            aria-pressed={ready && view === value}
            onClick={() => setView(value)}
            className={segment(ready && view === value)}
          >
            {value === "workouts"
              ? "Workouts"
              : `Exercises · ${exerciseCount}`}
          </button>
        ))}
      </div>
      {!ready ? <p role="status" className="min-h-48 py-8 text-sm text-primary-muted">Opening your library…</p> : view === "exercises" ? (
        <ExerciseLibrary />
      ) : (
        <>
          <div className="mb-5 flex items-start gap-3 rounded-2xl border border-border bg-surface p-4">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-accent-muted text-accent"><Dumbbell size={18} aria-hidden="true" /></span>
            <p className="text-sm leading-relaxed text-primary-muted">
              Choose a focus, preview the movements, then train one set at a
              time. Every workout uses the same guided player.
            </p>
          </div>
          <BodyPartGrid />
          <p className="mt-6 text-xs leading-relaxed text-primary-muted">
            These are optional sessions. Your personal weekly plan remains on
            Train. Choose movements and equipment you can use comfortably.
          </p>
        </>
      )}
    </>
  );
}
