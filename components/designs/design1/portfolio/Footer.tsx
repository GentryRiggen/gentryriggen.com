export default function Footer() {
  return (
    <footer className="mx-auto max-w-5xl px-4 pt-6 pb-[calc(2.5rem+env(safe-area-inset-bottom))] sm:px-6">
      <div className="reveal rounded-2xl border border-term-border bg-term-bar/40 p-6 sm:p-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-term-accent">
          {"// off the clock"}
        </p>
        <p className="mt-3 text-lg text-term-text">
          CrossFit every weekday. I can walk on my hands. Golf, when
          nobody&apos;s keeping score. Serious about cheeseburgers. Dad jokes on
          request.
        </p>
        <p className="mt-3 text-lg text-term-text">
          Always up for talking shop about AI and leading teams, or hearing what
          you&apos;re building. LinkedIn is the fastest way to reach me.
        </p>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 font-semibold">
          <a
            href="https://www.linkedin.com/in/gentryriggen"
            className="text-term-link hover:underline"
          >
            LinkedIn ↗
          </a>
          <a
            href="https://github.com/gentryriggen"
            className="text-term-link hover:underline"
          >
            GitHub ↗
          </a>
          <a href="/llms.txt" className="text-term-link hover:underline">
            llms.txt, for AI agents
          </a>
        </div>
      </div>
      <div className="mt-8 text-center font-mono text-xs text-term-faint">
        <p>&copy; {new Date().getFullYear()} Gentry Riggen</p>
        <p className="mt-1 text-[10px]">
          Protected by reCAPTCHA: Google&apos;s{" "}
          <a
            href="https://policies.google.com/privacy"
            className="underline underline-offset-2"
          >
            Privacy Policy
          </a>{" "}
          and{" "}
          <a
            href="https://policies.google.com/terms"
            className="underline underline-offset-2"
          >
            Terms
          </a>{" "}
          apply.
        </p>
      </div>
    </footer>
  );
}
