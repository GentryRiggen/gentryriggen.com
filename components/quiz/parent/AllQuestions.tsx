"use client";

import { useCallback } from "react";
import type { ParentApi } from "@/lib/quiz/client/parentApi";
import {
  LEVELS,
  levelWords,
  SKILL_IDS,
  SKILL_NAMES,
} from "@/lib/quiz/client/parentWords";
import type { Ask, Question } from "@/lib/quiz/types";
import { READING } from "../look";
import { CARD, LINE, SIDE_BUTTON, SOFT, TEXT_BUTTON } from "./look";
import RightAnswer, { shortAnswer } from "./RightAnswer";
import { ChoiceList, PassageText, PictureTile } from "./ShownAsk";
import { Fold, Heading, Pending } from "./ui";
import { useLoad } from "./useLoad";
import { useQuestionFilter } from "./useQuestionFilter";

/** Everything there is to ask, to skim before the children meet it. */
export default function AllQuestions({
  api,
  onBack,
  onTry,
}: {
  api: ParentApi;
  onBack: () => void;
  onTry: (questionId: string) => void;
}) {
  const { value, failure, again } = useLoad(
    useCallback(() => api.questions(), [api])
  );
  const { filter, shown } = useQuestionFilter(value?.questions ?? []);
  if (!value) return <Pending failure={failure} onAgain={again} />;

  const skills = SKILL_IDS.filter((id) =>
    shown.some((one) => one.skill === id)
  );
  return (
    <section className="max-w-2xl space-y-5">
      <button type="button" onClick={onBack} className={TEXT_BUTTON}>
        Back to Set up
      </button>
      <div className="space-y-2.5">
        <Heading>All questions</Heading>
        {filter}
      </div>
      {skills.map((id) => (
        <section key={id} className="space-y-2.5">
          <h3 className="text-lg font-bold">{SKILL_NAMES[id].name}</h3>
          <ul className={CARD}>
            {LEVELS.flatMap((level) =>
              shown.filter((one) => one.skill === id && one.level === level)
            ).map((question) => (
              <li
                key={question.id}
                className={`border-b px-4 last:border-b-0 ${LINE}`}
              >
                <QuestionRow
                  question={question}
                  onTry={() => onTry(question.id)}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}

/** `isInRow`: its words are on the row already. */
function AskView({ ask, isInRow = false }: { ask: Ask; isInRow?: boolean }) {
  const { say, passage, picture, choices, expected } = ask;
  return (
    <div className="space-y-2.5">
      {!isInRow && <p className={`${READING} leading-snug font-bold`}>{say}</p>}
      {passage && (
        <PassageText wasRead={ask.hearFirst === true}>{passage}</PassageText>
      )}
      {picture && <PictureTile picture={picture} />}
      {choices && (
        <ChoiceList
          choices={choices}
          right={expected.kind === "tap" ? expected.answer : null}
        />
      )}
    </div>
  );
}

function Part({
  title,
  ask,
  hint,
  answer,
}: {
  title: string;
  ask: Ask;
  hint?: string;
  answer?: string;
}) {
  return (
    <div className={`space-y-2 border-t pt-3 ${LINE}`}>
      <p className={`text-sm font-bold ${SOFT}`}>{title}</p>
      <AskView ask={ask} />
      <RightAnswer isWhole expected={ask.expected} answer={answer} />
      {hint && (
        <p className="text-[0.95rem]">
          <span className={SOFT}>Hint: </span>
          {hint}
        </p>
      )}
    </div>
  );
}

/** What it asks and what is right, on two lines. The rest is inside. */
function QuestionRow({
  question,
  onTry,
}: {
  question: Question;
  onTry: () => void;
}) {
  const { lesson, prove, checks, hint, otherWay, answer, level } = question;
  const { say, passage, expected } = question;
  const right = expected.kind === "readAloud" ? passage : shortAnswer(expected);
  return (
    <Fold
      head={
        <span className="block py-3">
          <span className={`block text-sm ${SOFT}`}>{levelWords(level)}</span>
          <span className={`${READING} block leading-snug font-bold`}>
            {say}
          </span>
          <span className="mt-0.5 line-clamp-1 text-[0.95rem]">
            <span className={SOFT}>
              {expected.kind === "readAloud" ? "To read: " : "Right answer: "}
            </span>
            {right}
          </span>
        </span>
      }
    >
      <div className="space-y-3 pb-1">
        <AskView ask={question} isInRow />
        <RightAnswer isWhole expected={question.expected} answer={answer} />
        <button type="button" onClick={onTry} className={SIDE_BUTTON}>
          Try this question
        </button>
        <div className={`border-t ${LINE}`}>
          <Fold
            head={
              <span className="font-semibold">
                Hint, lesson and new questions
              </span>
            }
          >
            <div className="space-y-4 pb-3">
              <p>
                <span className={SOFT}>Asked another way: </span>
                {otherWay}
              </p>
              <p>
                <span className={SOFT}>Hint: </span>
                {hint}
              </p>
              {prove && (
                <Part
                  title="A second question, in case it was a guess"
                  ask={prove}
                />
              )}
              <p className={`border-t pt-3 ${LINE}`}>
                <span className={SOFT}>The lesson starts: </span>
                {lesson.open}
              </p>
              {lesson.steps.map((step, i) => (
                <Part
                  key={i}
                  title={`The lesson, part ${i + 1} of 3`}
                  ask={step.ask}
                  hint={step.hint}
                  answer={step.answer}
                />
              ))}
              {checks.map((check, i) => (
                <div key={i} className="space-y-4">
                  {i === 1 && (
                    <p className={`border-t pt-3 ${LINE}`}>
                      <span className={SOFT}>
                        If they miss that, it is explained again:{" "}
                      </span>
                      {lesson.openAgain}
                    </p>
                  )}
                  <Part
                    title={
                      i === 0
                        ? "A new question, after the lesson"
                        : "Another new question"
                    }
                    ask={check}
                  />
                </div>
              ))}
            </div>
          </Fold>
        </div>
      </div>
    </Fold>
  );
}
