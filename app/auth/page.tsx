import { AuthCard } from "@/components/auth/AuthCard";
import { AuthWelcome } from "@/components/auth/AuthWelcome";
export const metadata = {
  title: "Your training starts here",
  description: "Sign in, choose your goals, and get your workout and meal plan.",
  robots: { index: false, follow: true },
};
export default async function AuthPage({ searchParams }: { searchParams: Promise<{ mode?: string; next?: string; error?: string }> }) {
  const params = await searchParams;
  return <AuthWelcome><AuthCard key={params.mode} initialMode={params.mode === "signup" ? "signup" : params.mode === "reset" ? "reset" : "signin"} next={params.next} callbackError={Boolean(params.error)} /></AuthWelcome>;
}
