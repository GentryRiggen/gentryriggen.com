"use client";

import { useState } from "react";
import type { RoundItem } from "@/lib/quiz/api";
import { finalResult, type Choices } from "@/lib/quiz/client/parentReview";
import {
  DECIDED,
  RESULT_MEANS,
  RESULT_WORDS,
  type Decided,
} from "@/lib/quiz/client/parentWords";
import { LINE, NEEDS, SIDE_BUTTON, SOFT, TEXT_BUTTON } from "./look";
import { swap } from "./stray";

interface ResultChooserProps {
  item: RoundItem;
  choices: Choices;
  onChoose: (item: RoundItem, result: Decided) => void;
}

/** What the question counts as. The app's own word stays beside a changed one. */
export default function ResultChooser({
  item,
  choices,
  onChoose,
}: ResultChooserProps) {
  const now = finalResult(item, choices);
  const isUndecided = now === "needs_parent";
  const [isChanging, setIsChanging] = useState(false);
  const theirs = choices[item.questionId] ?? item.changedTo;
  if (!isUndecided && !isChanging) {
    return (
      <div
        className={`flex items-center justify-between gap-3 border-t pt-2 ${LINE}`}
      >
        <p>
          <span className="font-semibold">{now && RESULT_WORDS[now]}</span>
          {theirs && item.result && (
            <span className={`block text-sm ${SOFT}`}>
              Your choice.
              {item.result === theirs
                ? " The app had it the same."
                : item.result !== "needs_parent" &&
                  ` The app had it as ${RESULT_WORDS[item.result].toLowerCase()}.`}
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={() => swap(() => setIsChanging(true))}
          className={TEXT_BUTTON}
        >
          Change
        </button>
      </div>
    );
  }
  return (
    <fieldset
      className={
        isUndecided ? `rounded-xl p-3.5 ${NEEDS}` : `border-t pt-3 ${LINE}`
      }
    >
      <legend className={isUndecided ? "contents font-bold" : "sr-only"}>
        <span className={isUndecided ? "font-bold" : ""}>
          What should this count as?
        </span>
      </legend>
      <div className="mt-2 grid gap-2 sm:grid-cols-3">
        {DECIDED.map((result) => (
          <button
            key={result}
            type="button"
            aria-pressed={now === result}
            onClick={() =>
              swap(() => {
                onChoose(item, result);
                setIsChanging(false);
              })
            }
            className={`${SIDE_BUTTON} ${isUndecided ? "bg-dunno-page! dark:bg-[#0d1b21]!" : ""} flex-col items-start! gap-0! rounded-xl! px-4! py-2 text-left ${
              now === result ? "outline-2 outline-current" : ""
            }`}
          >
            {RESULT_WORDS[result]}
            <span className="text-sm font-normal">{RESULT_MEANS[result]}</span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}
