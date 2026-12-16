/**
 * Where everything stands in the line-up, in metres. A side view: `x`
 * along the row (bow to the right), `y` up from the sea's surface (the
 * land is at the same level). The shore is at x = 0: the land and its
 * landmarks to the left, the sea, the whale and the ships to the right.
 */

import { SHIP_IDS, getShip } from "@/lib/shipwreck/ships";
import {
  fullNameOf,
  shortNameOf,
  subNameOf,
} from "@/lib/shipwreck/ships/names";
import type { ShipId, ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  ESB_TIERS,
  LANDMARKS,
  type Landmark,
  type LandmarkId,
} from "./landmarks";

export type LineupMode = "lie" | "stand";

export interface LineupItem {
  /** A ship's id or a landmark's. */
  id: string;
  kind: "ship" | "landmark";
  shipId?: ShipId;
  landmarkId?: LandmarkId;
  name: string;
  shortName: string;
  /** A second, smaller line under `shortName` that finishes her name
   *  ("of the Seas" under "Icon"): only the ships that have one. */
  subName?: string;
  /** Along the row lying (a ship's length overall), m. */
  lengthM: number;
  /** Its height (a ship: keel to her highest funnel or house), m. */
  heightM: number;
  /** A ship's year (the oldest in the row is always named: the Vasa). */
  year?: number;
}

export interface Box {
  x0: number;
  x1: number;
  y0: number;
  y1: number;
}

export interface Placed {
  item: LineupItem;
  /**
   * The pivot: a ship's stern at her keel (her model's frame turns about
   * it); a landmark's middle at the ground.
   */
  x: number;
  y: number;
  /** Radians, counter-clockwise: 0 lying, π/2 stood on her stern. */
  angle: number;
  /** What a tap finds it by (the skyscraper's steps; one for the rest). */
  boxes: Box[];
}

/** Sea between two ships lying in the row, m. */
export const LIE_GAP_M = 30;
/** Between two ships standing, m (room for their masts). */
export const STAND_GAP_M = 25;
/** The first ship's stern, lying; the first standing ship's deck side. */
const FIRST_SHIP_X = 60;
const FIRST_STAND_X = 50;
/** The landmarks' places (their middles), m from the shore. */
const LANDMARK_X: Record<LandmarkId, number> = {
  field: -370,
  bus: -270,
  esb: -86,
  whale: 25,
};
/** The whale swims with its back this far under the surface, m. */
const WHALE_BACK_M = 1.5;
/** Margin around the row for the view, m. */
const MARGIN_M = 30;
/** The bottom of the sea and the land drawn, m. */
export const GROUND_BOTTOM_M = -40;

/** A ship's highest point above the keel from her data: funnels, houses
 *  and her deck edge (masts and wires are thin and left out). */
export function profileTop(spec: ShipSpec): number {
  let top = spec.depth;
  for (const f of spec.funnels) top = Math.max(top, f.topZ);
  for (const b of spec.superstructure) top = Math.max(top, b.topZ);
  return top;
}

/**
 * Sisters that stand side by side in the row (1.48): the ship (key) goes
 * just after her sister (value) wherever her own length would put her.
 * The two Cunard Queens (314.2 m and 310.7 m) would otherwise have the
 * Normandie (313.75 m) between them.
 */
export const LINEUP_SISTERS: Readonly<Partial<Record<string, string>>> = {
  mary: "elizabeth",
};

/**
 * Every ship the game knows, longest first (ties in the title's order),
 * each of `LINEUP_SISTERS` moved next to her sister.
 */
export function lineupShips(): ShipSpec[] {
  const list = SHIP_IDS.map((id) => getShip(id));
  // Array.prototype.sort is stable (ES2019, Safari 10+).
  list.sort((a, b) => b.loa - a.loa);
  for (const [id, sister] of Object.entries(LINEUP_SISTERS)) {
    const from = list.findIndex((s) => s.id === id);
    if (from < 0 || !sister || !list.some((s) => s.id === sister)) continue;
    const [ship] = list.splice(from, 1);
    list.splice(list.findIndex((s) => s.id === sister) + 1, 0, ship);
  }
  return list;
}

function shipItem(spec: ShipSpec): LineupItem {
  const subName = subNameOf(spec);
  return {
    id: spec.id,
    kind: "ship",
    shipId: spec.id,
    name: fullNameOf(spec),
    shortName: shortNameOf(spec),
    ...(subName ? { subName } : {}),
    lengthM: spec.loa,
    heightM: profileTop(spec),
    year: spec.year,
  };
}

function landmarkItem(l: Landmark): LineupItem {
  return {
    id: l.id,
    kind: "landmark",
    landmarkId: l.id,
    name: l.name,
    shortName: l.shortName,
    lengthM: l.lengthM,
    heightM: l.heightM,
  };
}

function placeLandmark(l: Landmark): Placed {
  const x = LANDMARK_X[l.id];
  const half = l.lengthM / 2;
  if (l.id === "esb")
    return {
      item: landmarkItem(l),
      x,
      y: 0,
      angle: 0,
      boxes: ESB_TIERS.map((t) => ({
        x0: x - t.w / 2,
        x1: x + t.w / 2,
        y0: t.y0,
        y1: t.y1,
      })),
    };
  if (l.id === "whale") {
    const y1 = -WHALE_BACK_M;
    return {
      item: landmarkItem(l),
      x,
      y: y1 - l.heightM,
      angle: 0,
      boxes: [{ x0: x - half, x1: x + half, y0: y1 - l.heightM, y1 }],
    };
  }
  return {
    item: landmarkItem(l),
    x,
    y: 0,
    angle: 0,
    boxes: [{ x0: x - half, x1: x + half, y0: 0, y1: l.heightM }],
  };
}

/** Everything in the row: the landmarks, then the ships, longest first. */
export function layoutLineup(mode: LineupMode): Placed[] {
  const out: Placed[] = LANDMARKS.map(placeLandmark);
  if (mode === "lie") {
    let x = FIRST_SHIP_X;
    for (const spec of lineupShips()) {
      const top = profileTop(spec);
      out.push({
        item: shipItem(spec),
        x,
        y: -spec.draught,
        angle: 0,
        boxes: [
          {
            x0: x,
            x1: x + spec.loa,
            y0: -spec.draught,
            y1: top - spec.draught,
          },
        ],
      });
      x += spec.loa + LIE_GAP_M;
    }
  } else {
    // Stood on her stern, she turns about it: her bow up, her decks to
    // the left (toward the skyscraper), her keel at the pivot's x.
    let x = FIRST_STAND_X;
    for (const spec of lineupShips()) {
      const top = profileTop(spec);
      const pivot = x + top;
      out.push({
        item: shipItem(spec),
        x: pivot,
        y: 0,
        angle: Math.PI / 2,
        boxes: [{ x0: x, x1: pivot, y0: 0, y1: spec.loa }],
      });
      x = pivot + STAND_GAP_M;
    }
  }
  return out;
}

/** The row with a margin: what the view may show. */
export function rowBounds(placed: readonly Placed[]): Box {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (const p of placed)
    for (const b of p.boxes) {
      x0 = Math.min(x0, b.x0);
      x1 = Math.max(x1, b.x1);
      y1 = Math.max(y1, b.y1);
    }
  return {
    x0: x0 - MARGIN_M,
    x1: x1 + MARGIN_M,
    y0: GROUND_BOTTOM_M - 5,
    y1: y1 + MARGIN_M,
  };
}

function distance(b: Box, x: number, y: number): number {
  const dx = Math.max(b.x0 - x, 0, x - b.x1);
  const dy = Math.max(b.y0 - y, 0, y - b.y1);
  return Math.hypot(dx, dy);
}

/**
 * What a tap at (x, y) finds: what is under it, else the nearest thing
 * within `slopM` (a child's finger, in metres at the current zoom).
 */
export function hitTest(
  placed: readonly Placed[],
  x: number,
  y: number,
  slopM = 0
): Placed | null {
  let best: Placed | null = null;
  let bestD = Infinity;
  for (const p of placed)
    for (const b of p.boxes) {
      const d = distance(b, x, y);
      if (d <= slopM && d < bestD) {
        best = p;
        bestD = d;
      }
    }
  return best;
}
