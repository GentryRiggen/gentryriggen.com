"use client";

import type { RoundItem } from "@/lib/quiz/api";
import { finalResult, type Choices } from "@/lib/quiz/client/parentReview";
import {
  DECIDED,
  RESULT_MEANS,
  RESULT_WORDS,
  type Decided,
} from "@/lib/quiz/client/parentWords";
import { CARD, NEEDS, SOFT } from "./look";
import Mark from "./Mark";
import { swap } from "./stray";

interface DecideProps {
  item: RoundItem;
  choices: Choices;
  onChoose: (item: RoundItem, result: Decided) => void;
}

/** What the question counts as: always in sight, and changed with one tap. */
export default function Decide({ item, choices, onChoose }: DecideProps) {
  const now = finalResult(item, choices);
  const isUndecided = now === "needs_parent" || now === null;
  const theirs = choices[item.questionId] ?? item.changedTo;
  const apps =
    item.result === "needs_parent"
      ? "The app left it to you."
      : item.result === theirs
        ? "The app had it the same."
        : item.result &&
          `The app had it as ${RESULT_WORDS[item.result].toLowerCase()}.`;
  return (
    <fieldset className={`rounded-2xl p-4 ${isUndecided ? NEEDS : CARD}`}>
      <legend className="float-left mb-2.5 w-full font-bold">
        What should this count as?
      </legend>
      <div className="clear-both grid grid-cols-3 gap-2">
        {DECIDED.map((result) => (
          <button
            key={result}
            type="button"
            aria-pressed={now === result}
            onClick={() => swap(() => onChoose(item, result))}
            className={`flex min-h-18 touch-manipulation flex-col items-center justify-center gap-1.5 rounded-xl border-2 bg-dunno-page px-1 py-2 text-[0.95rem] leading-tight font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-current dark:bg-[#0d131c] dark:text-[#e9eef6] ${
              now === result
                ? "border-dunno-ink dark:border-[#e9eef6]"
                : "border-dunno-ink/15 dark:border-white/15"
            }`}
          >
            <Mark result={result} className="size-6" />
            {RESULT_WORDS[result]}
          </button>
        ))}
      </div>
      {/* As tall before a choice as after, so nothing moves under a finger. */}
      <p
        className={`mt-2.5 min-h-11 text-[0.95rem] leading-snug ${isUndecided ? "" : SOFT}`}
      >
        {isUndecided ? (
          "The app couldn’t tell, so it’s up to you. Listen, then choose."
        ) : (
          <>
            {RESULT_MEANS[now]}
            {theirs && <span className="block">Your choice. {apps}</span>}
          </>
        )}
      </p>
    </fieldset>
  );
}
