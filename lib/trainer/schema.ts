import { z } from "zod";

export const coachPhaseSchema = z.enum([
  "overview",
  "prepare",
  "work",
  "rest",
  "paused",
  "review",
]);
export const coachSchema = z
  .object({
    version: z.literal(1),
    phase: coachPhaseSchema,
    resumePhase: z.enum(["prepare", "work", "rest"]),
    exerciseIndex: z.number().int().min(0).max(29),
    setIndex: z.number().int().min(0).max(29),
    remainingMs: z.number().min(0).max(3600000),
    elapsedMs: z.number().min(0).max(604800000),
    restMs: z.number().min(0).max(604800000),
    runningSince: z.string().datetime({ offset: true }).nullable(),
    skippedSetIds: z.array(z.string().uuid()).max(900),
    feedback: z.enum(["easy", "right", "hard"]).nullable(),
  })
  .strict();
export type CoachState = z.infer<typeof coachSchema>;
