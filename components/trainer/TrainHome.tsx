"use client";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Clock3, Dumbbell, Play, Utensils, CalendarDays } from "lucide-react";
import { useAuth } from "@/lib/context/AuthContext";
import { useProgram } from "@/components/consumer/ProgramProvider";
import { useWorkoutState } from "@/components/workout/WorkoutProvider";
import { StartSession } from "@/components/consumer/StartSession";
import { calendarDay } from "@/lib/program/calendar";
import { dateInZone, goalLabels, shiftDate, weekdayNames, weekdayOf } from "@/lib/program/types";
import { coachProgress } from "@/lib/trainer/engine";
import { BodyPartGrid } from "./BodyPartGrid";

export function TrainHome() {
  const { program, programs, overrides } = useProgram();
  const state = useWorkoutState();
  const { user } = useAuth();
  if (!program) return null;
  const today = dateInZone(new Date(), program.preferences.timeZone);
  const day = program.schedule[weekdayOf(today)];
  const byId = new Map(state.history.map((r) => [r.session.id, r.session]));
  if (state.draft) byId.set(state.draft.session.id, state.draft.session);
  const sessions = [...byId.values()];
  const monday = shiftDate(today, -((weekdayOf(today) + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => shiftDate(monday, i));
  const status = (date: string) => calendarDay(date, today, programs, sessions, overrides, program.preferences.timeZone).state;
  const count = week.filter((date) => ["completed", "partial"].includes(status(date))).length;
  const active = state.draft?.session.status === "active" ? state.draft.session : null;
  const name = typeof user?.user_metadata?.full_name === "string" ? user.user_metadata.full_name.trim().split(" ")[0] : "there";
  return <>
    <header className="mb-6 flex items-start justify-between gap-4">
      <div><p className="eyebrow mb-2">{new Date(today + "T12:00:00Z").toLocaleDateString("en", { weekday: "long", month: "short", day: "numeric", timeZone: "UTC" })}</p>
        <h1 className="text-[30px] font-bold leading-tight tracking-tight sm:text-4xl">Your daily training.</h1>
        <p className="mt-2 text-sm text-primary-muted">Good to see you, {name}.</p>
      </div>
      <Link href="/dashboard/profile" aria-label="Your profile" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-sm font-bold">{name.slice(0, 1).toUpperCase()}</Link>
    </header>
    <div className="grid items-start gap-5 lg:grid-cols-[1.25fr_1fr]">
      <section className="overflow-hidden rounded-[24px] bg-[#111113] text-white">
        <div className="relative isolate min-h-52 px-6 pb-5 pt-6 sm:px-7">
          <Image src="/trainer/coach-hero.png" fill priority sizes="(min-width:1024px) 600px, 100vw" alt="" className="-z-10 object-cover object-[right_20%] opacity-[.35] grayscale" />
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#ff8a98]">{active ? "Pick up where you left off" : day.kind === "training" ? "Your next session" : "Recovery is training, too"}</p>
          <h2 className="mt-4 max-w-[82%] text-3xl font-bold leading-tight tracking-tight">{active?.title || day.title}</h2>
          <p className="mt-2 text-xs text-white/70">{goalLabels[program.preferences.goal]} · {program.preferences.experience}</p>
          <div className="mt-5 flex flex-wrap gap-4 text-xs text-white/85">
            {active ? <span>{coachProgress(active).done} / {coachProgress(active).total} sets recorded</span> : <><span className="flex items-center gap-1.5"><Clock3 size={15} />{day.kind === "training" ? day.minutes + " min" : "At your pace"}</span><span className="flex items-center gap-1.5"><Dumbbell size={15} />{day.exercises.length} exercises</span></>}
          </div>
        </div>
        <div className="border-t border-white/10 p-5 sm:px-7">
          {!state.ready ? <div role="status" className="flex min-h-12 items-center justify-center text-sm text-white/75">Restoring your sessions…</div> : active ?
            <Link href="/dashboard/workout" className="brand-button flex min-h-14 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold"><Play size={18} /> Continue workout <ArrowRight size={18} className="ml-auto" /></Link> : day.kind === "training" ? <StartSession day={day} /> :
              <Link href="/dashboard/plan" className="brand-button flex min-h-14 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-bold">See your training week <ArrowRight size={18} /></Link>}
          <p className="mt-3 text-center text-[11px] text-white/60">{active ? "Your recorded sets are saved." : day.kind === "training" ? "Warm-up, guided sets and a gentle finish." : "Take it easy. Your next session is in your plan."}</p>
        </div>
      </section>
      <div className="space-y-4">
        <section className="app-panel p-5">
          <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-bold">This week</h2><Link className="flex min-h-9 items-center gap-2 text-xs text-primary-muted" href="/dashboard/calendar">{state.ready && !state.error ? count + " / " + program.preferences.trainingDays.length + " days" : state.error ? "History unavailable" : "Loading…"}<ArrowRight size={14} /></Link></div>
          <div className="mt-3 grid grid-cols-7 gap-1">{week.map((date) => {
            const s = state.ready ? status(date) : "planned";
            return <Link key={date} aria-label={weekdayNames[weekdayOf(date)] + ", " + date + (date === today ? ", today, " : ", ") + s} aria-current={date === today ? "date" : undefined} href={"/dashboard/calendar?date=" + date} className="flex min-h-16 flex-col items-center gap-2">
              <span className="text-[10px] text-primary-muted">{weekdayNames[weekdayOf(date)].slice(0, 1)}</span><span className={"flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold " + (s === "completed" ? "bg-[#d91f35] text-white" : s === "partial" ? "bg-accent-muted text-accent" : date === today ? "border-2 border-accent text-accent" : "bg-surface-elevated text-primary-muted")}>{s === "completed" ? <Check size={16} /> : Number(date.slice(-2))}</span>
            </Link>;
          })}</div>
        </section>
        <div className="app-panel divide-y divide-border px-5">
          <QuickLink href="/dashboard/plan" icon={<CalendarDays size={20} />} title="Your training plan" detail={program.preferences.trainingDays.length + " days a week · " + program.preferences.duration + " min sessions"} />
          <QuickLink href="/dashboard/nutrition" icon={<Utensils size={20} />} title="Fuel your progress" detail="Your meals, portions and food preferences" />
        </div>
      </div>
    </div>
    <section className="mt-8"><div className="mb-4 flex items-center justify-between gap-3"><div><p className="eyebrow mb-1">Find your focus</p><h2 className="text-xl font-bold tracking-tight">Train by body part</h2></div><Link href="/dashboard/explore" className="flex min-h-11 items-center gap-1 text-xs font-bold text-accent">Explore all <ArrowRight size={15} /></Link></div><BodyPartGrid compact /></section>
  </>;
}
function QuickLink({ href, icon, title, detail }: { href: string; icon: React.ReactNode; title: string; detail: string }) {
  return <Link href={href} className="flex min-h-24 items-center gap-4 py-4"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-muted text-accent">{icon}</span><span className="min-w-0 flex-1"><span className="block text-sm font-bold">{title}</span><span className="mt-1 block text-xs leading-relaxed text-primary-muted">{detail}</span></span><ArrowRight size={16} className="shrink-0 text-primary-muted" /></Link>;
}
