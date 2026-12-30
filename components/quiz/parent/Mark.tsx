import type { ReactNode } from "react";
import type { RoundSummary } from "@/lib/quiz/api";
import {
  finalResult,
  tally,
  wentWords,
  type Choices,
} from "@/lib/quiz/client/parentReview";
import { DECIDED, RESULT_WORDS } from "@/lib/quiz/client/parentWords";
import { SOFT } from "./look";

type Result = keyof typeof RESULT_WORDS;

interface MarkProps {
  /** null: never settled, or never asked. */
  result: Result | null;
  className?: string;
}

/**
 * How a question went, the same everywhere: full and ticked for knew it, half
 * for learned it, empty for not yet, and a "?" while it waits for a grown-up.
 * The shape says it without the colour. Its words are always beside it.
 */
export default function Mark({ result, className = "size-5" }: MarkProps) {
  const ring = "fill-none stroke-dunno-soft dark:stroke-[#a6bcba]";
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      {result === "knew" && (
        <>
          <circle cx="12" cy="12" r="11" className="fill-[#3fae9f]" />
          <path
            d="M6.8 12.6l3.5 3.5 7-7.6"
            className="fill-none stroke-dunno-ink stroke-[2.8]"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {result === "learned" && (
        <>
          <circle
            cx="12"
            cy="12"
            r="10"
            className="fill-none stroke-[#3f8fd6] stroke-2 dark:stroke-[#8abdf3]"
          />
          <path
            d="M12 2a10 10 0 0 0 0 20z"
            className="fill-[#3f8fd6] dark:fill-[#8abdf3]"
          />
        </>
      )}
      {result === "not_yet" && (
        <circle cx="12" cy="12" r="10" className={`${ring} stroke-2`} />
      )}
      {result === "needs_parent" && (
        <>
          <circle cx="12" cy="12" r="11" className="fill-dunno-sun" />
          <path
            d="M9 9.4a3 3 0 1 1 4.3 2.7c-.9.5-1.3 1-1.3 2"
            className="fill-none stroke-dunno-ink stroke-[2.4]"
            strokeLinecap="round"
          />
          <circle cx="12" cy="17.6" r="1.5" className="fill-dunno-ink" />
        </>
      )}
      {result === null && (
        <circle
          cx="12"
          cy="12"
          r="10"
          strokeDasharray="3 3.3"
          className={`${ring} stroke-[1.5] opacity-60`}
        />
      )}
    </svg>
  );
}

/** As many as fit beside the longest name on the smallest phone. */
const LATEST = 5;

/** How one skill has gone lately, the newest last. */
export function LatelyMarks({
  results,
  className,
}: {
  results: readonly Result[];
  className?: string;
}) {
  const latest = results.slice(-LATEST);
  return (
    <span className="flex shrink-0 gap-1.5">
      {latest.map((result, i) => (
        <Mark key={i} result={result} className={className} />
      ))}
      <span className="sr-only">
        {latest.map((one) => RESULT_WORDS[one]).join(", then ")}
      </span>
    </span>
  );
}

/** What the marks mean, wherever a row of them stands without words. */
export function MarkKey({ children }: { children?: ReactNode }) {
  return (
    <p
      className={`flex flex-wrap items-center gap-x-4 gap-y-1 text-sm ${SOFT}`}
    >
      {children && <span className="w-full">{children}</span>}
      {DECIDED.map((result) => (
        <span key={result} className="inline-flex items-center gap-1.5">
          <Mark result={result} className="size-4" />
          {RESULT_WORDS[result]}
        </span>
      ))}
      <span>Newest last</span>
    </p>
  );
}

/** A whole round in one line of marks, in the order it was asked. */
export function MarkRow({
  round,
  choices,
  className = "size-6",
}: {
  round: RoundSummary;
  choices?: Choices;
  className?: string;
}) {
  return (
    <span aria-hidden="true" className="flex flex-wrap gap-1.5">
      {round.items.map((item) => (
        <Mark
          key={item.questionId}
          result={finalResult(item, choices)}
          className={className}
        />
      ))}
    </span>
  );
}

/** "5 knew it, 2 learned it", each with its mark: the key to the row above. */
export function MarkWords({
  round,
  choices,
}: {
  round: RoundSummary;
  choices?: Choices;
}) {
  if (!wentWords(round, choices)) return null;
  return (
    <span className="flex flex-wrap gap-x-4 gap-y-1">
      {tally(round, choices).map(({ result, count }) => (
        <span key={result} className="inline-flex items-center gap-1.5">
          <Mark result={result} className="size-4" />
          {count} {RESULT_WORDS[result].toLowerCase()}
        </span>
      ))}
    </span>
  );
}
