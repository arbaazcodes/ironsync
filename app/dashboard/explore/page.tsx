import { ExplorePage } from "@/components/trainer/ExplorePage";
import { TRAINING_EXERCISES } from "@/lib/program/exercises";
export const metadata = { title: "Explore", robots: { index: false } };
export default function Page() {
  return <ExplorePage exerciseCount={TRAINING_EXERCISES.length} />;
}
