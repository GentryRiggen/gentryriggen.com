"use client";

import { Fragment, useState } from "react";
import type { ParentRound, RoundItem } from "@/lib/quiz/api";
import {
  finalResult,
  isUnseen,
  stepsOf,
  type Choices,
} from "@/lib/quiz/client/parentReview";
import {
  RESULT_WORDS,
  SKILL_NAMES,
  type Decided,
} from "@/lib/quiz/client/parentWords";
import { TickIcon } from "../icons";
import { READING } from "../look";
import { CARD, LINE, NEEDS, SETTLED, SOFT, WORRY } from "./look";
import ResultChooser from "./ResultChooser";
import Tries from "./Tries";
import { Fold } from "./ui";

interface QuestionCardProps {
  round: ParentRound;
  item: RoundItem;
  choices: Choices;
  isOpenAtFirst: boolean;
  /** Only a waiting round's results can be changed. */
  canDecide: boolean;
  isBusy: boolean;
  onChoose: (item: RoundItem, result: Decided) => void;
  onSeen: (answerId: string) => void;
}

export const cardId = (questionId: string) => `question-${questionId}`;

const GO_WORDS = ["First go", "Second go", "Third go"];
const goWords = (nth: number) => GO_WORDS[nth] ?? `Go ${nth + 1}`;

/** One question: how it went at a glance, and every try inside. */
export default function QuestionCard({
  round,
  item,
  choices,
  isOpenAtFirst,
  canDecide,
  isBusy,
  onChoose,
  onSeen,
}: QuestionCardProps) {
  const answers = round.answers.filter(
    ({ questionId }) => questionId === item.questionId
  );
  const steps = stepsOf(answers);
  const result = finalResult(item, choices);
  const unseen = answers.filter((one) => isUnseen(round, one, choices));
  const hasUnseen = unseen.length > 0;
  // Said as long as "please look" was, so the page stays still under a finger.
  const [hadToLook] = useState(hasUnseen && result !== "needs_parent");
  const hasLooked = hadToLook && !hasUnseen && result !== "needs_parent";
  const isWorry = unseen.some(({ concern }) => concern);
  const asked = answers.length > 0 ? answers[0].shown.say : null;
  const skill = item.skill && SKILL_NAMES[item.skill]?.name;
  const isWaiting = result === "needs_parent" || hasUnseen;
  const isPlaying = round.status === "open" || round.status === "redo";
  const goes = Array.from(new Set(steps.map(({ go }) => go)));

  if (!asked) {
    return (
      <div id={cardId(item.questionId)} className={`${CARD} px-4 py-3`}>
        <p className="font-semibold">{skill ?? "A question"}</p>
        <p className={`text-[0.95rem] ${SOFT}`}>
          {item.isGone
            ? "This question isn't in Dunno any more, so it wasn't asked."
            : "They didn't get to this one. It comes back another day."}
        </p>
      </div>
    );
  }

  const head = (
    <span className="block py-3">
      <span className={`${READING} block text-lg leading-snug font-bold`}>
        {asked}
      </span>
      <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
        <span className={SOFT}>{skill}</span>
        {result && (
          <span
            className={
              isWaiting
                ? `rounded-full px-2.5 py-0.5 font-semibold ${isWorry ? WORRY : NEEDS}`
                : hasLooked
                  ? `rounded-full px-2.5 py-0.5 font-semibold ${SETTLED}`
                  : "inline-flex items-center gap-1 font-semibold"
            }
          >
            {result === "knew" && !isWaiting && !hasLooked && (
              <TickIcon className="size-4" />
            )}
            {hasUnseen && result !== "needs_parent"
              ? `${RESULT_WORDS[result]}, but please look`
              : hasLooked
                ? `${RESULT_WORDS[result]}, and you looked`
                : RESULT_WORDS[result]}
          </span>
        )}
      </span>
    </span>
  );

  return (
    <article
      id={cardId(item.questionId)}
      className={`${CARD} scroll-mt-4 px-4`}
    >
      <Fold head={head} isHeading isOpenAtFirst={isOpenAtFirst}>
        <div className="space-y-5 pb-4">
          {goes.map((go, nth) => {
            const mine = steps.filter((step) => step.go === go);
            const earlier = item.earlier?.[nth];
            const tries = (
              <Tries
                steps={mine}
                asked={asked}
                round={round}
                choices={choices}
                isBusy={isBusy}
                onSeen={onSeen}
              />
            );
            if (goes.length === 1) return <Fragment key={go}>{tries}</Fragment>;
            const title = (
              <span className="block py-2 font-semibold">
                {goWords(nth)}
                {earlier?.result && (
                  <span className={`font-normal ${SOFT}`}>
                    {": "}
                    {RESULT_WORDS[
                      earlier.changedTo ?? earlier.result
                    ].toLowerCase()}
                  </span>
                )}
              </span>
            );
            // An earlier go was looked at when it was sent back.
            return nth === goes.length - 1 ? (
              <div key={go} className="space-y-3">
                {title}
                {tries}
              </div>
            ) : (
              <div key={go} className={`border-b ${LINE}`}>
                <Fold
                  head={title}
                  isOpenAtFirst={unseen.some((one) => one.go === go)}
                >
                  <div className="space-y-5 pb-4">{tries}</div>
                </Fold>
              </div>
            );
          })}
          {item.isCutOff && (
            <p>
              They were still at this one when the day&rsquo;s answers ran out,
              so it was never finished.
            </p>
          )}
          {item.result === null && !isPlaying && (
            <p className={SOFT}>
              {item.isGone
                ? "This question isn't in Dunno any more. There is nothing to decide."
                : "There is nothing to decide. It comes back another day."}
            </p>
          )}
          {canDecide && item.result !== null && (
            <ResultChooser item={item} choices={choices} onChoose={onChoose} />
          )}
          {!canDecide && item.changedTo && item.result && (
            <p className={`border-t pt-3 text-[0.95rem] ${LINE} ${SOFT}`}>
              You decided this.
              {item.result !== "needs_parent" &&
                ` The app had it as ${RESULT_WORDS[item.result].toLowerCase()}.`}
            </p>
          )}
        </div>
      </Fold>
    </article>
  );
}
