"use client";

import { useEffect, useRef } from "react";
import type { EditCard } from "@/lib/quiz/client/parentSets";
import { oneLine, type SetExpected } from "@/lib/quiz/sets";
import { TickIcon } from "../icons";
import { READING, shown } from "../look";
import {
  CARD,
  LINE,
  NEEDS,
  PILL,
  ROUND_BUTTON,
  SIDE_BUTTON,
  SOFT,
  TEXT_BUTTON,
} from "./look";
import { CloseIcon } from "../icons";
import { swap } from "./stray";
import { Fold } from "./ui";

const same = (text: string) => oneLine(text).replace(/[.!]$/, "").toLowerCase();

/** What counts, where the answer doesn't say it. */
function Counts({ expected, card }: { expected: SetExpected; card: EditCard }) {
  if (expected.kind === "number") {
    return same(card.answer) === String(expected.value) ? null : (
      <Line label="Right is">{expected.value}</Line>
    );
  }
  if (expected.kind === "tap") {
    return (
      <div className="space-y-1">
        <p className={SOFT}>They tap one of:</p>
        <ul>
          {card.choices?.map(({ label }) => (
            <li key={label} className="flex items-center gap-1.5">
              {label === expected.answer ? (
                <TickIcon className="size-4 shrink-0" />
              ) : (
                <span className="size-4 shrink-0" />
              )}
              <span className={label === expected.answer ? "font-bold" : ""}>
                {label}
              </span>
              {label === expected.answer && (
                <span className="sr-only">(right)</span>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  const { mustInclude, accept } = expected;
  return (
    <>
      <Line label="To be right">{mustInclude}</Line>
      {accept.some((one) => same(one) !== same(card.answer)) && (
        <Line label="For example">
          {accept.map((one) => `“${one}”`).join(", ")}
        </Line>
      )}
    </>
  );
}

function Line({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <p>
      <span className={SOFT}>{label}: </span>
      {children}
    </p>
  );
}

interface CardViewProps {
  card: EditCard;
  nth: number;
  /** Claude is writing the one that takes its place. */
  isReplacing: boolean;
  isOff: boolean;
  /** Why there was no other one. */
  trouble: string | null;
  /** null: there is no topic to write another one about. */
  onReplace: (() => void) | null;
  onChange: () => void;
  onOut: () => void;
  onFine: () => void;
}

/** One question of a set, to read through: what is asked, and the answer. */
export default function CardView({
  card,
  nth,
  isReplacing,
  isOff,
  trouble,
  onReplace,
  onChange,
  onOut,
  onFine,
}: CardViewProps) {
  const { say, answer, hint, otherWay, expected, doubt } = card;
  return (
    <article
      aria-label={`Question ${nth}`}
      aria-busy={isReplacing}
      id={`card-${card.key}`}
      className={`${CARD} scroll-mt-4`}
    >
      {typeof doubt === "string" && (
        <div
          className={`space-y-2 rounded-t-2xl px-4 pt-3 pb-2 sm:px-5 ${NEEDS}`}
        >
          <p className="font-bold">Check this one</p>
          <p className="text-[0.95rem] leading-snug break-words">{doubt}</p>
          <button
            type="button"
            onClick={() => swap(onFine)}
            className={`${TEXT_BUTTON} text-[0.95rem]`}
          >
            It&rsquo;s right as it is
          </button>
        </div>
      )}
      <div className={`p-4 sm:p-5 ${isReplacing ? "opacity-50" : ""}`}>
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1 space-y-1.5">
            <h3
              className={`${READING} text-xl leading-snug font-bold break-words`}
            >
              <span className={`font-normal ${SOFT}`}>{nth}. </span>
              {shown(say)}
            </h3>
            <p className="text-lg leading-snug break-words">{shown(answer)}</p>
          </div>
          <button
            type="button"
            aria-label={`Leave out question ${nth}`}
            disabled={isOff}
            onClick={() => swap(onOut)}
            className={`${ROUND_BUTTON} -mt-1 -mr-1 shrink-0`}
          >
            <CloseIcon className="size-5" />
          </button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            aria-label={`Change question ${nth}`}
            disabled={isOff}
            onClick={() => swap(onChange)}
            className={`${SIDE_BUTTON} px-4!`}
          >
            Change
          </button>
          {onReplace && (
            <button
              type="button"
              disabled={isOff}
              onClick={onReplace}
              className={`${SIDE_BUTTON} px-4!`}
            >
              {isReplacing ? "Writing another…" : "Another one instead"}
            </button>
          )}
        </div>
        {trouble && (
          <p role="alert" className={`mt-3 rounded-xl px-3 py-2 ${NEEDS}`}>
            {trouble}
          </p>
        )}
      </div>
      <div className={`border-t px-4 sm:px-5 ${LINE}`}>
        <Fold
          head={
            <span className={`text-[0.95rem] ${SOFT}`}>
              Hint and what counts as right
            </span>
          }
        >
          <div className="space-y-2 pb-4 text-[0.95rem] leading-snug break-words">
            <Counts expected={expected} card={card} />
            <Line label="Hint">{shown(hint)}</Line>
            {otherWay !== say && (
              <Line label="Asked another way">{shown(otherWay)}</Line>
            )}
          </div>
        </Fold>
      </div>
    </article>
  );
}

/** Where one was, until it is saved. */
export function LeftOut({
  card,
  onBack,
}: {
  card: EditCard;
  onBack: () => void;
}) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    button.current?.focus({ preventScroll: true });
  }, []);
  return (
    <p
      className={`flex items-center justify-between gap-4 rounded-2xl border border-dashed px-4 py-1.5 ${LINE}`}
    >
      <span className={`min-w-0 truncate ${SOFT}`}>
        <span className={`${PILL} mr-2 pl-0!`}>Left out</span>
        <span className="line-through">{shown(card.say)}</span>
      </span>
      <button
        ref={button}
        type="button"
        onClick={() => swap(onBack)}
        className={`${TEXT_BUTTON} shrink-0`}
      >
        Put it back
      </button>
    </p>
  );
}
