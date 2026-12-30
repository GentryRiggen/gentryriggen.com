"use client";

import { useEffect } from "react";

/**
 * Calls `onBack` when the page is looked at again: another app was open, or
 * the phone was asleep. A home-screen app on iOS may come back out of its
 * cache with a `pageshow` and nothing else.
 */
export function useBack(onBack: () => void): void {
  useEffect(() => {
    const seen = () => {
      if (document.visibilityState === "visible") onBack();
    };
    // Not the first one, when it has only just been opened.
    const shown = (event: PageTransitionEvent) => {
      if (event.persisted) onBack();
    };
    document.addEventListener("visibilitychange", seen);
    window.addEventListener("pageshow", shown);
    return () => {
      document.removeEventListener("visibilitychange", seen);
      window.removeEventListener("pageshow", shown);
    };
  }, [onBack]);
}
