"use client";

import { useState } from "react";
import type { AnswerRecord, ParentRound } from "@/lib/quiz/api";
import {
  finalResult,
  helpBefore,
  isUnseen,
  stepTitle,
  type Choices,
  type Step,
} from "@/lib/quiz/client/parentReview";
import { READING } from "../look";
import { LINE, SOFT } from "./look";
import RightAnswer from "./RightAnswer";
import { ChoiceList, PassageText, PictureTile } from "./ShownAsk";
import { LookAtThis, TryBody } from "./Try";
import { Fold } from "./ui";

/** What the child was asked, as they were asked it. */
function StepAsk({ step, isFirst }: { step: Step; isFirst: boolean }) {
  const [first] = step.tries;
  const { shown, expected } = first;
  const { tapped } = step.tries[step.tries.length - 1];
  return (
    <div className="space-y-3">
      {!isFirst && (
        <p className={`${READING} text-lg leading-snug font-bold`}>
          {shown.say}
        </p>
      )}
      {shown.passage !== undefined && (
        <PassageText wasRead={shown.wasPassageRead}>
          {shown.passage}
        </PassageText>
      )}
      {shown.picture && <PictureTile picture={shown.picture} />}
      {shown.choices && (
        <ChoiceList
          choices={shown.choices}
          right={expected?.kind === "tap" ? expected.answer : null}
          tapped={tapped}
        />
      )}
      <RightAnswer expected={expected} answer={first.answer} />
    </div>
  );
}

interface StepProps {
  step: Step;
  isFirst: boolean;
  /** This go's tries before this one that nobody could make out. */
  before: AnswerRecord[];
  round: ParentRound;
  choices: Choices;
  isBusy: boolean;
  onSeen: (answerId: string) => void;
}

function StepView(props: StepProps) {
  const { step, isFirst, before, round, choices, isBusy, onSeen } = props;
  const title = stepTitle(step.stage);
  const item = round.items.find(
    ({ questionId }) => questionId === step.tries[0].questionId
  );
  const isDecidedBelow =
    round.status === "waiting" &&
    item !== undefined &&
    finalResult(item, choices) === "needs_parent";
  return (
    <section className="space-y-3">
      {title && <h4 className={`text-sm font-bold ${SOFT}`}>{title}</h4>}
      <StepAsk step={step} isFirst={isFirst} />
      <ol className="space-y-3">
        {step.tries.map((answer, i) => {
          const previous = step.tries[i - 1];
          const unclear = [...before, ...step.tries.slice(0, i)].filter(
            ({ verdict }) => verdict === "unclear"
          ).length;
          const help = helpBefore(previous, unclear);
          const isReworded =
            previous && previous.shown.say !== answer.shown.say;
          const body = <TryBody answer={answer} />;
          return (
            <li key={answer.id} className={`border-t pt-3 ${LINE}`}>
              {help && (
                <p className={`mb-1.5 text-sm font-semibold ${SOFT}`}>{help}</p>
              )}
              {isReworded && (
                <p className={`mb-1.5 text-sm ${SOFT}`}>
                  Asked as: {answer.shown.say}
                </p>
              )}
              {answer.isFlagged ? (
                <LookAtThis
                  answer={answer}
                  isUnseen={isUnseen(round, answer, choices)}
                  isBusy={isBusy}
                  onSeen={isDecidedBelow && !answer.concern ? null : onSeen}
                >
                  {body}
                </LookAtThis>
              ) : (
                body
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

interface TriesProps {
  steps: Step[];
  asked: string;
  round: ParentRound;
  choices: Choices;
  isBusy: boolean;
  onSeen: (answerId: string) => void;
}

/** The question itself, then what came after it, folded unless it matters. */
export default function Tries({
  steps,
  asked,
  round,
  choices,
  isBusy,
  onSeen,
}: TriesProps) {
  const [first, ...later] = steps;
  const [startsOpen] = useState(() =>
    later.some((step) =>
      step.tries.some((answer) => isUnseen(round, answer, choices))
    )
  );
  const view = (step: Step, place: number) => (
    <StepView
      key={step.key}
      step={step}
      isFirst={step.tries[0].shown.say === asked}
      before={steps.slice(0, place).flatMap(({ tries }) => tries)}
      round={round}
      choices={choices}
      isBusy={isBusy}
      onSeen={onSeen}
    />
  );
  const count = later.reduce((n, { tries }) => n + tries.length, 0);
  const hasLesson = later.some(({ stage }) => stage.startsWith("lesson"));
  return (
    <>
      {view(first, 0)}
      {later.length > 0 && (
        <div className={`border-t ${LINE}`}>
          <Fold
            isOpenAtFirst={startsOpen}
            head={
              <span className="block py-2 font-semibold">
                {hasLesson ? "The lesson and after" : "What came next"}
                <span className={`font-normal ${SOFT}`}>
                  {" "}
                  ({count} more {count === 1 ? "answer" : "answers"})
                </span>
              </span>
            }
          >
            <div className="space-y-6 pt-2">
              {later.map((step, i) => view(step, i + 1))}
            </div>
          </Fold>
        </div>
      )}
    </>
  );
}
