"use client";

import type { ParentRound, RoundItem } from "@/lib/quiz/api";
import {
  finalResult,
  mainAnswer,
  needOf,
  wasAskedAgain,
  type Choices,
  type Need,
} from "@/lib/quiz/client/parentReview";
import { titleOf } from "@/lib/quiz/client/parentSets";
import { RESULT_WORDS, saidWords } from "@/lib/quiz/client/parentWords";
import { READING } from "../look";
import { CARD, LINE, NEEDS, PILL, SETTLED, SOFT, WORRY } from "./look";
import Mark from "./Mark";
import { Heading } from "./ui";

const NEED_WORDS: Record<Need, string> = {
  worry: "Please look at this first",
  decide: "You decide",
  listen: "Please listen",
};

export interface Asked {
  item: RoundItem;
  /** Its place among the ones that were asked, from 1. */
  nth: number;
  /** What it wanted when the round was opened. */
  need: Need | null;
}

interface QuestionListProps {
  round: ParentRound;
  asked: Asked[];
  choices: Choices;
  /** The one that is open beside the list. */
  openId: string | null;
  onOpen: (questionId: string) => void;
}

/** The round at a glance: each question, what they said, how it went. */
export default function QuestionList({
  round,
  asked,
  choices,
  openId,
  onOpen,
}: QuestionListProps) {
  const isBack = round.answers.some(({ go }) => go > 0);
  const needing = asked.filter(({ need }) => need !== null);
  const rest = asked.filter(({ need }) => need === null);
  const unasked = round.items.filter(({ questionId }) =>
    asked.every(({ item }) => item.questionId !== questionId)
  );
  const rows = (list: Asked[]) => (
    <ol className={`${CARD} overflow-hidden`}>
      {list.map((one) => (
        <li
          key={one.item.questionId}
          className={`border-b last:border-b-0 ${LINE}`}
        >
          <Row
            {...one}
            round={round}
            choices={choices}
            isOpen={one.item.questionId === openId}
            isBack={isBack && wasAskedAgain(round, one.item)}
            onOpen={onOpen}
          />
        </li>
      ))}
    </ol>
  );
  return (
    <>
      {needing.length > 0 && (
        <section className="space-y-2.5">
          <Heading>Needs you</Heading>
          {rows(needing)}
        </section>
      )}
      {rest.length > 0 && (
        <section className="space-y-2.5">
          <Heading>{needing.length > 0 ? "The rest" : "Questions"}</Heading>
          {rows(rest)}
        </section>
      )}
      {unasked.length > 0 && <Unasked round={round} items={unasked} />}
    </>
  );
}

interface RowProps extends Asked {
  round: ParentRound;
  choices: Choices;
  isOpen: boolean;
  isBack: boolean;
  onOpen: (questionId: string) => void;
}

function Row({
  round,
  item,
  nth,
  need,
  choices,
  isOpen,
  isBack,
  onOpen,
}: RowProps) {
  const answers = round.answers.filter(
    ({ questionId }) => questionId === item.questionId
  );
  const result = finalResult(item, choices);
  const now = needOf(round, item, choices);
  const pill = now
    ? { words: NEED_WORDS[now], look: now === "worry" ? WORRY : NEEDS }
    : need
      ? { words: "Done", look: SETTLED }
      : isBack
        ? { words: "Asked again", look: SETTLED }
        : null;
  return (
    <button
      type="button"
      aria-current={isOpen ? "true" : undefined}
      onClick={() => onOpen(item.questionId)}
      className={`flex w-full touch-manipulation items-start gap-3.5 px-4 py-3.5 text-left focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-current ${
        isOpen ? "bg-dunno-paper/70 dark:bg-[#24404a]" : ""
      }`}
    >
      <Mark result={result} className="mt-0.5 size-6" />
      <span className="min-w-0 flex-1">
        <span
          className={`flex flex-wrap items-baseline justify-between gap-x-3 text-sm ${SOFT}`}
        >
          <span>
            {nth}. {titleOf(item) ?? "Question"}
            {item.isTricky && " · a harder one, their pick"}
          </span>
          {result && result !== "needs_parent" && (
            <span className="font-semibold">{RESULT_WORDS[result]}</span>
          )}
        </span>
        <span
          className={`${READING} mt-0.5 line-clamp-2 leading-snug font-bold`}
        >
          {answers[0].shown.say}
        </span>
        <span className="mt-1 line-clamp-2 leading-snug wrap-anywhere">
          <bdi>{saidWords(mainAnswer(answers)!)}</bdi>
        </span>
        {pill && (
          <span className={`mt-2 ${PILL} ${pill.look}`}>{pill.words}</span>
        )}
      </span>
    </button>
  );
}

/** Nothing to open, so they take no more room than a line. */
function Unasked({ round, items }: { round: ParentRound; items: RoundItem[] }) {
  const isPlaying = round.status === "open" || round.status === "redo";
  const names = items.map((item) => titleOf(item) ?? "A question");
  const isAllGone = items.every(({ isGone }) => isGone);
  return (
    <section className={`text-[0.95rem] ${SOFT}`}>
      <p>
        <span className="font-semibold">
          {isPlaying ? "Still to come: " : "Not asked: "}
        </span>
        {names.join(", ")}.
        {!isPlaying &&
          (isAllGone
            ? " These aren’t in Dunno any more."
            : " They come back another day.")}
      </p>
    </section>
  );
}
