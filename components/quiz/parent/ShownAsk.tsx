"use client";

import { useState } from "react";
import type { AnswerRecord } from "@/lib/quiz/api";
import type { Choice, Picture } from "@/lib/quiz/types";
import { TickIcon } from "../icons";
import { READING } from "../look";
import QuizPicture from "../pictures/QuizPicture";
import { LINE, SOFT, TEXT_BUTTON } from "./look";

interface PassageProps {
  children: string;
  wasRead?: boolean;
  /** The question is about it, so a long one may wait to be asked for. */
  isShort?: boolean;
}

/** About four lines on a phone. */
const LONG = 190;

export function PassageText({
  children,
  wasRead = false,
  isShort = false,
}: PassageProps) {
  const [isWhole, setIsWhole] = useState(false);
  const isLong = isShort && children.length > LONG;
  return (
    <div className={`border-l-3 pl-3 ${LINE}`}>
      <p
        className={`${READING} leading-relaxed whitespace-pre-line ${
          isLong && !isWhole ? "line-clamp-3" : ""
        }`}
      >
        {children}
      </p>
      {isLong && (
        <button
          type="button"
          aria-expanded={isWhole}
          onClick={() => setIsWhole(!isWhole)}
          className={`${TEXT_BUTTON} text-[0.95rem]`}
        >
          {isWhole ? "Show less" : "Show the whole passage"}
        </button>
      )}
      {wasRead && (
        <p className={`mt-1 text-sm font-semibold ${SOFT}`}>
          Passage read to them
        </p>
      )}
    </div>
  );
}

/** On white in the dark too: it is drawn in the children's ink. */
export function PictureTile({
  picture,
  label = "The picture shown",
  className = "max-h-28 max-w-56",
  isFramed = false,
}: {
  picture: Picture;
  label?: string;
  className?: string;
  /** Has a frame round it already. */
  isFramed?: boolean;
}) {
  return (
    <span
      className={`inline-block rounded-xl bg-dunno-page p-2.5 ${isFramed ? "" : `border ${LINE}`}`}
    >
      <QuizPicture
        picture={picture}
        label={label}
        className={`block w-full ${className}`}
      />
    </span>
  );
}

interface ChoiceListProps {
  choices: readonly Choice[];
  right: string | null;
  /** null: nobody has tapped one. undefined: this isn't about an answer. */
  tapped?: string | null;
}

/** Every choice, which one was right, and which one they tapped. */
export function ChoiceList({ choices, right, tapped }: ChoiceListProps) {
  const isPictures = choices.some(({ picture }) => picture);
  return (
    <ul
      aria-label="The choices"
      className={`grid gap-2 ${isPictures ? "grid-cols-2 sm:grid-cols-4" : "sm:grid-cols-2"}`}
    >
      {choices.map(({ label, picture }) => {
        const isRight = label === right;
        const isTapped = label === tapped;
        return (
          <li
            key={label}
            className={`flex min-h-11 gap-x-3 gap-y-2 rounded-xl border-2 px-3 py-2 ${
              isTapped ? "border-current" : LINE
            } ${isRight ? "bg-dunno-paper/70 dark:bg-[#24504a]" : ""} ${isPictures ? "flex-col items-start" : "items-center justify-between"}`}
          >
            {picture && (
              <PictureTile
                picture={picture}
                label={label}
                isFramed
                className="max-h-24 max-w-36"
              />
            )}
            <span className={READING}>{label}</span>
            {(isRight || isTapped) && (
              <span className="flex shrink-0 flex-wrap items-center gap-x-2 text-sm font-semibold">
                {isTapped && <span>Tapped</span>}
                {isRight && (
                  <span className="inline-flex items-center gap-1">
                    <TickIcon className="size-4" />
                    Right one
                  </span>
                )}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** What they had in front of them besides the question's words. */
export function AskShown({ answer }: { answer: AnswerRecord }) {
  const { shown, expected, tapped } = answer;
  if (shown.passage === undefined && !shown.picture && !shown.choices) {
    return null;
  }
  return (
    <div className="space-y-3">
      {shown.passage !== undefined && (
        <PassageText
          wasRead={shown.wasPassageRead}
          isShort={!shown.isReadAloud}
        >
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
    </div>
  );
}
