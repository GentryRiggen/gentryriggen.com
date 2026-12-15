import { ARSENAL, cardDef } from "@/lib/hardpoint/battle/cards";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  MAX_CLEARANCE,
  MIN_CLEARANCE,
  capsAt,
  clearanceLabel,
  tierOf,
} from "@/lib/hardpoint/deck/tiers";
import type { Career } from "@/lib/hardpoint/ranked/career";
import { rankName } from "@/lib/hardpoint/ranked/ranks";
import {
  type ArsenalId,
  arsenalCost,
  arsenalRank,
} from "@/lib/hardpoint/tree/catalog";
import { type Trees, buyBlock } from "@/lib/hardpoint/tree/tree";
import CardFace from "../battle/CardFace";
import LockIcon from "../deck/LockIcon";
import { DISPLAY } from "../styles";
import Price from "./Price";

interface ArsenalBranchProps {
  faction: FactionId;
  career: Career;
  trees: Trees;
  onBuy: (id: ArsenalId) => void;
}

/** The lowest Clearance that lets a deck carry a tier 3 card. */
function firstTier3(): number {
  for (let c = MIN_CLEARANCE; c <= MAX_CLEARANCE; c += 1) {
    if (capsAt(c).tier3 > 0) return c;
  }
  return MAX_CLEARANCE;
}

/**
 * The Arsenal (0.22.0): the faction's two unique cards, side by side, each
 * with its price and what it waits for (the Workshop, or a best-ever rank
 * on this faction's ladder). Owned, it says so: the card is in the pool
 * for every deck of the faction. Static: nothing pulses.
 */
export default function ArsenalBranch({
  faction,
  career,
  trees,
  onBuy,
}: ArsenalBranchProps) {
  const short = FACTIONS[faction].short;
  const tree = trees[faction];
  return (
    <ul data-testid="hp-tree-arsenal" className="grid grid-cols-2 gap-2">
      {ARSENAL[faction].map((cardId) => {
        const id = cardId as ArsenalId;
        const def = cardDef(id);
        const isOwned = tree.owned.includes(id);
        const block = buyBlock(career, trees, faction, id);
        const tier = tierOf(id);
        const waitsFor =
          block === "needsWorkshop"
            ? "The Workshop comes first."
            : block === "needsRank"
              ? `Reach ${rankName(arsenalRank(id))} on the ${short} ladder.`
              : null;
        return (
          <li
            key={id}
            data-testid={`hp-arsenal-${id}`}
            data-owned={isOwned}
            className="relative flex flex-col gap-2 overflow-hidden rounded-[4px] border border-[#262b33] bg-[#08090c]/90 p-2.5 shadow-[0_10px_30px_rgba(0,0,0,.45)]"
          >
            <span
              className={`relative mx-auto block aspect-[3/4] w-full max-w-[9.5rem] ${
                isOwned || block !== "needsRank" ? "" : "opacity-60"
              }`}
            >
              <CardFace unit={id} size="large" owner={null} />
            </span>
            <span className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1.5">
                <span
                  className={`${DISPLAY} min-w-0 truncate text-base leading-tight font-bold text-[#eef2f7]`}
                >
                  {def.name}
                </span>
                <span
                  className={`${DISPLAY} shrink-0 rounded-[4px] border border-[#dfe6f2]/50 px-1 text-[11px] leading-snug font-bold text-[#dfe6f2]`}
                >
                  T{tier}
                </span>
              </span>
              <span className="text-xs leading-snug text-[#eef2f7]/70">
                {def.rule}
              </span>
              {tier === 3 && (
                <span className="text-[11px] leading-snug text-[#eef2f7]/50">
                  Tier 3: a deck carries one from {clearanceLabel(firstTier3())}
                  .
                </span>
              )}
            </span>
            {isOwned ? (
              <span
                className={`${DISPLAY} mt-auto flex min-h-11 items-center justify-center rounded-[4px] border border-[#1dffb0]/50 text-sm font-bold text-[#1dffb0]`}
              >
                ✓ In your pool
              </span>
            ) : (
              <span className="mt-auto flex flex-col gap-1">
                {waitsFor && (
                  <span
                    data-testid={`hp-arsenal-waits-${id}`}
                    className="flex items-center gap-1 text-xs leading-snug text-[#ff5c86]/90"
                  >
                    <LockIcon className="size-3.5 shrink-0" />
                    {waitsFor}
                  </span>
                )}
                <Price
                  cost={arsenalCost(id)}
                  isBlocked={block !== null}
                  label={`Buy ${def.name} for ${arsenalCost(id)} Scrap`}
                  onBuy={() => onBuy(id)}
                  testId={`hp-buy-${id}`}
                />
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
