import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRight, ChevronRight } from "lucide-react";

/* Shared consumer UI primitives. Colors come only from design tokens
   (app/globals.css); keep touch targets ≥ 44px. */

export const field =
  "mt-2 min-h-12 w-full rounded-xl border border-border bg-surface px-3.5 py-2 text-base text-primary outline-none transition-colors placeholder:text-primary-dim hover:border-border-hover focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/30";

export const primary =
  "pressable inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-brand px-5 py-3.5 text-[15px] font-bold text-on-brand hover:bg-brand-hover disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background";

export const secondary =
  "pressable inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-border bg-surface px-4 py-3 text-sm font-semibold text-primary hover:border-border-hover hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent";

export const ghost =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-primary-muted hover:bg-surface-hover hover:text-primary disabled:opacity-45";

export const chip =
  "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-xs font-semibold text-primary-muted";

/** Segmented control option classes. */
export function segment(selected: boolean) {
  return (
    "pressable min-h-11 rounded-xl px-3 text-sm font-bold transition-colors " +
    (selected
      ? "bg-surface text-primary shadow-card ring-1 ring-border"
      : "text-primary-muted hover:text-primary")
  );
}
export const segmentTrack =
  "grid gap-1 rounded-2xl bg-surface-elevated p-1";

export function PageHeading({
  eyebrow,
  title,
  action,
  description,
}: {
  eyebrow?: string;
  title: string;
  action?: ReactNode;
  description?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-col items-start justify-between gap-3 sm:mb-8 sm:flex-row sm:items-end sm:gap-4">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
        <h1 className="font-display text-[34px] font-bold leading-[1.05] tracking-tight sm:text-5xl">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-primary-muted">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}

export function SectionHeader({
  title,
  eyebrow,
  action,
  id,
}: {
  title: string;
  eyebrow?: string;
  action?: ReactNode;
  id?: string;
}) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow && <p className="eyebrow mb-1">{eyebrow}</p>}
        <h2 id={id} className="text-lg font-bold tracking-tight">
          {title}
        </h2>
      </div>
      {action}
    </div>
  );
}

export function Panel({
  children,
  className = "",
  as: Tag = "section",
}: {
  children: ReactNode;
  className?: string;
  as?: "section" | "div" | "article";
}) {
  return <Tag className={"app-panel p-5 sm:p-6 " + className}>{children}</Tag>;
}

export function Stat({
  label,
  value,
  unit,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  tone?: "default" | "ink";
}) {
  return (
    <div className="min-w-0">
      <p
        className={
          "font-display text-3xl font-bold leading-none tabular " +
          (tone === "ink" ? "text-on-ink" : "text-primary")
        }
      >
        {value}
        {unit && (
          <span
            className={
              "ml-1 font-sans text-xs font-semibold " +
              (tone === "ink" ? "text-ink-muted" : "text-primary-muted")
            }
          >
            {unit}
          </span>
        )}
      </p>
      <p
        className={
          "mt-1.5 text-xs font-medium " +
          (tone === "ink" ? "text-ink-muted" : "text-primary-muted")
        }
      >
        {label}
      </p>
    </div>
  );
}

export function TextLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <Link
      className="inline-flex min-h-11 items-center gap-1.5 text-sm font-bold text-accent underline-offset-4 hover:underline"
      href={href}
    >
      {children}
      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
    </Link>
  );
}

export function ListLink({
  href,
  icon,
  title,
  detail,
}: {
  href: string;
  icon: ReactNode;
  title: string;
  detail?: string;
}) {
  return (
    <Link
      href={href}
      className="group flex min-h-[72px] items-center gap-4 py-3 transition-colors"
    >
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-accent-muted text-accent">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-bold">{title}</span>
        {detail && (
          <span className="mt-0.5 block text-xs leading-relaxed text-primary-muted">
            {detail}
          </span>
        )}
      </span>
      <ChevronRight
        size={18}
        className="shrink-0 text-primary-muted transition-transform group-hover:translate-x-0.5"
        aria-hidden="true"
      />
    </Link>
  );
}
