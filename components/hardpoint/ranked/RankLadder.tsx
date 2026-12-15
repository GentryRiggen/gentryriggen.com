"use client";

import { type ReactNode, type Ref, useLayoutEffect, useRef } from "react";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import {
  RANK,
  RANKED_RULES,
  RANKS,
  RANK_TIERS,
  type RankTier,
  type RankTierId,
  TOP_RANK,
  sharpnessAt,
  starsFor,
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
import StarRow from "./StarRow";

interface RankLadderProps {
  /** Your rank on `faction`'s ladder: its row stays highlighted. */
  rank: number;
  /** Stars held on that rank, shown on your row. */
  stars: number;
  faction: FactionId;
  onClose: () => void;
}

/** Each band's colour: its label, its rule lines and its frame. */
const TIER_STYLE: Readonly<
  Record<RankTierId, { label: string; line: string; frame: string }>
> = {
  enlisted: {
    label: "text-[#b6c2cc]",
    line: "bg-[#94a3b8]/50",
    frame: "border-[#94a3b8]/20 bg-[#94a3b8]/[0.04]",
  },
  lance: {
    label: "text-[#e0a46a]",
    line: "bg-[#d08a4e]/55",
    frame: "border-[#d08a4e]/25 bg-[#d08a4e]/[0.05]",
  },
  field: {
    label: "text-[#ffc145]",
    line: "bg-[#ffc145]/55",
    frame: "border-[#ffc145]/25 bg-[#ffc145]/[0.05]",
  },
  high: {
    label: "text-[#ff9a5a]",
    line: "bg-[#ff7a3d]/60",
    frame: "border-[#ff7a3d]/30 bg-[#ff7a3d]/[0.06]",
  },
};

/**
 * Every rank, Warlord at the top and Recruit at the foot, like the climb
 * itself, in four bands split at the floors. Ranks above yours are dimmed
 * and locked but still readable; yours is lit with its stars, and the list
 * opens scrolled to it. Opt-in, from the rank screen's "All ranks".
 */
export default function RankLadder({
  rank,
  stars,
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
      className={`fixed inset-0 z-50 flex justify-center bg-[#0b0f14] ${SAFE_TOP} ${SAFE_BOTTOM} ${SAFE_SIDES}`}
    >
      <div className="flex h-full w-full max-w-md flex-col md:max-w-xl">
        {/* The way out stays put while the ladder scrolls under it. */}
        <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-[#334155]/70 pb-3">
          <button
            type="button"
            data-testid="hp-ladder-back"
            onClick={onClose}
            className={`${DISPLAY} flex min-h-11 shrink-0 touch-manipulation items-center rounded-xl border-2 border-[#7dd3fc]/60 px-3 text-base font-bold text-[#7dd3fc] transition-colors active:bg-[#7dd3fc]/10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#7dd3fc]`}
          >
            ‹ Back
          </button>
          <h2
            id="hp-ladder-title"
            className={`${DISPLAY} text-2xl font-black tracking-wide text-[#ffc145]`}
          >
            The ranks
          </h2>
          <FactionBadge faction={faction} isFull className="ml-auto" />
        </header>
        <div
          ref={listRef}
          data-testid="hp-ladder-list"
          className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain py-5"
        >
          <ol aria-label="Ranks, highest first" className="flex flex-col gap-7">
            {tiers.map((tier) => (
              <TierBand key={tier.id} tier={tier}>
                {rungsOf(tier).map((i) => (
                  <Rung
                    key={i}
                    rank={i}
                    yours={rank}
                    stars={stars}
                    rowRef={i === rank ? youRef : undefined}
                  />
                ))}
              </TierBand>
            ))}
          </ol>
          <p className="mt-7 text-sm leading-relaxed text-[#e6edf0]/70">
            Each faction climbs its own ladder. Win for a star; fill a rank and
            win again to be promoted. A loss costs a star. Floor ranks are safe:
            you never drop below one until the season ends. Three wins in a row
            earn a bonus star below Captain. Reaching Sergeant, Captain and
            General, with any faction, unlocks the next one.{" "}
            {FACTIONS[faction].short} decks can be edited once you buy its
            Workshop. Every 6 weeks the season ends: each ladder drops 3 ranks,
            and a faction that finishes at Warlord earns a prestige mark.
          </p>
          <button
            type="button"
            data-testid="hp-ladder-close"
            onClick={onClose}
            className={`${GHOST_BUTTON} mt-5 min-h-12 w-full text-base`}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/** A band's ranks, highest first. */
function rungsOf(tier: RankTier): number[] {
  return Array.from({ length: tier.to - tier.from + 1 }, (_, i) => tier.to - i);
}

/** A band of ranks: its name between two rules, then its rungs. */
function TierBand({ tier, children }: { tier: RankTier; children: ReactNode }) {
  const style = TIER_STYLE[tier.id];
  return (
    <li
      data-testid={`hp-ladder-tier-${tier.id}`}
      aria-labelledby={`hp-ladder-tier-${tier.id}-name`}
      className="flex flex-col gap-3"
    >
      <div className="flex items-center gap-3 px-1">
        <span aria-hidden="true" className={`h-px flex-1 ${style.line}`} />
        <h3
          id={`hp-ladder-tier-${tier.id}-name`}
          className={`${DISPLAY} text-xs font-bold tracking-[0.3em] uppercase ${style.label}`}
        >
          {tier.name}
        </h3>
        <span aria-hidden="true" className={`h-px flex-1 ${style.line}`} />
      </div>
      <ol
        className={`flex flex-col gap-2.5 rounded-2xl border p-2 ${style.frame}`}
      >
        {children}
      </ol>
    </li>
  );
}

/** One rank's row: above yours locked, yours lit, below yours cleared. */
function Rung({
  rank,
  yours,
  stars,
  rowRef,
}: {
  rank: number;
  yours: number;
  stars: number;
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
      className={`flex items-center gap-3 rounded-xl border-2 px-3 py-3 ${
        isYou
          ? "border-[#ffc145] bg-[#2a2210] shadow-[0_0_0_1px_rgba(255,193,69,.25),0_8px_24px_rgba(0,0,0,.45)]"
          : isAhead
            ? "border-[#334155]/50 bg-[#0f151c]/80"
            : "border-[#334155] bg-[#1a232d]/90"
      }`}
    >
      <RankBadge
        rank={rank}
        className={`shrink-0 ${isYou ? "size-16 md:size-20" : "size-14 md:size-16"} ${
          isAhead ? "opacity-45 saturate-[.4]" : ""
        }`}
      />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span
            className={`${DISPLAY} text-lg leading-tight font-bold md:text-xl ${
              isYou
                ? "text-[#ffc145]"
                : isAhead
                  ? "text-[#e6edf0]/60"
                  : "text-[#e6edf0]"
            }`}
          >
            {def.name}
          </span>
          {isYou && (
            <span
              className={`${DISPLAY} text-xs font-bold tracking-wide text-[#ffc145]`}
            >
              YOU
            </span>
          )}
        </span>
        {isYou && (
          <StarRow filled={stars} total={starsFor(rank)} className="my-0.5" />
        )}
        <span
          className={`flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs ${
            isAhead ? "text-[#e6edf0]/45" : "text-[#e6edf0]/65"
          }`}
        >
          <span>
            {def.stars}★ · {rank < RANK.captain ? "lieutenants" : "leaders"}
          </span>
          <SharpnessPips pips={sharp.pips} />
          {rank === TOP_RANK && <span>· victories</span>}
          {isUnlock && (
            <span className="whitespace-nowrap">· unlocks a faction</span>
          )}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1.5">
        {isAhead && <LockGlyph />}
        {def.isFloor && rank > 0 && (
          <span
            data-testid={`hp-ladder-floor-${rank}`}
            title="Floor rank: once reached, you can't drop below it"
            className={`${DISPLAY} flex items-center gap-1 rounded-md border border-[#7dd3fc]/40 px-1.5 py-0.5 text-[10px] leading-none font-bold tracking-wide text-[#7dd3fc]/85 uppercase`}
          >
            <FloorGlyph />
            Floor
          </span>
        )}
      </span>
    </li>
  );
}

/** A small padlock: a rank you haven't reached. */
function LockGlyph() {
  return (
    <svg
      viewBox="0 0 16 16"
      role="img"
      aria-label="Not reached yet"
      className="size-4 text-[#e6edf0]/40"
    >
      <path
        d="M5 7V5a3 3 0 0 1 6 0v2"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" />
    </svg>
  );
}

/** A hatched floor plate. */
function FloorGlyph() {
  return (
    <svg viewBox="0 0 12 8" aria-hidden="true" className="h-2 w-3">
      <path d="M0 6.5H12" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M1 5 3 2M4.5 5 6.5 2M8 5 10 2"
        stroke="currentColor"
        strokeWidth="1"
      />
    </svg>
  );
}
