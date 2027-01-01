import Image from "next/image";
import { MAIN_BUTTON, TEXT_LINK } from "./styles";

const LINKS = [
  { label: "LinkedIn", href: "https://www.linkedin.com/in/gentryriggen" },
  { label: "GitHub", href: "https://github.com/gentryriggen" },
];

export default function Intro() {
  return (
    <section
      aria-labelledby="intro-title"
      className="mx-auto grid max-w-6xl grid-cols-[4.5rem_1fr] items-center gap-x-4 px-5 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-10 sm:px-8 sm:pt-14 lg:grid-cols-[1fr_21rem] lg:gap-x-16 lg:pt-20 lg:pb-16"
    >
      <div className="size-18 overflow-hidden rounded-2xl lg:order-2 lg:row-span-2 lg:size-84 lg:rounded-[2rem]">
        <Image
          src="/gentry-riggen_web Medium.jpeg"
          alt="Gentry Riggen"
          width={640}
          height={605}
          priority
          unoptimized
          className="size-full object-cover object-[52%_30%]"
        />
      </div>
      <div className="pr-14 lg:order-1 lg:self-end lg:pr-0">
        <h1
          id="intro-title"
          className="text-xl leading-tight font-semibold text-term-fg sm:text-2xl"
        >
          Gentry Riggen
        </h1>
        <p className="mt-0.5 text-base leading-snug text-term-muted sm:text-lg">
          Director of Software Engineering
        </p>
      </div>
      <div className="col-span-2 mt-8 lg:order-3 lg:col-span-1 lg:mt-6 lg:self-start">
        <p className="max-w-[13ch] text-[clamp(2.75rem,12.5vw,5.25rem)] leading-[.98] font-bold tracking-[-.045em] text-balance text-term-fg sm:max-w-[15ch] lg:text-[5.25rem]">
          I turn ideas into things you can{" "}
          <a
            href="/games"
            aria-label="click. Play my games"
            className="text-term-accent decoration-[.06em] underline-offset-[.12em] hover:underline"
          >
            click.
          </a>
        </p>
        <p className="mt-7 max-w-[62ch] text-lg leading-relaxed text-pretty text-term-text">
          I lead software engineering at{" "}
          <a href="https://jbrec.com" className={TEXT_LINK}>
            John Burns Research and Consulting
          </a>
          , where we&apos;re rebuilding the platform and putting AI into the
          products our clients use every day. I don&apos;t write or review code
          myself these days: I describe what I want, and AI agents build it
          inside a harness of tests, checks and other agents reviewing their
          work.
        </p>
        <p className="mt-4 max-w-[62ch] text-lg leading-relaxed text-pretty text-term-text">
          Outside work I&apos;m in Colorado with my family, building games for
          my boys.
        </p>
        <div className="mt-8 flex flex-wrap gap-2 sm:gap-3">
          <a href="/games" className={`min-h-12 px-4.5 sm:px-6 ${MAIN_BUTTON}`}>
            Play a game
          </a>
          {LINKS.map((link) => (
            <a
              key={link.label}
              href={link.href}
              className="inline-flex min-h-12 items-center rounded-full border border-term-border px-4.5 font-semibold sm:px-6 text-term-fg transition-colors hover:border-term-accent hover:text-term-accent"
            >
              {link.label}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
