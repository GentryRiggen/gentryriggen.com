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
import { HEADING, MUTED } from "../menu/look";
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
      className="flex flex-col gap-4"
    >
      <div className="flex items-center gap-4">
        <span
          className={`${HEADING} shrink-0 text-6xl text-[var(--hp-neon,#e4ff1a)] tabular-nums`}
        >
          C{fielded}
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className={`${HEADING} text-2xl`}>Clearance {fielded}</span>
          <span className="text-sm leading-snug">
            Your {short} decks carry up to {capsLine(fielded)}.
          </span>
          <span
            data-testid="hp-tree-clearance-par"
            className={`text-xs leading-snug ${MUTED}`}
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
              className={`${DISPLAY} flex flex-col items-center gap-1.5 border-t-[3px] pt-1.5 text-base leading-none font-semibold tabular-nums ${
                isOwned
                  ? "border-[var(--hp-neon,#e4ff1a)] text-[var(--hp-neon,#e4ff1a)]"
                  : isInReach
                    ? "border-[#98a2b0] text-[#eef2f7]"
                    : "border-[#262b33] text-[#6b7480]"
              }`}
            >
              C{level}
            </li>
          );
        })}
      </ol>

      {next !== null && nextId !== null ? (
        <div className="flex items-center gap-3 border-t border-[#262b33] pt-4">
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className={`${HEADING} text-xl`}>Next: Clearance {next}</span>
            <span className="text-sm leading-snug text-[#98a2b0]">
              Up to {capsLine(next)}.
            </span>
            {waitsFor && (
              <span
                data-testid="hp-tree-clearance-waits"
                className="text-sm leading-snug text-[#eef2f7]"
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
        <p className={"border-t border-[#262b33] pt-4 text-sm"}>
          ✓ Every Clearance bought.
        </p>
      )}
      <p className={`text-xs leading-snug ${MUTED}`}>
        Tier 1 cards are never capped. Tier 3 cards are the Arsenal&apos;s.
      </p>
    </div>
  );
}
