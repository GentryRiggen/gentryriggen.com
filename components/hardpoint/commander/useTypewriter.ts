"use client";

import { useCallback, useEffect, useState } from "react";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { paced } from "@/lib/hardpoint/voice/pace";

/** About 35 letters a second: quick, but you see it type. */
export const TYPE_MS = paced(28);

/**
 * `text` revealed a letter at a time, once `isRunning`. Reduced motion shows
 * it whole; `finish` jumps to the end (a tap). Remount (a `key`) to type
 * something new.
 */
export function useTypewriter(
  text: string,
  msPerChar = TYPE_MS,
  isRunning = true
) {
  const isReduced = usePrefersReducedMotion();
  const [count, setCount] = useState(0);
  const isDone = isReduced || count >= text.length;

  useEffect(() => {
    if (isDone || !isRunning) return;
    const timer = window.setTimeout(() => setCount((c) => c + 1), msPerChar);
    return () => window.clearTimeout(timer);
  }, [count, isDone, isRunning, msPerChar]);

  const finish = useCallback(() => setCount(text.length), [text]);

  return {
    shown: isDone ? text : text.slice(0, count),
    isDone,
    finish,
  };
}
