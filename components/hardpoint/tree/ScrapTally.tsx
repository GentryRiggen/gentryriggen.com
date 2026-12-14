"use client";

import { useEffect, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { FACTIONS } from "@/lib/hardpoint/battle/factions";
import { rankName } from "@/lib/hardpoint/ranked/ranks";
import type { ScrapGain } from "@/lib/hardpoint/ranked/finish";
import { factionStyle } from "../faction/factionStyle";
import { DISPLAY } from "../styles";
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
      className={`flex w-full max-w-xs items-center gap-3 rounded-2xl border-2 bg-[#0b0f14]/80 px-3 py-2 shadow-[0_10px_24px_rgba(0,0,0,.45)] ${tone.border}`}
    >
      <span className="flex flex-col items-start gap-0.5">
        <span
          className={`${DISPLAY} hp-pop text-xl leading-none font-black text-[#ffc145] [animation-delay:400ms]`}
        >
          +{scrap.base} Scrap
        </span>
        {scrap.bonus > 0 && promotedTo !== null && (
          <span
            data-testid="hp-scrap-bonus"
            className={`${DISPLAY} hp-pop text-sm leading-none font-bold text-[#86efac] [animation-delay:550ms]`}
          >
            +{scrap.bonus} for {rankName(promotedTo)}
          </span>
        )}
      </span>
      <span
        key={isDone ? "done" : "counting"}
        className={`ml-auto flex items-center gap-1.5 ${isDone && !isReduced ? "hp-scrap-land" : ""}`}
      >
        <ScrapIcon className="size-7" />
        <span className="flex flex-col items-end leading-none">
          <span
            data-testid="hp-scrap-total"
            className={`${DISPLAY} text-3xl font-black text-[#f2cf7a] tabular-nums`}
          >
            {shown}
          </span>
          <span className={`text-[11px] font-semibold ${tone.text}`}>
            {FACTIONS[scrap.faction].short}
          </span>
        </span>
      </span>
    </div>
  );
}
