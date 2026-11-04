import { ExplorePage } from "@/components/trainer/ExplorePage";
import { TRAINING_EXERCISES } from "@/lib/program/exercises";
export default function Page() {
  return <ExplorePage exerciseCount={TRAINING_EXERCISES.length} />;
}
