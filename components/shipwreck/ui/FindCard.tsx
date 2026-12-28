"use client";

import { TREASURE_ID, type DiveFind } from "@/lib/shipwreck/dive";
import Icon from "./Icon";
import { FOCUS, PANEL } from "./styles";

interface FindCardProps {
  find: DiveFind;
  /** Tapped away (the HUD also closes it once the sub moves on 20 m). */
  onClose: () => void;
}

/**
 * The card that slides up when a find is found (spec R21): its name, one
 * plain line and one real fact. Tap it to put it away. With reduced
 * motion it fades in instead of sliding (R29). Nothing is ever picked up
 * (R32): the card only says what it is.
 */
export default function FindCard({ find, onClose }: FindCardProps) {
  // Our made-up treasure says so before anything else.
  const isPretend = find.id === TREASURE_ID;
  return (
    <button
      type="button"
      data-testid="shipwreck-find-card"
      data-find={find.id}
      aria-label={`${find.name}. ${find.line} ${find.fact} Tap to close.`}
      onClick={onClose}
      className={`${PANEL} pointer-events-auto flex min-h-16 w-full max-w-md touch-manipulation flex-col gap-2 p-4 text-left motion-safe:animate-[sw-pop-in_0.35s_ease-out_both] motion-reduce:animate-[shipwreck-fade-in_0.35s_ease-out_both] sm:p-5 ${FOCUS}`}
    >
      {isPretend ? (
        <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-fuchsia-300 px-3 py-0.5 text-sm font-bold text-slate-900">
          <Icon name="chest" className="size-4" />
          Just pretend!
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-amber-300 px-3 py-0.5 text-sm font-bold text-slate-900">
          <Icon name="star" className="size-4" />
          You found it!
        </span>
      )}
      <span className="text-2xl font-semibold leading-tight text-white sm:text-3xl">
        {find.name}
      </span>
      <span className="text-lg leading-snug text-slate-100">{find.line}</span>
      <span className="rounded-xl bg-white/5 px-3 py-2 text-base leading-snug text-slate-300">
        {find.fact}
      </span>
    </button>
  );
}
