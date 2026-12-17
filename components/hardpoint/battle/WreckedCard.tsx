"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { UnitId } from "@/lib/hardpoint/battle/types";
import MechCard from "./MechCard";
import { type WreckId, wreckPieces } from "./impact/wrecks";

interface WreckedCardProps {
  unit: UnitId;
  isEnemy: boolean;
  how: WreckId;
  /** Which way the shot was going, in radians. */
  angle: number;
}

const LIGHT = {
  ball: "bg-[radial-gradient(circle,#fff_30%,var(--hp-neon,#fff)_75%)]",
  press:
    "border-b-4 border-white bg-linear-to-t from-white/80 via-[var(--hp-neon,#fff)]/40 to-transparent",
} as const;

/**
 * A wrecked card coming apart, in one of nine ways (0.56.0, impact/
 * wrecks.ts). With less motion asked for, it only fades.
 */
export default function WreckedCard({
  unit,
  isEnemy,
  how,
  angle,
}: WreckedCardProps) {
  const isReduced = usePrefersReducedMotion();
  const root = useRef<HTMLSpanElement>(null);
  const pieces = useMemo(() => wreckPieces(how, angle), [angle, how]);

  useLayoutEffect(() => {
    if (isReduced) return;
    const parts = [...(root.current?.children ?? [])];
    const running = parts.map((part, i) => {
      const { frames, ms, delay = 0, easing = "linear" } = pieces[i];
      // jsdom (and a very old browser) has no element.animate.
      if (typeof part.animate !== "function") return null;
      return part.animate(frames, {
        duration: ms,
        delay,
        easing,
        fill: "both",
      });
    });
    return () => running.forEach((k) => k?.cancel());
  }, [isReduced, pieces]);

  return (
    <span
      ref={root}
      data-testid="hp-wrecked"
      data-how={how}
      className="pointer-events-none absolute inset-0 z-10"
    >
      {(isReduced ? pieces.slice(0, 1) : pieces).map((piece, i) =>
        piece.light ? (
          <span
            key={i}
            className={`absolute inset-0 block opacity-0 ${LIGHT[piece.light]}`}
          />
        ) : (
          <span
            key={i}
            className={`absolute inset-0 block will-change-transform ${isReduced ? "hp-wreck-fade" : ""}`}
          >
            <MechCard unit={unit} hull={0} isEnemy={isEnemy} />
          </span>
        )
      )}
    </span>
  );
}
