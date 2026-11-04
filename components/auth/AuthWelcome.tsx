import Link from "next/link";
import { Activity, ArrowRight } from "lucide-react";
import { SetupArtwork } from "@/components/trainer/SetupArtwork";
import type { ReactNode } from "react";

export function AuthWelcome({ children, home = false }: { children: ReactNode; home?: boolean }) {
  const Heading = home ? "h1" : "p";
  return <div className="trainer-theme flex min-h-dvh flex-col bg-background text-primary">
    <header className="mx-auto w-full max-w-5xl px-5 py-4 sm:py-7">
      <Link href="/" className="inline-flex min-h-11 items-center gap-2 text-xl font-bold"><Activity className="h-6 w-6 text-accent" />IronSync</Link>
    </header>
    <div className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-4 px-5 pb-6 md:grid-cols-2 md:gap-14">
      <div className="text-center md:text-left">
        <SetupArtwork className="mx-auto h-32 w-full max-w-md sm:h-56 md:h-auto" />
        <Heading className="text-2xl font-extrabold tracking-tight sm:text-4xl">Stronger starts here<span className="text-accent">.</span></Heading>
        <p className="mt-2 text-sm text-primary-muted">Train. Fuel. Feel the progress.</p>
      </div>
      <div className="mx-auto w-full max-w-md">{children}</div>
    </div>
    <footer className="pb-6 text-center"><Link href="/exercises" className="inline-flex min-h-11 items-center gap-2 text-xs font-semibold text-primary-muted">Explore exercises<ArrowRight size={14} /></Link></footer>
  </div>;
}
