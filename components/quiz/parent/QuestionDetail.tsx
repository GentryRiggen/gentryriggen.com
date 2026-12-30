"use client";

import { useEffect, useRef, type ReactNode } from "react";
import type { AnswerRecord, ParentRound, RoundItem } from "@/lib/quiz/api";
import {
  finalResult,
  isUnseen,
  mainAnswer,
  storyOf,
  stepTitle,
  type Choices,
  type Need,
} from "@/lib/quiz/client/parentReview";
import {
  RESULT_WORDS,
  SKILL_NAMES,
  type Decided,
} from "@/lib/quiz/client/parentWords";
import { NextIcon } from "../icons";
import { READING } from "../look";
import Decide from "./Decide";
import { CARD, LINE, NAME, ROUND_BUTTON, SOFT, TEXT_BUTTON } from "./look";
import Mark from "./Mark";
import RightAnswer from "./RightAnswer";
import Said, { LookAtThis } from "./Said";
import { AskShown, PassageText } from "./ShownAsk";
import Steps from "./Steps";

export const detailId = (questionId: string) => `question-${questionId}`;

interface QuestionDetailProps {
  round: ParentRound;
  item: RoundItem;
  name: string;
  /** Its place among the ones that were asked, from 1. */
  nth: number;
  total: number;
  /** What it wanted when the round was opened, so nothing moves after. */
  need: Need | null;
  choices: Choices;
  /** Only a waiting round's results can be changed. */
  canDecide: boolean;
  isBusy: boolean;
  /** The way back to the round, where this is the whole screen. */
  back: ReactNode;
  onChoose: (item: RoundItem, result: Decided) => void;
  onSeen: (answerId: string) => void;
  /** To the one before or after. */
  onStep: (by: 1 | -1) => void;
  /** To play it themselves, which changes nothing here. */
  onTry: () => void;
}

/**
 * One question and nothing else: what was asked, what is right beside what they
 * said, what it counts as, and how they got there.
 */
export default function QuestionDetail({
  round,
  item,
  name,
  nth,
  total,
  need,
  choices,
  canDecide,
  isBusy,
  back,
  onChoose,
  onSeen,
  onStep,
  onTry,
}: QuestionDetailProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const isAlone = Boolean(back);
  useEffect(() => {
    // A screen reader starts here, on a new screen.
    if (isAlone) heading.current?.focus({ preventScroll: true });
  }, [isAlone]);

  const answers = round.answers.filter(
    ({ questionId }) => questionId === item.questionId
  );
  const main = mainAnswer(answers)!;
  const story = storyOf(answers);
  const asked = answers[0].shown.say;
  const result = finalResult(item, choices);
  // Then what is right is the passage itself.
  const isReading = main.expected?.kind === "readAloud";
  const isPlaying = round.status === "open" || round.status === "redo";
  const isDecidedBelow = canDecide && result === "needs_parent";
  const others = answers.filter((one) => one.isFlagged && one !== main);

  const look = (answer: AnswerRecord, body: ReactNode) => (
    <LookAtThis
      key={answer.id}
      answer={answer}
      isUnseen={isUnseen(round, answer, choices)}
      isBusy={isBusy}
      onSeen={isDecidedBelow && !answer.concern ? null : onSeen}
    >
      {body}
    </LookAtThis>
  );

  return (
    <article
      id={detailId(item.questionId)}
      aria-label={`Question ${nth} of ${total}`}
      className="space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        {back}
        <p
          className={`shrink-0 font-semibold ${back ? "ml-auto tabular-nums" : "flex-1"}`}
        >
          <span className={back ? "sr-only" : ""}>Question </span>
          {nth} <span className={SOFT}>of {total}</span>
        </p>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            aria-label="The question before"
            disabled={nth === 1}
            onClick={() => onStep(-1)}
            className={ROUND_BUTTON}
          >
            <NextIcon className="size-5 rotate-180" />
          </button>
          <button
            type="button"
            aria-label="The next question"
            disabled={nth === total}
            onClick={() => onStep(1)}
            className={ROUND_BUTTON}
          >
            <NextIcon className="size-5" />
          </button>
        </div>
      </div>

      <div className={CARD}>
        <div className="space-y-3 p-4 sm:p-5">
          <p className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[0.95rem]">
            <span className={SOFT}>
              {(item.skill && SKILL_NAMES[item.skill]?.name) ?? "A question"}
            </span>
            {result && (
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Mark result={result} />
                {RESULT_WORDS[result]}
              </span>
            )}
          </p>
          <h3
            ref={heading}
            tabIndex={-1}
            className={`${READING} text-2xl leading-snug font-bold outline-none`}
          >
            {asked}
          </h3>
          <AskShown answer={main} />
          {isReading && (
            <RightAnswer expected={main.expected} answer={main.answer} />
          )}
        </div>
        <div
          className={`grid grid-cols-1 border-t ${isReading ? "" : "sm:grid-cols-2"} max-sm:divide-y sm:divide-x ${LINE} divide-dunno-ink/15 dark:divide-white/15`}
        >
          {!isReading && (
            <section className="space-y-1 p-4 sm:p-5">
              <h4 className={`text-sm font-semibold ${SOFT}`}>Right answer</h4>
              <RightAnswer
                isBig
                // Only worth the room where they have to judge it themselves.
                isWhole={need !== null}
                expected={main.expected}
                answer={main.answer}
              />
            </section>
          )}
          <section className="space-y-1 p-4 sm:p-5">
            <h4 className={`${NAME} text-sm font-semibold ${SOFT}`}>
              {name}&rsquo;s answer
            </h4>
            {main.shown.say !== asked && (
              <p className={`text-sm ${SOFT}`}>Asked as: {main.shown.say}</p>
            )}
            {main.isFlagged ? (
              look(main, <Said answer={main} />)
            ) : (
              <Said answer={main} />
            )}
          </section>
        </div>
        {story && (
          <p className={`border-t px-4 py-3 text-[0.95rem] sm:px-5 ${LINE}`}>
            {story}
          </p>
        )}
      </div>

      {others.map((answer) =>
        look(
          answer,
          <>
            <p>
              <span className="text-sm font-semibold">
                {stepTitle(answer.stage)}:{" "}
              </span>
              <span className={READING}>{answer.shown.say}</span>
            </p>
            {answer.shown.passage &&
              answer.shown.passage !== main.shown.passage && (
                <PassageText>{answer.shown.passage}</PassageText>
              )}
            <Said answer={answer} />
          </>
        )
      )}

      {item.isCutOff && (
        <p className={`${CARD} px-4 py-3`}>
          They were still at this one when the day&rsquo;s answers ran out, so
          it was never finished.
        </p>
      )}
      {item.result === null && !isPlaying && (
        <p className={`${CARD} px-4 py-3 ${SOFT}`}>
          {item.isGone
            ? "This question isn't in Dunno any more. There is nothing to decide."
            : "There is nothing to decide. It comes back another day."}
        </p>
      )}
      {canDecide && item.result !== null && (
        <Decide item={item} choices={choices} onChoose={onChoose} />
      )}
      {!canDecide && item.changedTo && item.result && (
        <p className={`${CARD} px-4 py-3 text-[0.95rem] ${SOFT}`}>
          You decided this.
          {item.result !== "needs_parent" &&
            ` The app had it as ${RESULT_WORDS[item.result].toLowerCase()}.`}
        </p>
      )}

      <Steps round={round} item={item} asked={asked} />

      {!item.isGone && (
        <button type="button" onClick={onTry} className={TEXT_BUTTON}>
          Try this question yourself
        </button>
      )}
    </article>
  );
}
