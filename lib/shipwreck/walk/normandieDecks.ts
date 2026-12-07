import { normandie } from "../ships/normandie";
import { deckEdgeOf, sidedOutline } from "./deckEdge";
import type { Blocker, DeckSpot, Stair, V2, WalkArea, WalkMap } from "./types";

/**
 * The Normandie's open decks, from her deck heights (ships/normandie.ts)
 * and where components/shipwreck/model/normandieRecipe.ts draws her houses,
 * boats and fittings, so you bump into what you see (keep them in step):
 *
 * - The boat deck, over the promenade deck's long house, from its rounded
 *   front (over the foredeck) aft to the after house's roof: the terrace
 *   over her stern, a step narrower (the after house stands in from her
 *   sides). The boat deck's house stands on it, 13 m each side of her
 *   middle, so you walk the two promenades beside it under the boats'
 *   davits, and meet aft of it.
 * - The sun deck on the boat deck's house's roof: round the sun deck's
 *   house (her three funnels stand on it), the wheelhouse forward, the
 *   after shelter and benches aft.
 * - The foredeck (the promenade deck), from the house front to the
 *   whaleback over her anchors: hatches, the foremast, her two cranes.
 * - The stern deck (the promenade deck), from the cruiser stern forward
 *   beside the after house.
 *
 * Ladders join the boat deck to each of the others. Her first-class dining
 * room (no interior yet) is a follow-up.
 */

const SIDES = [1, -1] as const;
const xs = normandie.stations.map((s) => s.x);
/** Her ends (the hull's own: the stations). */
const STERN = xs[0];
const STEM = xs[xs.length - 1];

const sup = (id: string) => {
  const b = normandie.superstructure.find((s) => s.id === id);
  if (!b) throw new Error(`the Normandie has no box ${id}`);
  return b;
};
const promBox = sup("promenade");
const boatBox = sup("boat");
const sunBox = sup("sun");
const bridgeBox = sup("bridge");
const aftBox = sup("aft");

/** The superstructure's front and after end on the promenade deck. */
const F = promBox.toX;
const A = promBox.fromX;
/** The after house over her stern (the recipe's AH0..AH1), its inset. */
const AH0 = aftBox.fromX + 16;
const AH_INSET = 1.2;
/** The whaleback's after end (the recipe's WHALEBACK.length, 31 m). */
const WB_X0 = STEM - 31;
/** The boat deck's rounded front, and the boat deck house's (radius m). */
const DECK_ROUND = 12;
const HOUSE_ROUND = bridgeBox.toX - bridgeBox.fromX;
const SUN_HOUSE_ROUND = 7;
/** The boat house's half-width and the sun house's. */
const BOAT_HOUSE_HW = boatBox.halfBreadthM ?? 13;
const SUN_HOUSE_HW = sunBox.halfBreadthM ?? 10.5;
/** The foremast (the recipe's F + 17) and mainmast (AH1 − 4). */
const FORE_X = F + 17;
const MAIN_X = aftBox.toX - 4;
/** Her stern drawn round in plan over its last 11 m (STERN_ROUND_M). */
const STERN_ROUND = 11;

/**
 * The drawn deck edge: her offsets' (no counter), narrowed on a quarter
 * ellipse over her last 11 m, as the recipe's hull draws her cruiser stern.
 */
const offsetsEdge = deckEdgeOf(normandie, { fromX: STERN, exponent: 2 });
export function normandieDeckEdge(x: number): number {
  const w = offsetsEdge(x);
  if (x >= STERN + STERN_ROUND) return w;
  const v = (STERN + STERN_ROUND - x) / STERN_ROUND;
  return w * Math.sqrt(Math.max(0, 1 - v * v));
}
const edge = normandieDeckEdge;
const RAIL_INSET = 0.1;
const rail = (x: number) => Math.max(0.5, edge(x) - RAIL_INSET);
/** The after house's half-width at x (it follows her narrowing stern). */
const ahHW = (x: number) =>
  Math.min(aftBox.halfBreadthM ?? 15, edge(x) - AH_INSET);

/** How far a rounded front of radius r cuts in at x (front at `front`). */
function roundCut(x: number, front: number, r: number): number {
  const d = x - (front - r);
  if (d <= 0) return 0;
  return r - Math.sqrt(Math.max(0, r * r - d * d));
}

/**
 * An area from pieces end to end (aft to forward), each with its own sides:
 * a step in width where two meet. `rail(a, b)` says which side edges are
 * railings over the sea; every other edge is a wall.
 */
function pieced(
  id: string,
  deck: string,
  pieces: { x0: number; x1: number; hw: (x: number) => number }[],
  railOver: (x0: number, x1: number) => boolean
): WalkArea {
  const half: V2[] = [];
  for (const p of pieces) {
    const s = sidedOutline(p.hw, p.x0, p.x1);
    // Its starboard side, aft to forward (y negative): back to + y.
    const stbd = s.outline.slice(0, s.fwdEdge + 1);
    for (const [x, y] of stbd) half.push([x, -y]);
  }
  const stbd: V2[] = half.map(([x, y]) => [x, -y] as const);
  const port: V2[] = [...half].reverse();
  const outline = [...stbd, ...port];
  const n = outline.length;
  const wallEdges: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const a = outline[i];
    const b = outline[(i + 1) % n];
    const sideEdge = Math.sign(a[1]) === Math.sign(b[1]) && a[0] !== b[0];
    if (!sideEdge || !railOver(Math.min(a[0], b[0]), Math.max(a[0], b[0])))
      wallEdges.push(i);
  }
  return { id, deck, outline, wallEdges };
}

const areas: WalkArea[] = [
  // The terrace over the after house (walls: the promenade deck is under
  // its sides and its after end), then the boat deck proper: its sides are
  // her sides, railings over the river; its rounded front stands over the
  // foredeck (walls).
  pieced(
    "boat-deck",
    "Boat",
    [
      { x0: AH0, x1: A, hw: (x) => ahHW(x) - RAIL_INSET },
      {
        x0: A,
        x1: F,
        hw: (x) => Math.max(0.5, rail(x) - roundCut(x, F, DECK_ROUND)),
      },
    ],
    (x0, x1) => x0 >= A - 1e-6 && x1 <= F - DECK_ROUND
  ),
  // The sun deck, on the boat house's roof: every edge over the boat deck
  // (walls); its front stops at the bridge wings' screen.
  pieced(
    "sun-deck",
    "Sun",
    [
      {
        x0: boatBox.fromX,
        x1: bridgeBox.toX - 6.2,
        hw: (x) =>
          Math.max(
            0.5,
            BOAT_HOUSE_HW - RAIL_INSET - roundCut(x, bridgeBox.toX, HOUSE_ROUND)
          ),
      },
    ],
    () => false
  ),
  // The foredeck, from the promenade house's front to the whaleback.
  pieced("foredeck", "Promenade", [{ x0: F, x1: WB_X0, hw: rail }], () => true),
  // The stern deck, round the cruiser stern and forward beside the after
  // house; its forward end is the promenade house's after end.
  pieced(
    "stern-deck",
    "Promenade",
    [{ x0: STERN + 1, x1: A, hw: rail }],
    () => true
  ),
];

function box(area: string, x0: number, x1: number, y0: number, y1: number) {
  return { kind: "box", area, min: [x0, y0], max: [x1, y1] } as const;
}
function circle(area: string, x: number, y: number, r: number) {
  return { kind: "circle", area, at: [x, y] as V2, r } as const;
}

/**
 * A house in lengths (shorter at its rounded front), each as wide as the
 * house is at the widest point of its length.
 */
function sliced(
  area: string,
  x0: number,
  x1: number,
  hw: (x: number) => number,
  round = 0
): Blocker[] {
  const out: Blocker[] = [];
  let x = x0;
  while (x < x1 - 1e-6) {
    const len = x < x1 - round ? 4 : 2;
    const xe = Math.min(x1, x + len);
    let w = 0;
    for (let k = 0; k <= 8; k += 1) w = Math.max(w, hw(x + ((xe - x) * k) / 8));
    if (w > 0.05) out.push(box(area, x, xe, -w, w));
    x = xe;
  }
  return out;
}

/** Her 28 boats (the recipe's): 14 a side, evenly from BX0 to BX1. */
const BOATS_A_SIDE = 14;
const BOAT_LENGTH = 9.8;
const BX0 = boatBox.fromX + 7;
const BX1 = sunBox.toX + 4;
const BOAT_XS = Array.from(
  { length: BOATS_A_SIDE },
  (_, k) => Math.round((BX0 + ((BX1 - BX0) * k) / (BOATS_A_SIDE - 1)) * 10) / 10
);

/** A bench, along her length (yaw 0 or π in the recipe). */
const bench = (area: string, x: number, y: number) =>
  box(area, x - 0.9, x + 0.9, y - 0.3, y + 0.3);

const blockers: Blocker[] = [
  // The boat deck's house (to the bridge's rounded front).
  ...sliced(
    "boat-deck",
    boatBox.fromX,
    bridgeBox.toX,
    (x) => BOAT_HOUSE_HW - roundCut(x, bridgeBox.toX, HOUSE_ROUND),
    HOUSE_ROUND
  ),
  // The davits' feet at the deck edge, a pair for each boat.
  ...SIDES.flatMap((s) =>
    BOAT_XS.flatMap((bx) =>
      [-1, 1].map((d) => {
        const x = bx + d * (BOAT_LENGTH / 2 - 0.5);
        const y = s * (edge(x) - 0.4);
        return box("boat-deck", x - 0.25, x + 0.25, y - 0.25, y + 0.25);
      })
    )
  ),
  // The terrace: the mainmast and the benches along its sides.
  circle("boat-deck", MAIN_X, 0, 0.55),
  ...SIDES.flatMap((s) =>
    [AH0 + 4, AH0 + 8, AH0 + 12].map((x) =>
      bench("boat-deck", x, s * (ahHW(x) - 1.2))
    )
  ),
  // The sun deck: the house round her funnels, the funnels on it, the
  // wheelhouse, the after shelter, the benches.
  ...sliced(
    "sun-deck",
    sunBox.fromX,
    sunBox.toX,
    (x) => SUN_HOUSE_HW - roundCut(x, sunBox.toX, SUN_HOUSE_ROUND),
    SUN_HOUSE_ROUND
  ),
  ...normandie.funnels.map((f) => circle("sun-deck", f.x, 0, 3)),
  box("sun-deck", bridgeBox.fromX + 1, bridgeBox.toX - 6.2, -6.5, 6.5),
  box("sun-deck", sunBox.fromX - 14, sunBox.fromX - 2, -6, 6),
  ...SIDES.flatMap((s) =>
    [sunBox.fromX - 20, sunBox.fromX - 24, boatBox.fromX + 3].map((x) =>
      bench("sun-deck", x, s * 8)
    )
  ),
  // The foredeck: two hatches, the foremast, the cranes, the cowls, the
  // capstans abaft the whaleback, bollards.
  box("foredeck", F + 4, F + 11, -3, 3),
  box("foredeck", FORE_X + 7, FORE_X + 14, -3, 3),
  circle("foredeck", FORE_X, 0, 0.6),
  circle("foredeck", FORE_X + 5, 3.5, 0.8),
  circle("foredeck", FORE_X - 5, -3.5, 0.8),
  ...SIDES.flatMap((s) => [
    circle("foredeck", F + 4, s * 7, 0.6),
    circle("foredeck", WB_X0 - 4, s * 4, 0.5),
    ...[WB_X0 - 2, F + 9, F + 24].map((x) =>
      circle("foredeck", x, s * (edge(x) - 1.0), 0.3)
    ),
  ]),
  // The stern deck: the after house, capstans, cowls, bollards.
  ...sliced("stern-deck", AH0, A, ahHW),
  ...SIDES.flatMap((s) => [
    circle("stern-deck", STERN + 11, s * 3.5, 0.5),
    circle("stern-deck", AH0 - 4, s * 6, 0.6),
    ...[STERN + 8, STERN + 16, AH0 - 8].map((x) =>
      circle("stern-deck", x, s * (edge(x) - 1.0), 0.3)
    ),
  ]),
];

function stairPair(
  id: string,
  a: { area: string; x: number; y: number },
  b: { area: string; x: number; y: number }
): Stair[] {
  return SIDES.map((s) => ({
    id: `${id}-${s > 0 ? "port" : "starboard"}`,
    from: { area: a.area, at: [a.x, s * a.y] as V2 },
    to: { area: b.area, at: [b.x, s * b.y] as V2 },
    widthM: 1.2,
  }));
}

/** Where the boat deck's promenade runs at x: between the house and the rail. */
const promY = (x: number) =>
  (BOAT_HOUSE_HW -
    roundCut(x, bridgeBox.toX, HOUSE_ROUND) +
    rail(x) -
    roundCut(x, F, DECK_ROUND)) /
  2;

const stairs: Stair[] = [
  ...stairPair(
    "sun-deck-stairs",
    { area: "boat-deck", x: boatBox.fromX - 2, y: 3 },
    { area: "sun-deck", x: boatBox.fromX + 1.5, y: 3 }
  ),
  ...stairPair(
    "stern-ladder",
    { area: "boat-deck", x: AH0 + 2, y: 3 },
    { area: "stern-deck", x: AH0 - 2.5, y: 3 }
  ),
  ...stairPair(
    "foredeck-stairs",
    { area: "boat-deck", x: F - 8, y: promY(F - 8) },
    { area: "foredeck", x: F + 1.5, y: 12 }
  ),
];

/** The Places panel's spots: the bow, the boats, the sun deck, the stern. */
export const NORMANDIE_SPOTS: readonly DeckSpot[] = [
  {
    id: "bow",
    label: "Bow",
    icon: "bow",
    area: "foredeck",
    at: [FORE_X + 3, 0],
    yaw: 0,
  },
  {
    id: "boats",
    label: "Lifeboats",
    icon: "lifeboats",
    area: "boat-deck",
    at: [-20, -promY(-20)],
    yaw: Math.PI,
  },
  {
    id: "sun-deck",
    label: "Sun deck",
    icon: "deck",
    area: "sun-deck",
    at: [sunBox.fromX - 18, 0],
    yaw: 0,
  },
  {
    id: "stern",
    label: "Stern",
    icon: "stern",
    area: "stern-deck",
    at: [STERN + 5, 0],
    yaw: Math.PI,
  },
];

export const NORMANDIE_WALK: WalkMap = {
  ship: "normandie",
  areas,
  blockers,
  stairs,
  // The boat deck aft of its house, facing the bow down her middle.
  spawn: { area: "boat-deck", at: [A + 7, 0], yaw: 0 },
  // She lies down slowly at the pier: the same lean rules as the
  // Concordia's (README "Her lean"), and walking ends as she rolls over.
  eyesShipUp: true,
  heelFeel: true,
  swimAroundSuperstructure: true,
  walkEndsAtHeelDeg: 40,
};
