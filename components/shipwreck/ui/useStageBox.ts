/* eslint-disable react-hooks/immutability -- the box of the stage (a DOM node) is what this hook is for */
import { useLayoutEffect, type RefObject } from "react";

const SIDES = ["left", "top", "width", "height"] as const;

/**
 * Keeps the 3D stage (full screen everywhere else) exactly over `area`
 * while the start screen is up, and gives it the whole screen back on the
 * way out. The stage stays mounted in its own place in the page, so the
 * canvas (and its WebGL context) is never made again: only its box changes,
 * which no class can say, as it follows the words, the safe areas and the
 * window.
 */
export function useStageBox(
  area: RefObject<HTMLElement | null>,
  stage: RefObject<HTMLElement | null> | undefined
): void {
  useLayoutEffect(() => {
    const from = area.current;
    const box = stage?.current;
    if (!from || !box) return;
    const fit = () => {
      const frame = box.offsetParent?.getBoundingClientRect();
      const r = from.getBoundingClientRect();
      box.style.left = `${r.left - (frame?.left ?? 0)}px`;
      box.style.top = `${r.top - (frame?.top ?? 0)}px`;
      box.style.width = `${r.width}px`;
      box.style.height = `${r.height}px`;
    };
    fit();
    window.addEventListener("resize", fit);
    const watch =
      typeof ResizeObserver === "function" ? new ResizeObserver(fit) : null;
    watch?.observe(from);
    return () => {
      window.removeEventListener("resize", fit);
      watch?.disconnect();
      for (const side of SIDES) box.style.removeProperty(side);
    };
  }, [area, stage]);
}
