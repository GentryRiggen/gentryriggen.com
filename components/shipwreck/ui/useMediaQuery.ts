"use client";

import { useCallback, useSyncExternalStore } from "react";

/** From Tailwind's `sm` up: a tablet, or a phone held sideways. */
export const WIDE = "(min-width: 40rem)";
/** A phone held sideways (the `short` variant in globals.css). */
export const SHORT = "(max-height: 32rem)";

/** Whether the screen matches `query` now (false on the server). */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
}
