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
      <DashboardShell><div className="space-y-4" role="status" aria-label="Loading your plan"><div className="h-4 w-32 animate-pulse rounded bg-surface-elevated" /><div className="h-10 w-64 animate-pulse rounded-lg bg-surface-elevated" /><div className="h-72 animate-pulse rounded-[28px] bg-surface-elevated" /><div className="h-48 animate-pulse rounded-[20px] bg-surface-elevated" /><span className="sr-only">Restoring your plan and saved workouts…</span></div></DashboardShell>
    );
  if (error && path !== "/dashboard/workout")
    return (
      <DashboardShell>
        <h1 className="font-display text-4xl font-bold">Let’s reconnect</h1>
        <p className="my-4 text-primary-muted" role="alert">
          {error}
        </p>
        <button className={secondary} onClick={() => void refresh()}>
          Try again
        </button>
      </DashboardShell>
    );
  if (!program && path !== "/dashboard/workout")
    return (
      <div className="trainer-theme flex min-h-dvh items-center justify-center bg-background p-8 text-primary" role="status">
        <p className="text-sm font-semibold text-primary-muted">Opening your preferences…</p>
      </div>
    );
  return (
    <WorkoutProvider>
      <DashboardShell>{children}</DashboardShell>
    </WorkoutProvider>
  );
}
