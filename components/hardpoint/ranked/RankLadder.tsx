import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  RANK,
  RANKED_RULES,
  RANKS,
  TOP_RANK,
  sharpnessAt,
} from "@/lib/hardpoint/ranked/ranks";
import FactionBadge from "../faction/FactionBadge";
import {
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import RankBadge from "./RankBadge";
import SharpnessPips from "./SharpnessPips";

interface RankLadderProps {
  /** Your rank on `faction`'s ladder: its row stays highlighted. */
  rank: number;
  faction: FactionId;
  onClose: () => void;
}

/**
 * Every rank, top first: its badge, who you fight there and their faction,
 * and the floors. Opt-in, from the rank screen's "All ranks".
 */
export default function RankLadder({
  rank,
  faction,
  onClose,
}: RankLadderProps) {
  const ranks = RANKS.map((def, i) => ({ def, i })).reverse();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-ladder-title"
      data-testid="hp-ladder"
      className={`fixed inset-0 z-50 flex touch-pan-y justify-center overflow-y-auto overscroll-contain bg-[#0b0f14] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-fit w-full max-w-md flex-col gap-3">
        {/* A way out at the top: the list is taller than a phone, and the
            Close button at the bottom can sit out of reach. */}
        <button
          type="button"
          data-testid="hp-ladder-back"
          onClick={onClose}
          className={`${DISPLAY} flex min-h-11 w-fit shrink-0 touch-manipulation items-center rounded-xl border-2 border-[#7dd3fc]/60 px-3 text-base font-bold text-[#7dd3fc] transition-colors active:bg-[#7dd3fc]/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]`}
        >
          ‹ Back
        </button>
        <h2
          id="hp-ladder-title"
          className={`${DISPLAY} flex flex-wrap items-center gap-2 text-2xl font-black tracking-wide text-[#ffc145]`}
        >
          The ranks
          <FactionBadge faction={faction} isFull />
        </h2>
        <p className="text-sm text-[#e6edf0]/75">
          Each faction climbs its own ladder. Win for a star; fill a rank and
          win again to be promoted. A loss costs a star. Floor ranks are safe:
          you never drop below one until the season ends. Three wins in a row
          earn a bonus star below Captain. Reaching Sergeant, Captain and
          General, with any faction, unlocks the next one.{" "}
          {FACTIONS[faction].short} decks can be edited once you buy its
          Workshop. Every 6 weeks the season ends: each ladder drops 3 ranks,
          and a faction that finishes at Warlord earns a prestige mark.
        </p>
        <ol className="flex flex-col gap-1.5">
          {ranks.map(({ def, i }) => {
            const sharp = sharpnessAt(i);
            const isYou = i === rank;
            return (
              <li
                key={def.name}
                data-testid={`hp-ladder-rank-${i}`}
                className={`flex items-center gap-3 rounded-xl border-2 px-2 py-1.5 ${
                  isYou
                    ? "border-[#ffc145] bg-[#2a2210]"
                    : "border-[#334155] bg-[#1a232d]/90"
                }`}
              >
                <RankBadge rank={i} className="size-11 shrink-0" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span
                    className={`${DISPLAY} text-base leading-tight font-bold text-[#e6edf0]`}
                  >
                    {def.name}
                    {isYou && (
                      <span className="ml-2 text-xs text-[#ffc145]">YOU</span>
                    )}
                  </span>
                  <span className="flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs text-[#e6edf0]/65">
                    <span>
                      {def.stars}★ ·{" "}
                      {i < RANK.captain ? "lieutenants" : "leaders"}
                    </span>
                    <SharpnessPips pips={sharp.pips} />
                    {i === TOP_RANK && <span>· victories</span>}
                    {(RANKED_RULES.unlockAt as readonly number[]).includes(
                      i
                    ) && (
                      <span className="whitespace-nowrap">
                        · unlocks a faction
                      </span>
                    )}
                  </span>
                </span>
                <span className="flex shrink-0 flex-col items-end gap-0.5">
                  {def.isFloor && (
                    <span
                      className={`${DISPLAY} rounded-md border border-[#7dd3fc]/50 px-1.5 text-[10px] leading-tight font-bold tracking-wide text-[#7dd3fc] uppercase`}
                    >
                      Floor
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          data-testid="hp-ladder-close"
          onClick={onClose}
          className={`${GHOST_BUTTON} min-h-12 text-base`}
        >
          Close
        </button>
      </div>
    </div>
  );
}
