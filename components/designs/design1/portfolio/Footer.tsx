import { MAIN_BUTTON } from "./styles";

const LINK = "underline underline-offset-4 hover:text-term-fg";

export default function Footer() {
  return (
    <footer className="mx-auto max-w-6xl px-5 pt-20 pb-[calc(2.5rem+env(safe-area-inset-bottom))] sm:px-8 sm:pt-32">
      <h2 className="max-w-[18ch] text-4xl leading-[1.02] font-bold tracking-[-.04em] text-balance text-term-fg sm:text-6xl">
        Tell me what you&apos;re building.
      </h2>
      <p className="mt-5 max-w-[58ch] text-lg leading-relaxed text-pretty text-term-text">
        I&apos;m always up for talking shop about AI and leading teams. Off the
        clock it&apos;s CrossFit, golf when nobody&apos;s keeping score, and
        cheeseburgers, which I take seriously. I can walk on my hands. Dad jokes
        on request.
      </p>
      <a
        href="https://www.linkedin.com/in/gentryriggen"
        className={`mt-7 min-h-13 px-7 text-lg ${MAIN_BUTTON}`}
      >
        Message me on LinkedIn
      </a>
      <div className="mt-20 flex flex-col gap-x-8 gap-y-2 border-t border-term-border pt-6 text-sm leading-relaxed text-term-muted sm:flex-row sm:justify-between">
        <p className="shrink-0">
          <span>&copy; {new Date().getFullYear()} Gentry Riggen</span>
          {" · "}
          <a href="/llms.txt" className={LINK}>
            For AI agents
          </a>
        </p>
        <p>
          Protected by reCAPTCHA: Google&apos;s{" "}
          <a href="https://policies.google.com/privacy" className={LINK}>
            Privacy Policy
          </a>{" "}
          and{" "}
          <a href="https://policies.google.com/terms" className={LINK}>
            Terms
          </a>{" "}
          apply.
        </p>
      </div>
    </footer>
  );
}
