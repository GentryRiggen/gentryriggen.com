"use client";

import type { Marks } from "@/lib/tattletale/story";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import { MARKS } from "./Glyphs";
import { DISPLAY, FOCUS, MAIN, QUIET, SHADE, TEXT } from "./style";

export interface Result {
  words: string;
  isWin: boolean;
  /** Of this round. */
  won: Marks;
  /** For the first time on this night. */
  fresh: Marks;
  /** Of this night, by now. */
  all: Marks;
  /** What she has just written down about you. */
  note: { words: string; picture: string | null } | null;
  /** What was good about your place, or what gave it away. */
  place: {
    how: "good" | "luck" | "bad";
    words: string;
    photo: string | null;
  } | null;
}

const HOW = {
  good: "Good spot!",
  luck: "Good spot, bad luck.",
  bad: "What gave you away:",
} as const;

interface DoneProps {
  result: Result;
  hasNext: boolean;
  onAgain: () => void;
  onNext: () => void;
  onNotebook: () => void;
}

/** How it went, in three marks; and once more, in one tap. */
export default function Done({
  result,
  hasNext,
  onAgain,
  onNext,
  onNotebook,
}: DoneProps) {
  const { words, isWin, won, fresh, all, note, place } = result;
  const isNext = isWin && hasNext;
  return (
    <div
      className="pointer-events-none absolute inset-0 flex flex-col justify-end"
      data-testid="done"
    >
      <div
        // safe-area-ok: a wash behind the words
        className="tattle-in absolute inset-x-0 bottom-0 h-3/4 bg-[linear-gradient(to_top,rgba(9,12,28,.92)_12%,rgba(9,12,28,.55)_55%,rgba(9,12,28,0))]"
      />
      <div
        className={`relative flex flex-col items-center gap-5 short:gap-2 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <h2
          data-testid="result"
          className={`tattle-in text-center text-6xl leading-none text-balance text-[#fbf0d9] short:text-4xl ${DISPLAY} ${SHADE}`}
        >
          {words}
        </h2>
        <ul className="flex items-start justify-center gap-7 sm:gap-10">
          {MARKS.map(({ id, name, Glyph }, i) => (
            <li
              key={id}
              data-testid={`mark-${id}`}
              data-won={won[id]}
              className={`flex w-24 flex-col items-center gap-1 short:w-auto short:flex-row short:gap-2 ${won[id] ? "text-[#ffcf7a]" : all[id] ? "text-[#fbf0d9]/75" : "text-[#fbf0d9]/35"}`}
            >
              <Glyph
                className={`size-12 short:size-8 ${won[id] ? ["tattle-stamp-1", "tattle-stamp-2", "tattle-stamp-3"][i] : ""}`}
              />
              <span className={`text-center text-base leading-tight ${TEXT}`}>
                {name}
                {fresh[id] && <span className="sr-only"> (new)</span>}
              </span>
            </li>
          ))}
        </ul>
        {place && (
          <figure
            data-testid="place"
            className="tattle-in flex max-w-xl items-center gap-4 px-3"
          >
            {place.photo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={place.photo}
                alt=""
                draggable={false}
                className="h-24 w-36 shrink-0 -rotate-2 rounded-sm border-4 border-[#fbf0d9] object-cover shadow-[0_3px_12px_rgba(0,0,0,.5)] short:h-14 short:w-21 short:border-2"
              />
            )}
            <figcaption
              className={`text-xl leading-snug text-balance text-[#fbf0d9] short:text-base ${TEXT} ${SHADE}`}
            >
              <span className="block text-base text-[#ffcf7a] short:inline">
                {HOW[place.how]}{" "}
              </span>
              {place.words}
            </figcaption>
          </figure>
        )}
        {note && (
          <button
            type="button"
            data-testid="note"
            onClick={onNotebook}
            className={`tattle-in pointer-events-auto flex max-w-xl cursor-pointer touch-manipulation items-center gap-3 px-3 py-1 text-left ${place ? "short:hidden" : ""} text-lg text-[#fbf0d9]/90 hover:text-white short:text-base ${TEXT} ${FOCUS}`}
          >
            {note.picture && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={note.picture}
                alt=""
                draggable={false}
                className="size-16 shrink-0 object-contain short:size-10"
              />
            )}
            <span>
              <span className="text-[#ffcf7a]">Gran wrote: </span>
              {note.words}
            </span>
          </button>
        )}
        <div className="flex flex-wrap items-center justify-center gap-x-3 pb-3 short:pb-0">
          {isNext && (
            <button
              type="button"
              data-testid="again"
              onClick={onAgain}
              className={QUIET}
            >
              Again
            </button>
          )}
          <button
            type="button"
            data-testid={isNext ? "next" : "again"}
            onClick={isNext ? onNext : onAgain}
            className={MAIN}
          >
            {isNext ? "Next night" : "Again"}
          </button>
        </div>
      </div>
    </div>
  );
}
