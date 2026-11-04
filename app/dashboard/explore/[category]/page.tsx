import { notFound } from "next/navigation";
import { CategoryPage } from "@/components/trainer/CategoryPage";
import { BODY_PARTS, ROUTINES, routineDay, routineExercises } from "@/lib/trainer/routines";
export default async function Page({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  if (!BODY_PARTS.some((p) => p.id === category)) notFound();
  const workouts = ROUTINES.filter(r => r.focus === category).map(r => {
    const moves = routineExercises(r);
    return { id: r.id, title: r.title, setting: r.setting, description: r.description, minutes: routineDay(r).minutes, count: moves.length, images: moves.slice(0, 3).map(e => ({ id: e.id, name: e.name, src: e.images[0] })) };
  });
  return <CategoryPage category={category} workouts={workouts} />;
}
