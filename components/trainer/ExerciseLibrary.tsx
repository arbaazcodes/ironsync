"use client";
import { useDeferredValue, useMemo } from "react";
import { z } from "zod";
import { useAuth } from "@/lib/context/AuthContext";
import { useSessionDraft } from "@/lib/trainer/use-session-draft";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check, Plus, Search, X } from "lucide-react";
import { TRAINING_EXERCISES } from "@/lib/program/exercises";
import { equipmentLabels } from "@/lib/program/types";
import { primary, secondary } from "@/components/consumer/ui";
const PAGE_SIZE = 24;
const filterSchema = z.object({ query: z.string().max(120), muscle: z.string().max(40), specific: z.string().max(60), equipment: z.string().max(40), level: z.string().max(30), limit: z.number().int().min(24).max(1000) });
const sortedExercises = [...TRAINING_EXERCISES].sort((a, b) => a.name.localeCompare(b.name));
const exerciseIds = new Set(TRAINING_EXERCISES.map(e => e.id));
const searchableExercises = sortedExercises.map(exercise => ({ exercise, text: `${exercise.name} ${exercise.muscle} ${exercise.primaryMuscles?.join(" ") || ""}`.toLowerCase() }));
const bodyPartOptions = ["all", ...[...new Set(TRAINING_EXERCISES.map(e => e.muscle))].sort()].map(value => [value, value === "all" ? "All body parts" : value]);
const selectionSchema = z
  .array(z.string().refine((id) => exerciseIds.has(id)))
  .max(12)
  .refine((ids) => new Set(ids).size === ids.length);
export function ExerciseLibrary({
  initialMuscle = "all",
  publicView = false,
}: {
  initialMuscle?: string;
  publicView?: boolean;
}) {
  const { user } = useAuth();
  const [filters, setFilters, filtersReady] = useSessionDraft(
    `ironsync:exercise-filters:${publicView ? "public" : user?.id || "guest"}:${initialMuscle}`,
    filterSchema,
    { query: "", muscle: initialMuscle, specific: "all", equipment: "all", level: "all", limit: PAGE_SIZE },
  );
  const { query, muscle, specific, equipment, level, limit } = filters;
  const setQuery = (query: string) => setFilters((p) => ({ ...p, query }));
  const setMuscle = (muscle: string) => setFilters((p) => ({ ...p, muscle }));
  const setSpecific = (specific: string) => setFilters((p) => ({ ...p, specific }));
  const setEquipment = (equipment: string) => setFilters((p) => ({ ...p, equipment }));
  const setLevel = (level: string) => setFilters((p) => ({ ...p, level }));
  const setLimit = (value: number | ((n: number) => number)) => setFilters((p) => ({ ...p, limit: typeof value === "function" ? value(p.limit) : value }));
  const deferredQuery = useDeferredValue(query);
  const [selected, setSelected, selectionReady] = useSessionDraft(
    publicView || !user ? null : `ironsync:selection:${user.id}`,
    selectionSchema,
    [],
  );
  const filtered = useMemo(() => {
    const search = deferredQuery.trim().toLowerCase();
    return searchableExercises.filter(({ exercise: e, text }) =>
      text.includes(search) &&
      (muscle === "all" || e.muscle === muscle) &&
      (specific === "all" || e.primaryMuscles?.includes(specific)) &&
      (level === "all" || e.level === level) &&
      (equipment === "all" || (equipment === "bodyweight" ? !e.equipment.length : e.equipment.includes(equipment as keyof typeof equipmentLabels)))
    ).map(({ exercise }) => exercise);
  }, [deferredQuery, muscle, specific, level, equipment]);
  const subgroups = useMemo(() => [
    ...new Set(
      TRAINING_EXERCISES.filter(
        (e) => muscle === "all" || e.muscle === muscle,
      ).flatMap((e) => e.primaryMuscles || []),
    ),
  ].sort(), [muscle]);
  function reset() {
    setQuery("");
    setMuscle(initialMuscle);
    setSpecific("all");
    setEquipment("all");
    setLevel("all");
    setLimit(PAGE_SIZE);
  }
  if (!filtersReady || !selectionReady) return <p role="status" className="min-h-48 py-8 text-sm text-primary-muted">Restoring your exercise library…</p>;
  return (
    <section>
      <div className="relative">
        <Search
          size={19}
          className="pointer-events-none absolute left-4 top-4 text-primary-muted"
        />
        <input
          aria-label="Search exercises"
          maxLength={120}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setLimit(PAGE_SIZE);
          }}
          placeholder="Search a movement or muscle"
          className="min-h-14 w-full rounded-2xl border border-border bg-surface py-3 pl-12 pr-12 text-sm outline-none focus:ring-2 focus:ring-accent"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            aria-label="Clear search"
            className="absolute right-1 top-1 flex h-12 w-11 items-center justify-center"
          >
            <X size={17} />
          </button>
        )}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Filter
          label="Body part"
          value={muscle}
          change={(value) => {
            setMuscle(value);
            setSpecific("all");
            setLimit(PAGE_SIZE);
          }}
          options={bodyPartOptions}
        />
        <Filter
          label="Target muscle"
          value={specific}
          change={(value) => {
            setSpecific(value);
            setLimit(PAGE_SIZE);
          }}
          options={[
            ["all", "All muscles"],
            ...subgroups.map((value) => [value, value]),
          ]}
        />
        <Filter
          label="Equipment"
          value={equipment}
          change={(value) => {
            setEquipment(value);
            setLimit(PAGE_SIZE);
          }}
          options={[
            ["all", "All equipment"],
            ["bodyweight", "Bodyweight"],
            ...Object.entries(equipmentLabels),
          ]}
        />
        <Filter
          label="Experience"
          value={level}
          change={(value) => {
            setLevel(value);
            setLimit(PAGE_SIZE);
          }}
          options={[
            ["all", "All levels"],
            ["beginner", "Beginner"],
            ["intermediate", "Intermediate"],
            ["advanced", "Advanced"],
          ]}
        />
      </div>
      <div className="mb-4 mt-6 flex items-center justify-between gap-3">
        <p role="status" className="text-xs text-primary-muted">
          {filtered.length} exercises · {Math.min(filtered.length, limit)} shown
        </p>
        <button
          onClick={reset}
          className="min-h-11 text-xs font-semibold text-accent"
        >
          Reset filters
        </button>
      </div>
      {filtered.length ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {filtered.slice(0, limit).map((e) => (
            <article
              key={e.id}
              className="overflow-hidden rounded-2xl border border-border bg-surface"
            >
              <Link
                prefetch={false}
                href={
                  publicView
                    ? `/exercises/${e.guideSlug || e.id}`
                    : `/dashboard/exercise/${e.id}`
                }
                className="group block"
              >
                <div className="relative aspect-square bg-white">
                  <Image
                    src={e.images[0]}
                    width={240}
                    height={240}
                    sizes="(max-width:640px) 45vw, (max-width:1024px) 30vw, 240px"
                    alt={e.name}
                    className="exercise-image h-full w-full object-contain"
                  />
                  <span className="absolute bottom-2 left-2 rounded-md bg-black/80 px-2 py-1 text-[11px] font-semibold capitalize text-white">
                    {e.level}
                  </span>
                  <span className="absolute right-2 top-2 rounded-full bg-white p-1.5 text-black shadow-sm">
                    <ArrowUpRight size={15} />
                  </span>
                </div>
                <div className="p-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-accent">
                    {e.muscle}
                  </p>
                  <h3 className="mt-1 min-h-10 text-sm font-bold leading-snug">
                    {e.name}
                  </h3>
                  <p className="mt-2 truncate text-[11px] text-primary-muted">
                    {e.equipment
                      .map((item) => equipmentLabels[item])
                      .join(" + ") || "Bodyweight"}
                  </p>
                </div>
              </Link>
              {!publicView && (
                <button
                  aria-label={`${selected.includes(e.id) ? "Remove" : "Add"} ${e.name} ${selected.includes(e.id) ? "from" : "to"} workout`}
                  aria-pressed={selected.includes(e.id)}
                  disabled={!selected.includes(e.id) && selected.length >= 12}
                  onClick={() =>
                    setSelected((previous) =>
                      previous.includes(e.id)
                        ? previous.filter((id) => id !== e.id)
                        : [...previous, e.id],
                    )
                  }
                  className={`flex min-h-11 w-full items-center justify-center gap-2 border-t border-border text-xs font-semibold disabled:opacity-40 ${selected.includes(e.id) ? "bg-accent-muted text-accent" : "bg-surface-elevated"}`}
                >
                  {selected.includes(e.id) ? (
                    <Check size={15} />
                  ) : (
                    <Plus size={15} />
                  )}
                  {selected.includes(e.id) ? "Added" : "Add to workout"}
                </button>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border px-5 py-12 text-center">
          <h3 className="font-bold">No matching exercises</h3>
          <p className="my-3 text-sm text-primary-muted">
            Try a shorter search or fewer filters.
          </p>
          <button className={secondary} onClick={reset}>
            Clear filters
          </button>
        </div>
      )}
      {filtered.length > limit && (
        <button
          onClick={() => setLimit((value) => value + PAGE_SIZE)}
          className={secondary + " mt-6 w-full"}
        >
          Show more exercises
        </button>
      )}
      {!publicView && selected.length > 0 && (
        <div className="sticky bottom-20 z-20 mt-6 rounded-2xl border border-border bg-surface p-3 shadow-xl md:bottom-4">
          <div className="mb-2 flex items-center justify-between px-2">
            <p className="text-sm font-bold">
              {selected.length}/12 exercises selected
            </p>
            <button
              onClick={() => setSelected([])}
              className="min-h-11 text-xs text-primary-muted"
            >
              Clear
            </button>
          </div>
          <Link
            href={`/dashboard/session?exercises=${selected.join(",")}`}
            className={primary + " w-full"}
          >
            Review my workout <ArrowUpRight size={17} />
          </Link>
        </div>
      )}
    </section>
  );
}
function Filter({
  label,
  value,
  change,
  options,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
  options: string[][];
}) {
  return (
    <label className="text-[11px] font-semibold text-primary-muted">
      {label}
      <select
        aria-label={label}
        value={value}
        onChange={(e) => change(e.target.value)}
        className="mt-1.5 min-h-12 w-full rounded-xl border border-border bg-surface px-3 text-xs capitalize text-primary"
      >
        {options.map(([id, name]) => (
          <option value={id} key={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
