"use client";
import { z } from "zod";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { useProgram } from "./ProgramProvider";
import { useWorkoutState } from "@/components/workout/WorkoutProvider";
import { calendarDay, type DayState } from "@/lib/program/calendar";
import {
  dateInZone,
  monthRange,
  shiftDate,
  weekdayOf,
} from "@/lib/program/types";
import {
  remoteWorkoutSchema,
  workoutTotals,
  type Workout,
} from "@/lib/workouts/model";
import { PageHeading, Panel, Stat, secondary } from "./ui";
const labels: Record<DayState, string> = {
  completed: "Completed",
  partial: "Partial session",
  skipped: "Skipped",
  not_logged: "Not logged",
  planned: "Planned",
  rest: "Rest day",
  before_plan: "No plan yet",
};
export function CalendarPage() {
  const { program, programs, overrides, markDay } = useProgram();
  const workout = useWorkoutState();
  const params = useSearchParams();
  const today = dateInZone(new Date(), program?.preferences.timeZone || "UTC");
  const requested = params.get("date");
  const initial =
    requested && z.iso.date().safeParse(requested).success ? requested : today;
  const [selected, setSelected] = useState(initial);
  const [month, setMonth] = useState(initial.slice(0, 7));
  const [sessions, setSessions] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadedMonth, setLoadedMonth] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    let current = true;
    const timeout = setTimeout(() => controller.abort("timeout"), 12000);
    setLoading(true);
    setError("");
    const range = monthRange(month);
    const query = new URLSearchParams({
      from: shiftDate(range.first, -1) + "T00:00:00Z",
      to: shiftDate(range.last, 2) + "T00:00:00Z",
    });
    void fetch("/api/workouts?" + query, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (response) => {
        const result = await response.json().catch(() => null);
        if (!current) return;
        if (!response.ok || !result) throw new Error(result?.error || "History unavailable");
        setSessions(
          result.sessions.map(
            (row: unknown) => remoteWorkoutSchema.parse(row).session,
          ),
        );
        setLoadedMonth(month);
      })
      .catch((e) => {
        if (current && (e.name !== "AbortError" || controller.signal.reason === "timeout"))
          setError(
            "Workout history could not be loaded. Retry before interpreting this calendar.",
          );
      })
      .finally(() => {
        clearTimeout(timeout);
        if (current) setLoading(false);
      });
    return () => { current = false; clearTimeout(timeout); controller.abort(); };
  }, [month, retry, workout.history]);
  if (!program) return null;
  const merged = new Map(sessions.map((s) => [s.id, s]));
  if (workout.draft)
    merged.set(workout.draft.session.id, workout.draft.session);
  const all = [...merged.values()];
  const range = monthRange(month);
  const offset = (weekdayOf(range.first) + 6) % 7;
  const days = Number(range.last.slice(-2));
  const dates = Array.from(
    { length: days },
    (_, i) => `${month}-${String(i + 1).padStart(2, "0")}`,
  );
  const get = (date: string) =>
    calendarDay(
      date,
      today,
      programs,
      all,
      overrides,
      program.preferences.timeZone,
    );
  const selectedDay = get(selected);
  function move(delta: number) {
    const d = new Date(month + "-15T12:00:00Z");
    d.setUTCMonth(d.getUTCMonth() + delta);
    const next = d.toISOString().slice(0, 7);
    setMonth(next);
    setSelected(next + "-01");
  }
  async function mark() {
    setSaving(true);
    setError("");
    try {
      await markDay(
        selected,
        selectedDay.state === "skipped" ? "planned" : "skipped",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setSaving(false);
    }
  }
  const ready = loadedMonth === month && !error;
  const count = (state: DayState) => dates.filter((date) => get(date).state === state).length;
  const monthName = new Date(month + "-15T12:00:00Z").toLocaleDateString("en", { month: "long", year: "numeric", timeZone: "UTC" });
  const cell: Record<DayState, string> = {
    completed: "bg-brand text-on-brand",
    partial: "border-2 border-brand text-primary",
    skipped: "bg-surface-elevated text-primary-muted line-through",
    not_logged: "text-primary",
    planned: "bg-accent-muted text-accent",
    rest: "text-primary-muted",
    before_plan: "text-primary-muted/60",
  };
  return (
    <>
      <PageHeading title="Progress" description="Every session you finish shows up here." />
      <section aria-label={`${monthName} summary`} className="mb-5 grid grid-cols-3 gap-3 rounded-[24px] bg-ink p-5 text-on-ink sm:p-6">
        <Stat tone="ink" label="Completed" value={ready ? count("completed") : "–"} />
        <Stat tone="ink" label="Partial" value={ready ? count("partial") : "–"} />
        <Stat tone="ink" label="Not logged" value={ready ? count("not_logged") + count("skipped") : "–"} />
      </section>
      <div className="grid items-start gap-5 lg:grid-cols-[1.25fr_1fr]">
        <Panel>
          <div className="flex items-center justify-between">
            <button className="flex h-11 w-11 items-center justify-center rounded-xl text-primary-muted hover:bg-surface-hover" aria-label="Previous month" onClick={() => move(-1)}>
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <h2 className="font-display text-2xl font-bold">{monthName}</h2>
            <button className="flex h-11 w-11 items-center justify-center rounded-xl text-primary-muted hover:bg-surface-hover" aria-label="Next month" onClick={() => move(1)}>
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
          <p role="status" className="min-h-5 pt-1 text-center text-xs text-primary-muted">{loading && loadedMonth === month ? "Updating saved sessions…" : ""}</p>
          {loading && loadedMonth !== month ? (
            <div className="grid grid-cols-7 gap-1 py-2" role="status" aria-label="Loading your workouts">
              {Array.from({ length: 35 }, (_, i) => <span key={i} className="h-11 animate-pulse rounded-xl bg-surface-elevated" />)}
            </div>
          ) : error ? (
            <div className="py-8 text-center">
              <p role="alert" className="text-sm">{error}</p>
              <button className={secondary + " mt-4"} onClick={() => setRetry((n) => n + 1)}>Retry</button>
            </div>
          ) : (
            <>
              <div className="mt-2 grid grid-cols-7 text-center text-xs font-semibold text-primary-muted" aria-hidden="true">
                {["M", "T", "W", "T", "F", "S", "S"].map((day, i) => <span key={i} className="py-2">{day}</span>)}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: offset }, (_, i) => <span key={"blank" + i} />)}
                {dates.map((date) => {
                  const status = get(date).state;
                  return (
                    <button
                      key={date}
                      aria-label={`${new Date(date + "T12:00:00Z").toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" })}: ${labels[status]}`}
                      aria-pressed={selected === date}
                      onClick={() => setSelected(date)}
                      className={"pressable relative flex min-h-11 items-center justify-center rounded-xl text-sm font-bold tabular " + cell[status] + (selected === date ? " ring-2 ring-primary ring-offset-2 ring-offset-surface" : "") + (date === today ? " underline decoration-2 underline-offset-4" : "")}
                    >
                      {status === "completed" ? <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" /> : Number(date.slice(-2))}
                    </button>
                  );
                })}
              </div>
              <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 text-xs text-primary-muted" aria-label="Legend">
                <li className="flex items-center gap-1.5"><span className="flex h-4 w-4 items-center justify-center rounded bg-brand text-on-brand" aria-hidden="true"><Check size={10} strokeWidth={3} /></span>Completed</li>
                <li className="flex items-center gap-1.5"><span className="h-4 w-4 rounded border-2 border-brand" aria-hidden="true" />Partial</li>
                <li className="flex items-center gap-1.5"><span className="h-4 w-4 rounded bg-accent-muted" aria-hidden="true" />Planned</li>
                <li className="flex items-center gap-1.5"><span className="h-4 w-4 rounded bg-surface-elevated" aria-hidden="true" />Skipped</li>
              </ul>
            </>
          )}
          <p className="mt-5 text-xs leading-relaxed text-primary-muted">
            Time zone: {program.preferences.timeZone.replace(/_/g, " ")}. “Not logged” means a past training day without a finished workout. It isn’t marked skipped automatically.
          </p>
        </Panel>
        <Panel>
          <p className="eyebrow">
            {new Date(selected + "T12:00:00Z").toLocaleDateString("en", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" })}
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold leading-none">
            {(loading && loadedMonth !== month) || error ? "Workout history" : labels[selectedDay.state]}
          </h2>
          {loadedMonth === month && !error && (
            <>
              <p className="mt-2 text-sm text-primary-muted">{selectedDay.day?.title || "No training plan was active on this date."}</p>
              {selectedDay.completed.map((session) => (
                <details key={session.id} className="mt-4 rounded-2xl border border-border p-4" open={selectedDay.completed.length === 1}>
                  <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 text-sm font-bold">
                    <span>{session.title}</span>
                    <span className="shrink-0 rounded-full bg-surface-elevated px-2.5 py-1 text-xs tabular">{workoutTotals(session).sets} sets{session.outcome === "partial" ? " · partial" : ""}</span>
                  </summary>
                  <ul className="mt-3 space-y-3 text-sm">
                    {session.exercises.map((e) => (
                      <li key={e.id}>
                        <p className="font-semibold">{e.name}</p>
                        <p className="mt-0.5 text-primary-muted tabular">
                          {e.sets.filter((s) => s.completed).map((s) => e.measure === "seconds" ? `${s.reps}s hold` : `${s.weight} ${session.unit} × ${s.reps}`).join(" · ") || "No completed sets"}
                        </p>
                      </li>
                    ))}
                  </ul>
                  {workout.draft?.dirty && workout.draft.session.id === session.id && (
                    <p className="mt-3 text-xs text-primary-muted">Saved on this device · cloud sync pending</p>
                  )}
                </details>
              ))}
              {selected <= today && selectedDay.day?.kind === "training" && selectedDay.state !== "completed" && selectedDay.state !== "partial" && (
                <button disabled={saving} className={secondary + " mt-6 w-full"} onClick={() => void mark()}>
                  {saving ? "Saving…" : selectedDay.state === "skipped" ? "Undo skipped day" : "Mark as skipped"}
                </button>
              )}
            </>
          )}
        </Panel>
      </div>
    </>
  );
}
