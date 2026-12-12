import Link from "next/link";
import { ArrowRight, CalendarCheck2, Dumbbell, Utensils } from "lucide-react";
import type { ReactNode } from "react";
import { BrandMark } from "@/components/ui/BrandMark";

const points = [
  { Icon: Dumbbell, text: "Guided workouts, one set at a time" },
  { Icon: Utensils, text: "Meal plans with real portions" },
  { Icon: CalendarCheck2, text: "Every session saved to your calendar" },
];

export function AuthWelcome({ children, home = false }: { children: ReactNode; home?: boolean }) {
  const Heading = home ? "h1" : "p";
  return <div className="trainer-theme flex min-h-dvh flex-col bg-background text-primary md:flex-row">
    <section className="relative isolate overflow-hidden bg-ink px-5 pb-16 pt-[calc(env(safe-area-inset-top)+1rem)] text-on-ink md:flex md:w-1/2 md:flex-col md:justify-between md:px-12 md:py-12">
      <div aria-hidden="true" className="absolute -right-24 -top-24 -z-10 h-72 w-72 rounded-full bg-brand/25 blur-3xl" />
      <div aria-hidden="true" className="absolute -bottom-32 -left-20 -z-10 h-72 w-72 rounded-full bg-brand/10 blur-3xl" />
      <Link href="/" className="inline-flex min-h-11 items-center" aria-label="IronSync home"><BrandMark tone="ink" /></Link>
      <div className="mt-8 md:mt-0">
        <Heading className="font-display text-[52px] font-bold leading-[0.88] tracking-tight sm:text-7xl">Stronger<br />starts <span className="text-brand">here.</span></Heading>
        <p className="mt-3 max-w-sm text-base text-ink-muted">Your everyday trainer: a plan for your week, a coach for every set, and food that fits.</p>
        <ul className="mt-6 hidden space-y-3 sm:block">
          {points.map(({ Icon, text }) => <li key={text} className="flex items-center gap-3 text-sm font-semibold"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-brand"><Icon size={18} aria-hidden="true" /></span>{text}</li>)}
        </ul>
      </div>
      <p className="hidden text-xs text-ink-muted md:block">Free to use. Your data stays in your account.</p>
    </section>
    <div className="relative z-10 -mt-10 flex flex-1 flex-col px-4 md:mt-0 md:w-1/2 md:items-center md:justify-center md:px-12">
      <div className="mx-auto w-full max-w-md">{children}</div>
      <footer className="py-6 text-center"><Link href="/exercises" className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold text-primary-muted hover:text-primary">Browse the exercise library<ArrowRight size={15} aria-hidden="true" /></Link></footer>
    </div>
  </div>;
}
