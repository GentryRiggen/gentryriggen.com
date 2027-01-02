"use client";

import type { Seen } from "@/lib/tattletale/inside/types";
import { SAFE_BOTTOM, SAFE_SIDES } from "@/lib/game-kit/safeArea";
import { DISPLAY, MAIN, SHADE, TEXT } from "../../ui/style";
import Left from "./Left";
import WholeKey from "./WholeKey";

interface PokerProps {
  seen: Seen;
  isIn: boolean;
  place: string;
  /** Something is near enough, and in front of you. */
  canPoke: boolean;
  onOut: () => void;
  onPoke: () => void;
  caption: string | null;
}

/** You are the one who looks: where to go is a tap, and this pokes. */
export default function Poker({
  seen,
  isIn,
  place,
  canPoke,
  onOut,
  onPoke,
  caption,
}: PokerProps) {
  const me = seen.player;
  const isShut = seen.phase === "hide" || seen.phase === "count";
  const isPoking = me.role === "seek" && me.poking !== null;
  return (
    <>
      <Left seen={seen} whose="You have" />
      {isIn && !isShut && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 left-1/2 size-2 -translate-1/2 rounded-full shadow-[0_0_6px_1px_rgba(8,10,20,.8)] ${canPoke ? "bg-[#ffcf7a]" : "bg-[#fbf0d9]/55"}`}
        />
      )}
      <p
        data-testid="caption"
        aria-live="polite"
        className={`pointer-events-none absolute inset-x-0 bottom-0 px-60 pb-[max(1.75rem,env(safe-area-inset-bottom))] text-center text-xl text-balance max-md:px-6 max-md:pb-28 ${TEXT} ${SHADE}`}
      >
        {caption}
      </p>
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <WholeKey place={place} isIn={isIn} onOut={onOut} />
        <button
          type="button"
          data-testid="poke"
          disabled={!canPoke || isPoking}
          onClick={onPoke}
          className={`${MAIN} ml-auto transition-opacity disabled:opacity-30`}
        >
          Poke!
        </button>
      </div>
      {isShut && (
        <div
          data-testid="shut"
          className="absolute inset-0 grid place-items-center bg-[#0c0f19]"
        >
          <div className="text-center">
            <p className={`text-5xl max-sm:text-4xl ${DISPLAY}`}>Eyes shut!</p>
            <p className={`mt-3 text-2xl ${TEXT}`}>
              {seen.phase === "count"
                ? Math.max(1, Math.ceil(seen.left ?? 1))
                : "Somebody is hiding."}
            </p>
            {seen.phase === "hide" && seen.left !== null && (
              <p
                data-testid="shut-left"
                className={`mt-4 text-6xl text-[#ffdc98] tabular-nums ${DISPLAY}`}
              >
                {Math.ceil(seen.left)}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
