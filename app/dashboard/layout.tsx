"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/context/AuthContext";
import { useProgram } from "@/components/consumer/ProgramProvider";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { WorkoutProvider } from "@/components/workout/WorkoutProvider";
import { secondary } from "@/components/consumer/ui";
import { SessionRecovery } from "@/components/auth/SessionRecovery";
export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, isLoading, initializationError } = useAuth();
  const { program, loading, error, refresh } = useProgram();
  const router = useRouter();
  const path = usePathname();
  useEffect(() => {
    if (!isLoading && !user)
      router.replace(
        `/auth?mode=signin&next=${encodeURIComponent(window.location.pathname + window.location.search)}`,
      );
    else if (
      user &&
      !loading &&
      !error &&
      !program &&
      path !== "/dashboard/workout"
    )
      router.replace(
        path === "/dashboard"
          ? "/onboarding"
          : `/onboarding?next=${encodeURIComponent(window.location.pathname + window.location.search)}`,
      );
  }, [isLoading, user, program, loading, error, router, path]);
  if (initializationError)
    return <SessionRecovery message={initializationError} />;
  if (isLoading || !user || loading)
    return (
      <DashboardShell><div className="flex min-h-[50vh] flex-col justify-center" role="status"><p className="eyebrow">Your everyday trainer</p><h1 className="mt-3 text-3xl font-bold tracking-tight">Getting your day ready.</h1><p className="mt-3 text-sm text-primary-muted">Restoring your plan and saved workouts…</p></div></DashboardShell>
    );
  if (error && path !== "/dashboard/workout")
    return (
      <DashboardShell>
        <h1 className="text-2xl font-semibold">Let’s reconnect.</h1>
        <p className="my-4" role="alert">
          {error}
        </p>
        <button className={secondary} onClick={() => void refresh()}>
          Try again
        </button>
      </DashboardShell>
    );
  if (!program && path !== "/dashboard/workout")
    return (
      <p className="p-8" role="status">
        Opening your preferences…
      </p>
    );
  return (
    <WorkoutProvider>
      <DashboardShell>{children}</DashboardShell>
    </WorkoutProvider>
  );
}
