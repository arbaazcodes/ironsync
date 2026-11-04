import { z } from "zod";
import { coachSchema } from "@/lib/trainer/schema";
const isoDate = z.string().datetime({ offset: true });
export const workoutSetSchema = z
  .object({
    id: z.string().uuid(),
    weight: z.number().min(0).max(1000).nullable(),
    reps: z.number().int().min(0).max(1000).nullable(),
    completed: z.boolean(),
  })
  .strict()
  .refine(
    (s) => !s.completed || (s.reps !== null && s.reps > 0 && s.weight !== null),
    "Completed sets need reps and weight (0 for bodyweight).",
  );
export const workoutSchema = z
  .object({
    id: z.string().uuid(),
    title: z.string().trim().min(1).max(100),
    unit: z.enum(["kg", "lb"]),
    status: z.enum(["active", "completed"]),
    startedAt: isoDate,
    completedAt: isoDate.nullable(),
    restEndsAt: isoDate.nullable(),
    scheduledFor: z.iso.date().optional(),
    coach: coachSchema.optional(),
    outcome: z.enum(["complete", "partial"]).optional(),
    exercises: z
      .array(
        z
          .object({
            id: z.string().uuid(),
            catalogId: z.string().max(200).nullable(),
            name: z.string().trim().min(1).max(120),
            measure: z.enum(["reps", "seconds"]).optional(),
            target: z.string().max(40).optional(),
            restSeconds: z.number().int().min(20).max(300).optional(),
            stage: z.enum(["warmup", "training", "cooldown"]).optional(),
            durationSeconds: z.number().int().min(5).max(3600).optional(),
            sets: z.array(workoutSetSchema).max(30),
          })
          .strict(),
      )
      .max(30),
  })
  .strict()
  .superRefine((s, ctx) => {
    if ((s.status === "completed") !== (s.completedAt !== null))
      ctx.addIssue({ code: "custom", message: "Invalid completion state" });
    if (s.completedAt && Date.parse(s.completedAt) < Date.parse(s.startedAt))
      ctx.addIssue({ code: "custom", message: "Completion precedes start" });
    const ids = s.exercises.flatMap((e) => [
      e.id,
      ...e.sets.map((set) => set.id),
    ]);
    if (new Set(ids).size !== ids.length)
      ctx.addIssue({ code: "custom", message: "Duplicate exercise or set ID" });
    if (
      s.status === "completed" &&
      !s.exercises.some((e) => e.sets.some((set) => set.completed))
    )
      ctx.addIssue({ code: "custom", message: "Complete at least one set" });
    if (s.outcome && s.status !== "completed")
      ctx.addIssue({
        code: "custom",
        message: "Only ended sessions have an outcome",
      });
    if (s.coach) {
      const exercise = s.exercises[s.coach.exerciseIndex];
      if (s.exercises.length && (!exercise || !exercise.sets[s.coach.setIndex]))
        ctx.addIssue({ code: "custom", message: "Invalid coach position" });
      const setIds = new Set(
        s.exercises.flatMap((e) => e.sets.map((set) => set.id)),
      );
      if (
        new Set(s.coach.skippedSetIds).size !== s.coach.skippedSetIds.length ||
        s.coach.skippedSetIds.some((id) => !setIds.has(id))
      )
        ctx.addIssue({ code: "custom", message: "Invalid skipped set" });
      if (
        s.coach.runningSince !== null &&
        !["prepare", "work", "rest"].includes(s.coach.phase)
      )
        ctx.addIssue({
          code: "custom",
          message: "Inactive coach cannot run a timer",
        });
      if (s.status === "completed" && s.coach.phase !== "review")
        ctx.addIssue({
          code: "custom",
          message: "Ended coach must show review",
        });
    }
  });
export type Workout = z.infer<typeof workoutSchema>;
export const saveWorkoutSchema = z
  .object({
    session: workoutSchema,
    expectedRevision: z.number().int().min(0).max(2147483646),
    mutationId: z.string().uuid(),
  })
  .strict();
export type SaveWorkout = z.infer<typeof saveWorkoutSchema>;
export const remoteWorkoutSchema = z.object({
  session: workoutSchema,
  revision: z.number().int().positive(),
  mutationId: z.string().uuid(),
});
export type RemoteWorkout = z.infer<typeof remoteWorkoutSchema>;
export function newSet(): Workout["exercises"][number]["sets"][number] {
  return {
    id: crypto.randomUUID(),
    weight: null,
    reps: null,
    completed: false,
  };
}
export function newWorkout(
  title = "My workout",
  exercises: {
    name: string;
    catalogId?: string;
    sets?: number;
    measure?: "reps" | "seconds";
    target?: string;
    restSeconds?: number;
  }[] = [],
): Workout {
  return {
    id: crypto.randomUUID(),
    title,
    unit: "kg",
    status: "active",
    startedAt: new Date().toISOString(),
    completedAt: null,
    restEndsAt: null,
    exercises: exercises.map((e) => ({
      id: crypto.randomUUID(),
      catalogId: e.catalogId || null,
      name: e.name,
      ...(e.measure ? { measure: e.measure } : {}),
      ...(e.target ? { target: e.target } : {}),
      ...(e.restSeconds ? { restSeconds: e.restSeconds } : {}),
      sets: Array.from({ length: Math.min(30, e.sets || 3) }, newSet),
    })),
  };
}
export function workoutTotals(session: Workout) {
  const sets = session.exercises
    .flatMap((e) => e.sets)
    .filter((s) => s.completed);
  const repetitionSets = session.exercises
    .filter((e) => e.measure !== "seconds")
    .flatMap((e) => e.sets)
    .filter((s) => s.completed);
  return {
    sets: sets.length,
    reps: repetitionSets.reduce((sum, s) => sum + (s.reps || 0), 0),
    volume: repetitionSets.reduce(
      (sum, s) => sum + (s.weight || 0) * (s.reps || 0),
      0,
    ),
    seconds: session.coach
      ? Math.floor(session.coach.elapsedMs / 1000)
      : Math.max(
          0,
          Math.floor(
            ((session.completedAt
              ? Date.parse(session.completedAt)
              : Date.now()) -
              Date.parse(session.startedAt)) /
              1000,
          ),
        ),
  };
}
