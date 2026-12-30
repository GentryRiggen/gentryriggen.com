"use client";

import type { ParentRound } from "@/lib/quiz/api";
import { finalResult, type Choices } from "@/lib/quiz/client/parentReview";
import { RESULT_WORDS, SKILL_NAMES } from "@/lib/quiz/client/parentWords";
import { TickIcon } from "../icons";
import { READING } from "../look";
import { CARD, NAME, SOFT } from "./look";
import Mark from "./Mark";
import { Heading } from "./ui";

interface PickAgainProps {
  round: ParentRound;
  name: string;
  choices: Choices;
  picked: readonly string[];
  /** Left the curriculum, as we found out by trying. */
  gone: readonly string[];
  onPick: (picked: string[]) => void;
}

/** Which questions they have again. "Not yet" ones are picked already. */
export default function PickAgain({
  round,
  name,
  choices,
  picked,
  gone,
  onPick,
}: PickAgainProps) {
  return (
    <section className="space-y-3">
      <Heading>Which ones should they try again?</Heading>
      <p className={`${NAME} ${SOFT}`}>
        {name} gets the ones you pick asked in other words, then the round comes
        back to you.
      </p>
      <ul className="space-y-2">
        {round.items.map((item) => {
          const { questionId } = item;
          const isGone = item.isGone || gone.includes(questionId);
          const result = finalResult(item, choices);
          const asked = round.answers.find(
            (answer) => answer.questionId === questionId
          )?.shown.say;
          const isPicked = picked.includes(questionId);
          return (
            <li key={questionId}>
              <label
                className={`${CARD} flex min-h-14 items-center gap-3.5 px-4 py-2.5 has-focus-visible:outline-3 ${
                  isGone ? "opacity-60" : ""
                }`}
              >
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={isPicked && !isGone}
                  disabled={isGone}
                  onChange={() =>
                    onPick(
                      isPicked
                        ? picked.filter((id) => id !== questionId)
                        : [...picked, questionId]
                    )
                  }
                />
                <span
                  aria-hidden="true"
                  className="flex size-7 shrink-0 items-center justify-center rounded-lg border-2 border-dunno-ink text-transparent dark:border-[#e3eeea] peer-checked:bg-dunno-ink peer-checked:text-white dark:peer-checked:bg-[#e3eeea] dark:peer-checked:text-dunno-ink"
                >
                  <TickIcon className="size-5" />
                </span>
                <span className="min-w-0">
                  <span className={`${READING} block leading-snug font-bold`}>
                    {asked ??
                      (item.skill && SKILL_NAMES[item.skill]?.name) ??
                      "A question"}
                  </span>
                  <span
                    className={`mt-0.5 flex items-center gap-1.5 text-sm ${SOFT}`}
                  >
                    {!isGone && <Mark result={result} className="size-4" />}
                    {isGone
                      ? "Not in Dunno any more, so it can't be asked again"
                      : result
                        ? RESULT_WORDS[result]
                        : asked
                          ? "Their answer was lost"
                          : "They didn't get to it"}
                  </span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
