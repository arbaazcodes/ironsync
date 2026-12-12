"use client";
import { useState } from "react";
import Link from "next/link";
import { BookOpen, ChevronRight, FileText, LogOut, Shield, SlidersHorizontal, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/context/AuthContext";
import { useProgram } from "./ProgramProvider";
import {
  dietLabels,
  goalLabels,
  focusLabels,
  equipmentLabels,
  weekdayNames,
} from "@/lib/program/types";
import { PageHeading, Panel, SectionHeader, primary, secondary } from "./ui";
import { AudioSettings, useAudioPreferences } from "@/components/trainer/WorkoutSound";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export function ProfilePage() {
  const { user, signOut } = useAuth();
  const { program } = useProgram();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const audio = useAudioPreferences();
  if (!program) return null;
  const p = program.preferences;
  const name = typeof user?.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim() ? user.user_metadata.full_name.trim() : "Your profile";
  const rows: [string, string][] = [
    ["Goal", goalLabels[p.goal]],
    ["Focus", focusLabels[p.focus || "full_body"]],
    ["Experience", p.experience.charAt(0).toUpperCase() + p.experience.slice(1)],
    ["Training days", p.trainingDays.map((d) => weekdayNames[d].slice(0, 3)).join(", ")],
    ["Session length", `${p.duration} min`],
    ["Body", p.weightKg && p.heightCm ? `${p.weightKg} kg · ${p.heightCm} cm` : "Not set"],
    ["Equipment", p.equipment.map((e) => equipmentLabels[e]).join(", ") || "Bodyweight"],
    ["Food", dietLabels[p.diet]],
    ["Time zone", p.timeZone.replace(/_/g, " ")],
  ];

  async function leave() {
    setBusy(true);
    setError("");
    try {
      await signOut();
    } catch {
      setError("Could not sign out. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading title="Profile" />
      <section className="mb-6 flex items-center gap-4 rounded-[24px] bg-ink p-5 text-on-ink sm:p-6" aria-label="Account">
        <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-brand font-display text-3xl font-bold text-on-brand" aria-hidden="true">
          {name.slice(0, 1).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h2 className="truncate font-display text-2xl font-bold leading-tight">{name}</h2>
          <p className="mt-0.5 break-all text-sm text-ink-muted">{user?.email}</p>
          <p className="mt-2 inline-flex rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold">{goalLabels[p.goal]} · {p.trainingDays.length} days a week</p>
        </div>
      </section>

      <div className="grid items-start gap-6 md:grid-cols-2">
        <section aria-labelledby="plan-settings">
          <SectionHeader id="plan-settings" title="Your plan" />
          <Panel className="!p-0">
            <dl className="divide-y divide-border">
              {rows.map(([label, value]) => (
                <div key={label} className="flex min-h-[52px] items-center justify-between gap-5 px-5 py-3 text-sm">
                  <dt className="shrink-0 text-primary-muted">{label}</dt>
                  <dd className="text-right font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <div className="border-t border-border p-4">
              <Link href="/onboarding" className={primary + " w-full"}>
                <SlidersHorizontal size={17} aria-hidden="true" /> Update my plan
              </Link>
              <p className="mt-2 text-center text-xs text-primary-muted">Completed workouts stay in your calendar.</p>
            </div>
          </Panel>
        </section>

        <div className="space-y-6">
          <section aria-labelledby="app-settings">
            <SectionHeader id="app-settings" title="App settings" />
            <Panel>
              <div className="mb-4 flex min-h-11 items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold">Appearance</p>
                  <p className="text-xs text-primary-muted">Light or dark theme</p>
                </div>
                <ThemeToggle showLabel />
              </div>
              <div className="border-t border-border pt-4">
                <AudioSettings {...audio} />
                <p className="mt-2 text-xs leading-relaxed text-primary-muted">Sound settings stay on this device. Music starts when you begin or resume a workout.</p>
              </div>
            </Panel>
          </section>

          <section aria-labelledby="more-links">
            <SectionHeader id="more-links" title="More" />
            <Panel className="!py-1">
              <ul className="divide-y divide-border">
                {[
                  { href: "/exercises", label: "Exercise library", Icon: BookOpen },
                  { href: "/privacy", label: "Privacy policy", Icon: Shield },
                  { href: "/terms", label: "Terms of use", Icon: FileText },
                ].map(({ href, label, Icon }) => (
                  <li key={href}>
                    <Link href={href} className="flex min-h-[52px] items-center gap-3 text-sm font-semibold">
                      <Icon size={18} className="text-primary-muted" aria-hidden="true" />
                      <span className="flex-1">{label}</span>
                      <ChevronRight size={18} className="text-primary-muted" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </Panel>
          </section>

          <section aria-labelledby="account-actions" className="space-y-3">
            <h2 id="account-actions" className="sr-only">Account actions</h2>
            <button className={secondary + " w-full"} disabled={busy} onClick={() => void leave()}>
              <LogOut size={17} aria-hidden="true" /> {busy ? "Signing out…" : "Sign out"}
            </button>
            {error && <p role="alert" className="text-sm font-semibold text-danger">{error}</p>}
            <Link href="/delete-account" className="flex min-h-11 items-center justify-center gap-2 rounded-2xl text-sm font-semibold text-danger hover:bg-danger-muted">
              <Trash2 size={16} aria-hidden="true" /> Delete my account
            </Link>
          </section>
        </div>
      </div>
    </>
  );
}
