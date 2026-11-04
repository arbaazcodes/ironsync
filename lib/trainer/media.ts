/** Original procedural illustrations. Source and reproduction: tools/exercise-media/. */
const animated = new Set([
  "arm-circles",
  "bodyweight-squat",
  "standing-dumbbell-curl",
  "recovery-breathing",
]);
export function movementMedia(id: string) {
  return animated.has(id)
    ? {
        video: `/trainer/movements/${id}/demo.mp4`,
        poster: `/trainer/movements/${id}/poster.webp`,
      }
    : null;
}
