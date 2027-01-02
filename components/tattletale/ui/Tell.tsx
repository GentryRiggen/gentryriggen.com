"use client";

import type { Beat } from "@/lib/tattletale/story";
import { KINDS } from "@/lib/tattletale/kinds";
import type { HouseId } from "@/lib/tattletale/types";
import { HOUSE_WORDS } from "@/lib/tattletale/voice/aboard";
import { type HouseCue, SCRIPT } from "@/lib/tattletale/voice/script";
import { SAFE_BOTTOM, SAFE_SIDES, SAFE_TOP } from "@/lib/game-kit/safeArea";
import { DISPLAY, FOCUS, QUIET, SHADE } from "./style";

/** What the house has to say about a moment. */
export function cueOf(b: Beat): HouseCue {
  switch (b.verdict) {
    case "told":
      return b.clue === "place"
        ? `told-${b.odd ?? "alone"}`
        : `told-${b.clue ?? "saw"}`;
    case "lied":
      return `lied-${b.clue && b.clue !== "spot" ? b.clue : "any"}`;
    case "used":
      return b.thing ? `used-${KINDS[b.thing].use}` : "tell-never";
    case "never":
      return `tell-${b.clever ?? "never"}`;
    default:
      return `tell-${b.verdict}`;
  }
}

interface TellProps {
  house: HouseId;
  beats: readonly Beat[];
  index: number;
  isHeld: boolean;
  onNext: () => void;
  onSkip: () => void;
}

/** The round again, as an old film: a tap goes on, Skip ends it. */
export default function Tell({
  house,
  beats,
  index,
  isHeld,
  onNext,
  onSkip,
}: TellProps) {
  const beat = beats[index];
  return (
    <div className="absolute inset-0" data-testid="tell">
      <button
        type="button"
        aria-label="Next"
        data-testid="tell-next"
        onClick={onNext}
        className="absolute inset-0 cursor-pointer touch-manipulation outline-offset-[-6px] focus-visible:outline-3 focus-visible:outline-[#ffcf7a]/70"
      />
      <div
        className={`pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between ${SAFE_TOP} ${SAFE_SIDES}`}
      >
        <p
          className={`pt-2 pl-15 text-2xl text-[#f5e3bd] max-sm:pl-13 max-sm:text-xl short:text-xl ${DISPLAY} ${SHADE}`}
        >
          {HOUSE_WORDS[house].tells}
        </p>
        <button
          type="button"
          data-testid="tell-skip"
          onClick={onSkip}
          className={`mr-14 ${QUIET}`}
        >
          Skip
        </button>
      </div>
      <div
        // safe-area-ok: a wash behind the words
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-[linear-gradient(to_top,rgba(7,10,26,.86),rgba(7,10,26,0))]"
      />
      <div
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 pb-6 short:gap-2 short:pb-2 ${SAFE_BOTTOM} ${SAFE_SIDES}`}
      >
        <p
          aria-live="polite"
          className={`max-w-[30ch] px-4 text-center text-3xl leading-tight text-balance text-[#ffeecb] max-sm:text-2xl transition-[opacity,translate] duration-300 short:max-w-none short:text-2xl ${isHeld ? "opacity-100" : "translate-y-2 opacity-0"} ${DISPLAY} ${SHADE}`}
        >
          {beat && isHeld ? SCRIPT[cueOf(beat)][0] : "\u00a0"}
        </p>
        <div className={`mb-2 flex gap-2 ${FOCUS}`} aria-hidden="true">
          {beats.map((b, i) => (
            <span
              key={b.t}
              className={`h-1 rounded-full transition-all duration-300 ${i === index ? "w-7 bg-[#ffcf7a]" : i < index ? "w-3 bg-[#fbf0d9]/80" : "w-3 bg-[#fbf0d9]/30"}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
