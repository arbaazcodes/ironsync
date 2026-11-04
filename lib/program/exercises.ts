import type { TrainingExercise } from "./types";
import catalog from "./exercise-catalog.json";
import metadata from "./curated-exercise-metadata.json";
type Entry = Omit<TrainingExercise, "images" | "measure" | "level"> &
  Partial<Pick<TrainingExercise, "measure" | "level">>;
const entry = (e: Entry): TrainingExercise => ({
  measure: "reps",
  level: "beginner",
  ...e,
  images:
    e.sourceId === "Plank"
      ? ["/training/Plank/1.jpg", "/training/Plank/0.jpg"]
      : [`/training/${e.sourceId}/0.jpg`, `/training/${e.sourceId}/1.jpg`],
});
// Exact movement photos from free-exercise-db. Provenance and license: public/training/ATTRIBUTION.md.
// Short instructions are written for this app; source photos do not constitute trainer approval.
const CURATED_EXERCISES: TrainingExercise[] = [
  {
    id: "arm-circles",
    name: "Arm circles",
    muscle: "Shoulders",
    equipment: [],
    pattern: "shoulders",
    level: "beginner",
    measure: "seconds",
    images: [
      "/trainer/movements/arm-circles/poster.webp",
      "/trainer/movements/arm-circles/poster.webp",
    ],
    sourceId: "ironsync-original",
    steps: [
      "Stand comfortably with your arms out to the sides.",
      "Make small, slow circles through a comfortable range.",
      "Change direction halfway through. Keep breathing and relax your neck.",
    ],
    cue: "Keep circles small. Stop if your shoulders hurt.",
  },
  {
    id: "recovery-breathing",
    name: "Recovery breathing",
    muscle: "Recovery",
    equipment: [],
    pattern: "core",
    level: "beginner",
    measure: "seconds",
    images: [
      "/trainer/movements/recovery-breathing/poster.webp",
      "/trainer/movements/recovery-breathing/poster.webp",
    ],
    sourceId: "ironsync-original",
    steps: [
      "Stand or sit in a comfortable position.",
      "Let your shoulders relax and breathe at your normal pace.",
      "Take a moment to recover before leaving your session.",
    ],
    cue: "Breathe comfortably; you do not need to hold your breath.",
  },
  entry({
    id: "bodyweight-squat",
    name: "Bodyweight squat",
    muscle: "Legs",
    equipment: [],
    pattern: "squat",
    sourceId: "Bodyweight_Squat",
    guideSlug: "bodyweight-squat",
    steps: [
      "Stand with feet around shoulder width and your feet comfortably turned out.",
      "Bend at the hips and knees, lowering through a range you can control.",
      "Keep your feet planted and stand back up smoothly.",
    ],
    cue: "Let your knees follow the direction of your toes.",
  }),
  entry({
    id: "glute-bridge",
    name: "Glute bridge",
    muscle: "Glutes",
    equipment: [],
    pattern: "hinge",
    sourceId: "Butt_Lift_Bridge",
    guideSlug: "glute-bridge",
    steps: [
      "Lie on your back with bent knees and feet planted.",
      "Press through your feet and raise your hips without arching your lower back.",
      "Pause, then lower your hips slowly.",
    ],
    cue: "Finish with shoulders, hips and knees in a comfortable line.",
  }),
  entry({
    id: "pushup-standard",
    name: "Push-up",
    muscle: "Chest",
    equipment: [],
    pattern: "push",
    sourceId: "Pushups",
    steps: [
      "Place your hands a little wider than your shoulders and support your body on your toes.",
      "Keep your trunk steady as you lower your chest toward the floor.",
      "Press back up with control. Use a higher hand support if the full version is too hard.",
    ],
    cue: "Keep hips in line with your shoulders; stop before form breaks down.",
  }),
  entry({
    id: "plank-standard",
    name: "Forearm plank",
    muscle: "Core",
    equipment: [],
    pattern: "core",
    measure: "seconds",
    sourceId: "Plank",
    guideSlug: "plank-standard",
    steps: [
      "Set your elbows under your shoulders and extend your legs.",
      "Brace gently and keep a straight line from shoulders to heels.",
      "Breathe normally. Stop the hold when you can no longer maintain the position.",
    ],
    cue: "Use shorter holds with good control.",
  }),
  entry({
    id: "superman",
    name: "Prone back extension",
    muscle: "Back",
    equipment: [],
    pattern: "hinge",
    sourceId: "Superman",
    steps: [
      "Lie face down with arms extended and look toward the floor.",
      "Gently lift your chest, arms and legs a short distance without straining.",
      "Pause briefly and lower slowly. Keep breathing.",
    ],
    cue: "Use a small, comfortable lift; do not force your lower back.",
  }),
  entry({
    id: "dumbbell-squat",
    name: "Dumbbell squat",
    muscle: "Legs",
    equipment: ["dumbbells"],
    pattern: "squat",
    sourceId: "Dumbbell_Squat",
    steps: [
      "Stand with a dumbbell at each side and feet around shoulder width.",
      "Bend your hips and knees while keeping the weights steady.",
      "Push through your feet to stand, without bouncing.",
    ],
    cue: "Start light and use a comfortable depth.",
  }),
  entry({
    id: "dumbbell-floor-press",
    name: "Dumbbell floor press",
    muscle: "Chest",
    equipment: ["dumbbells"],
    pattern: "push",
    sourceId: "Dumbbell_Floor_Press",
    steps: [
      "Lie on the floor with knees bent and the dumbbells over your chest.",
      "Lower until your upper arms gently meet the floor.",
      "Press up with wrists stacked above your elbows.",
    ],
    cue: "Set the weights down carefully; do not bounce your arms.",
  }),
  entry({
    id: "dumbbell-bent-over-row",
    name: "Dumbbell bent-over row",
    muscle: "Back",
    equipment: ["dumbbells"],
    pattern: "pull",
    sourceId: "Bent_Over_Two-Dumbbell_Row",
    steps: [
      "Hold a dumbbell in each hand and hinge at the hips with soft knees.",
      "Keep your trunk steady and draw your elbows toward your hips.",
      "Lower both weights slowly without rounding your back.",
    ],
    cue: "Keep the weights light enough to avoid swinging.",
  }),
  entry({
    id: "flat-dumbbell-press",
    name: "Flat dumbbell press",
    muscle: "Chest",
    equipment: ["dumbbells", "bench"],
    pattern: "push",
    sourceId: "Dumbbell_Bench_Press",
    guideSlug: "flat-dumbbell-press",
    steps: [
      "Lie on a stable flat bench with feet supported and dumbbells above your chest.",
      "Lower the weights through a comfortable range with wrists aligned.",
      "Press up steadily while your shoulders and hips remain supported.",
    ],
    cue: "Ask for help getting into position if needed.",
  }),
  entry({
    id: "seated-dumbbell-press",
    name: "Seated dumbbell press",
    muscle: "Shoulders",
    equipment: ["dumbbells", "bench"],
    pattern: "shoulders",
    sourceId: "Seated_Dumbbell_Press",
    steps: [
      "Sit against a supported bench with dumbbells near shoulder height.",
      "Press upward while keeping your ribs and trunk steady.",
      "Lower slowly back to the start.",
    ],
    cue: "Avoid arching your back to lift a heavier weight.",
  }),
  entry({
    id: "dumbbell-lateral-raise",
    name: "Dumbbell lateral raise",
    muscle: "Shoulders",
    equipment: ["dumbbells"],
    pattern: "shoulders",
    sourceId: "Side_Lateral_Raise",
    guideSlug: "dumbbell-lateral-raise",
    steps: [
      "Stand tall with light dumbbells at your sides.",
      "Lift your arms out to the sides to about shoulder height, elbows slightly bent.",
      "Lower slowly with no swinging.",
    ],
    cue: "Keep shoulders relaxed and use a light load.",
  }),
  entry({
    id: "standing-dumbbell-curl",
    name: "Dumbbell biceps curl",
    muscle: "Arms",
    equipment: ["dumbbells"],
    pattern: "arms",
    sourceId: "Dumbbell_Bicep_Curl",
    steps: [
      "Stand with dumbbells at your sides and palms facing forward.",
      "Bend your elbows to curl the weights without moving your upper arms.",
      "Lower slowly to the starting position.",
    ],
    cue: "Avoid leaning back or swinging the weights.",
  }),
  entry({
    id: "seated-cable-row",
    name: "Seated cable row",
    muscle: "Back",
    equipment: ["cable"],
    pattern: "pull",
    sourceId: "Seated_Cable_Rows",
    guideSlug: "seated-cable-row",
    steps: [
      "Sit at the low row station with feet supported and knees soft.",
      "Pull the handle toward your lower ribs while keeping your torso steady.",
      "Return the handle slowly without letting your back round.",
    ],
    cue: "Move your arms rather than rocking your trunk.",
  }),
  entry({
    id: "wide-grip-lat-pulldown",
    name: "Lat pulldown",
    muscle: "Back",
    equipment: ["cable"],
    pattern: "pull",
    sourceId: "Wide-Grip_Lat_Pulldown",
    steps: [
      "Adjust the thigh pad and take a comfortable overhand grip on the bar.",
      "Draw the bar toward your upper chest while keeping your torso steady.",
      "Let the bar return slowly under control.",
    ],
    cue: "Keep the bar in front of your head; do not pull behind the neck.",
  }),
  entry({
    id: "sled-leg-press",
    name: "Leg press",
    muscle: "Legs",
    equipment: ["leg_press"],
    pattern: "squat",
    sourceId: "Leg_Press",
    steps: [
      "Adjust the seat and safeties with a trainer if the machine is unfamiliar.",
      "Place your feet firmly on the platform and lower through a comfortable range while your back stays supported.",
      "Press the platform away smoothly, keeping your knees soft at the top. Re-engage the safeties before leaving.",
    ],
    cue: "Stop before your pelvis lifts away from the pad.",
  }),
  entry({
    id: "romanian-deadlift",
    name: "Romanian deadlift",
    muscle: "Hamstrings",
    equipment: ["barbell"],
    pattern: "hinge",
    level: "intermediate",
    sourceId: "Romanian_Deadlift",
    guideSlug: "romanian-deadlift",
    steps: [
      "Stand holding a light bar in front of your thighs, with knees slightly bent.",
      "Push your hips backward while keeping the bar close to your legs.",
      "Stop at a comfortable hamstring stretch, then stand by extending your hips.",
    ],
    cue: "Learn the hip hinge before increasing the load.",
  }),
  entry({
    id: "barbell-bench-press",
    name: "Barbell bench press",
    muscle: "Chest",
    equipment: ["barbell", "bench"],
    pattern: "push",
    level: "intermediate",
    sourceId: "Barbell_Bench_Press_-_Medium_Grip",
    guideSlug: "barbell-bench-press",
    steps: [
      "Use a flat bench, a rack with correctly set safeties, and a spotter when needed.",
      "Unrack with wrists aligned and lower the bar toward your chest under control.",
      "Press up without bouncing, keeping your feet and hips supported.",
    ],
    cue: "Use a load you can control throughout the set.",
  }),
  entry({
    id: "cable-triceps-pushdown",
    name: "Triceps pushdown",
    muscle: "Arms",
    equipment: ["cable"],
    pattern: "arms",
    sourceId: "Triceps_Pushdown",
    steps: [
      "Face the high pulley and hold the bar with elbows close to your sides.",
      "Extend your elbows to press the handle down.",
      "Let the handle rise slowly while your upper arms remain steady.",
    ],
    cue: "Keep your trunk still and avoid using body weight to push.",
  }),
];
export const TRAINING_EXERCISES: TrainingExercise[] = [
  ...CURATED_EXERCISES.map((e) => ({
    ...e,
    ...(metadata[e.sourceId as keyof typeof metadata] || {}),
  })),
  ...(catalog as TrainingExercise[]),
];
const byId = new Map(
  TRAINING_EXERCISES.map((exercise) => [exercise.id, exercise]),
);
const bySource = new Map(
  TRAINING_EXERCISES.filter((e) => e.sourceId !== "ironsync-original").map(
    (exercise) => [exercise.sourceId, exercise],
  ),
);
export function trainingExercise(id: string) {
  return byId.get(id);
}
export function exerciseFromSource(sourceId: string) {
  return bySource.get(sourceId);
}
