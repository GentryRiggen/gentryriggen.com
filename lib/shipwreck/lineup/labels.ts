/**
 * Where the line-up's names go on screen: over anything big enough to
 * carry one, kept on screen while any of it is, never on top of another
 * name (the picked thing wins, then the bigger thing; a crowded name
 * lifts a row or two before it gives way). The longest ship on screen is
 * always named, however small: a phone showing the whole row (every
 * ship, 3.5 km) still says which one is the biggest.
 */

import type { Placed } from "./layout";
import { toScreen, type Size, type View } from "./view";

export interface Label {
  id: string;
  text: string;
  /** The label's bottom middle, CSS px. */
  x: number;
  y: number;
  on: boolean;
}

/** Roughly how wide a name is, px (bold 14 px text and its padding). */
export function labelWidth(text: string): number {
  return text.length * 7.5 + 16;
}
const LABEL_H = 22;
const GAP = 4;
/** Smaller than this on screen, a thing carries no name (unless picked):
 *  low enough that, on a wide screen, the 90 m American Heritage standing
 *  and the Carpathia and the Atlantic Asphalt lying down are named
 *  (1.39), with room for a longer row (the Legend of the Seas, 1.40). */
const MIN_W = 32;
const MIN_H = 48;
/** Rows a crowded name may lift before it gives way (five: the short
 *  ships at the row's end, 1.39, in the longer row of 1.40). */
const MAX_LIFTS = 5;

export function placeLabels(
  placed: readonly Placed[],
  view: View,
  size: Size,
  selected: string | null
): Label[] {
  const candidates: (Label & { rank: number })[] = [];
  // The longest ship any of which is on screen.
  let longest: string | null = null;
  let longestW = -Infinity;
  for (const p of placed) {
    if (p.item.kind !== "ship") continue;
    let x0 = Infinity;
    let x1 = -Infinity;
    for (const b of p.boxes) {
      x0 = Math.min(x0, b.x0);
      x1 = Math.max(x1, b.x1);
    }
    const a = toScreen(view, size, x0, 0).x;
    const z = toScreen(view, size, x1, 0).x;
    if (z < 0 || a > size.w) continue;
    // A tie (sisters of one length: the Icon and the Legend) keeps the
    // first in the row; screen rounding must not pick the second (1.40).
    if (z - a > longestW + 1e-6) {
      longestW = z - a;
      longest = p.item.id;
    }
  }
  for (const p of placed) {
    let x0 = Infinity;
    let x1 = -Infinity;
    let y0 = Infinity;
    let y1 = -Infinity;
    for (const b of p.boxes) {
      x0 = Math.min(x0, b.x0);
      x1 = Math.max(x1, b.x1);
      y0 = Math.min(y0, b.y0);
      y1 = Math.max(y1, b.y1);
    }
    const a = toScreen(view, size, x0, y1);
    const z = toScreen(view, size, x1, y0);
    const w = z.x - a.x;
    const h = z.y - a.y;
    const on = p.item.id === selected;
    if (!on && p.item.id !== longest && w < MIN_W && h < MIN_H) continue;
    if (z.x < 0 || a.x > size.w) continue;
    const text = p.item.shortName;
    const half = labelWidth(text) / 2;
    const x = Math.min(size.w - half, Math.max(half, (a.x + z.x) / 2));
    candidates.push({
      id: p.item.id,
      text,
      x,
      y: a.y - 4,
      on,
      rank: on ? Infinity : Math.max(w, h),
    });
  }
  candidates.sort((p, q) => q.rank - p.rank);
  const kept: Label[] = [];
  for (const c of candidates) {
    const half = labelWidth(c.text) / 2;
    const clashAt = (y: number): boolean =>
      kept.some((k) => {
        const kh = labelWidth(k.text) / 2;
        return (
          Math.abs(c.x - k.x) < half + kh + GAP &&
          Math.abs(y - k.y) < LABEL_H + GAP
        );
      });
    // A name crowded by a bigger neighbour's lifts a row (or two) before
    // it gives way, so ships of one height side by side are all named.
    for (let lift = 0; lift <= MAX_LIFTS; lift += 1) {
      const y = c.y - lift * (LABEL_H + GAP);
      if (y < LABEL_H) break;
      if (!clashAt(y)) {
        kept.push({ id: c.id, text: c.text, x: c.x, y, on: c.on });
        break;
      }
    }
  }
  return kept;
}
