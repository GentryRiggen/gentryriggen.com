"use client";

import { useEffect, type RefObject } from "react";

/** This near a strip, a swipe on the valley makes it step back, in pixels. */
const NEAR = 110;

/**
 * While a finger works on the valley, whatever lies near it fades
 * (`data-fades` in the kit) and nothing drawn over the valley can be touched,
 * so a swipe that began on the ground is never swallowed.
 */
export function useSwipeNear(
  canvas: RefObject<HTMLCanvasElement | null>,
  root: RefObject<HTMLElement | null>
): void {
  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    let boxes: { part: HTMLElement; box: DOMRect }[] = [];
    let finger: number | null = null;

    const look = (x: number, y: number) => {
      for (const { part, box } of boxes) {
        const dx = Math.max(box.left - x, 0, x - box.right);
        const dy = Math.max(box.top - y, 0, y - box.bottom);
        part.dataset.near = String(Math.hypot(dx, dy) < NEAR);
      }
    };
    const down = (e: PointerEvent) => {
      if (finger !== null || !root.current) return;
      finger = e.pointerId;
      root.current.dataset.swiping = "true";
      boxes = Array.from(
        root.current.querySelectorAll<HTMLElement>("[data-fades]")
      ).map((part) => ({ part, box: part.getBoundingClientRect() }));
      look(e.clientX, e.clientY);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId === finger) look(e.clientX, e.clientY);
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== finger) return;
      finger = null;
      if (root.current) delete root.current.dataset.swiping;
      for (const { part } of boxes) part.dataset.near = "false";
    };
    node.addEventListener("pointerdown", down);
    node.addEventListener("pointermove", move);
    node.addEventListener("pointerup", up);
    node.addEventListener("pointercancel", up);
    return () => {
      node.removeEventListener("pointerdown", down);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", up);
      node.removeEventListener("pointercancel", up);
    };
  }, [canvas, root]);
}
