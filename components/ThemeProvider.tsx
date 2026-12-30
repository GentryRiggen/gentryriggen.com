"use client";

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import {
  DUNNO_PARENT_THEME_COLORS,
  fixedThemeColor,
  isDunnoParentPath,
} from "@/lib/theme/themeScript";
import { terminalThemeColor } from "@/lib/theme/terminalThemes";

export type Theme = "light" | "dark";

interface ThemeContextType {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [mounted, setMounted] = useState(false);

  // Initialize theme on mount
  // Note: setState calls in this effect are required for Next.js hydration.
  // This is a standard pattern and the linter warning can be safely ignored.
  useEffect(() => {
    const followsPhone = isDunnoParentPath(window.location.pathname);
    const savedTheme = followsPhone
      ? null
      : (localStorage.getItem("theme") as Theme | null);
    const system = window.matchMedia("(prefers-color-scheme: dark)");
    const prefersDark = system.matches;
    const initialTheme = savedTheme || (prefersDark ? "dark" : "light");

    // Required for Next.js hydration - sync with localStorage
    // These setState calls are necessary to sync client state with server render.
    // This is a standard pattern for theme initialization in Next.js apps.
    // eslint-disable-next-line -- setState in effect required for Next.js hydration
    setTheme(initialTheme);
    setMounted(true);

    const root = document.documentElement;
    if (initialTheme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }

    if (!followsPhone) return;
    // It gets dark outside while the page is open.
    const follow = () => setTheme(system.matches ? "dark" : "light");
    system.addEventListener?.("change", follow);
    return () => system.removeEventListener?.("change", follow);
  }, []);

  // Apply theme changes to the DOM and localStorage when theme state changes
  // This is the single source of truth for DOM/localStorage updates
  useEffect(() => {
    if (!mounted) return;

    const root = document.documentElement;
    const hasDark = root.classList.contains("dark");

    if (theme === "dark" && !hasDark) {
      root.classList.add("dark");
    } else if (theme === "light" && hasDark) {
      root.classList.remove("dark");
    }

    const { pathname } = window.location;
    const followsPhone = isDunnoParentPath(pathname);
    if (!followsPhone) localStorage.setItem("theme", theme);

    // Update theme-color meta tag for iOS Safari browser chrome (Ever Onward
    // and the games keep their own fixed color).
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute(
        "content",
        followsPhone
          ? DUNNO_PARENT_THEME_COLORS[theme]
          : (fixedThemeColor(pathname) ??
              terminalThemeColor(pathname) ??
              (theme === "dark" ? "#030712" : "#ffffff"))
      );
    }
  }, [theme, mounted]);

  const toggleTheme = useCallback(() => {
    // Only update state - the effect will handle DOM and localStorage updates
    setTheme((prevTheme) => (prevTheme === "dark" ? "light" : "dark"));
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
