import { UPGRADES } from "@/lib/hardpoint/battle/cards";
import { upgraded } from "@/lib/hardpoint/run/run";
import type { DeckCard, Track } from "@/lib/hardpoint/run/types";
import CardFace from "../battle/CardFace";
import { DISPLAY } from "../styles";

/**
 * The reward screen's pieces, shared with the depot (0.11.0): the tile, its
 * heading and an upgrade's before → after.
 */
export const TILE =
  "w-full touch-manipulation rounded-2xl border-2 p-3 text-left transition-[transform,border-color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]";
export const TILE_IDLE = "border-[#334155] bg-[#1a232d]/90 active:scale-[0.98]";
export const TILE_PICKED =
  "border-[#ffc145] bg-[#2a2310] shadow-[0_0_0_3px_rgba(255,193,69,.35),0_10px_30px_rgba(0,0,0,.5)]";
/** A greyed tile that can't be taken. */
export const TILE_OFF = "border-[#334155]/60 bg-[#141b22]/70 opacity-60";
/** A reward card: bigger than the board's. */
export const CARD = "aspect-[3/4] min-w-0 max-w-[6.75rem] flex-1 sm:max-w-32";

export function TileTitle({
  kicker,
  title,
}: {
  kicker: string;
  title: string;
}) {
  return (
    <span className="mb-2 flex items-baseline gap-2">
      <span
        className={`${DISPLAY} text-xs font-bold tracking-[0.18em] text-[#7dd3fc] uppercase`}
      >
        {kicker}
      </span>
      <span className="truncate text-sm font-semibold text-[#e6edf0]">
        {title}
      </span>
    </span>
  );
}

/** Each upgrade track's name, and what one step does for a card. */
export const TRACK_WORDS: Record<
  Track,
  { kicker: string; what: (name: string) => string }
> = {
  guns: {
    kicker: "Guns",
    what: (name) => `+${UPGRADES.gunsStep} attack for one ${name}`,
  },
  plating: {
    kicker: "Plating",
    what: (name) => `+${UPGRADES.platingStep} hull for one ${name}`,
  },
  legs: {
    kicker: "Legs",
    what: (name) => `One ${name} can step a slot a turn`,
  },
};

/** A card before and after one upgrade step. */
export function UpgradePair({ card, track }: { card: DeckCard; track: Track }) {
  const after = upgraded(card, track);
  return (
    <span className="flex items-center justify-center gap-3">
      <span className={CARD}>
        <CardFace {...card} size="large" />
      </span>
      <span
        aria-hidden="true"
        className={`${DISPLAY} text-3xl font-black text-[#ffc145]`}
      >
        →
      </span>
      <span className={CARD}>
        <CardFace
          {...after}
          size="large"
          className="shadow-[0_0_18px_rgba(255,193,69,.55)]"
        />
      </span>
    </span>
  );
}
