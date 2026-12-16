"use client";

import { useEffect, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import { rankName } from "@/lib/hardpoint/ranked/ranks";
import type { ScrapGain } from "@/lib/hardpoint/ranked/finish";
import { NEON_VAR, factionStyle } from "../faction/factionStyle";
import { HEADING } from "../menu/look";
import ScrapIcon from "./ScrapIcon";

interface ScrapTallyProps {
  scrap: ScrapGain;
  /** The rank a promotion paid the bonus for. */
  promotedTo: number | null;
  /** Wait for the stars to land first. */
  delayMs?: number;
}

/** How long the total takes to count up. */
const COUNT_MS = 900;

/**
 * What a ranked battle paid (0.17.0): "+3 Scrap" (and a promotion bonus)
 * counting up into the faction's total. Feedback for what just happened,
 * never a hint at what to buy. Reduced motion shows the total at once.
 */
export default function ScrapTally({
  scrap,
  promotedTo,
  delayMs = 700,
}: ScrapTallyProps) {
  const isReduced = usePrefersReducedMotion();
  const gained = scrap.base + scrap.bonus;
  const from = scrap.total - gained;
  const [counted, setCounted] = useState(from);
  const shown = isReduced ? scrap.total : counted;
  const isDone = shown === scrap.total;

  useEffect(() => {
    if (isReduced) return;
    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now;
      const t = Math.min(1, (now - start) / COUNT_MS);
      // Ease out: quick at first, settling onto the total.
      const eased = 1 - (1 - t) * (1 - t);
      setCounted(Math.round(from + gained * eased));
      if (t < 1) frame = window.requestAnimationFrame(tick);
    };
    const timer = window.setTimeout(() => {
      frame = window.requestAnimationFrame(tick);
    }, delayMs);
    return () => {
      window.clearTimeout(timer);
      window.cancelAnimationFrame(frame);
    };
  }, [isReduced, from, gained, scrap.total, delayMs]);

  const tone = factionStyle(scrap.faction);
  return (
    <div
      data-testid="hp-scrap-tally"
      data-gained={gained}
      data-total={scrap.total}
      aria-label={`${gained} Scrap earned. ${FACTIONS[scrap.faction].short} Scrap: ${scrap.total}.`}
      className={`${NEON_VAR[scrap.faction]} flex w-full max-w-xs items-center gap-3 border-y border-[#262b33] py-2.5`}
    >
      <span className="flex flex-col items-start gap-1">
        <span className={`${HEADING} hp-land text-2xl [animation-delay:400ms]`}>
          +{scrap.base} Scrap
        </span>
        {scrap.bonus > 0 && promotedTo !== null && (
          <span
            data-testid="hp-scrap-bonus"
            className={
              "hp-land text-sm leading-none text-[#98a2b0] [animation-delay:550ms]"
            }
          >
            +{scrap.bonus} for {rankName(promotedTo)}
          </span>
        )}
      </span>
      <span
        key={isDone ? "done" : "counting"}
        className={`ml-auto flex items-center gap-2 ${isDone && !isReduced ? "hp-scrap-land" : ""}`}
      >
        <span className={`text-sm ${tone.text}`}>
          {FACTIONS[scrap.faction].short}
        </span>
        <ScrapIcon className="size-6" />
        <span
          data-testid="hp-scrap-total"
          className={`${HEADING} text-4xl text-[var(--hp-neon,#e4ff1a)] tabular-nums`}
        >
          {shown}
        </span>
      </span>
    </div>
  );
}
