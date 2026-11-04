export type ExerciseDemo = { exerciseId: string; src: string; poster: string; provenance: string; status: "sample" | "approved"; review: string };
// A generated clip must match the exact exercise and pass movement review before
// it can appear as an instructional demo. Never reuse one clip for other lifts.
export const EXERCISE_DEMOS: ExerciseDemo[] = [{
  exerciseId: "bodyweight-squat",
  src: "/trainer/demos/bodyweight-squat-sample-v2.mp4",
  poster: "/trainer/demos/bodyweight-squat-sample-v2.jpg",
  provenance: "Google Flow · Veo 3.1 Fast · 4 November 2026 · 20 credits",
  status: "sample",
  review: "Second sample failed movement review: a duplicate trainer appears in the background and the squat includes an extra pulse. Kept for comparison only; not an exercise guide. The original is fitted inside a square to keep the main trainer visible.",
}, {
  exerciseId: "bodyweight-squat",
  src: "/trainer/demos/bodyweight-squat-sample.mp4",
  poster: "/trainer/demos/bodyweight-squat-sample.jpg",
  provenance: "Google Flow · Veo 3.1 Fast · 29 October 2026",
  status: "sample",
  review: "Visual-style sample only. Depth and repetition consistency need improvement before instructional use.",
}];
export function reviewedExerciseDemo(id: string) { return EXERCISE_DEMOS.find(demo => demo.exerciseId === id && demo.status === "approved"); }
