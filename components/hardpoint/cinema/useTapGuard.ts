import { useEffect, useState } from "react";

/** Longer than between two quick taps. */
const GUARD_MS = 450;

/**
 * False for a moment after `isUp` (0.62.0): someone tapping a scene faster
 * must not press the button that comes up under their finger.
 */
export function useTapGuard(isUp = true): boolean {
  const [isReady, setIsReady] = useState(false);
  useEffect(() => {
    if (!isUp) return;
    const timer = window.setTimeout(() => setIsReady(true), GUARD_MS);
    return () => window.clearTimeout(timer);
  }, [isUp]);
  return isReady;
}
