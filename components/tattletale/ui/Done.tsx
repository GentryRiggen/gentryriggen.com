"use client";

import type { Marks } from "@/lib/tattletale/story";
import { type HouseCue, SCRIPT } from "@/lib/tattletale/voice/script";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import Flames from "./Flames";
import { MARKS } from "./Glyphs";
import { DISPLAY, FOCUS, MAIN, QUIET, SHADE } from "./style";

export interface Result {
  isWin: boolean;
  won: Marks;
  /** What is said of it, and written under the photo. */
  line: HouseCue;
  /** You, where you were, with her pencil round you. */
  photo: string | null;
}

interface DoneProps {
  result: Result;
  hasNext: boolean;
  onAgain: () => void;
  onNext: () => void;
  /** The round again, as a film. */
  onReplay: () => void;
}

/** How it went: one photo, and once more in one tap. */
export default function Done({
  result,
  hasNext,
  onAgain,
  onNext,
  onReplay,
}: DoneProps) {
  const { isWin, won, line, photo } = result;
  const isNext = isWin && hasNext;
  const marks = MARKS.filter((m) => won[m.id]);
  const words = SCRIPT[line][0];
  const flames = (className: string) => (
    <Flames
      lit={marks.length}
      label={`${marks.length} of 3 flames. ${marks.map((m) => `${m.name}.`).join(" ")}`}
      className={className}
    />
  );
  return (
    <div
      data-testid="done"
      data-won={isWin}
      className={`tattle-in absolute inset-0 flex flex-col items-center justify-center gap-7 bg-[rgba(8,10,24,.72)] short:gap-3 ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      {photo ? (
        <button
          type="button"
          data-testid="photo"
          aria-label={`${words} Watch it again.`}
          onClick={onReplay}
          className={`tattle-print group relative w-[min(90vw,calc((100dvh-13rem)*1.36))] max-w-3xl cursor-pointer touch-manipulation bg-[#f6ecd7] p-3 pb-0 text-left text-[#3a2418] shadow-[0_2px_4px_rgba(0,0,0,.4),0_24px_70px_rgba(0,0,0,.65)] max-sm:p-2 max-sm:pb-0 short:w-[min(60vw,calc((100dvh-8rem)*1.28))] short:p-2 short:pb-0 ${FOCUS}`}
        >
          <span className="relative block overflow-hidden bg-[#1b1420]">
            {/* eslint-disable-next-line @next/next/no-img-element -- taken just now, in the game */}
            <img
              src={photo}
              alt=""
              draggable={false}
              className="block aspect-3/2 w-full object-cover transition-[filter] group-hover:brightness-110"
            />
            <svg
              viewBox="0 0 32 32"
              aria-hidden="true"
              className="absolute right-3 bottom-3 size-11 drop-shadow-[0_1px_5px_rgba(8,10,20,.8)] short:size-8"
            >
              <circle
                cx="16"
                cy="16"
                r="14"
                fill="#0a0c1a"
                fillOpacity=".4"
                stroke="#fff3d8"
                strokeWidth="1.5"
              />
              <path d="M13 10.500l9 5.500-9 5.500Z" fill="#fff3d8" />
            </svg>
          </span>
          <span className="flex min-h-18 items-center justify-between gap-4 px-1 py-2 max-sm:min-h-15 short:min-h-12 short:py-1">
            <span
              data-testid="result"
              className={`text-3xl leading-tight text-balance max-sm:text-xl short:text-xl ${DISPLAY}`}
            >
              {words}
            </span>
            {flames("h-12 flex-none gap-1 max-sm:h-9 short:h-8")}
          </span>
        </button>
      ) : (
        <div className="flex flex-col items-center gap-5 short:gap-3">
          {flames("h-24 gap-3 short:h-14")}
          <p
            data-testid="result"
            className={`text-center text-6xl leading-none text-balance text-[#fbf0d9] max-sm:text-5xl short:text-4xl ${DISPLAY} ${SHADE}`}
          >
            {words}
          </p>
        </div>
      )}
      <div className="flex items-center justify-center gap-x-4">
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
  );
}
