"use client";

import type { AnswerRecord, ParentRound, RoundItem } from "@/lib/quiz/api";
import {
  helpBefore,
  stepsOf,
  stepTitle,
  type Step,
} from "@/lib/quiz/client/parentReview";
import {
  HEARD_WORDS,
  plural,
  RESULT_WORDS,
  saidWords,
} from "@/lib/quiz/client/parentWords";
import { READING } from "../look";
import { CARD, LINE, SOFT } from "./look";
import Mark from "./Mark";
import RightAnswer from "./RightAnswer";
import Said from "./Said";
import { AskShown } from "./ShownAsk";
import { Fold } from "./ui";

const GO_WORDS = ["First go", "Second go", "Third go"];
const goWords = (nth: number) => GO_WORDS[nth] ?? `Go ${nth + 1}`;

/** The mark that is nearest to how one try was taken. */
const markOf = ({ verdict }: AnswerRecord) =>
  verdict === "right" ? "knew" : verdict === "close" ? "learned" : "not_yet";

function StepLine({ step }: { step: Step }) {
  const { tries } = step;
  const last = tries[tries.length - 1];
  return (
    <span className="flex items-start gap-3 py-2.5">
      <Mark result={markOf(last)} className="mt-0.5 size-5" />
      <span className="min-w-0 flex-1">
        <span className="block leading-snug font-semibold">
          {stepTitle(step.stage)}
          {tries.length > 1 && (
            <span className={`font-normal ${SOFT}`}>
              , {plural(tries.length, "try", "tries")}
            </span>
          )}
        </span>
        <span className={`block truncate text-[0.95rem] ${SOFT}`}>
          {last.answeredBy !== "dont_know" && `${HEARD_WORDS[last.verdict]}: `}
          <bdi>{saidWords(last)}</bdi>
        </span>
      </span>
    </span>
  );
}

function StepInside({
  step,
  before,
  asked,
}: {
  step: Step;
  /** This go's tries before this step. */
  before: AnswerRecord[];
  asked: string;
}) {
  const [first] = step.tries;
  const isNew = first.shown.say !== asked;
  return (
    <div className="space-y-3 pb-4 pl-8">
      {isNew && (
        <>
          <p className={`${READING} text-lg leading-snug font-bold`}>
            {first.shown.say}
          </p>
          <AskShown answer={step.tries[step.tries.length - 1]} />
          <RightAnswer expected={first.expected} answer={first.answer} />
        </>
      )}
      <ol className="space-y-3">
        {step.tries.map((answer, i) => {
          const unclear = [...before, ...step.tries.slice(0, i)].filter(
            ({ verdict }) => verdict === "unclear"
          ).length;
          const help = helpBefore(step.tries[i - 1], unclear);
          const isReworded =
            i > 0 && step.tries[i - 1].shown.say !== answer.shown.say;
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
              <Said answer={answer} />
            </li>
          );
        })}
      </ol>
    </div>
  );
}

interface StepsProps {
  round: ParentRound;
  item: RoundItem;
  /** The question as it stands at the top of the screen. */
  asked: string;
}

/**
 * Everything that happened at one question, a line for each step, and what was
 * said inside. Nothing when there was only the one try, which is shown already.
 */
export default function Steps({ round, item, asked }: StepsProps) {
  const answers = round.answers.filter(
    ({ questionId }) => questionId === item.questionId
  );
  if (answers.length < 2) return null;
  const steps = stepsOf(answers);
  const goes = Array.from(new Set(steps.map(({ go }) => go)));
  return (
    <section className={`${CARD} px-4 pt-4 pb-1`}>
      <h3 className="font-bold">
        How it went{" "}
        <span className={`font-normal ${SOFT}`}>
          ({plural(answers.length, "answer")})
        </span>
      </h3>
      {goes.map((go, nth) => {
        const mine = steps.filter((step) => step.go === go);
        const earlier = item.earlier?.[nth];
        const cameTo = earlier && (earlier.changedTo ?? earlier.result);
        return (
          <div key={go} className="pt-1">
            {goes.length > 1 && (
              <h4 className="pt-3 text-[0.95rem] font-semibold">
                {goWords(nth)}
                {cameTo && (
                  <span className={`font-normal ${SOFT}`}>
                    : {RESULT_WORDS[cameTo].toLowerCase()}
                  </span>
                )}
              </h4>
            )}
            <ol>
              {mine.map((step, place) => (
                <li
                  key={step.key}
                  className={`border-b last:border-b-0 ${LINE}`}
                >
                  <Fold head={<StepLine step={step} />}>
                    <StepInside
                      step={step}
                      asked={asked}
                      before={mine
                        .slice(0, place)
                        .flatMap(({ tries }) => tries)}
                    />
                  </Fold>
                </li>
              ))}
            </ol>
          </div>
        );
      })}
    </section>
  );
}
