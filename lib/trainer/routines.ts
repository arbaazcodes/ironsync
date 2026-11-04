import {
  exerciseFromSource,
  trainingExercise,
  TRAINING_EXERCISES,
} from "@/lib/program/exercises";
import {
  focusLabels,
  type Preferences,
  type Prescription,
  type ProgramDay,
} from "@/lib/program/types";

import { ROUTINES, type Routine } from "./routine-catalog";
export { BODY_PARTS, ROUTINES, type BodyPart, type Routine } from "./routine-catalog";

export function routineExercises(routine: Routine) {
  return routine.sources
    .map(exerciseFromSource)
    .filter((e): e is NonNullable<typeof e> => Boolean(e));
}
export function defaultPrescription(
  exerciseId: string,
  experience: Preferences["experience"] = "beginner",
): Prescription {
  const e = trainingExercise(exerciseId);
  return {
    exerciseId,
    sets: experience === "beginner" ? 2 : 3,
    target: e?.measure === "seconds" ? "20–30 sec" : "8–12 reps",
    restSeconds: 90,
  };
}
export function routineDay(
  routine: Routine,
  experience: Preferences["experience"] = "beginner",
): ProgramDay {
  const exercises = routineExercises(routine).map((e) =>
    defaultPrescription(e.id, experience),
  );
  return {
    weekday: new Date().getDay(),
    title: routine.title,
    kind: "training",
    minutes: estimateMinutes(exercises),
    exercises,
  };
}
export function estimateMinutes(exercises: Prescription[]) {
  return (
    5 +
    Math.round(
      exercises.reduce((sum, row) => {
        const seconds =
          trainingExercise(row.exerciseId)?.measure === "seconds"
            ? Number(row.target.match(/\d+/g)?.at(-1)) || 30
            : 45;
        return sum + (row.sets * (seconds + row.restSeconds)) / 60;
      }, 0),
    )
  );
}
export function focusExercises(
  focus: Preferences["focus"],
  equipment: Preferences["equipment"],
  experience: Preferences["experience"],
) {
  if (!focus || focus === "full_body") return [];
  const muscle = focusLabels[focus];
  const curatedIds = new Set(
    ROUTINES.filter((r) => r.focus === focus).flatMap((r) =>
      routineExercises(r).map((e) => e.id),
    ),
  );
  return TRAINING_EXERCISES.filter(
    (e) =>
      curatedIds.has(e.id) &&
      e.muscle === muscle &&
      e.equipment.every((item) => equipment.includes(item)) &&
      (experience !== "beginner" || e.level === "beginner"),
  );
}
