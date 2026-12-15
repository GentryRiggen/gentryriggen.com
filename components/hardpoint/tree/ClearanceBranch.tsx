import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import { MAX_CLEARANCE, capsAt } from "@/lib/hardpoint/deck/tiers";
import type { Career } from "@/lib/hardpoint/ranked/career";
import {
  PAR_EDGE,
  buyableClearance,
  fieldableClearance,
  parAt,
  rankToBuy,
} from "@/lib/hardpoint/ranked/par";
import { rankName } from "@/lib/hardpoint/ranked/ranks";
import {
  type ClearanceId,
  clearanceCost,
  clearanceId,
} from "@/lib/hardpoint/tree/catalog";
import {
  type Trees,
  buyBlock,
  fieldedOf,
  ownedClearance,
} from "@/lib/hardpoint/tree/tree";
import { factionStyle } from "../faction/factionStyle";
import { DISPLAY } from "../styles";
import Price from "./Price";

interface ClearanceBranchProps {
  faction: FactionId;
  career: Career;
  trees: Trees;
  onBuy: (id: ClearanceId) => void;
}

const LEVELS = Array.from({ length: MAX_CLEARANCE }, (_, i) => i + 1);

/** "5 tier 2 cards and 1 tier 3": what a Clearance allows, in a sentence. */
export function capsLine(clearance: number): string {
  const caps = capsAt(clearance);
  return `${caps.tier2} tier 2 cards and ${caps.tier3 === 0 ? "no" : caps.tier3} tier 3`;
}

/**
 * The Clearance branch (0.19.0): the Clearance you own and the one your
 * rank lets you field, the ten levels as a strip (owned, buyable by your
 * best rank, out of reach), then the next one with its price or what it
 * waits for, in plain words. Static: nothing pulses.
 */
export default function ClearanceBranch({
  faction,
  career,
  trees,
  onBuy,
}: ClearanceBranchProps) {
  const tree = trees[faction];
  const ladder = career.ladders[faction];
  const owned = ownedClearance(tree);
  const fielded = fieldedOf(career, trees, faction);
  const buyable = buyableClearance(ladder);
  const fieldable = fieldableClearance(ladder);
  const next = owned < MAX_CLEARANCE ? owned + 1 : null;
  const nextId = next === null ? null : clearanceId(next);
  const block = nextId ? buyBlock(career, trees, faction, nextId) : null;
  const tone = factionStyle(faction);
  const short = FACTIONS[faction].short;

  const waitsFor =
    block === "needsWorkshop"
      ? "The Workshop comes first."
      : block === "needsRank" && next !== null
        ? `Reach ${rankName(rankToBuy(next))} on the ${short} ladder to buy it.`
        : null;

  return (
    <div
      data-testid="hp-tree-clearance"
      data-owned={owned}
      data-fielded={fielded}
      className="relative flex flex-col gap-3 overflow-hidden rounded-[4px] border border-[#262b33] bg-[#08090c]/90 p-3 shadow-[0_10px_30px_rgba(0,0,0,.45)]"
    >
      <div className="flex items-center gap-3">
        <span
          className={`${DISPLAY} flex size-14 shrink-0 items-center justify-center rounded-[4px] border text-2xl font-black ${tone.chip}`}
        >
          C{fielded}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span
            className={`${DISPLAY} text-lg leading-tight font-bold text-[#eef2f7]`}
          >
            Clearance {fielded}
          </span>
          <span className="text-sm leading-snug text-[#eef2f7]/75">
            Your {short} decks carry up to {capsLine(fielded)}.
          </span>
          <span
            data-testid="hp-tree-clearance-par"
            className="text-xs leading-snug text-[#eef2f7]/55"
          >
            {rankName(ladder.rank)} fields up to C{fieldable} (par C
            {parAt(ladder.rank)} + {PAR_EDGE})
            {owned > fielded ? `. You own C${owned}.` : "."}
          </span>
        </span>
      </div>

      <ol aria-label="Clearance levels" className="grid grid-cols-10 gap-1">
        {LEVELS.map((level) => {
          const isOwned = level <= owned;
          const isInReach = !isOwned && level <= buyable;
          return (
            <li
              key={level}
              data-testid={`hp-clearance-level-${level}`}
              data-state={isOwned ? "owned" : isInReach ? "open" : "locked"}
              aria-label={`Clearance ${level}: ${
                isOwned ? "owned" : isInReach ? "can be bought" : "needs rank"
              }`}
              className={`${DISPLAY} flex h-9 items-center justify-center rounded-[4px] border text-[11px] font-black tabular-nums ${
                isOwned
                  ? "border-[#ffd400] bg-[#ffd400] text-[#000000]"
                  : isInReach
                    ? "border-[#c99a3e]/80 bg-[#2a1d08] text-[#ffd400]"
                    : "border-dashed border-[#3a414c] text-[#6b7480]"
              }`}
            >
              C{level}
            </li>
          );
        })}
      </ol>

      {next !== null && nextId !== null ? (
        <div className="flex items-center gap-3 border-t border-[#262b33] pt-3">
          <span className="flex min-w-0 flex-1 flex-col">
            <span
              className={`${DISPLAY} text-base leading-tight font-bold text-[#eef2f7]`}
            >
              Next: Clearance {next}
            </span>
            <span className="text-sm leading-snug text-[#eef2f7]/70">
              Up to {capsLine(next)}.
            </span>
            {waitsFor && (
              <span
                data-testid="hp-tree-clearance-waits"
                className="text-xs leading-snug text-[#ff5c86]/90"
              >
                {waitsFor}
              </span>
            )}
          </span>
          <Price
            cost={clearanceCost(nextId)}
            isBlocked={block !== null}
            label={`Buy Clearance ${next} for ${clearanceCost(nextId)} Scrap`}
            onBuy={() => onBuy(nextId)}
            testId="hp-tree-buy-clearance"
          />
        </div>
      ) : (
        <p
          className={`${DISPLAY} border-t border-[#262b33] pt-3 text-sm font-bold text-[#1dffb0]`}
        >
          ✓ Every Clearance bought.
        </p>
      )}
      <p className="text-xs leading-snug text-[#eef2f7]/50">
        Tier 1 cards are never capped. Tier 3 cards are the Arsenal&apos;s.
      </p>
    </div>
  );
}
