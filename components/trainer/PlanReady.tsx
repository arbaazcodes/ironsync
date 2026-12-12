"use client";
import Link from "next/link";
import { TrainerHero } from "./TrainerHero";
import { Check, ArrowRight } from "lucide-react";
import { useProgram } from "@/components/consumer/ProgramProvider";
import { StartSession } from "@/components/consumer/StartSession";
import { secondary } from "@/components/consumer/ui";
import {
  dateInZone,
  focusLabels,
  goalLabels,
  weekdayOf,
} from "@/lib/program/types";

export function PlanReady() {
  const { program } = useProgram();
  if (!program) return null;
  const today = weekdayOf(dateInZone(new Date(), program.preferences.timeZone));
  const firstDay =
    program.schedule[today].kind === "training"
      ? program.schedule[today]
      : program.schedule.find((d) => d.kind === "training");
  return (
    <div className="mx-auto max-w-xl pb-6">
      <div className="mb-7">
        <TrainerHero
          eyebrow="Built around you"
          title={
            <>
              Your plan.
              <br />
              Your pace.
            </>
          }
        />
      </div>
      <p className="text-xs font-bold uppercase tracking-widest text-accent">
        Preferences saved
      </p>
      <h1 className="mt-2 font-display text-5xl font-bold leading-none">
        {firstDay ? "Your plan is ready." : "Your training space is ready."}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-primary-muted">
        {firstDay
          ? "A manageable place to start. See each movement, log what you do and build a routine you can repeat."
          : "Automatic recommendations are paused for your individual needs. You can keep a log of a plan agreed with your trainer or clinician."}
      </p>
      <div className="my-6 space-y-4 rounded-2xl border border-border bg-surface p-5 shadow-card">
        {[
          goalLabels[program.preferences.goal],
          `${focusLabels[program.preferences.focus || "full_body"]} focus`,
          `${program.preferences.trainingDays.length} training days each week`,
          `${program.preferences.duration} minutes per session`,
          "Meals that follow your food preferences",
        ].map((label) => (
          <p key={label} className="flex items-center gap-3 text-sm">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand"><Check size={14} strokeWidth={3} aria-hidden="true" /></span>
            {label}
          </p>
        ))}
      </div>
      {firstDay && <StartSession day={firstDay} />}
      <Link href="/dashboard/plan" className={secondary + " mt-3 w-full"}>
        Explore your week <ArrowRight size={16} />
      </Link>
      <Link
        href="/dashboard"
        className="mt-3 flex min-h-12 items-center justify-center text-sm font-semibold text-primary-muted"
      >
        Go to Train
      </Link>
    </div>
  );
}
