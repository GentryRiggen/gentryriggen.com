"use client";

import { type RefObject, useEffect, useRef } from "react";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import type { PlaceSeeker } from "@/lib/tattletale/inside/places/types";
import type { Seen } from "@/lib/tattletale/inside/types";
import { KEY, KEY_WORD, SHADE, TEXT } from "../../ui/style";
import type { Stage } from "../engine/Stage";
import Dial from "./Dial";
import Left from "./Left";
import { NoiseSign, PeekSign } from "./signs";
import WholeKey from "./WholeKey";

interface HuntProps {
  stage: RefObject<Stage | null>;
  seen: Seen;
  isIn: boolean;
  place: string;
  onOut: () => void;
  onTurn: (by: number) => void;
  onGrip: (isOn: boolean) => void;
  onNoise: () => void;
  /** Whoever lives here, or null: a friend looks. */
  who: PlaceSeeker | null;
  /** What is being said. */
  caption: string | null;
}

/** She is looking for you: what she sees, how long, and the little you can do. */
export default function Hunt({
  stage,
  seen,
  isIn,
  place,
  onOut,
  onTurn,
  onGrip,
  onNoise,
  who,
  caption,
}: HuntProps) {
  const pane = useRef<HTMLDivElement>(null);
  const isHunt = seen.phase === "seek";
  const noises = seen.player.role === "hide" ? seen.player.noises : 0;

  // Her window is drawn by the same picture as the room: it needs to know where.
  useEffect(() => {
    const el = pane.current;
    const s = stage.current;
    if (!el || !s) return;
    return s.glimpseIn(el);
  }, [stage]);

  return (
    <>
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        {/* The way out is in the corner. */}
        <div className="ml-16 max-sm:mt-16 max-sm:ml-0">
          <div
            ref={pane}
            data-testid="glimpse"
            className="aspect-4/3 w-60 rounded-[2px] shadow-[0_0_0_1.5px_rgba(255,220,152,.75),0_6px_24px_rgba(8,10,20,.55)] max-md:w-44 max-sm:w-32 short:w-40"
          />
          <p
            className={`mt-1.5 flex items-center gap-1.5 text-[#fbf0d9] ${KEY_WORD}`}
          >
            <PeekSign className="size-6" />
            {who ? `${who.name} sees` : "They see"}
          </p>
        </div>
      </div>
      <Left seen={seen} whose={who ? `${who.name} has` : "They have"} />
      <p
        data-testid="caption"
        aria-live="polite"
        className={`pointer-events-none absolute inset-x-0 bottom-0 px-60 pb-[max(1.75rem,env(safe-area-inset-bottom))] text-center text-xl text-balance max-md:px-6 max-md:pb-32 ${TEXT} ${SHADE}`}
      >
        {caption}
      </p>
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <div className="flex flex-col items-start gap-2">
          <WholeKey place={place} isIn={isIn} onOut={onOut} />
          <button
            type="button"
            data-testid="noise"
            disabled={!isHunt || noises === 0}
            onClick={onNoise}
            className={`${KEY} pointer-events-auto disabled:opacity-35`}
          >
            <NoiseSign className="size-8" />
            <span className={KEY_WORD}>Squeak</span>
          </button>
        </div>
        {/* A friend would see it swing round (canTurn). */}
        {who && <Dial onGrip={onGrip} onTurn={onTurn} />}
      </div>
    </>
  );
}
