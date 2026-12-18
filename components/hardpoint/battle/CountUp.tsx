"use client";

import { useEffect, useRef, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";

interface CountUpProps {
  to: number;
  /** How long it takes, from 0. */
  ms?: number;
  /** Waits this long first. */
  delayMs?: number;
}

/**
 * A number counted up from 0 (0.66.0, the Reset: the debrief). The real
 * number is what a screen reader hears, from the start.
 */
export default function CountUp({ to, ms = 700, delayMs = 0 }: CountUpProps) {
  const isReduced = usePrefersReducedMotion();
  const [shown, setShown] = useState(0);
  const raf = useRef(0);
  useEffect(() => {
    if (isReduced) return;
    let start = 0;
    const tick = (now: number) => {
      if (!start) start = now + delayMs;
      const n = Math.min(1, Math.max(0, (now - start) / ms));
      setShown(Math.round(to * (1 - (1 - n) ** 3)));
      if (n < 1) raf.current = window.requestAnimationFrame(tick);
    };
    raf.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf.current);
  }, [to, ms, delayMs, isReduced]);
  return (
    <span aria-label={String(to)} className="tabular-nums">
      <span aria-hidden="true">{isReduced ? to : shown}</span>
    </span>
  );
}
