"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, Check, Clock3, Dumbbell, Play, Utensils, Moon } from "lucide-react";
import { useAuth } from "@/lib/context/AuthContext";
import { useProgram } from "@/components/consumer/ProgramProvider";
import { useWorkoutState } from "@/components/workout/WorkoutProvider";
import { StartSession } from "@/components/consumer/StartSession";
import { ListLink, SectionHeader, Stat } from "@/components/consumer/ui";
import { calendarDay } from "@/lib/program/calendar";
import { dateInZone, goalLabels, shiftDate, weekdayNames, weekdayOf } from "@/lib/program/types";
import { coachProgress } from "@/lib/trainer/engine";
import { BodyPartGrid } from "./BodyPartGrid";

export function TrainHome() {
  const { program, programs, overrides } = useProgram();
  const state = useWorkoutState();
  const { user } = useAuth();
  if (!program) return null;
  const zone = program.preferences.timeZone;
  const today = dateInZone(new Date(), zone);
  const day = program.schedule[weekdayOf(today)];
  const byId = new Map(state.history.map((r) => [r.session.id, r.session]));
  if (state.draft) byId.set(state.draft.session.id, state.draft.session);
  const sessions = [...byId.values()];
  const monday = shiftDate(today, -((weekdayOf(today) + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => shiftDate(monday, i));
  const status = (date: string) => calendarDay(date, today, programs, sessions, overrides, zone).state;
  const trainedThisWeek = week.filter((date) => ["completed", "partial"].includes(status(date))).length;
  const target = program.preferences.trainingDays.length;
  const completedSessions = sessions.filter((s) => s.status === "completed");
  const weekSets = completedSessions
    .filter((s) => {
      const date = s.scheduledFor || dateInZone(new Date(s.startedAt), zone);
      return date >= week[0] && date <= week[6];
    })
    .reduce((sum, s) => sum + s.exercises.reduce((n, e) => n + e.sets.filter((set) => set.completed).length, 0), 0);
  const active = state.draft?.session.status === "active" ? state.draft.session : null;
  const progress = active ? coachProgress(active) : null;
  const fullName = typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim() : "";
  const name = fullName.split(" ")[0] || "there";
  const training = day.kind === "training";
  const nextTraining = training
    ? null
    : Array.from({ length: 7 }, (_, i) => shiftDate(today, i + 1)).find((date) => program.schedule[weekdayOf(date)].kind === "training");
  const ready = state.ready && !state.error;
  const pct = target ? Math.min(100, Math.round((trainedThisWeek / target) * 100)) : 0;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return <>
    <header className="mb-5 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="eyebrow mb-1">{new Date(today + "T12:00:00Z").toLocaleDateString("en", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" })}</p>
        <h1 className="font-display text-[34px] font-bold leading-[1.05] tracking-tight sm:text-5xl">{greeting}, {name}</h1>
      </div>
      <Link href="/dashboard/profile" aria-label="Your profile" className="pressable flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary font-display text-xl font-bold text-background">{name.slice(0, 1).toUpperCase()}</Link>
    </header>

    <div className="grid items-start gap-4 lg:grid-cols-[1.3fr_1fr] lg:gap-5">
      <section aria-labelledby="today-title" className="rise-in relative isolate overflow-hidden rounded-[28px] bg-ink text-on-ink">
        <Image src="/trainer/coach-hero.png" fill priority sizes="(min-width:1024px) 600px, 100vw" alt="" className="-z-20 object-cover object-[right_15%] opacity-40 grayscale" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[var(--ink)] via-[var(--ink)]/85 to-transparent" />
        <div className="px-5 pb-5 pt-5 sm:px-7 sm:pt-7">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-on-ink">
            <span className={"h-2 w-2 rounded-full " + (active ? "bg-brand animate-pulse" : training ? "bg-brand" : "bg-ink-muted")} aria-hidden="true" />
            {active ? "In progress" : training ? "Today’s session" : "Rest day"}
          </p>
          <h2 id="today-title" className="mt-4 max-w-[85%] font-display text-[40px] font-bold leading-[0.92] tracking-tight sm:text-5xl">{active?.title || day.title}</h2>
          <p className="mt-2 text-sm text-ink-muted">{goalLabels[program.preferences.goal]} · <span className="capitalize">{program.preferences.experience}</span></p>
          <div className="mt-5 flex flex-wrap gap-2 text-xs font-semibold">
            {active && progress ? <span className="rounded-full bg-white/10 px-3 py-1.5 tabular">{progress.done} / {progress.total} sets done</span>
              : training ? <>
                <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5"><Clock3 size={14} aria-hidden="true" />{day.minutes} min</span>
                <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5"><Dumbbell size={14} aria-hidden="true" />{day.exercises.length} exercises</span>
              </> : nextTraining && <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5"><Moon size={14} aria-hidden="true" />Next: {weekdayNames[weekdayOf(nextTraining)]} · {program.schedule[weekdayOf(nextTraining)].title}</span>}
          </div>
          {active && progress && <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-white/15" role="progressbar" aria-label="Workout progress" aria-valuemin={0} aria-valuemax={progress.total} aria-valuenow={progress.done}><div className="h-full rounded-full bg-brand" style={{ width: `${progress.total ? (progress.done / progress.total) * 100 : 0}%` }} /></div>}
        </div>
        <div className="px-5 pb-5 sm:px-7 sm:pb-7">
          {!state.ready ? <div role="status" className="flex min-h-12 items-center justify-center rounded-2xl bg-white/5 text-sm text-ink-muted">Restoring your sessions…</div>
            : active && training && progress && progress.done === 0 ? <StartSession day={day} allowReplace />
            : active ? <Link href="/dashboard/workout" className="pressable brand-button flex min-h-14 items-center justify-center gap-2 rounded-2xl px-5 text-[15px] font-bold"><Play size={18} aria-hidden="true" /> Continue workout <ArrowRight size={18} className="ml-auto" aria-hidden="true" /></Link>
              : training ? <StartSession day={day} />
                : <Link href="/dashboard/plan" className="pressable flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-white/10 px-5 text-[15px] font-bold text-on-ink hover:bg-white/15">See your training week <ArrowRight size={18} aria-hidden="true" /></Link>}
          <p className="mt-3 text-center text-xs text-ink-muted">{active?.scheduledFor && active.scheduledFor < today ? `Started ${new Date(active.scheduledFor + "T12:00:00Z").toLocaleDateString("en", { weekday: "long", timeZone: "UTC" })}. Finish it, or start today’s plan if nothing is logged yet.` : active ? "Every set you record is saved." : training ? "Warm-up, guided sets and a gentle finish." : "A walk or light stretching is a good option today."}</p>
        </div>
      </section>

      <div className="space-y-4">
        <section aria-labelledby="week-title" className="app-panel p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="week-title" className="text-base font-bold">This week</h2>
              <p className="mt-0.5 text-xs text-primary-muted">{ready ? (trainedThisWeek >= target ? `Weekly goal reached · ${trainedThisWeek} of ${target} sessions` : trainedThisWeek === 0 ? `Your goal: ${target} sessions this week` : `${target - trainedThisWeek} more to hit your weekly goal`) : state.error ? "History unavailable" : "Loading…"}</p>
            </div>
            <Link className="pressable -mr-2 flex min-h-11 items-center gap-1 rounded-xl px-2 text-xs font-bold text-accent" href="/dashboard/calendar">Calendar <ArrowRight size={14} aria-hidden="true" /></Link>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-elevated" role="progressbar" aria-label="Weekly sessions" aria-valuemin={0} aria-valuemax={target} aria-valuenow={ready ? trainedThisWeek : 0}>
            <div className="h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${ready ? pct : 0}%` }} />
          </div>
          <ol className="mt-4 grid grid-cols-7 gap-1">{week.map((date) => {
            const s = state.ready ? status(date) : "planned";
            const isToday = date === today;
            const planned = program.schedule[weekdayOf(date)].kind === "training";
            return <li key={date}><Link aria-label={`${weekdayNames[weekdayOf(date)]} ${Number(date.slice(-2))}${isToday ? ", today" : ""}: ${s === "completed" ? "completed" : s === "partial" ? "partly done" : s === "skipped" ? "skipped" : planned ? "training day" : "rest day"}`} aria-current={isToday ? "date" : undefined} href={"/dashboard/calendar?date=" + date} className="flex min-h-[64px] flex-col items-center gap-1.5 rounded-xl py-1">
              <span className={"text-[11px] font-semibold " + (isToday ? "text-primary" : "text-primary-muted")}>{weekdayNames[weekdayOf(date)].slice(0, 1)}</span>
              <span className={"flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold tabular " + (s === "completed" ? "bg-brand text-on-brand" : s === "partial" ? "border-2 border-brand text-primary" : isToday ? "bg-primary text-background" : planned ? "bg-accent-muted text-accent" : "bg-surface-elevated text-primary-muted")}>{s === "completed" ? <Check size={16} strokeWidth={3} aria-hidden="true" /> : Number(date.slice(-2))}</span>
            </Link></li>;
          })}</ol>
          <div className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-4">
            <Stat label="Sessions" value={ready ? trainedThisWeek : "–"} unit={`/ ${target}`} />
            <Stat label="Sets this week" value={ready ? weekSets : "–"} />
            <Stat label="Workouts logged" value={ready ? completedSessions.length : "–"} />
          </div>
        </section>
        <div className="app-panel divide-y divide-border px-5">
          <ListLink href="/dashboard/plan" icon={<CalendarDays size={20} aria-hidden="true" />} title="Your training plan" detail={`${target} days a week · ${program.preferences.duration} min sessions`} />
          <ListLink href="/dashboard/nutrition" icon={<Utensils size={20} aria-hidden="true" />} title="Today’s meals" detail="Portions, recipes and swaps for your plan" />
        </div>
      </div>
    </div>

    <section className="mt-8" aria-labelledby="body-parts-title">
      <SectionHeader id="body-parts-title" eyebrow="Find your focus" title="Train by body part" action={<Link href="/dashboard/explore" className="pressable -mr-2 flex min-h-11 items-center gap-1 rounded-xl px-2 text-xs font-bold text-accent">Explore all <ArrowRight size={15} aria-hidden="true" /></Link>} />
      <BodyPartGrid compact />
    </section>
  </>;
}
