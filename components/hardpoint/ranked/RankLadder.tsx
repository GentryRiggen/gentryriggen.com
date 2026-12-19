"use client";

import { type ReactNode, type Ref, useLayoutEffect, useRef } from "react";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  RANK,
  RANKED_RULES,
  RANKS,
  RANK_TIERS,
  type RankTier,
  TOP_RANK,
  sharpnessAt,
  starsFor,
} from "@/lib/hardpoint/ranked/ranks";
import {
  HARDPOINTS,
  type HardpointState,
  hardpointAt,
  hardpointState,
  heldCount,
  reasonFor,
} from "@/lib/hardpoint/ranked/hardpoints";
import Chevron from "../menu/Chevron";
import FactionName from "../menu/FactionName";
import { HEADING, MUTED, TEXT_BUTTON } from "../menu/look";
import { NEON_VAR } from "../faction/factionStyle";
import {
  DISPLAY,
  GHOST_BUTTON,
  SAFE_BOTTOM,
  SAFE_SIDES,
  SAFE_TOP,
} from "../styles";
import RankBadge from "./RankBadge";
import SharpnessPips from "./SharpnessPips";
import StarRow from "./StarRow";

interface RankLadderProps {
  /** Your rank on `faction`'s ladder: its row stays highlighted. */
  rank: number;
  /** Stars held on that rank, shown on your row. */
  stars: number;
  /** The highest rank reached: ground held before and given up since. */
  bestRank?: number;
  faction: FactionId;
  onClose: () => void;
}

/**
 * Every rank, Warlord at the top and Recruit at the foot, like the climb
 * itself, in four bands split at the floors. Ranks above yours are dimmed
 * and locked but still readable; yours has the neon edge and its stars, and the list
 * opens scrolled to it. Opt-in, from the rank screen's "All ranks".
 */
export default function RankLadder({
  rank,
  stars,
  bestRank = rank,
  faction,
  onClose,
}: RankLadderProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const youRef = useRef<HTMLLIElement>(null);

  // Opens on your rank, centred when the list scrolls.
  useLayoutEffect(() => {
    const list = listRef.current;
    const you = youRef.current;
    if (!list || !you) return;
    const box = list.getBoundingClientRect();
    const row = you.getBoundingClientRect();
    list.scrollTop += row.top - box.top - (box.height - row.height) / 2;
  }, []);

  const tiers = [...RANK_TIERS].reverse();
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hp-ladder-title"
      data-testid="hp-ladder"
      className={`${NEON_VAR[faction]} fixed inset-0 z-50 flex justify-center bg-[#070b11]/70 backdrop-blur-md ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col md:max-w-xl">
        {/* The way out stays put while the ladder scrolls under it. */}
        <header className="flex min-h-11 shrink-0 items-center gap-1 border-b border-white/15 pb-2">
          <button
            type="button"
            data-testid="hp-ladder-back"
            aria-label="Back"
            onClick={onClose}
            className={`${TEXT_BUTTON} -ml-3 flex size-11 shrink-0 items-center justify-center`}
          >
            <Chevron direction="left" className="size-5" />
          </button>
          <h2
            id="hp-ladder-title"
            className={`${HEADING} py-1 text-[2rem] md:text-5xl`}
          >
            The ranks
          </h2>
          <FactionName faction={faction} isFull className="ml-auto text-sm" />
        </header>
        <div
          ref={listRef}
          data-testid="hp-ladder-list"
          className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain py-5"
        >
          <p
            data-testid="hp-ladder-held"
            className="mb-5 text-sm leading-snug text-[#c3cad4] md:text-base"
          >
            Hardpoints held:{" "}
            <span className="font-semibold text-white">
              {heldCount({ rank })} of {HARDPOINTS.length}
            </span>
          </p>
          <ol aria-label="Ranks, highest first" className="flex flex-col gap-7">
            {tiers.map((tier) => (
              <TierBand key={tier.id} tier={tier}>
                {rungsOf(tier).map((i) => (
                  <Rung
                    key={i}
                    rank={i}
                    yours={rank}
                    stars={stars}
                    ground={hardpointState(i, { rank, bestRank })}
                    faction={faction}
                    rowRef={i === rank ? youRef : undefined}
                  />
                ))}
              </TierBand>
            ))}
          </ol>
          <p className="mt-7 text-sm leading-relaxed text-[#a9b4c2]">
            Each rank is a hardpoint: reach it and the ground is yours, drop
            below it and it is given up. Each faction climbs its own ladder. Win
            for a star; fill a rank and win again to be promoted. A loss costs a
            star. Floor ranks are safe: you never drop below one until the
            season ends. Three wins in a row earn a bonus star below Captain.
            Reaching Sergeant, Captain and General, with any faction, unlocks
            the next one. At Corporal you can build your own decks. Every 6
            weeks the season ends: each ladder drops 3 ranks, and a faction that
            finishes at Warlord earns a prestige mark.
          </p>
          <button
            type="button"
            data-testid="hp-ladder-close"
            onClick={onClose}
            className={`${GHOST_BUTTON} ${DISPLAY} mt-5 min-h-12 w-full text-xl`}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/** How a rung's hardpoint stands, beside its name. */
const GROUND_WORD: Record<HardpointState, string> = {
  held: "Held",
  taking: "Taking",
  lost: "Held before",
  ahead: "",
};

/** A band's ranks, highest first. */
function rungsOf(tier: RankTier): number[] {
  return Array.from({ length: tier.to - tier.from + 1 }, (_, i) => tier.to - i);
}

/** A band of ranks: its name and a hairline, then its rungs. */
function TierBand({ tier, children }: { tier: RankTier; children: ReactNode }) {
  return (
    <li
      data-testid={`hp-ladder-tier-${tier.id}`}
      aria-labelledby={`hp-ladder-tier-${tier.id}-name`}
      className="flex flex-col gap-3"
    >
      <div className="flex items-center gap-3">
        <h3
          id={`hp-ladder-tier-${tier.id}-name`}
          className={`text-sm ${MUTED}`}
        >
          {tier.name}
        </h3>
        <span aria-hidden="true" className="h-px flex-1 bg-white/15" />
      </div>
      <ol className="flex flex-col gap-2.5">{children}</ol>
    </li>
  );
}

/** One rank's row: above yours locked, yours lit, below yours cleared. */
function Rung({
  rank,
  yours,
  stars,
  ground,
  faction,
  rowRef,
}: {
  rank: number;
  yours: number;
  stars: number;
  ground: HardpointState;
  faction: FactionId;
  rowRef?: Ref<HTMLLIElement>;
}) {
  const def = RANKS[rank];
  const sharp = sharpnessAt(rank);
  const isYou = rank === yours;
  const isAhead = rank > yours;
  const state = isYou ? "you" : isAhead ? "ahead" : "cleared";
  const isUnlock = (RANKED_RULES.unlockAt as readonly number[]).includes(rank);
  return (
    <li
      ref={rowRef}
      data-testid={`hp-ladder-rank-${rank}`}
      data-state={state}
      aria-current={isYou ? "step" : undefined}
      className={`flex items-center gap-4 rounded-[6px] border px-3 py-3 ${
        isYou
          ? "border-[var(--hp-neon,#f2c14e)] bg-[#0a1017]/75"
          : "border-transparent"
      }`}
    >
      <RankBadge
        rank={rank}
        className={`shrink-0 ${isYou ? "size-20 md:size-28" : "size-16 md:size-20"} ${
          isAhead ? "opacity-50" : ""
        }`}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span
            className={`${HEADING} ${isYou ? "text-4xl md:text-5xl" : "text-2xl md:text-3xl"} ${
              isAhead ? "text-[#eef2f7]/65" : ""
            }`}
          >
            {def.name}
          </span>
          {isYou && (
            <span className="text-sm font-medium text-[var(--hp-neon,#f2c14e)]">
              You
            </span>
          )}
        </span>
        {isYou && (
          <StarRow filled={stars} total={starsFor(rank)} className="my-0.5" />
        )}
        <span
          data-testid={`hp-ladder-hardpoint-${rank}`}
          data-ground={ground}
          className={`flex min-w-0 flex-col text-sm leading-snug md:text-base ${
            ground === "held" ? "text-[#eef2f7]" : "text-[#a9b4c2]/80"
          }`}
        >
          <span>
            {hardpointAt(rank).name}
            <span
              className={`ml-2 text-xs md:text-sm ${
                ground === "held"
                  ? "text-[var(--hp-neon,#f2c14e)]"
                  : "text-[#a9b4c2]"
              }`}
            >
              {GROUND_WORD[ground]}
            </span>
          </span>
          {ground === "taking" && (
            <span className={`text-xs md:text-sm ${MUTED}`}>
              {reasonFor(rank, faction)}
            </span>
          )}
        </span>
        <span
          className={`flex min-w-0 flex-wrap items-center gap-x-2 gap-y-0.5 text-xs md:text-sm ${
            isAhead ? "text-[#a9b4c2]/80" : MUTED
          }`}
        >
          <span>
            {def.stars}★ · {rank < RANK.captain ? "lieutenants" : "leaders"}
          </span>
          <SharpnessPips pips={sharp.pips} />
          {rank === TOP_RANK && <span>victories</span>}
          {isUnlock && (
            <span className="whitespace-nowrap">unlocks a faction</span>
          )}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1.5">
        {isAhead && <LockGlyph />}
        {def.isFloor && rank > 0 && (
          <span
            data-testid={`hp-ladder-floor-${rank}`}
            title="Floor rank: once reached, you can't drop below it"
            className={`flex items-center gap-1.5 text-xs md:text-sm ${MUTED}`}
          >
            <FloorGlyph />
            Floor
          </span>
        )}
      </span>
    </li>
  );
}

/** A small padlock in line: a rank you haven't reached. */
function LockGlyph() {
  return (
    <svg
      viewBox="0 0 16 16"
      role="img"
      aria-label="Not reached yet"
      className="size-4 text-[#6b7480]"
    >
      <path
        d="M5 7V5a3 3 0 0 1 6 0v2M3 7h10v6.5H3z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.3"
      />
    </svg>
  );
}

/** A line with a step over it: you can't fall through. */
function FloorGlyph() {
  return (
    <svg viewBox="0 0 12 8" aria-hidden="true" className="h-2 w-3">
      <path
        d="M0 7H12M3 3.5 6 1l3 2.5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
      />
    </svg>
  );
}
