"use client";

import { useSyncExternalStore } from "react";

/**
 * How much room Hardpoint has. phone: the tuned phone column (and anything
 * small); tall: a tablet held upright (an iPad in portrait); wide: a tablet
 * or a desktop window on its side, where the hand sits beside the board;
 * side (0.34.0): a phone on its side, the same split with phone-sized parts.
 */
export type HardpointLayout = "phone" | "tall" | "wide" | "side";

/**
 * `tall` and `wide` are the same media queries as the `hp-tall` and `hp-wide` Tailwind variants
 * in app/globals.css: change them together.
 */
const QUERIES: Record<Exclude<HardpointLayout, "phone">, string> = {
  tall: "(orientation: portrait) and (min-width: 720px) and (min-height: 960px)",
  wide: "(orientation: landscape) and (min-width: 1024px) and (min-height: 700px)",
  side: "(orientation: landscape) and (max-height: 699px)",
};

function hasMatchMedia(): boolean {
  return (
    typeof window !== "undefined" && typeof window.matchMedia === "function"
  );
}

function subscribe(notify: () => void): () => void {
  if (!hasMatchMedia()) return () => {};
  const lists = Object.values(QUERIES).map((q) => window.matchMedia(q));
  for (const media of lists) {
    // Safari before 14 only has the deprecated addListener.
    if (media.addEventListener) media.addEventListener("change", notify);
    else media.addListener(notify);
  }
  return () => {
    for (const media of lists) {
      if (media.removeEventListener) {
        media.removeEventListener("change", notify);
      } else {
        media.removeListener(notify);
      }
    }
  };
}

function snapshot(): HardpointLayout {
  if (!hasMatchMedia()) return "phone";
  if (window.matchMedia(QUERIES.wide).matches) return "wide";
  if (window.matchMedia(QUERIES.tall).matches) return "tall";
  if (window.matchMedia(QUERIES.side).matches) return "side";
  return "phone";
}

/** Hardpoint's layout for this screen, live as the iPad turns. */
export default function useHardpointLayout(): HardpointLayout {
  return useSyncExternalStore(subscribe, snapshot, () => "phone");
}
