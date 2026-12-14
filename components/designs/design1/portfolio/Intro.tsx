import Image from "next/image";

const FACTS = [
  "Director of Software Engineering",
  "15 years shipping",
  "Dad",
  "Colorado",
];

const LINKS = [
  { label: "Play a game", href: "#games", primary: true },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/gentryriggen" },
  { label: "GitHub", href: "https://github.com/gentryriggen" },
];

export default function Intro() {
  return (
    <section
      aria-labelledby="intro-title"
      className="reveal mx-auto max-w-5xl px-4 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-10 sm:px-6 sm:pt-24 sm:pb-6"
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-8">
        <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-term-accent/60 shadow-[0_0_40px_color-mix(in_srgb,var(--term-accent)_25%,transparent)] sm:h-28 sm:w-28">
          <Image
            src="/gentry-riggen_web Medium.jpeg"
            alt="Gentry Riggen"
            width={112}
            height={112}
            unoptimized
            className="h-full w-full object-cover"
          />
        </div>
        <div>
          <h1
            id="intro-title"
            className="text-4xl font-bold tracking-tight text-term-fg sm:text-6xl"
          >
            Gentry Riggen
          </h1>
          <p className="mt-2 text-xl text-term-accent sm:text-2xl">
            I turn ideas into things you can click.
          </p>
        </div>
      </div>

      <p className="mt-8 max-w-3xl text-lg leading-relaxed text-term-text">
        I lead software engineering at{" "}
        <a
          href="https://jbrec.com"
          className="text-term-link underline decoration-term-link/40 underline-offset-4 hover:decoration-term-link"
        >
          John Burns Research and Consulting
        </a>
        , where we&apos;re rebuilding the platform and putting AI into the
        products our clients use every day. These days I don&apos;t write or
        review code myself. I describe what I want, and AI agents build it
        inside a harness of tests, checks and other agents reviewing their work.
      </p>

      <p className="mt-4 max-w-3xl text-lg leading-relaxed text-term-text">
        Outside work I&apos;m in Colorado with my family, and I build games for
        my boys. You can play them below.
      </p>

      <ul className="mt-6 flex flex-wrap gap-2 font-mono text-xs">
        {FACTS.map((fact) => (
          <li
            key={fact}
            className="rounded-full border border-term-border bg-term-bar/60 px-3 py-1 text-term-muted"
          >
            {fact}
          </li>
        ))}
      </ul>

      <div className="mt-8 flex flex-wrap gap-3">
        {LINKS.map((link) => (
          <a
            key={link.label}
            href={link.href}
            className={
              link.primary
                ? "rounded-lg bg-term-accent px-5 py-2.5 font-semibold text-term-bg transition hover:brightness-110"
                : "rounded-lg border border-term-border px-5 py-2.5 font-semibold text-term-fg transition hover:border-term-accent/60 hover:text-term-accent"
            }
          >
            {link.label}
            {link.primary ? " ↓" : " ↗"}
          </a>
        ))}
      </div>
    </section>
  );
}
