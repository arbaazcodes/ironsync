"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  Dumbbell,
  Compass,
  UserRound,
  Utensils,
  MessageCircle,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { BrandMark } from "@/components/ui/BrandMark";

const tabs = [
  { name: "Train", href: "/dashboard", icon: Dumbbell },
  { name: "Explore", href: "/dashboard/explore", icon: Compass },
  { name: "Food", href: "/dashboard/nutrition", icon: Utensils },
  { name: "Progress", href: "/dashboard/calendar", icon: CalendarCheck2 },
  { name: "Profile", href: "/dashboard/profile", icon: UserRound },
];

function isSelected(path: string, name: string, href: string) {
  return (
    path === href ||
    (name === "Train" && ["/dashboard/plan", "/dashboard/ready"].includes(path)) ||
    (name === "Explore" &&
      ["/dashboard/explore/", "/dashboard/exercise/", "/dashboard/session"].some(
        (prefix) => path.startsWith(prefix),
      ))
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  if (path === "/dashboard/workout")
    return <div className="trainer-theme">{children}</div>;
  const onCoach = path === "/dashboard/coach";
  return (
    <div className="trainer-theme min-h-dvh bg-background text-primary">
      <a
        href="#app-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-surface focus:p-4"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-md supports-[backdrop-filter]:bg-background/75">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:h-16 sm:px-8">
          <Link
            href="/dashboard"
            className="flex min-h-11 items-center"
            aria-label="IronSync home"
          >
            <BrandMark />
          </Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-1 md:flex">
            {tabs.map((tab) => {
              const selected = isSelected(path, tab.name, tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  aria-current={selected ? "page" : undefined}
                  className={
                    "rounded-xl px-4 py-2.5 text-sm font-semibold transition-colors " +
                    (selected
                      ? "bg-primary text-background"
                      : "text-primary-muted hover:bg-surface-hover hover:text-primary")
                  }
                >
                  {tab.name}
                </Link>
              );
            })}
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/coach"
              aria-label="Chat with your coach"
              aria-current={onCoach ? "page" : undefined}
              className={
                "pressable flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold " +
                (onCoach
                  ? "bg-brand text-on-brand"
                  : "border border-border bg-surface text-primary hover:bg-surface-hover")
              }
            >
              <MessageCircle size={18} aria-hidden="true" />
              <span className="hidden sm:inline">Coach</span>
            </Link>
            <ThemeToggle />
          </div>
        </div>
      </header>
      <main
        id="app-content"
        tabIndex={-1}
        className="mx-auto w-full max-w-5xl px-4 pb-[calc(6.5rem+env(safe-area-inset-bottom))] pt-5 outline-none sm:px-8 sm:pt-8 md:pb-14"
      >
        {children}
      </main>
      <nav
        aria-label="Main mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-1.5 backdrop-blur-md md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5">
          {tabs.map((tab) => {
            const selected = isSelected(path, tab.name, tab.href);
            const Icon = tab.icon;
            return (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={selected ? "page" : undefined}
                className={
                  "group flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors " +
                  (selected ? "text-primary" : "text-primary-muted")
                }
              >
                <span
                  className={
                    "flex h-8 w-14 items-center justify-center rounded-full transition-colors " +
                    (selected ? "bg-brand text-on-brand" : "group-hover:bg-surface-hover")
                  }
                >
                  <Icon
                    className="h-5 w-5"
                    strokeWidth={selected ? 2.4 : 1.8}
                    aria-hidden="true"
                  />
                </span>
                {tab.name}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
