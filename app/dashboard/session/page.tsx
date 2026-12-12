import { SessionBuilder } from "@/components/trainer/SessionBuilder";
export const metadata = { title: "Review workout", robots: { index: false } };
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ routine?: string; exercises?: string }>;
}) {
  const params = await searchParams;
  const routine =
    typeof params.routine === "string" ? params.routine : undefined;
  const ids =
    typeof params.exercises === "string"
      ? params.exercises.split(",").slice(0, 12)
      : [];
  return (
    <SessionBuilder
      key={routine || ids.join(",")}
      routineId={routine}
      exerciseIds={ids}
    />
  );
}
