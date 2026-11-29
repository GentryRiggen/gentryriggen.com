import {
  FITZGERALD_HATCHES,
  FITZGERALD_STRUCTURE,
  fitzgerald,
} from "../ships/fitzgerald";
import { deckEdgeOf, sidedOutline } from "./deckEdge";
import type { Blocker, DeckSpot, Stair, V2, WalkArea, WalkMap } from "./types";

/**
 * The SS Edmund Fitzgerald's open decks, where
 * components/shipwreck/model/fitzgeraldRecipe.ts draws them (keep them in
 * step; `fitzgeraldMap.test.ts` checks the houses and the hatches):
 *
 * - The spar deck, bow to stern between the houses: 21 hatch coamings with
 *   a gap of 3.8 m between each (the way across), open rails each side.
 * - The forecastle, a tier up, with the texas house on it (rounded front,
 *   a door each side into its hall) and the pilothouse above that, which
 *   you reach from inside.
 * - The poop: the after house's roof, with the after tier (the funnel's
 *   house) set in from both sides and the lifeboats beside it.
 *
 * Ladders join the spar deck to the forecastle and to the poop, one each
 * side. Her forward flare (the model's) is not in the edge: her rails stand
 * a little inboard there, never outboard.
 */

const HULL = deckEdgeOf(fitzgerald, { fromX: -84, exponent: 2.8 });
const edge = HULL;
const RAIL_INSET = 0.1;
const rail = (x: number) => Math.max(0.5, edge(x) - RAIL_INSET);

const { FC, AH, TX0, TX1, AT0, AT1, COAMING, TEXAS_INSET, AFTER_INSET } =
  FITZGERALD_STRUCTURE;
const STEM_X = fitzgerald.stations[fitzgerald.stations.length - 1].x;
const STERN_X = fitzgerald.stations[0].x;
const TEXAS_ROUND = 4.5;

function roundCut(x: number, front: number, r: number): number {
  const d = x - (front - r);
  if (d <= 0) return 0;
  return r - Math.sqrt(Math.max(0, r * r - d * d));
}

function sided(
  id: string,
  deck: string,
  x0: number,
  x1: number,
  ends: { fwd: "wall" | "rail"; aft: "wall" | "rail" }
): WalkArea {
  const s = sidedOutline(rail, x0, x1);
  const wallEdges: number[] = [];
  if (ends.fwd === "wall") wallEdges.push(s.fwdEdge);
  if (ends.aft === "wall") wallEdges.push(s.aftEdge);
  return { id, deck, outline: s.outline, wallEdges };
}

const areas: WalkArea[] = [
  // Her forecastle's after end is a rail over the spar deck: a wall.
  sided("forecastle", "Forecastle", FC, STEM_X - 2, {
    fwd: "rail",
    aft: "wall",
  }),
  sided("spar-deck", "Spar", AH, FC, { fwd: "wall", aft: "wall" }),
  sided("poop", "Poop", STERN_X + 1, AH, { fwd: "wall", aft: "rail" }),
];

function box(area: string, x0: number, x1: number, y0: number, y1: number) {
  return { kind: "box", area, min: [x0, y0], max: [x1, y1] } as const;
}

/** A house in slices, each as wide as the house is at its widest point. */
function slices(
  area: string,
  x0: number,
  x1: number,
  hw: (x: number) => number,
  step = 3
): Blocker[] {
  const out: Blocker[] = [];
  let x = x0;
  while (x < x1 - 1e-6) {
    const e = Math.min(x1, x + step);
    let w = 0;
    for (let k = 0; k <= 8; k += 1) w = Math.max(w, hw(x + ((e - x) * k) / 8));
    out.push(box(area, x, e, -w, w));
    x = e;
  }
  return out;
}

const blockers: Blocker[] = [
  // The texas house on the forecastle (the recipe's: set in, rounded front).
  ...slices("forecastle", TX0, TX1, (x) =>
    Math.max(0.5, edge(x) - TEXAS_INSET - roundCut(x, TX1, TEXAS_ROUND))
  ),
  // The 21 hatch coamings across the spar deck.
  ...FITZGERALD_HATCHES.map((h) =>
    box(
      "spar-deck",
      h.x - COAMING.hx,
      h.x + COAMING.hx,
      -COAMING.hw,
      COAMING.hw
    )
  ),
  // The after tier on the poop (set in so the boats stand beside it).
  ...slices("poop", AT0, AT1, (x) => Math.max(0.5, edge(x) - AFTER_INSET), 4),
];

const SIDES = [1, -1] as const;
const inboard = (d: number) => (x: number) => edge(x) - d;

function stairPair(
  id: string,
  a: { area: string; x: number },
  b: { area: string; x: number },
  y: (x: number) => number,
  widthM = 1.2
): Stair[] {
  return SIDES.map((s) => ({
    id: `${id}-${s > 0 ? "port" : "starboard"}`,
    from: { area: a.area, at: [a.x, s * y(a.x)] as V2 },
    to: { area: b.area, at: [b.x, s * y(b.x)] as V2 },
    widthM,
  }));
}

const stairs: Stair[] = [
  ...stairPair(
    "forecastle-ladder",
    { area: "spar-deck", x: FC - 1.4 },
    { area: "forecastle", x: FC + 1.4 },
    inboard(0.9)
  ),
  ...stairPair(
    "poop-ladder",
    { area: "spar-deck", x: AH + 1.4 },
    { area: "poop", x: AH - 1.4 },
    inboard(1.8)
  ),
];

/** The middle of the hatch deck: the gap between Nos. 10 and 11 hatches. */
const GAP_X = (FITZGERALD_HATCHES[9].x + FITZGERALD_HATCHES[10].x) / 2;

/** The Places panel's spots: the bow, the hatches, the boats, the stern. */
export const FITZGERALD_SPOTS: readonly DeckSpot[] = [
  {
    id: "bow",
    label: "Bow",
    icon: "bow",
    area: "forecastle",
    at: [106, 0],
    yaw: 0,
  },
  {
    id: "hatches",
    label: "Hatch deck",
    icon: "deck",
    area: "spar-deck",
    at: [GAP_X, 0],
    yaw: 0,
  },
  {
    id: "boats",
    label: "Lifeboats",
    icon: "lifeboats",
    area: "poop",
    at: [-96, -(edge(-96) - 1.8)],
    yaw: 0,
  },
  {
    id: "stern",
    label: "Stern",
    icon: "stern",
    area: "poop",
    at: [-109, 0],
    yaw: Math.PI,
  },
];

export const FITZGERALD_WALK: WalkMap = {
  ship: "fitzgerald",
  areas,
  blockers,
  stairs,
  // The spar deck between Nos. 10 and 11 hatches, facing the bow.
  spawn: { area: "spar-deck", at: [GAP_X, 0], yaw: 0 },
};
