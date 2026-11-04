"use client";
import Link from "next/link";
import Image from "next/image";
import { z } from "zod";
import { useSessionDraft } from "@/lib/trainer/use-session-draft";
import { ArrowLeft, ArrowRight, Clock3 } from "lucide-react";
import { BODY_PARTS } from "@/lib/trainer/routine-catalog";
import dynamic from "next/dynamic";
import { PageHeading } from "@/components/consumer/ui";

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
        className="mb-5 inline-flex min-h-11 items-center gap-2 text-sm text-primary-muted"
      >
        <ArrowLeft size={17} />
        All body parts
      </Link>
      <PageHeading eyebrow={part.subtitle} title={`${part.name} training`} />
      <div className="mb-6 flex gap-2">
        {(["workouts", "exercises"] as const).map((value) => (
          <button
            key={value}
            aria-pressed={view === value}
            onClick={() => setView(value)}
            className={`min-h-11 rounded-full border px-5 text-sm font-bold ${view === value ? "border-[#111113] bg-[#111113] text-white" : "border-border"}`}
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
                className="overflow-hidden rounded-2xl border border-border bg-surface"
              >
                <div className="grid h-32 grid-cols-3 divide-x divide-neutral-100 bg-white">
                  {r.images.map((e) => (
                    <Image
                      key={e.id}
                      src={e.src}
                      alt={e.name}
                      width={160}
                      height={160}
                      className="exercise-image h-32 w-full object-contain"
                    />
                  ))}
                </div>
                <div className="p-5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-accent">
                    {r.setting}
                  </p>
                  <h2 className="mt-2 text-xl font-bold">{r.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-primary-muted">
                    {r.description}
                  </p>
                  <div className="mt-5 flex items-center gap-2 text-xs text-primary-muted">
                    <Clock3 size={14} />
                    About {r.minutes} min · {r.count} exercises
                    <ArrowRight size={17} className="ml-auto text-accent" />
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
