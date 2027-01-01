import { type ReactNode } from "react";
import ThemeMenu from "@/components/designs/design1/ThemeMenu";
import { TerminalThemeProvider } from "@/components/designs/design1/terminalTheme";

interface HomeProps {
  /** The visual portfolio, rendered on the server below the intro. */
  children?: ReactNode;
  /** The portfolio's intro, at the top of the page. */
  intro?: ReactNode;
}

/** The homepage shell, below app/page.tsx (which reads the changelogs). */
export default function Home({ children, intro }: HomeProps) {
  return (
    <TerminalThemeProvider>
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

        <main>
          <div className="relative z-10 font-sans">{intro}</div>
          {children}
        </main>
      </div>
    </TerminalThemeProvider>
  );
}
