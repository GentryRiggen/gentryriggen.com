import type { ReactNode } from "react";

interface SectionProps {
  id: string;
  /** Small terminal-style label above the heading, e.g. "play". */
  label: string;
  title: string;
  children: ReactNode;
}

/** One band of the homepage portfolio, below the terminal. */
export default function Section({ id, label, title, children }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="reveal mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20"
    >
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-term-accent">
        {"// "}
        {label}
      </p>
      <h2
        id={`${id}-title`}
        className="mt-2 text-2xl font-bold tracking-tight text-term-fg sm:text-4xl"
      >
        {title}
      </h2>
      <div className="mt-8 sm:mt-10">{children}</div>
    </section>
  );
}
