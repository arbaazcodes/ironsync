"use client";
import { z } from "zod";
import { useSessionDraft } from "@/lib/trainer/use-session-draft";
import { Dumbbell } from "lucide-react";
import { ROUTINES } from "@/lib/trainer/routine-catalog";
import { BodyPartGrid } from "./BodyPartGrid";
import dynamic from "next/dynamic";
import { PageHeading } from "@/components/consumer/ui";

const ExerciseLibrary = dynamic(() => import("./ExerciseLibrary").then(m => m.ExerciseLibrary), {
  loading: () => <p role="status" className="min-h-48 py-8 text-sm text-primary-muted">Opening exercises…</p>,
});
const viewSchema = z.enum(["workouts", "exercises"]);
export function ExplorePage({ exerciseCount }: { exerciseCount: number }) {
  const [view, setView, ready] = useSessionDraft("ironsync:explore-view:v1", viewSchema, "workouts");
  return (
    <>
      <PageHeading eyebrow={`${exerciseCount} movements · ${ROUTINES.length} workouts`} title="Find your next move." />
      <div
        className="mb-6 grid grid-cols-2 gap-1 rounded-xl bg-surface-elevated p-1"
        role="group"
        aria-label="Explore view"
      >
        {(["workouts", "exercises"] as const).map((value) => (
          <button
            key={value}
            disabled={!ready}
            aria-pressed={ready && view === value}
            onClick={() => setView(value)}
            className={`min-h-12 rounded-lg text-sm font-bold ${ready && view === value ? "bg-[#111113] text-white" : "text-primary-muted"}`}
          >
            {value === "workouts"
              ? "Workouts by body part"
              : `Exercises · ${exerciseCount}`}
          </button>
        ))}
      </div>
      {!ready ? <p role="status" className="min-h-48 py-8 text-sm text-primary-muted">Opening your library…</p> : view === "exercises" ? (
        <ExerciseLibrary />
      ) : (
        <>
          <div className="mb-6 flex items-start gap-3 rounded-2xl bg-accent-muted p-4">
            <Dumbbell size={20} className="mt-0.5 shrink-0 text-accent" />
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
