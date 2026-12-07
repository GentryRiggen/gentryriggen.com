import { CAREER } from "./careerData";

export default function Career() {
  return (
    <ol className="relative ml-2 border-l border-term-border">
      {CAREER.map((stop) => (
        <li key={stop.company} className="relative pb-10 pl-8 last:pb-0">
          <span
            aria-hidden="true"
            className={`absolute top-1.5 -left-[7px] h-3.5 w-3.5 rounded-full border-2 ${
              stop.current
                ? "border-term-accent bg-term-accent shadow-[0_0_16px_var(--term-accent)]"
                : "border-term-border bg-term-page"
            }`}
          />
          <p className="font-mono text-xs uppercase tracking-widest text-term-muted">
            {stop.role}
            {stop.current && <span className="ml-2 text-term-accent">now</span>}
          </p>
          <h3 className="mt-1 text-xl font-semibold text-term-fg">
            {stop.company}
          </h3>
          <p className="mt-2 max-w-2xl leading-relaxed text-term-text">
            {stop.summary}
          </p>
        </li>
      ))}
    </ol>
  );
}
