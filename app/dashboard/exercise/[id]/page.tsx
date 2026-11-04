import { notFound } from "next/navigation";
import { trainingExercise } from "@/lib/program/exercises";
import { ExerciseDetail } from "@/components/trainer/ExerciseDetail";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!trainingExercise(id)) notFound();
  return <ExerciseDetail exerciseId={id} />;
}
