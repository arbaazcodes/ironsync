"use client";
import Link from "next/link";
import { RefreshCw } from "lucide-react";
import { primary, secondary } from "@/components/consumer/ui";
export function SessionRecovery({ message }: { message: string }) {
  return (
    <div className="trainer-theme flex min-h-dvh items-center justify-center bg-background px-5 text-primary">
      <div className="max-w-sm rounded-3xl border border-border bg-surface p-7">
        <h1 className="text-2xl font-bold">Let’s reconnect.</h1>
        <p
          role="alert"
          className="my-4 text-sm leading-relaxed text-primary-muted"
        >
          {message}
        </p>
        <button
          className={primary + " w-full"}
          onClick={() => window.location.reload()}
        >
          <RefreshCw size={17} />
          Reload securely
        </button>
        <Link href="/exercises" className={secondary + " mt-3 w-full"}>
          Browse exercises meanwhile
        </Link>
      </div>
    </div>
  );
}
