"use client";

import { type RefObject, useEffect } from "react";

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps Tab and Shift+Tab inside `panel` while it is open, and on close
 * gives focus to whatever `returnTo` finds (the button that opened it;
 * looked up then, as the screen behind may have been drawn again).
 */
export function useFocusTrap(
  panel: RefObject<HTMLElement | null>,
  returnTo: () => HTMLElement | null
) {
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !panel.current) return;
      const nodes = panel.current.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (!panel.current.contains(active)) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && active === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("keydown", handleKey);
      returnTo()?.focus();
    };
    // Once per opening: `returnTo` is read when it closes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
