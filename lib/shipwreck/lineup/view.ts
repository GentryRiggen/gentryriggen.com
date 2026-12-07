/**
 * The line-up's camera as plain numbers: orthographic, looking at the row
 * from a little above (`ELEVATION_RAD`), so a metre along the row is the
 * same number of pixels everywhere on the screen. Heights show at cos(10°)
 * of their size (1.5% short), the same for everything, so they still
 * compare exactly with each other.
 *
 * `cy` is in projected metres (a world height times cos e), so the screen
 * is a flat map of (x, y·cos e).
 */

import type { Box } from "./layout";

export const ELEVATION_RAD = (10 * Math.PI) / 180;
const C = Math.cos(ELEVATION_RAD);

/** Closest zoom: half the screen's width, m (a school bus fills a phone). */
export const MIN_HALF_W = 20;

export interface View {
  /** World x at the screen's centre, m. */
  cx: number;
  /** Projected height at the screen's centre (world y · cos e), m. */
  cy: number;
  /** Half the screen's width, in world metres. */
  halfW: number;
}

export interface Size {
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

/** Metres per CSS pixel. */
export function metresPerPx(v: View, size: Size): number {
  return (2 * v.halfW) / Math.max(1, size.w);
}

/** A screen point (CSS px from the top left) to the row's (x, y) at the
 *  middle of the row's depth. */
export function toWorld(v: View, size: Size, px: number, py: number): Point {
  const m = metresPerPx(v, size);
  return {
    x: v.cx + (px - size.w / 2) * m,
    y: (v.cy - (py - size.h / 2) * m) / C,
  };
}

export function toScreen(v: View, size: Size, x: number, y: number): Point {
  const m = metresPerPx(v, size);
  return {
    x: size.w / 2 + (x - v.cx) / m,
    y: size.h / 2 - (y * C - v.cy) / m,
  };
}

/**
 * Room kept clear of the row at the top and bottom of the screen (the
 * bars over it), as fractions of the screen's height.
 */
export interface Pads {
  top: number;
  bottom: number;
}
const NO_PADS: Pads = { top: 0, bottom: 0 };

function usable(pads: Pads): number {
  return Math.max(0.2, 1 - pads.top - pads.bottom);
}

/** The view that shows all of `b` at this aspect (width / height), clear
 *  of the pads, its ground at the bottom pad. */
export function fitView(b: Box, aspect: number, pads: Pads = NO_PADS): View {
  const a = Math.max(0.05, aspect);
  const halfW = Math.max(
    (b.x1 - b.x0) / 2,
    ((b.y1 - b.y0) * C * a) / (2 * usable(pads))
  );
  const halfH = halfW / a;
  return {
    cx: (b.x0 + b.x1) / 2,
    cy: b.y0 * C + halfH * (1 - 2 * pads.bottom),
    halfW,
  };
}

/** Zoom between `MIN_HALF_W` and the whole row, and never past its ends
 *  (the row may slide under the pads, no further). */
export function clampView(
  v: View,
  b: Box,
  aspect: number,
  pads: Pads = NO_PADS
): View {
  const a = Math.max(0.05, aspect);
  const maxHalfW = fitView(b, a, pads).halfW;
  const halfW = Math.min(maxHalfW, Math.max(MIN_HALF_W, v.halfW));
  const halfH = halfW / a;
  const cx =
    2 * halfW >= b.x1 - b.x0
      ? (b.x0 + b.x1) / 2
      : Math.min(b.x1 - halfW, Math.max(b.x0 + halfW, v.cx));
  // The lowest and highest centre that keep the row's bottom above the
  // bottom pad and its top below the top pad. Taller than the row (an
  // upright screen): the ground at the bottom pad, sky above.
  const lo = b.y0 * C + halfH * (1 - 2 * pads.bottom);
  const hi = b.y1 * C - halfH * (1 - 2 * pads.top);
  const cy = hi <= lo ? lo : Math.min(hi, Math.max(lo, v.cy));
  return { halfW, cx, cy };
}

/**
 * The first view of a row. A wide screen (and the standing row, which is
 * short) sees all of it. An upright screen would see the lying row as a
 * thin strip at the bottom, so it starts closer, the row's whole height
 * one and a half times over, from `startX` (the skyscraper), and the child
 * drags along it ("See them all" still shows everything). It widens to
 * reach `endX` (the first ship's bow), so a phone never opens on half a
 * ship (the Icon of the Seas is 365 m).
 */
export function startView(
  b: Box,
  startX: number,
  standing: boolean,
  aspect: number,
  pads: Pads = NO_PADS,
  endX = startX
): View {
  const fit = fitView(b, aspect, pads);
  if (standing || aspect >= 1) return fit;
  const a = Math.max(0.05, aspect);
  const tall = ((b.y1 - b.y0) * C * a) / (2 * usable(pads));
  const halfW = Math.min(fit.halfW, Math.max(tall * 1.5, (endX - startX) / 2));
  return clampView({ cx: startX + halfW, cy: fit.cy, halfW }, b, aspect, pads);
}

/** The row follows a finger that moved (dx, dy) CSS px. */
export function panBy(v: View, size: Size, dx: number, dy: number): View {
  const m = metresPerPx(v, size);
  return { ...v, cx: v.cx - dx * m, cy: v.cy + dy * m };
}

/** Zoom in by `factor` (2: twice as close) keeping (px, py) still. */
export function zoomAt(
  v: View,
  size: Size,
  px: number,
  py: number,
  factor: number
): View {
  const f = Number.isFinite(factor) && factor > 0 ? factor : 1;
  const m0 = metresPerPx(v, size);
  const wx = v.cx + (px - size.w / 2) * m0;
  const wy = v.cy - (py - size.h / 2) * m0;
  const halfW = v.halfW / f;
  const m1 = (2 * halfW) / Math.max(1, size.w);
  return {
    halfW,
    cx: wx - (px - size.w / 2) * m1,
    cy: wy + (py - size.h / 2) * m1,
  };
}

/** Two fingers moved from (a0, b0) to (a1, b1): zoom by their spread about
 *  their middle and follow the middle. */
export function pinch(
  v: View,
  size: Size,
  a0: Point,
  b0: Point,
  a1: Point,
  b1: Point
): View {
  const d0 = Math.hypot(b0.x - a0.x, b0.y - a0.y);
  const d1 = Math.hypot(b1.x - a1.x, b1.y - a1.y);
  // Fingers too close to measure a spread: only follow the middle.
  const factor = d0 < 8 || d1 < 8 ? 1 : d1 / d0;
  const m0 = { x: (a0.x + b0.x) / 2, y: (a0.y + b0.y) / 2 };
  const m1 = { x: (a1.x + b1.x) / 2, y: (a1.y + b1.y) / 2 };
  return panBy(
    zoomAt(v, size, m0.x, m0.y, factor),
    size,
    m1.x - m0.x,
    m1.y - m0.y
  );
}

const BAR_METRES = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000];

/** The scale bar: the longest round length no wider than `maxPx`. */
export function scaleBar(
  mpp: number,
  maxPx: number
): { metres: number; px: number; label: string } {
  let metres = BAR_METRES[0];
  for (const m of BAR_METRES) if (m / mpp <= maxPx) metres = m;
  return {
    metres,
    px: metres / mpp,
    label: metres >= 1000 ? `${metres / 1000} km` : `${metres} m`,
  };
}
