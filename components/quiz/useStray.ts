"use client";

import { useCallback, useLayoutEffect, useRef } from "react";

/** Two taps of a double tap are closer than this. */
export const DOUBLE_TAP_MS = 350;
const SETTLE_MS = 500;

/**
 * Whether a tap was meant for what was on the screen before: this has only just
 * appeared, or `what` has only just changed, and it is under the same finger.
 */
export function useStray(what?: string): (within?: number) => boolean {
  const since = useRef(0);
  useLayoutEffect(() => {
    since.current = Date.now();
  }, [what]);
  return useCallback((within = SETTLE_MS) => {
    const ago = Date.now() - since.current;
    // Below 0 the clock was set back, and that must not lock anything.
    return ago >= 0 && ago < within;
  }, []);
}
