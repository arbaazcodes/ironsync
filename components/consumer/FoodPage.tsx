"use client";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Sun, Sunset, Moon, Zap, Dumbbell, Apple, Pencil, Check, X, ArrowRightLeft, ChefHat, ExternalLink, CalendarDays } from "lucide-react";
import { useProgram } from "./ProgramProvider";
import { dateInZone, dietLabels, type Meal, type Program, type MealEdit } from "@/lib/program/types";
import { foodById } from "@/lib/program/foods";
import { alternatives, equivalentGrams, FOOD_RECIPES, RECIPE_VIDEOS, mealDay, monthMealDates, recipeVideoSearch } from "@/lib/program/meal-planner";
import { PageHeading, Panel, TextLink, primary, secondary } from "./ui";

const mealStyle: Record<string, { color: string; tint: string; icon: typeof Sun; caption: string }> = {
  Breakfast: { color: "#a15a08", tint: "#fff3d7", icon: Sun, caption: "Start your day" },
  Lunch: { color: "#216a50", tint: "#e5f5e9", icon: Sunset, caption: "Midday fuel" },
  Dinner: { color: "#6750a3", tint: "#f0eafa", icon: Moon, caption: "Evening balance" },
  "Pre-workout": { color: "#ad3c1d", tint: "#fff0e7", icon: Zap, caption: "Before you train" },
  "Post-workout": { color: "#226d99", tint: "#e5f4fc", icon: Dumbbell, caption: "After your session" },
  Snack: { color: "#9b3e65", tint: "#fcebf3", icon: Apple, caption: "A little top-up" },
};
export function FoodPage() {
  const { program, editMeal, refresh } = useProgram();
  return program ? <MonthlyFood key={program.createdAt} program={program} save={editMeal} refresh={refresh} /> : null;
}
function MonthlyFood({ program, save, refresh }: { program: Program; save: (edit: MealEdit) => Promise<void>; refresh: () => Promise<void> }) {
  const today = dateInZone(new Date(), program.preferences.timeZone);
  const [date, setDate] = useState(today);
  const [showCalendar, setShowCalendar] = useState(true);
  const [editing, setEditing] = useState<number | null>(null);
  const [saved, setSaved] = useState<{ date: string; message: string } | null>(null);
  const month = date.slice(0, 7);
  const days = useMemo(() => monthMealDates(month), [month]);
  const day = useMemo(() => mealDay(program, date), [program, date]);
  const label = new Date(`${month}-15T12:00:00Z`).toLocaleDateString("en", { month: "long", year: "numeric", timeZone: "UTC" });
  function changeDate(value: string) { setDate(value); setEditing(null); setSaved(null); }
  function changeMonth(delta: number) { const d = new Date(`${month}-01T12:00:00Z`); d.setUTCMonth(d.getUTCMonth() + delta); changeDate(d.toISOString().slice(0, 10)); }
  return <>
    <PageHeading eyebrow={`${dietLabels[program.preferences.diet]} · Monthly plan`} title="Good food. Strong days." action={<TextLink href="/onboarding">Preferences</TextLink>} />
    {program.nutrition.unavailable ? <Panel><h2 className="text-xl font-bold">Your menu needs a personal review.</h2><p className="mt-3 text-sm text-primary-muted">{program.nutrition.unavailable}</p><TextLink href="/onboarding">Review preferences</TextLink></Panel> : <>
      <section className="mb-5 rounded-2xl border border-border bg-surface p-4" aria-label="Monthly meal calendar">
        <div className="flex items-center justify-between gap-2">
          <button className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border" aria-label="Previous meal month" onClick={() => changeMonth(-1)}><ChevronLeft size={18} /></button>
          <button className="flex min-h-11 items-center gap-2 text-sm font-bold" onClick={() => setShowCalendar(v => !v)} aria-expanded={showCalendar}><CalendarDays size={17} />{label}</button>
          <button className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border" aria-label="Next meal month" onClick={() => changeMonth(1)}><ChevronRight size={18} /></button>
        </div>
        {showCalendar && <div className="mt-3 grid grid-cols-7 gap-1" role="group" aria-label="Choose meal date">
          {["M", "T", "W", "T", "F", "S", "S"].map((name, i) => <span key={i} className="py-1 text-center text-[10px] font-bold text-primary-muted">{name}</span>)}
          {Array.from({ length: ((days[0]?.weekday || 0) + 6) % 7 }, (_, i) => <span key={`empty-${i}`} />)}
          {days.map(d => <button key={d.date} aria-label={d.date} aria-pressed={d.date === date} onClick={() => changeDate(d.date)} className={`relative min-h-11 rounded-xl text-xs font-bold ${d.date === date ? "bg-accent text-white" : d.date === today ? "bg-accent-muted text-accent" : "hover:bg-surface-elevated"}`}>{Number(d.date.slice(8))}{program.schedule[d.weekday]?.kind === "training" && <span className={`absolute bottom-1 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full ${d.date === date ? "bg-white" : "bg-accent"}`} />}</button>)}
        </div>}
        <div className="mt-3 flex items-center justify-between text-xs text-primary-muted"><span><span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-accent" /> Training day</span><button onClick={() => changeDate(today)} className="min-h-9 font-bold text-accent">Today</button></div>
      </section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2"><h2 className="text-lg font-bold">{date === today ? "Today’s menu" : new Date(date + "T12:00:00Z").toLocaleDateString("en", { weekday: "long", day: "numeric", month: "short", timeZone: "UTC" })}</h2><span className="text-xs text-primary-muted">{day.meals.length} meals · suggested portions</span></div>
      <Panel className="brand-panel mb-5 !border-transparent">
        <div className="grid grid-cols-4 gap-2">{([['Energy', day.totals.calories, 'kcal'], ['Protein', day.totals.protein, 'g'], ['Carbs', day.totals.carbs, 'g'], ['Fat', day.totals.fat, 'g']] as const).map(([name, value, unit]) => <div key={name}><p className="text-[10px] text-primary-muted">{name}</p><p className="mt-2 text-xl font-bold sm:text-3xl">{Math.round(value).toLocaleString()}</p><p className="mt-1 text-[10px] text-primary-muted">{unit}</p></div>)}</div>
        <p className="mt-4 border-t border-white/15 pt-3 text-xs text-primary-muted">{program.nutrition.targetCalories ? `Estimated target: ${program.nutrition.targetCalories.toLocaleString()} kcal` : "Standard portions · calorie estimate off"}</p>
      </Panel>
      {saved?.date === date && <p role="status" className="mb-4 flex items-center gap-2 rounded-xl bg-accent-muted p-3 text-sm"><Check size={16} />{saved.message}</p>}
      <div className="grid items-start gap-4 md:grid-cols-2">{day.meals.map((meal, index) => <MealCard key={`${date}-${index}`} meal={meal} program={program} editing={editing === index} onEdit={() => setEditing(editing === index ? null : index)} onSave={async (ingredientIndex, foodId, grams) => { await save({ date, mealIndex: index, ingredientIndex, foodId, grams }); setSaved({ date, message: "Meal updated and saved to your account." }); }} refresh={refresh} />)}</div>
      <p className="mt-4 text-xs leading-relaxed text-primary-muted">On training days, pre- and post-workout portions are moved from breakfast, not added on top. Eat them at times that suit your session.</p>
    </>}
    <details className="mt-6 rounded-2xl border border-border p-5"><summary className="cursor-pointer text-sm font-bold">Nutrition sources & estimates</summary><div className="mt-4 space-y-3 text-xs leading-relaxed text-primary-muted">{program.nutrition.notes.map(note => <p key={note}>{note}</p>)}<p>Ingredient amounts use the preparation state listed. Alternative portions match approximate energy; protein and other nutrients may differ. Local prices vary.</p><p>Recipes are simple preparation guides. YouTube links open a creator’s preparation video where curated, or clearly labelled search results. Videos may use extra ingredients: follow your card’s quantities and check allergies.</p><a href="https://fdc.nal.usda.gov/" target="_blank" rel="noreferrer" className="inline-block min-h-9 underline">USDA FoodData Central</a></div></details>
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
  return <article className="overflow-hidden rounded-2xl border border-border bg-surface">
    <header className="flex items-center gap-3 border-b border-black/5 p-4" style={{ backgroundColor: style.tint, color: style.color }}><span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/70"><Icon size={23} /></span><div className="min-w-0 flex-1"><h3 className="text-base font-bold">{meal.name}</h3><p className="mt-0.5 text-[11px]">{style.caption}</p></div><button disabled={busy} onClick={() => { setTarget(null); onEdit(); }} aria-label={`${editing ? "Close edit" : "Edit"} ${meal.name}`} className="flex min-h-11 items-center gap-1.5 rounded-xl bg-white/70 px-3 text-xs font-bold">{editing ? <X size={14} /> : <Pencil size={14} />}{editing ? "Done" : "Edit"}</button></header>
    <div className="p-4"><p className="text-base font-bold leading-snug">{meal.ingredients.filter(i => i.foodId !== "olive-oil").slice(0, 2).map(i => foodById(i.foodId)!.name).join(" + ")}</p><p className="mt-2 text-xs text-primary-muted">{meal.totals.calories} kcal · P {meal.totals.protein}g · C {meal.totals.carbs}g · F {meal.totals.fat}g</p>
      {editing && <p className="mt-4 rounded-xl bg-surface-elevated p-3 text-xs leading-relaxed">Unavailable or outside your budget? Swap an ingredient or adjust its portion. Changes apply to this date.</p>}
      <ul className="mt-3 divide-y divide-border">{meal.ingredients.map((ingredient, i) => { const f = foodById(ingredient.foodId)!; return <li key={i} className="flex items-center justify-between gap-2 py-3"><div className="min-w-0"><p className="text-sm font-semibold">{f.name}</p><p className="mt-1 text-[10px] text-primary-muted">{f.basis}</p></div><div className="flex shrink-0 items-center gap-2"><span className="text-xs font-bold">{ingredient.grams}g</span>{editing && <button disabled={busy} aria-label={`Change ${f.name}`} onClick={() => choose(i)} className="flex h-11 w-11 items-center justify-center rounded-xl bg-surface-elevated"><ArrowRightLeft size={16} /></button>}</div></li>; })}</ul>
      {editing && item && <form onSubmit={e => { e.preventDefault(); void submit(); }} className="mt-2 space-y-3 rounded-xl border border-accent/30 bg-surface-elevated p-3">
        <label className="block text-xs font-bold">Alternative<select disabled={busy} aria-label="Alternative ingredient" value={replacement} onChange={e => { setReplacement(e.target.value); setGrams(String(equivalentGrams(item.foodId, item.grams, e.target.value))); }} className="mt-2 min-h-11 w-full rounded-lg border border-border bg-surface p-2 text-sm"><option value={item.foodId}>{foodById(item.foodId)!.name} (current)</option>{alternatives(item.foodId, program.preferences).map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select></label>
        {!alternatives(item.foodId, program.preferences).length && <p className="text-xs text-primary-muted">No compatible alternative in this food catalog. You can still edit the portion.</p>}
        <label className="block text-xs font-bold">Portion (grams)<input disabled={busy} aria-label="Portion in grams" type="number" min="1" max="1000" step="1" inputMode="numeric" value={grams} onChange={e => setGrams(e.target.value)} className="mt-2 min-h-11 w-full rounded-lg border border-border bg-surface p-2 text-sm" /></label>
        <p className="text-xs text-primary-muted">Weigh as: {foodById(replacement)?.basis}. Nutrients update after saving.</p>
        {error && <div role="alert" className="text-xs text-accent">{error}<button type="button" onClick={() => void refresh()} className="ml-2 min-h-9 underline">Reload plan</button></div>}
        <div className="flex gap-2"><button disabled={busy} className={primary + " flex-1 !px-3 !text-xs"}>{busy ? "Saving…" : "Save change"}</button><button disabled={busy} type="button" onClick={() => setTarget(null)} className={secondary + " !px-3 !text-xs"}>Cancel</button></div>
      </form>}
      <details className="mt-3 border-t border-border pt-3"><summary className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold"><ChefHat size={18} /> How to make it</summary><p className="my-3 text-xs leading-relaxed text-primary-muted">Prepare the ingredients below, then serve together or alongside. Quantities come from your meal card. Videos may include extra oil, toppings or allergens; those are not included in your plan.</p><div className="space-y-5">{meal.ingredients.map((ingredient, i) => { const recipe = FOOD_RECIPES[ingredient.foodId], video = RECIPE_VIDEOS[ingredient.foodId]; return recipe && <section key={i}><h4 className="text-sm font-bold">{recipe.title} <span className="text-xs font-normal text-primary-muted">· {recipe.minutes} min{ingredient.foodId === "chickpeas" ? " with cooked chickpeas" : ""}</span></h4><ol className="mt-2 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-primary-muted">{recipe.steps.map(step => <li key={step}>{step}</li>)}</ol><a className="mt-2 inline-flex min-h-11 items-center gap-2 text-xs font-bold text-accent" href={video?.url || recipeVideoSearch(ingredient.foodId)} target="_blank" rel="noreferrer"><ExternalLink size={13} /> {video ? `Watch technique · ${video.creator}` : "Find recipe on YouTube"}</a></section>; })}</div></details>
      <details className="mt-2"><summary className="min-h-9 cursor-pointer text-xs text-primary-muted">Ingredient data sources</summary>{meal.ingredients.map((i, n) => { const f = foodById(i.foodId)!; return <a key={n} href={`https://fdc.nal.usda.gov/food-details/${f.fdcId}/nutrients`} target="_blank" rel="noreferrer" className="block py-2 text-xs underline">{f.name} · USDA {f.fdcId}</a>; })}</details>
    </div>
  </article>;
}
