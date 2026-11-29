import {
  FITZGERALD_BOATS,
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
 * side. The deck edge is the model's, bow flare included (`deckEdgeOf`).
 *
 * Solid deck gear the model draws blocks too: the hatch crane's two trucks at
 * No. 21 hatch, the windlass and mooring capstans, both lifeboats, the after
 * raft's canister and the bigger cowls; small posts and bitts do not.
 */

/** The model's hull plan (fitzgeraldRecipe's createHullSurface roundings). */
const edge = deckEdgeOf(
  fitzgerald,
  { fromX: -84, exponent: 2.8, blend: 3.5 },
  { fromX: 80, exponent: 2, tip: 4.5, blend: 2.5 }
);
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

const SIDES = [1, -1] as const;

function circle(area: string, x: number, y: number, r: number) {
  return { kind: "circle", area, at: [x, y] as V2, r } as const;
}

/** The hatch crane's rails run each side of the centre line (the recipe's). */
const CRANE_Y = 9.1;
const CRANE_X = FITZGERALD_HATCHES[20].x;
const LIFEBOAT = { length: 24 * 0.3048, beam: 8.5 * 0.3048 };
const RAFT = { length: 1.7, beam: 0.95 };
const lifeboats = FITZGERALD_BOATS.filter((b) => b.kind === "lifeboat").map(
  (b) => {
    const s = b.side === "port" ? 1 : -1;
    const x0 = b.x - LIFEBOAT.length / 2;
    const x1 = b.x + LIFEBOAT.length / 2;
    const mid = s * (edge(b.x) - 1.45);
    // The hull narrows aft: keep the box inside the rail at its after end.
    const outer = Math.min(Math.abs(mid) + LIFEBOAT.beam / 2, rail(x0));
    const inner = Math.abs(mid) - LIFEBOAT.beam / 2;
    return s > 0
      ? box("poop", x0, x1, inner, outer)
      : box("poop", x0, x1, -outer, -inner);
  }
);
const afterRaft = FITZGERALD_BOATS.find(
  (b) => b.kind === "raft" && b.side === "centre"
)!;
const forwardRaft = FITZGERALD_BOATS.find(
  (b) => b.kind === "raft" && b.side === "starboard"
)!;

const blockers: Blocker[] = [
  // The texas house on the forecastle (the recipe's: set in, rounded front).
  ...slices("forecastle", TX0, TX1, (x) =>
    Math.max(0.5, edge(x) - TEXAS_INSET - roundCut(x, TX1, TEXAS_ROUND))
  ),
  // The windlass, a cowl, and the forecastle's mooring capstans.
  ...SIDES.flatMap((s) => [
    circle("forecastle", STEM_X - 4.6, s * 1.4, 0.55),
    circle(
      "forecastle",
      TX1 + 1.6,
      s * Math.min(4.2, edge(TX1 + 1.6) - 1.4),
      0.45
    ),
    circle("spar-deck", FC - 2.4, s * 6.5, 0.5),
    // The hatch crane's trucks (its legs stand on them), outboard of No. 21.
    box(
      "spar-deck",
      CRANE_X - 2.8,
      CRANE_X + 2.8,
      s * CRANE_Y - 0.4,
      s * CRANE_Y + 0.4
    ),
    // The poop's mooring capstans and cowls, and the forward raft's posts.
    circle("poop", STERN_X + 4.5, s * 3.2, 0.45),
    circle("poop", AH - 1.2, s * 5.0, 0.45),
  ]),
  circle("spar-deck", forwardRaft.x - 1.2, -6.4 + 1.1, 0.25),
  circle("spar-deck", forwardRaft.x - 1.2, -6.4 - 1.1, 0.25),
  // The lifeboats in their davits and the after raft's canister.
  ...lifeboats,
  box(
    "poop",
    afterRaft.x - RAFT.length / 2,
    afterRaft.x + RAFT.length / 2,
    -RAFT.beam / 2,
    RAFT.beam / 2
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
    inboard(1.0)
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
    // Beside the after tier ahead of the boats, looking aft at the starboard one.
    at: [-80, -(edge(-80) - 1.8)],
    yaw: Math.PI,
  },
  {
    id: "stern",
    label: "Stern",
    icon: "stern",
    area: "poop",
    at: [-111, 0],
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
