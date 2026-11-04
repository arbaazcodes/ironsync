import { AuthCard } from "@/components/auth/AuthCard";
import { AuthWelcome } from "@/components/auth/AuthWelcome";
export const metadata = {
  title: "IronSync — Your daily training plan",
  description: "Choose your goal, follow a workout with exercise photos, plan your meals, and keep track of training days.",
  alternates: { canonical: "/" },
};
export default function HomePage() {
  return <AuthWelcome home><AuthCard headingLevel={2} initialMode="signin" /></AuthWelcome>;
}
