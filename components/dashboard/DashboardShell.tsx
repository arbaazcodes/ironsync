"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Activity,
  CalendarDays,
  Dumbbell,
  Compass,
  UserRound,
  Utensils,
  MessageCircle,
} from "lucide-react";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
const tabs = [
  { name: "Train", href: "/dashboard", icon: Dumbbell },
  { name: "Explore", href: "/dashboard/explore", icon: Compass },
  { name: "Food", href: "/dashboard/nutrition", icon: Utensils },
  { name: "Progress", href: "/dashboard/calendar", icon: CalendarDays },
  { name: "Profile", href: "/dashboard/profile", icon: UserRound },
];
export function DashboardShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const selectedTab = (name: string, href: string) =>
    path === href ||
    (name === "Train" &&
      ["/dashboard/plan", "/dashboard/ready"].includes(path)) ||
    (name === "Explore" &&
      [
        "/dashboard/explore/",
        "/dashboard/exercise/",
        "/dashboard/session",
      ].some((prefix) => path.startsWith(prefix)));
  if (path === "/dashboard/workout")
    return <div className="trainer-theme">{children}</div>;
  return (
    <div className="trainer-theme min-h-dvh bg-background text-primary">
      <a href="#app-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-surface focus:p-4">Skip to content</a>
      <header className="sticky top-0 z-30 border-b border-border bg-surface pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <Link
            href="/dashboard"
            className="flex min-h-11 items-center gap-2.5 text-lg font-bold tracking-tight"
            aria-label="IronSync Train"
          >
            <Activity className="h-6 w-6 text-accent" aria-hidden="true" />
            IronSync
            <span className="ml-2 hidden whitespace-nowrap border-l border-border pl-3 text-xs font-normal text-primary-muted lg:inline">
              YOUR EVERYDAY TRAINER
            </span>
          </Link>
          <nav
            aria-label="Main navigation"
            className="hidden items-center gap-1 md:flex"
          >
            {tabs.map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={
                  selectedTab(tab.name, tab.href) ? "page" : undefined
                }
                className={
                  "rounded-lg px-4 py-3 text-sm font-medium " +
                  (selectedTab(tab.name, tab.href)
                    ? "bg-accent-muted text-accent"
                    : "text-primary-muted hover:text-primary")
                }
              >
                {tab.name}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1"><Link href="/dashboard/coach" aria-label="Chat with your trainer" aria-current={path === "/dashboard/coach" ? "page" : undefined} className={`flex min-h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-bold ${path === "/dashboard/coach" ? "bg-accent text-white" : "bg-accent-muted text-accent"}`}><MessageCircle size={18} /><span className="hidden sm:inline">Coach</span></Link><ThemeToggle /></div>
        </div>
      </header>
      <main id="app-content" tabIndex={-1} className="mx-auto w-full max-w-5xl px-5 pb-28 pt-6 outline-none sm:px-8 sm:pt-9 md:pb-12">
        {children}
      </main>
      <nav
        aria-label="Main mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface px-2 pb-[max(env(safe-area-inset-bottom),0.4rem)] pt-2 md:hidden"
      >
        {tabs.map((tab) => {
          const selected = selectedTab(tab.name, tab.href);
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={selected ? "page" : undefined}
              className={
                "flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-medium " +
                (selected ? "bg-accent-muted text-accent" : "text-primary-muted")
              }
            >
              <Icon
                className="h-5 w-5"
                strokeWidth={selected ? 2.3 : 1.7}
                aria-hidden="true"
              />
              {tab.name}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
