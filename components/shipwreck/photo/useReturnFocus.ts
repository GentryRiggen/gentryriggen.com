"use client";

import { useEffect } from "react";

/**
 * Hands focus back when a pop-up closes: to what had it when the
 * pop-up opened (the camera or My photos button, from the keyboard), else
 * to the first visible `fallback` (a tap on an iPad focuses nothing).
 */
export function useReturnFocus(fallback: string): void {
  useEffect(() => {
    const had = document.activeElement;
    const opener =
      had instanceof HTMLElement && had !== document.body ? had : null;
    return () => {
      // After the pop-up has gone (and React has put the rest back).
      setTimeout(() => {
        const all = Array.from(
          document.querySelectorAll<HTMLElement>(fallback)
        );
        const target =
          opener && opener.isConnected
            ? opener
            : (all.find((el) => el.getClientRects().length > 0) ?? all[0]);
        target?.focus({ preventScroll: true });
      }, 0);
    };
    // Once, from mount to unmount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
