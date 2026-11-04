// Lightweight workout/category metadata. Keep exercise lookup imports out of this file.
export const BODY_PARTS = [
  {
    id: "chest",
    name: "Chest",
    subtitle: "Presses · flyes · push-ups",
    image: "Dumbbell_Bench_Press",
  },
  {
    id: "back",
    name: "Back",
    subtitle: "Rows · pulldowns · pull-ups",
    image: "Seated_Cable_Rows",
  },
  {
    id: "shoulders",
    name: "Shoulders",
    subtitle: "Presses · raises · rear delts",
    image: "Side_Lateral_Raise",
  },
  {
    id: "arms",
    name: "Arms",
    subtitle: "Biceps · triceps · forearms",
    image: "Dumbbell_Bicep_Curl",
  },
  {
    id: "legs",
    name: "Legs",
    subtitle: "Quads · hamstrings · calves",
    image: "Dumbbell_Squat",
  },
  {
    id: "glutes",
    name: "Glutes",
    subtitle: "Bridges · hinges · extensions",
    image: "Butt_Lift_Bridge",
  },
  {
    id: "core",
    name: "Core",
    subtitle: "Abs · obliques · stability",
    image: "Plank",
  },
  {
    id: "full_body",
    name: "Full body",
    subtitle: "A balanced session from head to toe",
    image: "Bodyweight_Squat",
  },
] as const;
export type BodyPart = (typeof BODY_PARTS)[number]["id"];
export type Routine = {
  id: string;
  title: string;
  focus: BodyPart;
  setting: string;
  sources: string[];
  description: string;
};
export const ROUTINES: Routine[] = [
  {
    id: "chest-bodyweight",
    title: "Chest at home",
    focus: "chest",
    setting: "Bodyweight",
    sources: ["Pushups", "Push-Ups_-_Close_Triceps_Position", "Push-Up_Wide"],
    description:
      "Three push-up variations. Use fewer repetitions or a higher hand support when needed.",
  },
  {
    id: "chest-dumbbells",
    title: "Dumbbell chest",
    focus: "chest",
    setting: "Dumbbells + bench",
    sources: [
      "Dumbbell_Bench_Press",
      "Incline_Dumbbell_Press",
      "Dumbbell_Flyes",
    ],
    description: "Flat and incline pressing, followed by a controlled fly.",
  },
  {
    id: "chest-gym",
    title: "Chest gym session",
    focus: "chest",
    setting: "Gym",
    sources: [
      "Barbell_Bench_Press_-_Medium_Grip",
      "Incline_Dumbbell_Press",
      "Cable_Crossover",
    ],
    description: "Press from two angles and finish with cable work.",
  },
  {
    id: "back-dumbbells",
    title: "Dumbbell back",
    focus: "back",
    setting: "Dumbbells + bench",
    sources: [
      "Bent_Over_Two-Dumbbell_Row",
      "One-Arm_Dumbbell_Row",
      "Reverse_Flyes",
    ],
    description: "Rows for the back, with rear-shoulder work to finish.",
  },
  {
    id: "back-gym",
    title: "Pull day essentials",
    focus: "back",
    setting: "Cable machines",
    sources: [
      "Wide-Grip_Lat_Pulldown",
      "Seated_Cable_Rows",
      "Straight-Arm_Pulldown",
    ],
    description:
      "Vertical and horizontal pulls with a supported, controlled setup.",
  },
  {
    id: "shoulders-dumbbells",
    title: "Dumbbell shoulders",
    focus: "shoulders",
    setting: "Dumbbells + bench",
    sources: ["Seated_Dumbbell_Press", "Side_Lateral_Raise", "Reverse_Flyes"],
    description: "An overhead press, side raises and rear-delt work.",
  },
  {
    id: "shoulders-gym",
    title: "Shoulder gym session",
    focus: "shoulders",
    setting: "Gym",
    sources: ["Seated_Dumbbell_Press", "Side_Lateral_Raise", "Face_Pull"],
    description: "Train the shoulders from multiple directions.",
  },
  {
    id: "arms-dumbbells",
    title: "Dumbbell arms",
    focus: "arms",
    setting: "Dumbbells",
    sources: [
      "Dumbbell_Bicep_Curl",
      "Hammer_Curls",
      "Tricep_Dumbbell_Kickback",
    ],
    description:
      "Alternating biceps and triceps movements with light, controlled loads.",
  },
  {
    id: "arms-gym",
    title: "Arms gym session",
    focus: "arms",
    setting: "Gym",
    sources: [
      "Dumbbell_Bicep_Curl",
      "Triceps_Pushdown",
      "Cable_Hammer_Curls_-_Rope_Attachment",
    ],
    description:
      "Curls and pushdowns in a straightforward three-movement session.",
  },
  {
    id: "legs-bodyweight",
    title: "Legs at home",
    focus: "legs",
    setting: "Bodyweight",
    sources: [
      "Bodyweight_Squat",
      "Bodyweight_Walking_Lunge",
      "Butt_Lift_Bridge",
    ],
    description:
      "Squats, walking lunges and bridges for a simple lower-body session.",
  },
  {
    id: "legs-dumbbells",
    title: "Dumbbell legs",
    focus: "legs",
    setting: "Dumbbells",
    sources: [
      "Dumbbell_Squat",
      "Dumbbell_Lunges",
      "Standing_Dumbbell_Calf_Raise",
    ],
    description:
      "Squats, lunges and calf raises for a complete lower-body focus.",
  },
  {
    id: "legs-gym",
    title: "Leg day essentials",
    focus: "legs",
    setting: "Gym",
    sources: [
      "Leg_Press",
      "Lying_Leg_Curls",
      "Leg_Extensions",
      "Seated_Calf_Raise",
    ],
    description: "Machine-based work for quads, hamstrings and calves.",
  },
  {
    id: "glutes-bodyweight",
    title: "Glutes at home",
    focus: "glutes",
    setting: "Bodyweight",
    sources: ["Butt_Lift_Bridge", "Single_Leg_Glute_Bridge", "Glute_Kickback"],
    description:
      "Start with bridges, then work through each side with control.",
  },
  {
    id: "glutes-gym",
    title: "Glutes & posterior chain",
    focus: "glutes",
    setting: "Gym",
    sources: [
      "Romanian_Deadlift",
      "Barbell_Glute_Bridge",
      "One-Legged_Cable_Kickback",
    ],
    description:
      "A hinge, a bridge and a cable movement. Learn loaded hinges with a trainer.",
  },
  {
    id: "core-bodyweight",
    title: "Core foundations",
    focus: "core",
    setting: "Bodyweight",
    sources: ["Dead_Bug", "Plank", "Crunches"],
    description:
      "Controlled repetitions and short holds. Quality before duration.",
  },
  {
    id: "core-gym",
    title: "Core gym session",
    focus: "core",
    setting: "Gym",
    sources: ["Cable_Crunch", "Dumbbell_Side_Bend", "Plank"],
    description:
      "Controlled cable and dumbbell work followed by a steady plank.",
  },
  {
    id: "full-body-home",
    title: "Full body at home",
    focus: "full_body",
    setting: "Bodyweight",
    sources: ["Bodyweight_Squat", "Pushups", "Butt_Lift_Bridge", "Plank"],
    description: "Four familiar movements to build a repeatable home routine.",
  },
  {
    id: "full-body-gym",
    title: "Full body gym",
    focus: "full_body",
    setting: "Gym",
    sources: [
      "Leg_Press",
      "Dumbbell_Bench_Press",
      "Seated_Cable_Rows",
      "Plank",
    ],
    description: "Train legs, push, pull and core in one balanced session.",
  },
];
