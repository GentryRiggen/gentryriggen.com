import type { ReactNode } from "react";

interface SectionProps {
  id: string;
  title: string;
  children: ReactNode;
}

/** One part of the homepage: its title beside it, or above on a phone. */
export default function Section({ id, title, children }: SectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className="mx-auto grid max-w-6xl gap-x-16 gap-y-6 px-5 pt-16 sm:px-8 sm:pt-24 lg:grid-cols-[16rem_1fr]"
    >
      <h2
        id={`${id}-title`}
        className="text-3xl leading-[1.08] font-bold tracking-[-.03em] text-balance text-term-fg sm:text-4xl"
      >
        {title}
      </h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
