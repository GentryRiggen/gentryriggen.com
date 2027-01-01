"use client";

import { useSyncExternalStore } from "react";

/** The short side of the biggest phone. As `fg-phone` in globals.css. */
const QUERY = "(max-width: 450px), (max-height: 450px)";

function subscribe(tell: () => void): () => void {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", tell);
  return () => query.removeEventListener("change", tell);
}

/** Two thumbs and little room: other controls, not smaller ones. */
export const useIsPhone = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false
  );
