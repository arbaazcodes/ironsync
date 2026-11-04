"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

import { storedTheme, type Theme } from "@/lib/theme";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Default to light mode (pure white background) as requested
  const [theme, setThemeState] = useState<Theme>("light");

  useEffect(() => {
    const sync = () => {
      const saved = storedTheme(window.localStorage);
      setThemeState(saved);
      applyTheme(saved);
    };
    try { sync(); } catch { applyTheme("light"); }
    const changed = (event: StorageEvent) => {
      if (event.key === "ironsync-theme" || event.key === null) sync();
    };
    window.addEventListener("storage", changed);
    return () => window.removeEventListener("storage", changed);
  }, []);

  const applyTheme = (targetTheme: Theme) => {
    const root = document.documentElement;
    root.style.colorScheme = targetTheme;
    if (targetTheme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
    } else {
      root.classList.remove("dark");
      root.classList.add("light");
    }

    // Update viewport theme-color meta tag
    const metaThemeColor = document.querySelector("meta[name='theme-color']");
    if (metaThemeColor) {
      metaThemeColor.setAttribute(
        "content",
        targetTheme === "dark" ? "#0C0C0C" : "#F7F7F5"
      );
    }
  };

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
    try { localStorage.setItem("ironsync-theme", newTheme); } catch { /* Theme still works without storage. */ }
    applyTheme(newTheme);
  };

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
  };

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
