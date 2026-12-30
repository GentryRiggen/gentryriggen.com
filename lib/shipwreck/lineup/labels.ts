/**
 * Where the line-up's names go on screen: over anything big enough to
 * carry one, kept on screen while any of it is, never on top of another
 * name (the picked thing wins, then the bigger thing; a crowded name
 * lifts a row or two before it gives way). The longest ship on screen is
 * always named, however small: a phone showing the whole row (every
 * ship, 3.5 km) still says which one is the biggest. A ship whose name has
 * a second line (the Icon, the Legend and the Wonder: "of the Seas" under
 * the short name) is named on screen however small too, and goes before
 * anything not picked: her painted name is far too small to read in the
 * row, so her label must sit by her, not lifted over another name (1.41).
 */

import type { Placed } from "./layout";
import { toScreen, type Size, type View } from "./view";

export interface Label {
  id: string;
  text: string;
  /** A second, smaller line under `text` ("of the Seas" under "Icon"). */
  sub?: string;
  /** The label's bottom middle, CSS px. */
  x: number;
  y: number;
  on: boolean;
}

/**
 * Roughly how wide a name is, px: its longer line (bold 14 px text; the
 * second line's 12 px) and its padding.
 */
export function labelWidth(text: string, sub?: string): number {
  return Math.max(text.length * 7.5, sub ? sub.length * SUB_CHAR_W : 0) + 16;
}
/** Roughly how tall a name is, px: a row, and a second line's more. */
export function labelHeight(sub?: string): number {
  return sub ? LABEL_H + SUB_H : LABEL_H;
}
const LABEL_H = 22;
/** The second line: 12 px text on a 16 px line (11 px on 12 px on a
 *  phone held upright, where the first line is smaller too). */
const SUB_H = 18;
const SUB_CHAR_W = 6.2;
/** Added to a two-line name's rank: before anything not picked. */
const SUB_FIRST = 1e9;
/** The ships children look for by name: on a wide screen (an upright iPad
 *  too) each is named however long the row grows, before any but the picked
 *  and the two-line names (1.90: the Tokio Express's row had crowded the
 *  Titanic's name out). The first is the surest of a place. */
const FAMOUS: readonly string[] = ["titanic", "lexington"];
const FAMOUS_FIRST = 1e8;
const GAP = 4;
/** Kept clear of the screen's sides, px: `labelWidth` is an estimate, and
 *  a name of wide letters (the Endurance's, at the row's end, 1.44) draws
 *  a few px wider than it. */
const EDGE = 6;
/** Smaller than this on screen, a thing carries no name (unless picked,
 *  or big enough beside the row, below) on a screen narrower than
 *  `ROOM_W`: a phone's whole row names only its biggest few. The shortest
 *  ship in the row is named however small (the 44 m Endurance standing is
 *  about 25 px tall, 1.44), last, so only where there is room. Never
 *  lowered for a new ship: a longer row names fewer ships on a phone, as
 *  it should. */
const MIN_W = 27;
const MIN_H = 45;
/** A screen at least this wide (an iPad either way up, since the row of
 *  29 ships put the Titanic under the pixel floor there, 1.88) has room
 *  for the row's names: there a thing is named when it is big beside the
 *  biggest thing on screen (`ROW_SHARE`), not by its pixels. */
const ROOM_W = 700;
/** On a wide screen, a thing at least this share of the biggest thing on
 *  screen (its longer side against the other's) is big enough for a name:
 *  the 90 m American Heritage beside the Empire State Building, lying or
 *  standing, but not the school bus or the whale. A share of the row's own
 *  sizes, so a ship added to the row (which shrinks every ship on screen
 *  together) never takes another's name away (1.48: the pixel floors fell
 *  with every longer row, 1.39 to 1.48). */
const ROW_SHARE = 1 / 6;
/** Added to the rank of a name there by `ROW_SHARE` alone: after every
 *  name the pixel floor allows, and after the shortest ship's (the
 *  Endurance keeps hers on a wide screen, 1.44). */
const BY_SHARE_LAST = -1e9;
/** Rows a crowded name may lift before it gives way (six: the short
 *  ships at the row's end, 1.39, in the longer rows of 1.40 and of the
 *  Carnival Triumph, 1.43, where the Storstad's name climbs over the
 *  Carpathia's; eight from the Lexington, 1.61, whose row crowds the
 *  Storstad's name standing up on a wide screen; ten from the Queen Anne's
 *  Revenge, 1.88, the third little ship at its end; twelve from the Ice
 *  Cream Ship, 1.104, the fifth). */
const MAX_LIFTS = 12;

/** The oldest ship in the whole row (the Vasa, 1628, 1.55: three
 *  centuries older than the rest, so she is named wherever she is on
 *  screen, as the shortest ship is), or null if none has a year. */
function oldestShip(placed: readonly Placed[]): string | null {
  let id: string | null = null;
  let best = Infinity;
  for (const p of placed)
    if (
      p.item.kind === "ship" &&
      p.item.year !== undefined &&
      p.item.year < best
    ) {
      best = p.item.year;
      id = p.item.id;
    }
  return id;
}

/** How many of the shortest ships are always named: the Endurance, and
 *  since the $1 Yacht (17 m) and the Queen Anne's Revenge (27 m) took her
 *  place at the row's end, all three; the Endurance still, with the Arabia
 *  (52 m) in line before her, 1.102; the Ice Cream Ship (40 m), 1.104. */
const SHORTEST_NAMED = 5;

/** The shortest ships in the whole row, on screen or not (a ship's length
 *  is the longer side of her boxes, lying or standing). */
function shortestShips(placed: readonly Placed[]): string[] {
  const ships: { id: string; length: number }[] = [];
  for (const p of placed) {
    if (p.item.kind !== "ship") continue;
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
    ships.push({ id: p.item.id, length: Math.max(x1 - x0, y1 - y0) });
  }
  return ships
    .sort((a, b) => a.length - b.length)
    .slice(0, SHORTEST_NAMED)
    .map((s) => s.id);
}

/** A thing's box on screen: its top left (`a`) and bottom right (`z`). */
function screenBox(p: Placed, view: View, size: Size) {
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
  return {
    a: toScreen(view, size, x0, y1),
    z: toScreen(view, size, x1, y0),
  };
}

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
  const shortest = shortestShips(placed);
  const oldest = oldestShip(placed);
  // The biggest thing on screen (its longer side, px): what `ROW_SHARE`
  // measures against on a wide screen.
  const wide = size.w >= ROOM_W;
  let biggest = 0;
  if (wide)
    for (const p of placed) {
      const { a, z } = screenBox(p, view, size);
      if (z.x < 0 || a.x > size.w) continue;
      biggest = Math.max(biggest, z.x - a.x, z.y - a.y);
    }
  for (const p of placed) {
    const { a, z } = screenBox(p, view, size);
    const w = z.x - a.x;
    const h = z.y - a.y;
    const on = p.item.id === selected;
    const sub = p.item.subName;
    const tiny = w < MIN_W && h < MIN_H;
    // Big enough only beside the row (a wide screen's share): named after
    // everything else, the shortest ship too, so only where there is room.
    const byShare = tiny && wide && Math.max(w, h) >= ROW_SHARE * biggest;
    const small = tiny && !byShare;
    const fame = wide ? FAMOUS.indexOf(p.item.id) : -1;
    const named =
      on ||
      fame >= 0 ||
      p.item.id === longest ||
      shortest.includes(p.item.id) ||
      p.item.id === oldest;
    if (!named && !sub && small) continue;
    if (z.x < 0 || a.x > size.w) continue;
    const text = p.item.shortName;
    const half = labelWidth(text, sub) / 2;
    const x = Math.min(
      size.w - half - EDGE,
      Math.max(half + EDGE, (a.x + z.x) / 2)
    );
    candidates.push({
      id: p.item.id,
      text,
      ...(sub ? { sub } : {}),
      x,
      y: a.y - 4,
      on,
      // Sub-pixel noise must not reorder ties (the Icon and the Legend,
      // sisters of one length): they keep the row's order.
      rank: on
        ? Infinity
        : (sub ? SUB_FIRST : 0) +
          (fame >= 0 ? FAMOUS_FIRST / (fame + 1) : 0) +
          (byShare && !named ? BY_SHARE_LAST : 0) +
          Math.round(Math.max(w, h) * 1000) / 1000,
    });
  }
  candidates.sort((p, q) => q.rank - p.rank);
  const kept: Label[] = [];
  for (const c of candidates) {
    const half = labelWidth(c.text, c.sub) / 2;
    const tall = labelHeight(c.sub);
    // Each name is a box from its bottom (y) up its height.
    const clashAt = (y: number): boolean =>
      kept.some((k) => {
        const kHalf = labelWidth(k.text, k.sub) / 2;
        const kTall = labelHeight(k.sub);
        return (
          Math.abs(c.x - k.x) < half + kHalf + GAP &&
          y - tall < k.y + GAP &&
          k.y - kTall < y + GAP
        );
      });
    // A name crowded by a bigger neighbour's lifts a row (or two) before
    // it gives way, so ships of one height side by side are all named.
    for (let lift = 0; lift <= MAX_LIFTS; lift += 1) {
      const y = c.y - lift * (LABEL_H + GAP);
      if (y < tall) break;
      if (!clashAt(y)) {
        kept.push({
          id: c.id,
          text: c.text,
          ...(c.sub ? { sub: c.sub } : {}),
          x: c.x,
          y,
          on: c.on,
        });
        break;
      }
    }
  }
  return kept;
}
