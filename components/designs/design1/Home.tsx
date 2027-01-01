import { type ReactNode } from "react";
import ThemeMenu from "@/components/designs/design1/ThemeMenu";
import { TerminalThemeProvider } from "@/components/designs/design1/terminalTheme";

interface HomeProps {
  /** The intro and the portfolio, rendered on the server. */
  children: ReactNode;
}

/** The homepage shell, below app/page.tsx (which reads the changelogs). */
export default function Home({ children }: HomeProps) {
  return (
    <TerminalThemeProvider>
      <div className="relative min-h-[100dvh] bg-term-page font-sans text-term-fg transition-colors">
        <ThemeMenu />
        <main>{children}</main>
      </div>
    </TerminalThemeProvider>
  );
}
