import Link from "next/link";
import { EXERCISE_DEMOS } from "@/lib/trainer/exercise-demos";

export const metadata = { title: "IronSync demo review", robots: { index: false, follow: false } };

export default function Page() {
  return (
    <main className="trainer-theme min-h-dvh bg-background px-5 py-8 text-primary">
      <div className="mx-auto max-w-lg">
        <Link href="/dashboard" className="inline-flex min-h-11 items-center text-sm font-bold">← IronSync</Link>
        <p className="mt-6 text-xs font-bold uppercase tracking-widest text-accent">Video review · samples only</p>
        <h1 className="mt-3 text-3xl font-extrabold">Bodyweight squat.</h1>
        <p className="mt-3 text-sm text-primary-muted">The exercise library keeps its reference images until a demo passes movement review.</p>
        {EXERCISE_DEMOS.map((demo, index) => (
          <section key={demo.src} className="mt-8 border-t border-border pt-6">
            <h2 className="text-lg font-bold">{index === 0 ? "Latest sample · needs correction" : "First style sample"}</h2>
            <video src={demo.src} poster={demo.poster} controls playsInline loop preload="metadata" className="mt-4 aspect-square w-full rounded-3xl border border-border bg-white" aria-label={`${index === 0 ? "Latest" : "First"} square squat video sample`} />
            <p className="mt-3 text-sm text-primary-muted">Approximately 8 seconds · 648 × 648 review frame</p>
            <p className="mt-3 rounded-xl border border-border p-4 text-sm leading-relaxed">{demo.review}</p>
            <p className="mt-4 text-xs text-primary-muted">{demo.provenance}. Not enabled in the exercise library.</p>
          </section>
        ))}
      </div>
    </main>
  );
}
