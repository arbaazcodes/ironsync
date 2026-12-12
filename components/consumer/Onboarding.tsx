"use client";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Dumbbell,
  ShieldCheck,
  Target, Flame, Heart, Leaf, CalendarDays, Ruler, Settings2,
} from "lucide-react";
import { BrandMark } from "@/components/ui/BrandMark";
import { useAuth } from "@/lib/context/AuthContext";
import { safeRedirectPath } from "@/lib/auth/redirect";
import { SessionRecovery } from "@/components/auth/SessionRecovery";
import { useProgram } from "./ProgramProvider";
import {
  allergyLabels,
  dietLabels,
  equipmentLabels,
  focusLabels,
  goalLabels,
  preferencesSchema,
  weekdayNames,
  type Preferences,
} from "@/lib/program/types";
import { field, primary, secondary } from "./ui";

type Form = Omit<Preferences, "age" | "heightCm" | "weightKg"> & {
  age: string;
  heightCm: string;
  weightKg: string;
};
const defaults: Form = {
  goal: "muscle_gain",
  focus: "full_body",
  age: "",
  heightCm: "",
  weightKg: "",
  sex: "skip",
  experience: "beginner",
  equipment: ["dumbbells", "bench", "barbell", "cable", "leg_press", "machine"],
  trainingDays: [1, 3, 5],
  duration: 45,
  activity: "seated",
  diet: "vegetarian",
  meals: 3,
  allergies: [],
  needsProfessionalGuidance: false,
  timeZone: "Asia/Kolkata",
};
const STEPS = [
  [
    "Let's make it personal.",
    "Choose the option used for your calorie estimate. You can skip this.",
  ],
  [
    "Where do you want to focus?",
    "We'll keep your plan balanced, with extra attention here.",
  ],
  ["What's your main goal?", "Choose the goal that matters most right now."],
  [
    "Where are you starting?",
    "Your experience helps us choose a manageable starting routine.",
  ],
  [
    "Anything we should know?",
    "Choose professional guidance if pain, injury, pregnancy or a medical restriction affects your training.",
  ],
  [
    "How active is your day?",
    "Think about your usual day outside your workouts.",
  ],
  [
    "Where will you train?",
    "Choose a starting setup. You can adjust every piece of equipment.",
  ],
  [
    "Make it a routine.",
    "Choose 2–5 days you can repeat. Start with room to recover.",
  ],
  [
    "A little about you.",
    "These measurements help estimate your starting food portions.",
  ],
  [
    "What fits your plate?",
    "Choose your food preference and tell us about any exclusions.",
  ],
  [
    "Your starting plan.",
    "Check your choices. Everything can be changed later.",
  ],
] as const;
const draftSchema = z.object({
  form: preferencesSchema
    .omit({ age: true, heightCm: true, weightKg: true, trainingDays: true })
    .extend({
      age: z.string().max(10),
      heightCm: z.string().max(10),
      weightKg: z.string().max(10),
      trainingDays: z.array(z.number().int().min(0).max(6)).max(7),
    }),
  step: z
    .number()
    .int()
    .min(0)
    .max(STEPS.length - 1),
  savedAt: z.number(),
  base: z.string().nullable(),
});
// Start with the user's goal; leave optional estimate inputs until the plan has context.
const STEP_ORDER = [2, 1, 6, 3, 7, 8, 0, 5, 9, 4, 10];
const STEP_LABELS = ["Estimate", "Focus", "Goal", "Experience", "Health", "Activity", "Equipment", "Schedule", "Body details", "Food", "Review"];
export function ConsumerOnboarding() {
  const { user, isLoading, activePlan, initializationError } = useAuth();
  const { program, loading, error: loadError, refresh, save } = useProgram();
  const router = useRouter();
  const submitted = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const [data, setData] = useState<Form>(defaults);
  const [initialized, setInitialized] = useState(false);
  const [step, setStep] = useState(STEP_ORDER[0]);
  const stepIndex = STEP_ORDER.indexOf(step);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showSteps, setShowSteps] = useState(false);
  const draftKey = `ironsync:preferences:v2:${user?.id}`;
  useEffect(() => {
    if (!isLoading && !user)
      router.replace(
        `/auth?mode=signin&next=${encodeURIComponent("/onboarding" + window.location.search)}`,
      );
  }, [isLoading, user, router]);
  useEffect(() => {
    if (loading || initialized || !user) return;
    const p = program?.preferences;
    let form: Form = p
      ? {
          ...p,
          focus: p.focus || "full_body",
          age: String(p.age),
          heightCm: String(p.heightCm),
          weightKg: String(p.weightKg),
        }
      : {
          ...defaults,
          timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          weightKg: activePlan?.weightKg ? String(activePlan.weightKg) : "",
          heightCm: activePlan?.heightCm ? String(activePlan.heightCm) : "",
        };
    try {
      const draft = draftSchema.safeParse(
        JSON.parse(sessionStorage.getItem(draftKey) || "null"),
      );
      if (
        draft.success &&
        draft.data.base === (program?.createdAt || null) &&
        Date.now() - draft.data.savedAt < 86400000
      ) {
        form = draft.data.form;
        setStep(draft.data.step);
      }
    } catch {
      /* Draft storage is optional. */
    }
    setData(form);
    setInitialized(true);
  }, [loading, initialized, user, program, activePlan, draftKey]);
  useEffect(() => {
    if (!initialized || !user || submitted.current) return;
    try {
      sessionStorage.setItem(
        draftKey,
        JSON.stringify({
          form: data,
          step,
          savedAt: Date.now(),
          base: program?.createdAt || null,
        }),
      );
    } catch {
      /* The form remains usable. */
    }
  }, [data, step, initialized, user, program?.createdAt, draftKey]);
  const update = <K extends keyof Form>(key: K, value: Form[K]) =>
    setData((p) => ({ ...p, [key]: value }));
  function toggle<K extends "equipment" | "trainingDays" | "allergies">(
    key: K,
    value: Form[K][number],
  ) {
    setData((p) => ({
      ...p,
      [key]: (p[key] as (string | number)[]).includes(value)
        ? p[key].filter((item) => item !== value)
        : [...p[key], value],
    }));
  }
  function move(index: number) {
    if (busy) return;
    setStep(index);
    setShowSteps(false);
    setError("");
    window.scrollTo({ top: 0, behavior: "instant" });
    requestAnimationFrame(() => heading.current?.focus());
  }
  async function next() {
    if (busy) return;
    setError("");
    if (
      step === 7 &&
      (data.trainingDays.length < 2 || data.trainingDays.length > 5)
    ) {
      setError("Choose 2 to 5 training days.");
      return;
    }
    if (
      step === 8 &&
      !(
        Number.isInteger(Number(data.age)) &&
        Number(data.age) >= 18 &&
        Number(data.age) <= 75 &&
        Number(data.heightCm) >= 120 &&
        Number(data.heightCm) <= 230 &&
        Number(data.weightKg) >= 40 &&
        Number(data.weightKg) <= 220
      )
    ) {
      setError(
        "Enter age 18–75, height 120–230 cm and weight 40–220 kg. The automatic planner supports this adult range.",
      );
      return;
    }
    if (stepIndex < STEP_ORDER.length - 1) {
      move(STEP_ORDER[stepIndex + 1]);
      return;
    }
    const parsed = preferencesSchema.safeParse({
      ...data,
      age: Number(data.age),
      heightCm: Number(data.heightCm),
      weightKg: Number(data.weightKg),
    });
    if (!parsed.success) {
      const field = parsed.error.issues[0].path[0];
      const target = ["age", "heightCm", "weightKg"].includes(String(field)) ? 8 : field === "trainingDays" ? 7 : 10;
      if (target !== 10) move(target);
      setError(target === 8 ? "Add your age, height and weight to finish your plan. We won’t guess these details." : parsed.error.issues[0].message);
      return;
    }
    setBusy(true);
    try {
      submitted.current = true;
      await save(parsed.data);
      try {
        sessionStorage.removeItem(draftKey);
      } catch {}
      const destination = safeRedirectPath(
        new URLSearchParams(window.location.search).get("next"),
        "/dashboard/ready",
      );
      router.replace(
        destination.startsWith("/dashboard/")
          ? destination
          : "/dashboard/ready",
      );
    } catch (e) {
      submitted.current = false;
      setError(
        e instanceof Error
          ? e.message
          : "Could not save. Your choices are still here.",
      );
    } finally {
      setBusy(false);
    }
  }
  if (initializationError)
    return <SessionRecovery message={initializationError} />;
  if (isLoading || !user || loading || !initialized)
    return (
      <div className="trainer-theme flex min-h-dvh items-center justify-center bg-background p-8 text-primary" role="status">
        <p className="flex items-center gap-3 text-sm font-semibold text-primary-muted"><span className="h-5 w-5 animate-spin rounded-full border-2 border-border border-t-brand" aria-hidden="true" />Getting your preferences ready…</p>
      </div>
    );
  if (loadError)
    return (
      <div className="trainer-theme min-h-dvh p-8">
        <h1 className="text-2xl font-bold">Let’s reconnect.</h1>
        <p className="my-4" role="alert">
          {loadError}
        </p>
        <button className={secondary} onClick={() => void refresh()}>
          Try again
        </button>
      </div>
    );
  return (
    <div className="trainer-theme min-h-dvh bg-background text-primary">
      <header className="mx-auto flex max-w-xl items-center justify-between px-5 py-5">
        <Link
          href={program ? "/dashboard" : "/"}
          className="flex min-h-11 items-center"
          aria-label="IronSync home"
        >
          <BrandMark />
        </Link>
        <button type="button" disabled={busy} onClick={() => setShowSteps(v => !v)} aria-expanded={showSteps} aria-controls="setup-steps" className="flex min-h-11 items-center gap-2 rounded-xl border border-border bg-surface px-3 text-xs font-bold hover:bg-surface-hover"><Settings2 size={16} aria-hidden="true" /> All steps</button>
      </header>
      <main className="mx-auto max-w-xl px-5 pb-44 pt-1 sm:rounded-[28px] sm:border sm:border-border sm:bg-surface sm:p-8 sm:pb-44 sm:shadow-card">
        {showSteps && <nav id="setup-steps" aria-label="Setup steps" className="mb-5 grid grid-cols-3 gap-2 rounded-2xl border border-border bg-surface p-3">{STEP_ORDER.map((id, index) => <button key={id} type="button" disabled={busy} aria-current={step === id ? "step" : undefined} onClick={() => move(id)} className={`min-h-14 rounded-xl px-2 py-2 text-left text-xs font-semibold ${step === id ? "bg-brand text-on-brand" : "bg-surface-elevated hover:bg-surface-hover"}`}><span className="block text-[11px] opacity-70">{String(index + 1).padStart(2, "0")}</span>{STEP_LABELS[id]}</button>)}</nav>}
        <div className="mb-6 flex items-center gap-4">
          <button
            disabled={stepIndex === 0 || busy}
            onClick={() => move(STEP_ORDER[stepIndex - 1])}
            aria-label="Previous step"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-border bg-surface hover:bg-surface-hover disabled:opacity-25"
          >
            <ArrowLeft size={18} />
          </button>
          <div
            role="progressbar"
            aria-label="Plan setup"
            aria-valuemin={0}
            aria-valuemax={STEPS.length}
            aria-valuenow={stepIndex + 1}
            className="h-2 flex-1 overflow-hidden rounded-full bg-surface-elevated"
          >
            <div
              className="h-full rounded-full bg-brand transition-[width] duration-300"
              style={{ width: `${((stepIndex + 1) / STEPS.length) * 100}%` }}
            />
          </div>
          <span className="text-xs tabular-nums text-primary-muted">
            {stepIndex + 1}/{STEPS.length}
          </span>
        </div>
        <p className="eyebrow mb-2 !text-accent">Step {stepIndex + 1} · {STEP_LABELS[step]}</p>
        <h1
          ref={heading}
          tabIndex={-1}
          className="font-display text-[38px] font-bold leading-[1.05] tracking-tight outline-none sm:text-5xl"
        >
          {STEPS[step][0]}
        </h1>
        <p className="mb-6 mt-3 text-[15px] leading-relaxed text-primary-muted">
          {STEPS[step][1]}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void next();
          }}
        >
          <div key={step} className="onboarding-options space-y-3">
            {step === 0 && (
              <>
                {(
                  [
                    ["male", "Male"],
                    ["female", "Female"],
                    ["skip", "Skip calorie estimation"],
                  ] as const
                ).map(([value, label]) => (
                  <Choice
                    key={value}
                    label={label}
                    description={
                      value === "skip"
                        ? "Get standard food portions without a calorie target"
                        : "Used only in the energy estimate"
                    }
                    selected={data.sex === value}
                    onClick={() => update("sex", value)}
                  />
                ))}
                <p className="pt-3 text-xs leading-relaxed text-primary-muted">
                  Your training choices are based on your goal and ability. This
                  choice does not limit your exercise library.
                </p>
              </>
            )}
            {step === 1 && (
              <div className="grid grid-cols-2 gap-3">
                {Object.entries(focusLabels).map(([value, label]) => (
                  <Choice
                    key={value}
                    compact
                    label={label}
                    selected={(data.focus || "full_body") === value}
                    onClick={() =>
                      update("focus", value as Preferences["focus"])
                    }
                  />
                ))}
              </div>
            )}
            {step === 2 &&
              Object.entries(goalLabels).map(([value, label], i) => (
                <Choice
                  key={value}
                  label={label}
                  description={
                    [
                      "Build a sustainable routine",
                      "Train to build muscle over time",
                      "Practice controlled strength work",
                      "Move regularly and feel more capable",
                    ][i]
                  }
                  selected={data.goal === value}
                  onClick={() => update("goal", value as Preferences["goal"])}
                />
              ))}
            {step === 3 &&
              (["beginner", "intermediate", "advanced"] as const).map(
                (value, i) => (
                  <Choice
                    key={value}
                    label={
                      [
                        "Just getting started",
                        "I train sometimes",
                        "I train consistently",
                      ][i]
                    }
                    description={
                      [
                        "Beginner · simple movements and fewer sets",
                        "Intermediate · familiar with the basics",
                        "Experienced · comfortable managing training loads",
                      ][i]
                    }
                    selected={data.experience === value}
                    onClick={() => update("experience", value)}
                  />
                ),
              )}
            {step === 4 && (
              <>
                <div className="mb-5 flex gap-3 rounded-2xl bg-surface-elevated p-4 text-sm">
                  <ShieldCheck className="shrink-0 text-accent" size={22} />
                  <p>
                    We can save a trainer-approved routine if automatic exercise
                    suggestions aren’t suitable.
                  </p>
                </div>
                <Choice
                  label="No restrictions to declare"
                  selected={!data.needsProfessionalGuidance}
                  onClick={() => update("needsProfessionalGuidance", false)}
                />
                <Choice
                  label="I need professional guidance"
                  description="Keep the logger; pause automatic exercise and diet recommendations"
                  selected={data.needsProfessionalGuidance}
                  onClick={() => update("needsProfessionalGuidance", true)}
                />
              </>
            )}
            {step === 5 &&
              (["seated", "mixed", "active"] as const).map((value, i) => (
                <Choice
                  key={value}
                  label={
                    [
                      "Mostly sitting",
                      "A mix of sitting and moving",
                      "On my feet most of the day",
                    ][i]
                  }
                  description={
                    [
                      "Desk work or study",
                      "Regular walking and everyday activity",
                      "Physically active work or daily routine",
                    ][i]
                  }
                  selected={data.activity === value}
                  onClick={() => update("activity", value)}
                />
              ))}
            {step === 6 && (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ["No equipment", []],
                    ["Dumbbells", ["dumbbells"]],
                    [
                      "Gym",
                      [
                        "dumbbells",
                        "bench",
                        "barbell",
                        "cable",
                        "leg_press",
                        "machine",
                      ],
                    ],
                  ].map(([label, items]) => (
                    <button
                      key={String(label)}
                      type="button"
                      aria-pressed={
                        Array.isArray(items) &&
                        data.equipment.length === items.length &&
                        items.every((item) =>
                          data.equipment.includes(
                            item as Preferences["equipment"][number],
                          ),
                        )
                      }
                      className={
                        secondary +
                        " !px-2 !text-xs " +
                        (Array.isArray(items) &&
                        data.equipment.length === items.length &&
                        items.every((item) =>
                          data.equipment.includes(
                            item as Preferences["equipment"][number],
                          ),
                        )
                          ? "!border-accent !bg-accent-muted !text-accent"
                          : "")
                      }
                      onClick={() =>
                        update("equipment", items as Preferences["equipment"])
                      }
                    >
                      {String(label)}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3 rounded-xl bg-surface-elevated p-4 text-sm">
                  <Dumbbell size={20} />
                  <span>
                    {data.equipment.length
                      ? `${data.equipment.length} equipment types selected`
                      : "Bodyweight workouts only"}
                  </span>
                </div>
                <details className="rounded-2xl border border-border p-4">
                  <summary className="cursor-pointer text-sm font-semibold">
                    Customize equipment
                  </summary>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {Object.entries(equipmentLabels).map(([id, label]) => (
                      <Choice
                        compact
                        key={id}
                        label={label}
                        selected={data.equipment.includes(
                          id as Preferences["equipment"][number],
                        )}
                        onClick={() =>
                          toggle(
                            "equipment",
                            id as Preferences["equipment"][number],
                          )
                        }
                      />
                    ))}
                  </div>
                </details>
                <p className="pt-2 text-xs text-primary-muted">
                  Only select equipment you can use. Barbell means a suitable
                  rack is available.
                </p>
              </>
            )}
            {step === 7 && (
              <>
                <div className="grid grid-cols-7 gap-1.5">
                  {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                    <button
                      key={day}
                      type="button"
                      aria-label={weekdayNames[day]}
                      aria-pressed={data.trainingDays.includes(day)}
                      onClick={() => toggle("trainingDays", day)}
                      className={`min-h-16 rounded-xl border text-xs font-bold ${data.trainingDays.includes(day) ? "border-brand bg-brand text-on-brand" : "border-border bg-surface"}`}
                    >
                      {weekdayNames[day].slice(0, 3)}
                    </button>
                  ))}
                </div>
                <p className="!mb-7 text-xs text-primary-muted">
                  {data.trainingDays.length} days selected. Leave recovery days
                  between full-body sessions when possible.
                </p>
                <p className="text-sm font-bold">Time per workout</p>
                <div className="grid grid-cols-3 gap-2">
                  {([30, 45, 60] as const).map((value) => (
                    <Choice
                      compact
                      key={value}
                      label={`${value} min`}
                      selected={data.duration === value}
                      onClick={() => update("duration", value)}
                    />
                  ))}
                </div>
              </>
            )}
            {step === 8 && (
              <>
                {(
                  [
                    ["age", "Age", "years"],
                    ["heightCm", "Height", "cm"],
                    ["weightKg", "Weight", "kg"],
                  ] as const
                ).map(([key, label, unit]) => (
                  <label
                    key={key}
                    className="block rounded-2xl border border-border bg-surface p-4"
                  >
                    <span className="text-sm font-semibold">{label}</span>
                    <div className="flex items-center gap-4">
                      <input
                        aria-label={label}
                        inputMode={key === "age" ? "numeric" : "decimal"}
                        type="number"
                        step={key === "age" ? 1 : "0.1"}
                        value={data[key]}
                        onChange={(e) => update(key, e.target.value)}
                        className="min-h-14 w-full bg-transparent text-3xl font-bold outline-none"
                        placeholder="—"
                      />
                      <span className="text-sm text-primary-muted">{unit}</span>
                    </div>
                  </label>
                ))}
                <p className="text-xs text-primary-muted">
                  Metric units · calendar: {data.timeZone}
                </p>
              </>
            )}
            {step === 9 && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {Object.entries(dietLabels).map(([value, label]) => (
                    <Choice
                      compact
                      key={value}
                      label={label}
                      selected={data.diet === value}
                      onClick={() =>
                        update("diet", value as Preferences["diet"])
                      }
                    />
                  ))}
                </div>
                <label className="block py-3 text-sm font-semibold">
                  Meals per day
                  <select
                    className={field}
                    value={data.meals}
                    onChange={(e) =>
                      update("meals", Number(e.target.value) as 3 | 4)
                    }
                  >
                    <option value={3}>3 meals</option>
                    <option value={4}>3 meals + snack</option>
                  </select>
                </label>
                <fieldset>
                  <legend className="mb-3 text-sm font-semibold">
                    Allergies & exclusions
                  </legend>
                  <div className="grid grid-cols-2 gap-2">
                    {Object.entries(allergyLabels).map(([value, label]) => (
                      <Choice
                        compact
                        key={value}
                        label={label}
                        selected={data.allergies.includes(
                          value as Preferences["allergies"][number],
                        )}
                        onClick={() =>
                          toggle(
                            "allergies",
                            value as Preferences["allergies"][number],
                          )
                        }
                      />
                    ))}
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-primary-muted">
                    {data.allergies.length
                      ? `${data.allergies.length} exclusions selected.`
                      : "No exclusions selected."}{" "}
                    Check labels and cross-contact warnings. Other or severe
                    allergies need a dietitian-reviewed menu.
                  </p>
                </fieldset>
              </>
            )}
            {step === 10 && (
              <>
                <div className="brand-panel relative overflow-hidden rounded-3xl p-6">
                  <p className="text-xs font-bold uppercase tracking-widest text-[#ff6376]">
                    Your next chapter
                  </p>
                  <p className="mt-3 text-3xl font-extrabold">
                    {goalLabels[data.goal]}.
                  </p>
                  <p className="mt-3 text-sm text-neutral-300">
                    {data.trainingDays.length} days · {data.duration} min ·{" "}
                    {focusLabels[data.focus || "full_body"]}
                  </p>
                </div>
                <div className="divide-y divide-border rounded-2xl border border-border bg-surface px-5">
                  {[
                    ["Focus", focusLabels[data.focus || "full_body"], 1],
                    ["Goal", goalLabels[data.goal], 2],
                    ["Experience", data.experience ? data.experience[0].toUpperCase() + data.experience.slice(1) : data.experience, 3],
                    [
                      "Days",
                      data.trainingDays
                        .map((d) => weekdayNames[d].slice(0, 3))
                        .join(", "),
                      7,
                    ],
                    [
                      "Measurements",
                      `${data.age} years · ${data.heightCm} cm · ${data.weightKg} kg`,
                      8,
                    ],
                    [
                      "Food",
                      `${dietLabels[data.diet]} · ${data.meals} meals`,
                      9,
                    ],
                  ].map(([label, value, index]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => move(Number(index))}
                      aria-label={`Edit ${label}: ${value}`}
                      className="flex min-h-16 w-full items-center justify-between gap-4 py-3 text-left text-sm"
                    >
                      <span className="text-primary-muted">{label}</span>
                      <span className="max-w-[65%] text-right font-semibold">
                        {value}
                        <span className="ml-2 text-xs font-bold text-accent" aria-hidden="true">Edit</span>
                      </span>
                    </button>
                  ))}
                </div>
                <p className="text-xs leading-relaxed text-primary-muted">
                  Your plan uses defined training rules. Energy and portion
                  needs are estimates, not measurements.{" "}
                  {data.needsProfessionalGuidance
                    ? "Automatic recommendations will remain paused."
                    : "Start light and get help with unfamiliar movements."}
                </p>
              </>
            )}
          </div>
          <div className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/95 pb-[max(env(safe-area-inset-bottom),1rem)] pt-4 backdrop-blur-md">
            <div className="mx-auto max-w-xl px-5">
              {error && (
                <p
                  role="alert"
                  className="mb-3 rounded-xl bg-danger-muted p-3 text-sm font-semibold text-danger"
                >
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={busy}
                className={primary + " w-full"}
              >
                {busy
                  ? "Saving your plan…"
                  : step === STEPS.length - 1
                    ? "Build my plan"
                    : "Continue"}
                <ArrowRight size={18} />
              </button>
              {step !== 8 && step !== 4 && step !== 9 && step !== 10 && <button type="button" disabled={busy} onClick={() => { if (step === 0) update("sex", "skip"); if (step === 7 && (data.trainingDays.length < 2 || data.trainingDays.length > 5)) update("trainingDays", defaults.trainingDays); move(STEP_ORDER[stepIndex + 1]); }} className="mt-1 min-h-11 w-full text-sm font-semibold text-primary-muted hover:text-primary">{step === 0 ? "Skip calorie estimate" : "Skip · keep current choice"}</button>}
              <p className="mt-2 text-center text-[11px] text-primary-muted">
                {step === STEPS.length - 1
                  ? "Your previous workout history stays saved."
                  : "Your choices stay saved while you complete setup."}
              </p>
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
function Choice({
  label,
  description,
  selected,
  onClick,
  compact = false,
}: {
  label: string;
  description?: string;
  selected: boolean;
  onClick: () => void;
  compact?: boolean;
}) {
  const Icon = /weight/i.test(label) ? Flame : /muscle|strong|barbell|dumbbell/i.test(label) ? Dumbbell : /active|restrictions|guidance/i.test(label) ? Heart : /veget|vegan|egg/i.test(label) ? Leaf : /cm|kg|body/i.test(label) ? Ruler : /min|day/i.test(label) ? CalendarDays : Target;
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`flex w-full items-center justify-between gap-3 rounded-2xl border text-left transition-colors ${compact ? "min-h-14 px-3 py-3" : "min-h-20 p-5"} ${selected ? "border-brand bg-accent-muted text-primary ring-1 ring-brand" : "border-border bg-surface hover:border-border-hover"}`}
    >
      <span className="flex items-center gap-3">
        <span className={`flex shrink-0 items-center justify-center rounded-xl ${compact ? "h-8 w-8" : "h-11 w-11"} ${selected ? "bg-brand text-on-brand" : "bg-surface-elevated text-primary-muted"}`}><Icon size={compact ? 16 : 21} aria-hidden="true" /></span>
        <span>
        <span className={`block font-bold ${compact ? "text-xs" : "text-sm"}`}>
          {label}
        </span>
        {description && (
          <span className="mt-1.5 block text-xs leading-relaxed text-primary-muted">
            {description}
          </span>
        )}
        </span>
      </span>
      <span
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${selected ? "border-brand bg-brand text-on-brand" : "border-border"}`}
      >
        {selected && <Check size={12} strokeWidth={3} aria-hidden="true" />}
      </span>
    </button>
  );
}
