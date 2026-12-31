"use client";

import { useRef, type PointerEvent } from "react";

/** Sideways this far, and it is a swipe: told at once, not on letting go. */
const FAR = 44;

/** 1: on to the next (the finger went left). -1: back. */
export type Way = 1 | -1;

export function useSwipe(onSwipe: (way: Way) => void) {
  const from = useRef<{ id: number; x: number; y: number } | null>(null);
  const drop = (e: PointerEvent) => {
    if (from.current?.id === e.pointerId) from.current = null;
  };
  return {
    onPointerDown: (e: PointerEvent) => {
      if (e.isPrimary)
        from.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    },
    onPointerMove: (e: PointerEvent) => {
      const at = from.current;
      if (!at || at.id !== e.pointerId) return;
      const [dx, dy] = [e.clientX - at.x, e.clientY - at.y];
      if (Math.abs(dx) < FAR || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      from.current = null;
      onSwipe(dx < 0 ? 1 : -1);
    },
    onPointerUp: drop,
    onPointerCancel: drop,
  };
}
