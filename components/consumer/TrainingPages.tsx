"use client";
import { useState } from "react";
import { Clock3, Dumbbell, ExternalLink } from "lucide-react";
import { useProgram } from "./ProgramProvider";
import { dateInZone, goalLabels, weekdayNames, weekdayOf } from "@/lib/program/types";
import { StartSession } from "./StartSession";
import { ExerciseRow } from "./ExerciseGuide";
import { PageHeading, Panel, TextLink, chip } from "./ui";

export { StartSession } from "./StartSession";

export function PlanPage() {
  const { program } = useProgram();
  const [selected, setSelected] = useState<number | null>(null);
  if (!program) return null;
  const today = dateInZone(new Date(), program.preferences.timeZone);
  const todayWeekday = weekdayOf(today);
  const day = program.schedule[selected ?? todayWeekday];
  const isToday = day.weekday === todayWeekday;
  return (
    <>
      <PageHeading
        eyebrow="Made for your week"
        title="Training plan"
        action={<TextLink href="/onboarding">Edit plan</TextLink>}
      />
      <div className="mb-5 flex flex-wrap gap-2">
        <span className={chip}>{goalLabels[program.preferences.goal]}</span>
        <span className={chip}>{program.preferences.trainingDays.length} days / week</span>
        <span className={chip}>{program.preferences.duration} min sessions</span>
      </div>
      <div className="mb-5 grid grid-cols-7 gap-1.5" role="group" aria-label="Choose a day">
        {[1, 2, 3, 4, 5, 6, 0].map((d) => {
          const on = day.weekday === d;
          const train = program.schedule[d].kind === "training";
          return (
            <button
              key={d}
              aria-label={`${weekdayNames[d]}${d === todayWeekday ? ", today" : ""}: ${train ? "training" : "rest"}`}
              aria-pressed={on}
              onClick={() => setSelected(d)}
              className={
                "pressable flex min-h-[72px] min-w-0 flex-col items-center justify-center gap-1.5 rounded-2xl border text-xs font-bold " +
                (on ? "border-primary bg-primary text-background" : train ? "border-border bg-surface" : "border-transparent bg-surface-elevated text-primary-muted")
              }
            >
              <span>{weekdayNames[d].slice(0, 3)}</span>
              {train ? <Dumbbell size={15} aria-hidden="true" className={on ? "" : "text-accent"} /> : <span className="text-[11px] font-semibold opacity-80">Rest</span>}
              {d === todayWeekday && <span className={"h-1 w-1 rounded-full " + (on ? "bg-background" : "bg-primary")} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
        <Panel>
          <p className="eyebrow">{weekdayNames[day.weekday]}{isToday ? " · Today" : ""}</p>
          <h2 className="mt-1.5 font-display text-4xl font-bold leading-none">{day.title}</h2>
          {day.kind === "training" ? (
            <>
              <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-primary-muted">
                <span className="flex items-center gap-1.5"><Clock3 size={15} aria-hidden="true" />About {day.minutes} min</span>
                <span className="flex items-center gap-1.5"><Dumbbell size={15} aria-hidden="true" />{day.exercises.length} exercises</span>
              </p>
              <p className="mt-4 rounded-xl bg-surface-elevated p-3 text-sm text-primary-muted">
                Warm up for 5 minutes. Use a light practice set before unfamiliar loaded movements.
              </p>
              <div className="my-4">
                {day.exercises.map((p, i) => (
                  <ExerciseRow key={p.exerciseId} prescription={p} index={i} />
                ))}
              </div>
              <StartSession day={day} allowReplace />
              <p className="mt-3 text-center text-xs text-primary-muted">
                {isToday ? "This session is recorded for today." : `Starting now records this session for today (${today}), not ${weekdayNames[day.weekday]}.`}
              </p>
            </>
          ) : (
            <p className="mt-4 text-sm leading-relaxed text-primary-muted">
              No lifting session is scheduled. Rest, or choose comfortable light activity like a walk or stretching.
            </p>
          )}
        </Panel>
        <Panel>
          <h2 className="text-lg font-bold">Why this plan?</h2>
          <ul className="mt-4 space-y-3 text-sm leading-relaxed text-primary-muted">
            {program.rationale.map((note) => (
              <li key={note} className="flex gap-2.5"><span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />{note}</li>
            ))}
          </ul>
          <a
            className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-xs font-semibold text-primary-muted underline underline-offset-4"
            href="https://acsm.org/resistance-training-guidelines-update-2026/"
            target="_blank"
            rel="noreferrer"
          >
            Training principles · ACSM 2026 <ExternalLink size={12} aria-hidden="true" />
          </a>
        </Panel>
      </div>
    </>
  );
}
