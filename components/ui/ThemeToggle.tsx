"use client";

import React from "react";
import { useTheme } from "@/lib/context/ThemeContext";
import { Sun, Moon } from "lucide-react";

interface ThemeToggleProps {
  className?: string;
  showLabel?: boolean;
}

export function ThemeToggle({
  className = "",
  showLabel = false,
}: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      onClick={toggleTheme}
      type="button"
      className={`relative inline-flex min-h-11 min-w-11 items-center justify-center gap-2 p-2 rounded-xl border border-border bg-surface hover:bg-surface-hover text-primary transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-accent active:scale-95 ${className}`}
      aria-label={isDark ? "Switch to Light theme" : "Switch to Dark theme"}
      title={isDark ? "Switch to Light theme" : "Switch to Dark theme"}
    >
      <div className="relative w-[18px] h-[18px] flex items-center justify-center">
        {isDark ? (
          <Sun className="w-[18px] h-[18px]" aria-hidden="true" />
        ) : (
          <Moon className="w-[18px] h-[18px]" aria-hidden="true" />
        )}
      </div>
      {showLabel && (
        <span className="text-sm font-semibold">
          {isDark ? "Light mode" : "Dark mode"}
        </span>
      )}
    </button>
  );
}
