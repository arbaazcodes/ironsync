import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ExerciseLibrary } from "@/components/trainer/ExerciseLibrary";
import { TRAINING_EXERCISES } from "@/lib/program/exercises";
export const metadata = {
  title: "Exercise Library — Muscles, Equipment & Image Guides",
  description:
    "Browse exercise images and instructions by body part, target muscle, equipment and experience. Free to explore without an account.",
  alternates: { canonical: "/exercises" },
};
export default function Page() {
  return (
    <div className="trainer-theme min-h-dvh bg-background text-primary">
      <main className="mx-auto max-w-6xl px-5 pb-20 pt-28 sm:px-8">
        <header className="mb-8">
          <p className="text-xs font-bold uppercase tracking-widest text-accent">
            The movement library
          </p>
          <h1 className="mt-3 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Find your next move.
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-primary-muted">
            {TRAINING_EXERCISES.length} exercises with reference images and
            step-by-step instructions. Explore by muscle, equipment and
            experience.
          </p>
          <Link
            href="/dashboard/explore"
            className="mt-4 inline-flex min-h-11 items-center gap-2 text-sm font-bold text-accent"
          >
            Build a workout <ArrowRight size={17} />
          </Link>
        </header>
        <ExerciseLibrary publicView />
      </main>
    </div>
  );
}
