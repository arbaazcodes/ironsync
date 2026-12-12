"use client";
import { useMemo, useState } from "react";
import { ChevronDown, ChevronLeft, ChevronRight, Sun, Sunset, Moon, Zap, Dumbbell, Apple, Pencil, Check, X, ArrowRightLeft, ChefHat, ExternalLink, CalendarDays } from "lucide-react";
import { useProgram } from "./ProgramProvider";
import { dateInZone, dietLabels, type Meal, type Program, type MealEdit } from "@/lib/program/types";
import { foodById } from "@/lib/program/foods";
import { alternatives, equivalentGrams, FOOD_RECIPES, RECIPE_VIDEOS, mealDay, monthMealDates, recipeVideoSearch } from "@/lib/program/meal-planner";
import { PageHeading, Panel, TextLink, primary, secondary } from "./ui";

const mealStyle: Record<string, { key: string; icon: typeof Sun; caption: string }> = {
  Breakfast: { key: "breakfast", icon: Sun, caption: "Start your day" },
  Lunch: { key: "lunch", icon: Sunset, caption: "Midday fuel" },
  Dinner: { key: "dinner", icon: Moon, caption: "Evening balance" },
  "Pre-workout": { key: "pre", icon: Zap, caption: "Before you train" },
  "Post-workout": { key: "post", icon: Dumbbell, caption: "After your session" },
  Snack: { key: "snack", icon: Apple, caption: "A little top-up" },
};
const weekdayShort = ["S", "M", "T", "W", "T", "F", "S"];
function shiftIso(date: string, days: number) { const d = new Date(date + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); }
export function FoodPage() {
  const { program, editMeal, refresh } = useProgram();
  return program ? <MonthlyFood key={program.createdAt} program={program} save={editMeal} refresh={refresh} /> : null;
}
function MonthlyFood({ program, save, refresh }: { program: Program; save: (edit: MealEdit) => Promise<void>; refresh: () => Promise<void> }) {
  const today = dateInZone(new Date(), program.preferences.timeZone);
  const [date, setDate] = useState(today);
  const [showCalendar, setShowCalendar] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [saved, setSaved] = useState<{ date: string; message: string } | null>(null);
  const month = date.slice(0, 7);
  const days = useMemo(() => monthMealDates(month), [month]);
  const day = useMemo(() => mealDay(program, date), [program, date]);
  const label = new Date(`${month}-15T12:00:00Z`).toLocaleDateString("en", { month: "long", year: "numeric", timeZone: "UTC" });
  function changeDate(value: string) { setDate(value); setEditing(null); setSaved(null); }
  function changeMonth(delta: number) { const d = new Date(`${month}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + delta); changeDate(d.toISOString().slice(0, 10)); }
  const weekStart = shiftIso(date, -((new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => shiftIso(weekStart, i));
  const training = (iso: string) => program.schedule[new Date(iso + "T12:00:00Z").getUTCDay()]?.kind === "training";
  const energy = day.totals.protein * 4 + day.totals.carbs * 4 + day.totals.fat * 9 || 1;
  const macros = [["Protein", day.totals.protein, "bg-brand"], ["Carbs", day.totals.carbs, "bg-[#F5B54A]"], ["Fat", day.totals.fat, "bg-[#7DD3FC]"]] as const;
  return <>
    <PageHeading eyebrow={`${dietLabels[program.preferences.diet]} plan`} title="Food" description="Suggested meals and portions for your training. Edit any ingredient to fit what you have." action={<TextLink href="/onboarding">Preferences</TextLink>} />
    {program.nutrition.unavailable ? <Panel><h2 className="text-xl font-bold">Your menu needs a personal review.</h2><p className="mt-3 text-sm text-primary-muted">{program.nutrition.unavailable}</p><TextLink href="/onboarding">Review preferences</TextLink></Panel> : <>
      <section className="mb-5 rounded-2xl border border-border bg-surface p-3 shadow-card" aria-label="Choose a day">
        <div className="flex items-center justify-between gap-2 px-1">
          <button className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-primary-muted hover:bg-surface-hover" aria-label={showCalendar ? "Previous month" : "Previous week"} onClick={() => showCalendar ? changeMonth(-1) : changeDate(shiftIso(date, -7))}><ChevronLeft size={18} /></button>
          <button className="flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl px-3 text-sm font-bold hover:bg-surface-hover" onClick={() => setShowCalendar(v => !v)} aria-expanded={showCalendar} aria-label={`${label}, ${showCalendar ? "hide" : "show"} month view`}><CalendarDays size={17} aria-hidden="true" />{label}<ChevronDown size={16} aria-hidden="true" className={"text-primary-muted transition-transform " + (showCalendar ? "rotate-180" : "")} /></button>
          <button className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-primary-muted hover:bg-surface-hover" aria-label={showCalendar ? "Next month" : "Next week"} onClick={() => showCalendar ? changeMonth(1) : changeDate(shiftIso(date, 7))}><ChevronRight size={18} /></button>
        </div>
        {showCalendar ? <div className="mt-2 grid grid-cols-7 gap-1" role="group" aria-label="Choose meal date">
          {["M", "T", "W", "T", "F", "S", "S"].map((name, i) => <span key={i} aria-hidden="true" className="py-1 text-center text-[11px] font-bold text-primary-muted">{name}</span>)}
          {Array.from({ length: ((days[0]?.weekday || 0) + 6) % 7 }, (_, i) => <span key={`empty-${i}`} />)}
          {days.map(d => <DayButton key={d.date} iso={d.date} selected={d.date === date} today={d.date === today} training={program.schedule[d.weekday]?.kind === "training"} onSelect={changeDate} />)}
        </div> : <div className="mt-2 grid grid-cols-7 gap-1" role="group" aria-label="Choose meal date">
          {week.map(iso => <DayButton key={iso} iso={iso} selected={iso === date} today={iso === today} training={training(iso)} onSelect={changeDate} showWeekday />)}
        </div>}
        <div className="mt-2 flex items-center justify-between px-2 text-xs text-primary-muted"><span className="flex items-center gap-1.5"><span className="inline-block h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" /> Training day</span>{date !== today && <button onClick={() => changeDate(today)} className="min-h-9 rounded-lg px-2 font-bold text-accent">Back to today</button>}</div>
      </section>
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2"><h2 className="text-lg font-bold">{date === today ? "Today’s menu" : new Date(date + "T12:00:00Z").toLocaleDateString("en", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" })}</h2><span className="text-xs text-primary-muted">{day.meals.length} meals · {training(date) ? "training day" : "rest day"}</span></div>
      <section className="mb-5 rounded-[24px] bg-ink p-5 text-on-ink sm:p-6" aria-label="Daily nutrition totals">
        <div className="flex items-end justify-between gap-4">
          <div><p className="text-xs font-semibold text-ink-muted">Energy</p><p className="mt-1 font-display text-5xl font-bold leading-none tabular">{Math.round(day.totals.calories).toLocaleString()}<span className="ml-1.5 font-sans text-sm font-semibold text-ink-muted">kcal</span></p></div>
          <p className="max-w-[45%] text-right text-xs leading-relaxed text-ink-muted">{program.nutrition.targetCalories ? `Estimated target ${program.nutrition.targetCalories.toLocaleString()} kcal` : "Standard portions"}</p>
        </div>
        <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/10" aria-hidden="true">{macros.map(([name, grams, color]) => <span key={name} className={color} style={{ width: `${((name === "Fat" ? 9 : 4) * grams / energy) * 100}%` }} />)}</div>
        <dl className="mt-4 grid grid-cols-3 gap-3">{macros.map(([name, grams, color]) => <div key={name}><dt className="flex items-center gap-1.5 text-xs text-ink-muted"><span className={"h-2 w-2 rounded-full " + color} aria-hidden="true" />{name}</dt><dd className="mt-1 font-display text-2xl font-bold tabular">{Math.round(grams)}<span className="ml-0.5 font-sans text-xs text-ink-muted">g</span></dd></div>)}</dl>
      </section>
      {saved?.date === date && <p role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-success-muted p-3 text-sm font-semibold text-success"><Check size={16} aria-hidden="true" />{saved.message}</p>}
      <div className="grid items-start gap-4 md:grid-cols-2">{day.meals.map((meal, index) => <MealCard key={`${date}-${index}`} meal={meal} program={program} editing={editing === index} onEdit={() => setEditing(editing === index ? null : index)} onSave={async (ingredientIndex, foodId, grams) => { await save({ date, mealIndex: index, ingredientIndex, foodId, grams }); setSaved({ date, message: "Meal updated and saved to your account." }); }} refresh={refresh} />)}</div>
      <p className="mt-4 text-xs leading-relaxed text-primary-muted">On training days, pre- and post-workout portions are moved from breakfast, not added on top. Eat them at times that suit your session.</p>
    </>}
    <details className="mt-6 rounded-2xl border border-border bg-surface p-5"><summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold">Nutrition sources & estimates</summary><div className="mt-4 space-y-3 text-xs leading-relaxed text-primary-muted">{program.nutrition.notes.map(note => <p key={note}>{note}</p>)}<p>Ingredient amounts use the preparation state listed. Alternative portions match approximate energy; protein and other nutrients may differ. Local prices vary.</p><p>Recipes are simple preparation guides. YouTube links open a creator’s preparation video where curated, or clearly labelled search results. Videos may use extra ingredients: follow your card’s quantities and check allergies.</p><a href="https://fdc.nal.usda.gov/" target="_blank" rel="noreferrer" className="inline-block min-h-9 underline">USDA FoodData Central</a></div></details>
  </>;
}
function MealCard({ meal, program, editing, onEdit, onSave, refresh }: { meal: Meal; program: Program; editing: boolean; onEdit: () => void; onSave: (index: number, id: string, grams: number) => Promise<void>; refresh: () => Promise<void> }) {
  const style = mealStyle[meal.name] || mealStyle.Snack, Icon = style.icon;
  const [target, setTarget] = useState<number | null>(null);
  const [replacement, setReplacement] = useState("");
  const [grams, setGrams] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function choose(index: number) { const item = meal.ingredients[index]; setTarget(index); setReplacement(item.foodId); setGrams(String(item.grams)); setError(""); }
  const item = target === null ? null : meal.ingredients[target];
  async function submit() {
    if (target === null || !item || busy) return;
    const amount = Number(grams);
    if (!Number.isFinite(amount) || amount < 1 || amount > 1000) { setError("Choose a portion between 1 and 1,000 grams."); return; }
    setBusy(true); setError("");
    try { await onSave(target, replacement, amount); setTarget(null); }
    catch (e) { setError(e instanceof Error ? e.message : "Could not save this meal."); }
    finally { setBusy(false); }
  }
  return <article className={`meal-${style.key} overflow-hidden rounded-2xl border border-border bg-surface shadow-card`}>
    <header className="flex items-center gap-3 p-4 pb-0"><span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--meal-tint)] text-[var(--meal)]"><Icon size={22} aria-hidden="true" /></span><div className="min-w-0 flex-1"><h3 className="text-base font-bold">{meal.name}</h3><p className="mt-0.5 text-xs text-primary-muted">{style.caption}</p></div><button disabled={busy} onClick={() => { setTarget(null); onEdit(); }} aria-label={`${editing ? "Close edit" : "Edit"} ${meal.name}`} aria-expanded={editing} className={"pressable flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-bold " + (editing ? "bg-primary text-background" : "border border-border hover:bg-surface-hover")}>{editing ? <X size={14} aria-hidden="true" /> : <Pencil size={14} aria-hidden="true" />}{editing ? "Done" : "Edit"}</button></header>
    <div className="p-4"><p className="text-base font-bold leading-snug">{meal.ingredients.filter(i => i.foodId !== "olive-oil").slice(0, 2).map(i => foodById(i.foodId)!.name).join(" + ")}</p><p className="mt-2 text-xs text-primary-muted">{meal.totals.calories} kcal · P {meal.totals.protein}g · C {meal.totals.carbs}g · F {meal.totals.fat}g</p>
      {editing && <p className="mt-4 rounded-xl bg-surface-elevated p-3 text-xs leading-relaxed">Unavailable or outside your budget? Swap an ingredient or adjust its portion. Changes apply to this date.</p>}
      <ul className="mt-3 divide-y divide-border">{meal.ingredients.map((ingredient, i) => { const f = foodById(ingredient.foodId)!; return <li key={i} className="flex items-center justify-between gap-2 py-3"><div className="min-w-0"><p className="text-sm font-semibold">{f.name}</p><p className="mt-0.5 text-xs text-primary-muted">{f.basis}</p></div><div className="flex shrink-0 items-center gap-2"><span className="rounded-lg bg-surface-elevated px-2 py-1 text-xs font-bold tabular">{ingredient.grams} g</span>{editing && <button disabled={busy} aria-label={`Change ${f.name}`} onClick={() => choose(i)} className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-elevated"><ArrowRightLeft size={16} /></button>}</div></li>; })}</ul>
      {editing && item && <form onSubmit={e => { e.preventDefault(); void submit(); }} className="mt-2 space-y-3 rounded-xl border border-accent/30 bg-surface-elevated p-3">
        <label className="block text-xs font-bold">Alternative<select disabled={busy} aria-label="Alternative ingredient" value={replacement} onChange={e => { setReplacement(e.target.value); setGrams(String(equivalentGrams(item.foodId, item.grams, e.target.value))); }} className="mt-2 min-h-11 w-full rounded-lg border border-border bg-surface p-2 text-sm"><option value={item.foodId}>{foodById(item.foodId)!.name} (current)</option>{alternatives(item.foodId, program.preferences).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
        {!alternatives(item.foodId, program.preferences).length && <p className="text-xs text-primary-muted">No compatible alternative in this food catalog. You can still edit the portion.</p>}
        <label className="block text-xs font-bold">Portion (grams)<input disabled={busy} aria-label="Portion in grams" type="number" min="1" max="1000" step="1" inputMode="numeric" value={grams} onChange={e => setGrams(e.target.value)} className="mt-2 min-h-11 w-full rounded-lg border border-border bg-surface p-2 text-sm" /></label>
        <p className="text-xs text-primary-muted">Weigh as: {foodById(replacement)?.basis}. Nutrients update after saving.</p>
        {error && <div role="alert" className="text-xs font-semibold text-danger">{error}<button type="button" onClick={() => void refresh()} className="ml-2 min-h-9 underline">Reload plan</button></div>}
        <div className="flex gap-2"><button disabled={busy} className={primary + " flex-1 !px-3 !text-xs"}>{busy ? "Saving…" : "Save change"}</button><button disabled={busy} type="button" onClick={() => setTarget(null)} className={secondary + " !px-3 !text-xs"}>Cancel</button></div>
      </form>}
      <details className="mt-3 border-t border-border pt-3"><summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold"><ChefHat size={18} /> How to make it</summary><p className="my-3 text-xs leading-relaxed text-primary-muted">Prepare the ingredients below, then serve together or alongside. Quantities come from your meal card. Videos may include extra oil, toppings or allergens; those are not included in your plan.</p><div className="space-y-5">{meal.ingredients.map((ingredient, i) => { const recipe = FOOD_RECIPES[ingredient.foodId], video = RECIPE_VIDEOS[ingredient.foodId]; return recipe && <section key={i}><h4 className="text-sm font-bold">{recipe.title} <span className="text-xs font-normal text-primary-muted">· {recipe.minutes} min{ingredient.foodId === "chickpeas" ? " with cooked chickpeas" : ""}</span></h4><ol className="mt-2 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-primary-muted">{recipe.steps.map(step => <li key={step}>{step}</li>)}</ol><a className="mt-2 inline-flex min-h-11 items-center gap-2 text-xs font-bold text-accent" href={video?.url || recipeVideoSearch(ingredient.foodId)} target="_blank" rel="noreferrer"><ExternalLink size={13} /> {video ? `Watch technique · ${video.creator}` : "Find recipe on YouTube"}</a></section>; })}</div></details>
      <details className="mt-2"><summary className="min-h-9 cursor-pointer text-xs text-primary-muted">Ingredient data sources</summary>{meal.ingredients.map((i, n) => { const f = foodById(i.foodId)!; return <a key={n} href={`https://fdc.nal.usda.gov/food-details/${f.fdcId}/nutrients`} target="_blank" rel="noreferrer" className="block py-2 text-xs underline">{f.name} · USDA {f.fdcId}</a>; })}</details>
    </div>
  </article>;
}

function DayButton({ iso, selected, today, training, onSelect, showWeekday = false }: { iso: string; selected: boolean; today: boolean; training: boolean; onSelect: (iso: string) => void; showWeekday?: boolean }) {
  const label = new Date(iso + "T12:00:00Z").toLocaleDateString("en", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  return <button aria-label={`${label}${today ? ", today" : ""}${training ? ", training day" : ""}`} aria-pressed={selected} onClick={() => onSelect(iso)}
    className={`pressable relative flex flex-col items-center justify-center gap-1 rounded-xl font-bold tabular ${showWeekday ? "min-h-[60px]" : "min-h-11"} ${selected ? "bg-brand text-on-brand" : today ? "bg-primary text-background" : "hover:bg-surface-hover"}`}>
    {showWeekday && <span className={`text-[11px] font-semibold ${selected || today ? "opacity-80" : "text-primary-muted"}`} aria-hidden="true">{weekdayShort[new Date(iso + "T12:00:00Z").getUTCDay()]}</span>}
    <span className="text-sm">{Number(iso.slice(8))}</span>
    {training && <span aria-hidden="true" className={`absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${selected || today ? "bg-current" : "bg-accent"}`} />}
  </button>;
}
