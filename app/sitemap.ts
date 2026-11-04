import type { MetadataRoute } from "next";
import { PUBLISHED_EXERCISES } from "@/lib/exercises/catalog";
import { TRAINING_EXERCISES } from "@/lib/program/exercises";
const origin = "https://www.ironsync.online";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: origin, changeFrequency: "weekly", priority: 1 },
    { url: `${origin}/exercises`, changeFrequency: "weekly", priority: 0.9 },
    ...PUBLISHED_EXERCISES.map((exercise) => ({
      url: `${origin}/exercises/${exercise.id}`,
      lastModified: exercise.publication.checkedAt,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...TRAINING_EXERCISES.filter(
      (e) => !PUBLISHED_EXERCISES.some((p) => p.id === (e.guideSlug || e.id)),
    ).map((e) => ({
      url: `${origin}/exercises/${e.guideSlug || e.id}`,
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];
}
