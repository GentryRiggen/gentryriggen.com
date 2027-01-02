"use client";

import type { ReactNode } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { KEY, KEY_WORD, MAIN, THREAD } from "../../ui/style";
import type { Photo } from "../engine/booth";
import Dial from "./Dial";
import Nudge from "./Nudge";
import { AlbumSign, CameraSign, PeekSign } from "./signs";
import Stars from "./Stars";
import WholeKey from "./WholeKey";

interface PlacingProps {
  /** The things of tonight. */
  children: ReactNode;
  last: Photo | null;
  /** In the room: what is for getting it just so is only there. */
  isIn: boolean;
  /** What all of this place is called. */
  place: string;
  onOut: () => void;
  isPeeking: boolean;
  onNudge: (x: number, y: number) => void;
  onGrip: (isOn: boolean) => void;
  onTurn: (by: number) => void;
  onPeek: () => void;
  onClick: () => void;
  onLast: () => void;
  onAlbum: () => void;
}

/** Fitting yourself in: what is under your thumbs, and nothing over the room. */
export default function Placing({
  children,
  last,
  isIn,
  place,
  onOut,
  isPeeking,
  onNudge,
  onGrip,
  onTurn,
  onPeek,
  onClick,
  onLast,
  onAlbum,
}: PlacingProps) {
  return (
    <>
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        {last ? (
          <button
            type="button"
            aria-label="Look at the last photo"
            data-testid="last"
            onClick={onLast}
            className="pointer-events-auto ml-16 w-26 -rotate-3 cursor-pointer touch-manipulation bg-[#f6ecd7] p-1 shadow-[0_6px_18px_rgba(0,0,0,.5)] transition-[scale] active:scale-95 motion-reduce:transition-none short:w-20"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- taken just now, in the game */}
            <img src={last.small} alt="" className="block aspect-4/3 w-full" />
            <Stars
              lit={last.mark.name}
              className="mt-0.5 h-3.5 justify-center"
            />
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          data-testid="album-open"
          onClick={onAlbum}
          className={`${KEY} pointer-events-auto`}
        >
          <AlbumSign className="size-8" />
          <span className={KEY_WORD}>Album</span>
        </button>
      </div>
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 max-md:flex-wrap ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <div className="flex flex-col items-start gap-2">
          <WholeKey place={place} isIn={isIn} onOut={onOut} />
          {isIn && <Nudge onNudge={onNudge} />}
        </div>
        <div className="max-md:order-first max-md:flex max-md:basis-full max-md:justify-center">
          {children}
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-3 max-sm:gap-0">
            {isIn && (
              <button
                type="button"
                data-testid="peek"
                aria-pressed={isPeeking}
                onClick={onPeek}
                className={`${KEY} pointer-events-auto`}
              >
                <PeekSign className="size-8" />
                <span className={KEY_WORD}>Peek</span>
                {isPeeking && <span className={THREAD} />}
              </button>
            )}
            <button
              type="button"
              data-testid="click"
              aria-label="Take a photo"
              onClick={onClick}
              className={`${MAIN} max-sm:px-6`}
            >
              <CameraSign className="size-9 short:size-8" />
            </button>
          </div>
          {isIn && <Dial onGrip={onGrip} onTurn={onTurn} />}
        </div>
      </div>
    </>
  );
}
