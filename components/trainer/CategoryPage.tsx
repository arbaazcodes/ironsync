"use client";
import Link from "next/link";
import Image from "next/image";
import { z } from "zod";
import { useSessionDraft } from "@/lib/trainer/use-session-draft";
import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import { BODY_PARTS } from "@/lib/trainer/routine-catalog";
import dynamic from "next/dynamic";
import { PageHeading, segment, segmentTrack } from "@/components/consumer/ui";

const ExerciseLibrary = dynamic(() => import("./ExerciseLibrary").then(m => m.ExerciseLibrary), {
  loading: () => <p role="status" className="min-h-48 py-8 text-sm text-primary-muted">Opening exercises…</p>,
});
export type RoutineCard = {
  id: string;
  title: string;
  setting: string;
  description: string;
  minutes: number;
  count: number;
  images: { id: string; name: string; src: string }[];
};
const viewSchema = z.enum(["workouts", "exercises"]);
export function CategoryPage({ category, workouts }: { category: string; workouts: RoutineCard[] }) {
  const [view, setView, ready] = useSessionDraft(`ironsync:category-view:v1:${category}`, viewSchema, "workouts");
  const part = BODY_PARTS.find((p) => p.id === category);
  if (!part) return null;
  if (!ready) return <p role="status" className="min-h-80 py-12 text-sm text-primary-muted">Opening your category…</p>;
  return (
    <>
      <Link
        href="/dashboard/explore"
        className="-ml-2 mb-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-primary-muted hover:bg-surface-hover hover:text-primary"
      >
        <ArrowLeft size={17} aria-hidden="true" />
        All body parts
      </Link>
      <PageHeading eyebrow={part.subtitle} title={part.name} />
      <div className={segmentTrack + " mb-5 grid-cols-2"} role="group" aria-label="View">
        {(["workouts", "exercises"] as const).map((value) => (
          <button
            key={value}
            aria-pressed={view === value}
            onClick={() => setView(value)}
            className={segment(view === value)}
          >
            {value === "workouts" ? "Guided workouts" : "All exercises"}
          </button>
        ))}
      </div>
      {view === "exercises" ? (
        <ExerciseLibrary
          initialMuscle={part.id === "full_body" ? "all" : part.name}
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {workouts.map((r) => {
            return (
              <Link
                key={r.id}
                href={`/dashboard/session?routine=${r.id}`}
                className="pressable group overflow-hidden rounded-2xl border border-border bg-surface shadow-card hover:border-border-hover hover:shadow-card-hover"
              >
                <div className="grid h-32 grid-cols-3 divide-x divide-border bg-white">
                  {r.images.map((e) => (
                    <Image
                      key={e.id}
                      src={e.src}
                      alt=""
                      width={160}
                      height={160}
                      className="exercise-image h-32 w-full object-contain"
                    />
                  ))}
                </div>
                <div className="p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-accent">
                    {r.setting}
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl font-bold leading-tight">{r.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-primary-muted">
                    {r.description}
                  </p>
                  <div className="mt-5 flex items-center gap-2 text-xs text-primary-muted">
                    <Clock3 size={14} aria-hidden="true" />
                    About {r.minutes} min · {r.count} exercises
                    <span className="ml-auto flex h-9 w-9 items-center justify-center rounded-full bg-brand text-on-brand transition-transform group-hover:translate-x-0.5"><ArrowRight size={16} aria-hidden="true" /></span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
