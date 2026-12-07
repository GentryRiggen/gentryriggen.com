"use client";

import { useState, useCallback, type ReactNode } from "react";
import { ShippedProvider } from "@/components/designs/design1/ShippedContext";
import type { ShippedSummary } from "@/components/designs/design1/releases";
import Terminal from "@/components/designs/design1/Terminal";
import ThemeMenu from "@/components/designs/design1/ThemeMenu";
import { TerminalThemeProvider } from "@/components/designs/design1/terminalTheme";

type TerminalState = "normal" | "fullscreen" | "minimized" | "killed";

interface HomeProps {
  shipped: ShippedSummary;
  /** The visual portfolio, rendered on the server and shown below the terminal. */
  children?: ReactNode;
  /** The portfolio's intro: above the terminal on phones, below it from sm. */
  intro?: ReactNode;
}

/** The homepage, below app/page.tsx (which reads the changelogs). */
export default function Home({ shipped, children, intro }: HomeProps) {
  return (
    <ShippedProvider shipped={shipped}>
      <TerminalThemeProvider>
        <HomeContent intro={intro}>{children}</HomeContent>
      </TerminalThemeProvider>
    </ShippedProvider>
  );
}

function HomeContent({
  children,
  intro,
}: {
  children?: ReactNode;
  intro?: ReactNode;
}) {
  const [terminalState, setTerminalState] = useState<TerminalState>("normal");
  // Bumped when a closed terminal is reopened: a fresh program replays the
  // boot. Minimize and fullscreen keep the same running terminal.
  const [terminalKey, setTerminalKey] = useState(0);

  const handleKill = useCallback(() => {
    setTerminalState("killed");
  }, []);

  const handleMinimize = useCallback(() => {
    setTerminalState("minimized");
  }, []);

  const handleFullscreen = useCallback(() => {
    setTerminalState((prev) =>
      prev === "fullscreen" ? "normal" : "fullscreen"
    );
  }, []);

  const handleRelaunch = useCallback(() => {
    if (terminalState === "killed") setTerminalKey((prev) => prev + 1);
    setTerminalState("normal");
  }, [terminalState]);

  const isHidden = terminalState === "minimized" || terminalState === "killed";

  return (
    <div className="min-h-[100dvh] bg-term-page text-term-fg transition-colors font-mono">
      {/* Subtle scanline overlay for CRT effect in dark mode */}
      <div
        className="home-scanlines fixed inset-0 pointer-events-none z-10 opacity-0 dark:opacity-[0.03]"
        aria-hidden="true"
      />

      {/* Background grid pattern */}
      <div
        className="home-grid fixed inset-0 pointer-events-none z-0 opacity-[0.03] dark:opacity-[0.04]"
        aria-hidden="true"
      />

      <ThemeMenu />

      {/* Dock-style relaunch UI — shown at bottom center when minimized or killed */}
      {isHidden && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20">
          <button
            type="button"
            onClick={handleRelaunch}
            className="animate-scaleUp group flex flex-col items-center gap-2 px-5 py-3 rounded-2xl border border-term-border bg-term-bar/80 backdrop-blur-sm hover:border-term-accent/60 hover:shadow-[0_0_30px_color-mix(in_srgb,var(--term-accent)_20%,transparent)] transition-all duration-300 cursor-pointer hover:scale-110"
          >
            {/* Mini terminal icon */}
            <div className="w-12 h-9 rounded border border-term-border overflow-hidden">
              <div className="flex items-center gap-0.5 px-1.5 py-0.5 bg-term-bar border-b border-term-border">
                <div className="w-1 h-1 rounded-full bg-red-500/60" />
                <div className="w-1 h-1 rounded-full bg-yellow-500/60" />
                <div className="w-1 h-1 rounded-full bg-green-500/60" />
              </div>
              <div className="p-1 bg-term-bg">
                <div className="w-4 h-0.5 bg-term-ok/60 rounded-full mb-0.5" />
                <div className="w-3 h-0.5 bg-term-ok/40 rounded-full" />
              </div>
            </div>
            <p className="text-[10px] font-mono text-term-muted group-hover:text-term-accent transition-colors">
              {terminalState === "killed" ? "Closed" : "Minimized"}
            </p>
          </button>
        </div>
      )}

      {/* Phones lead with the visual intro so the page reads as a page, not
          a full-screen app; from sm the terminal comes first. */}
      <div className="flex flex-col">
        <div className="order-1 sm:order-2 relative z-10 font-sans">
          {intro}
        </div>

        {/* One terminal for normal, fullscreen and minimized, so it keeps
          running (and keeps its history) like a real program. Closing it
          ends the program. */}
        {terminalState !== "killed" && (
          <main
            className={
              terminalState === "fullscreen"
                ? "fixed inset-0 z-50 bg-term-page flex flex-col"
                : `order-2 sm:order-1 relative z-10 w-full h-[70svh] min-h-[420px] max-w-3xl mx-auto px-0 sm:px-6 sm:pt-10 sm:h-[min(72svh,740px)] flex flex-col ${terminalState === "minimized" ? "hidden" : ""}`
            }
          >
            {terminalState === "normal" && (
              <p className="sm:hidden shrink-0 px-4 pb-3 text-xs uppercase tracking-[0.2em] text-term-accent">
                {"// or poke around my terminal"}
              </p>
            )}
            <Terminal
              key={terminalKey}
              onKill={handleKill}
              onMinimize={handleMinimize}
              onFullscreen={handleFullscreen}
              isFullscreen={terminalState === "fullscreen"}
              isActive={terminalState !== "minimized"}
            />

            {terminalState === "normal" && (
              <a
                href="#intro-title"
                className="hidden sm:inline-flex shrink-0 self-center items-center gap-2 mt-4 rounded-full border border-term-accent/50 bg-term-bar/60 px-4 py-2 text-xs text-term-accent hover:bg-term-bar hover:border-term-accent transition-colors"
              >
                <span
                  aria-hidden="true"
                  className="inline-block motion-safe:animate-bounce"
                >
                  ↓
                </span>
                the visual tour: games, live stats, career
              </a>
            )}
          </main>
        )}

        <div className="order-3">{children}</div>
      </div>
    </div>
  );
}
