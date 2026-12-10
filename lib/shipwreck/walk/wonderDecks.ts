import {
  WONDER_BOATS,
  WONDER_DOMES,
  WONDER_STERN_X,
  wonder,
  wonderDeckZ,
} from "../ships/wonder";
import {
  WONDER_ABYSS,
  WONDER_AFT_END,
  WONDER_AQUA_FWD,
  WONDER_AQUA_POOL_AT,
  WONDER_ARCH_AT,
  WONDER_BOAT,
  WONDER_CAROUSEL,
  WONDER_DIVE_AT,
  WONDER_LIFERAFT_RACKS,
  WONDER_PARK_AFT,
  WONDER_RECESS,
  WONDER_RECESS_INSET,
  WONDER_ROOF_POSTS,
  WONDER_SEATS_AT,
  WONDER_SLOT,
  WONDER_SLOT_FWD,
  WONDER_STALLS,
  WONDER_TRUNK,
  WONDER_WING,
  wonderAbyssPoints,
  wonderHedges,
  wonderStallSide,
  wonderTrees,
} from "../ships/wonderLayout";
import { deckEdgeOf, sidedOutline } from "./deckEdge";
import type {
  Blocker,
  DeckSpot,
  Seam,
  Stair,
  V2,
  WalkArea,
  WalkMap,
} from "./types";

/**
 * The Wonder of the Seas's open decks down the slot between her towers,
 * where components/shipwreck/model/wonderRecipe.ts draws them, from the
 * same numbers (`ships/wonderLayout.ts`); `wonderMap.test.ts` checks the
 * park, the Boardwalk, the AquaTheater, the boats and the stairs against
 * the recipe.
 *
 * - `central-park` (deck 8, z 39.95: the lawn on deck 7's tier): the slot
 *   from the step down to the Boardwalk (x −40) to its forward wall
 *   (x 48), between the towers' inner balconies' glass (|y| 9). The path
 *   down the middle is clear; the hedges beside it and the trees' trunks
 *   are blockers (the lowest crowns hang about 0.9 m over the lawn: the
 *   trunks hold you, the leaves are walked through). You start here, on
 *   the path, facing forward.
 * - `boardwalk` (deck 7's top, z 37.05): the slot from the AquaTheater's
 *   glass roof (x −150) to the step up to the park, between the shop
 *   fronts (|y| 9). The carousel, the stalls, the arch's legs and the
 *   Ultimate Abyss's tubes where they come down under head height are
 *   blockers. Every edge is a wall: you never walk out through the towers.
 * - `aqua-seats`: the AquaTheater's seats under its roof, a ramp from deck
 *   7's top down to deck 5 (the rows' inner corners), 22 m across, its
 *   front following the roof's glass band (the drum, from deck 7 up) 0.4 m
 *   inside it; open at its foot onto `aquatheater`.
 * - `aquatheater` (deck 5, z 31.25): the floor round the seats (a notch in
 *   its outline) between the stern's wings, and aft of them out to her
 *   sides and stern: the pool (in its raised white surround), the two
 *   diving towers and the roof's posts are blockers. Her sides and stern
 *   aft of the wings are rails over the sea (jump them, as on every ship);
 *   the wings and the wall under the Boardwalk are walls.
 * - `boat-deck-p`, `boat-deck-s` (deck 5): the promenade in the boat
 *   recess each side, between its wall (6.6 m in) and her boats (1.65 m
 *   wide), as the Icon's: the boats and liferaft racks are blockers until
 *   lowered, and you climb into one from its inboard side (`boatSpot`).
 *
 * Links: the steps under the arch (the park to the Boardwalk, 2.9 m), a
 * door through the roof's glass band from the Boardwalk's after end onto
 * the top of the seats, the seats' foot open onto the floor (a seam), and
 * two stairs each side from the shop fronts down to the boat deck (into
 * its wide after end and a gap between boats). The tower tops (deck 16)
 * and the pool decks' roofs are not walked yet (follow-up).
 *
 * Her lean (spec RB4): she plays any story, the Poseidon's wave too, so the
 * flags are the Poseidon's (and the Icon's): eyes along her own up, the
 * heel feel, the swimmer kept off her superstructure, and walking ends at
 * 30°.
 */

const STERN_X = wonder.stations[0].x;
/** Her drawn deck edge (her hull has no counter rounding). */
export const wonderDeckEdge = deckEdgeOf(wonder, {
  fromX: STERN_X,
  exponent: 2,
});
const edge = wonderDeckEdge;
const RAIL_INSET = 0.1;
const SIDES = [1, -1] as const;

/** The slot's walls (balcony glass, shop fronts), 10 cm in. */
const SLOT_WALL = WONDER_SLOT - RAIL_INSET;
/** The seats' half-width (their sides are drops to the floor: walls). */
const SEATS_HW = WONDER_SEATS_AT.width / 2;
/** The seats' foot (their after face): the seam onto the floor. */
const SEATS_AFT = WONDER_SEATS_AT.aft;
/** The floor's forward wall: the after face of the tier under the Boardwalk. */
const AQUA_FWD_WALL = WONDER_AQUA_FWD - RAIL_INSET;
/** Her stern on deck 5 (the hull's top tiers start 1.2 m in from her transom). */
const AQUA_AFT = WONDER_STERN_X + 1.2 + RAIL_INSET;
const STERN_DOME = WONDER_DOMES.stern;
/** Inside the AquaTheater roof's glass band (the drum), `inset` m in, at y (its forward half). */
export function wonderDrumX(y: number, inset = 0.4): number {
  const r = STERN_DOME.halfWidthM;
  return (
    STERN_DOME.x +
    STERN_DOME.fore * Math.sqrt(Math.max(0, 1 - (y / r) ** 2)) -
    inset
  );
}

/** A plain rectangle, walled all round. */
function walledBox(
  id: string,
  deck: string,
  x0: number,
  x1: number,
  hw: number
): WalkArea {
  const s = sidedOutline(() => hw, x0, x1);
  return {
    id,
    deck,
    outline: s.outline,
    wallEdges: s.outline.map((_, i) => i),
  };
}

/** Central Park: walled all round (the balconies' glass, the step, the end wall). */
const PARK_X: [number, number] = [
  WONDER_PARK_AFT + RAIL_INSET,
  WONDER_SLOT_FWD - RAIL_INSET,
];
/** The Boardwalk: walled all round (the roof's band, the shop fronts, the step). */
const BOARDWALK_X: [number, number] = [
  WONDER_AQUA_FWD + RAIL_INSET,
  WONDER_PARK_AFT - RAIL_INSET,
];

/** The seats' outline: their foot, the starboard side, the drum, the port side. */
function seats(): WalkArea {
  const front: V2[] = [];
  for (let y = -SEATS_HW; y <= SEATS_HW + 1e-9; y += 1)
    front.push([Math.round(wonderDrumX(y) * 1000) / 1000, y]);
  const outline: V2[] = [
    [SEATS_AFT, -SEATS_HW],
    ...front,
    [SEATS_AFT, SEATS_HW],
  ];
  const dropM = wonderDeckZ(7) - wonderDeckZ(5);
  return {
    id: "aqua-seats",
    deck: "7",
    outline,
    // Every edge holds: the sides and the drum are walls, the foot a seam
    // (listed too, so a running jump there never counts as a sea rail).
    wallEdges: outline.map((_, i) => i),
    // From the top row's inner corner down to the bottom row's.
    ramp: {
      from: [WONDER_SEATS_AT.fwd, 0],
      to: [SEATS_AFT, 0],
      dropM,
    },
  };
}

/**
 * One side of a sided outline, starboard (−y), aft to forward: [x, −hw(x)]
 * from x0 to x1, thinned.
 */
function stbdSide(hw: (x: number) => number, x0: number, x1: number): V2[] {
  const s = sidedOutline(hw, x0, x1);
  return s.outline.slice(0, s.fwdEdge + 1);
}

/**
 * The AquaTheater's floor (deck 5), counter-clockwise: along the
 * starboard rail aft of the wings, in across the wing's after face, along
 * the wing forward, across the forward wall to the seats, round the
 * seats' notch (their foot a seam), the port side back aft, across the
 * stern. Her rails (sides aft of the wings, the stern) are over the sea.
 */
const RAIL_HW = (x: number) => edge(x) - RAIL_INSET;
const WING_HW = (x: number) => edge(x) - WONDER_WING - RAIL_INSET;
function aquaFloor(): { area: WalkArea; seam: Seam } {
  const railS = stbdSide(RAIL_HW, AQUA_AFT, WONDER_AFT_END);
  const wingS = stbdSide(WING_HW, WONDER_AFT_END, AQUA_FWD_WALL);
  const mirror = (pts: V2[]): V2[] =>
    [...pts].reverse().map(([x, y]) => [x, -y] as V2);
  const stbd: V2[] = [
    ...railS,
    ...wingS,
    [AQUA_FWD_WALL, -SEATS_HW],
    [SEATS_AFT, -SEATS_HW],
  ];
  const port: V2[] = [
    [SEATS_AFT, SEATS_HW],
    [AQUA_FWD_WALL, SEATS_HW],
    ...mirror(wingS),
    ...mirror(railS),
  ];
  const outline = [...stbd, ...port];
  // The sea rails: the starboard rail, the port rail, the stern.
  const rails = new Set<number>();
  for (let i = 0; i < railS.length - 1; i += 1) rails.add(i);
  const portRail0 = stbd.length + 2 + wingS.length;
  for (let i = portRail0; i < outline.length; i += 1) rails.add(i);
  const wallEdges: number[] = [];
  for (let i = 0; i < outline.length; i += 1)
    if (!rails.has(i)) wallEdges.push(i);
  return {
    area: { id: "aquatheater", deck: "5", outline, wallEdges },
    seam: {
      a: "aqua-seats",
      b: "aquatheater",
      at: [
        [SEATS_AFT, -SEATS_HW],
        [SEATS_AFT, SEATS_HW],
      ],
    },
  };
}

/**
 * One side's boat deck: from the recess wall out to her rail, between the
 * recess's ends. The rail is over the sea; the wall and both ends hold as
 * walls (the Icon's `boatDeck`).
 */
function boatDeck(id: string, s: 1 | -1): WalkArea {
  const [x0, x1] = WONDER_RECESS;
  const side = (hw: (x: number) => number) =>
    stbdSide(hw, x0, x1).map(([x, y]) => [x, -s * y] as V2);
  const outer = side((x) => Math.max(0.5, edge(x) - RAIL_INSET));
  const inner = side((x) => edge(x) - WONDER_RECESS_INSET);
  // Counter-clockwise: starboard runs forward along the rail and back along
  // the wall; port forward along the wall and back along the rail.
  const outline =
    s < 0
      ? [...outer, ...[...inner].reverse()]
      : [...inner, ...[...outer].reverse()];
  const railEdges = new Set<number>();
  const first = s < 0 ? 0 : inner.length;
  for (let i = first; i < first + outer.length - 1; i += 1) railEdges.add(i);
  const wallEdges: number[] = [];
  for (let i = 0; i < outline.length; i += 1)
    if (!railEdges.has(i)) wallEdges.push(i);
  return { id, deck: "5", outline, wallEdges };
}

const floor = aquaFloor();

const areas: WalkArea[] = [
  walledBox("central-park", "8", PARK_X[0], PARK_X[1], SLOT_WALL),
  walledBox("boardwalk", "7", BOARDWALK_X[0], BOARDWALK_X[1], SLOT_WALL),
  seats(),
  floor.area,
  boatDeck("boat-deck-p", 1),
  boatDeck("boat-deck-s", -1),
];

function box(area: string, x0: number, x1: number, y0: number, y1: number) {
  return { kind: "box", area, min: [x0, y0], max: [x1, y1] } as const;
}
function circle(area: string, x: number, y: number, r: number) {
  return { kind: "circle", area, at: [x, y] as V2, r } as const;
}

/** Central Park: the hedges beside the path and the trees' trunks. */
function parkBlockers(): Blocker[] {
  const out: Blocker[] = [];
  for (const h of wonderHedges())
    for (const s of SIDES)
      out.push(
        box(
          "central-park",
          h.x - h.size[0] / 2,
          h.x + h.size[0] / 2,
          s * h.y - h.size[1] / 2,
          s * h.y + h.size[1] / 2
        )
      );
  const t = WONDER_TRUNK / 2;
  for (const { x, y } of wonderTrees())
    out.push(box("central-park", x - t, x + t, y - t, y + t));
  return out;
}

/** A tube's middle under this over the floor blocks the walker (1.8 m + its radius, as the Icon's). */
export const WONDER_LOW_TUBE_M = 2.6;

/**
 * The Ultimate Abyss's two tubes where they come down to the Boardwalk:
 * every stretch whose middle is under `WONDER_LOW_TUBE_M`, as circles of
 * the tube's radius at most 0.5 m apart.
 */
function abyssBlockers(): Blocker[] {
  const walkZ = wonderDeckZ(7);
  const out: Blocker[] = [];
  for (const k of [0, 1]) {
    const pts = wonderAbyssPoints(
      k,
      WONDER_AFT_END + 4,
      wonderDeckZ(16),
      walkZ
    );
    for (let i = 0; i < pts.length - 1; i += 1) {
      const a = pts[i];
      const b = pts[i + 1];
      const n = Math.max(
        1,
        Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5)
      );
      for (let j = 0; j <= n; j += 1) {
        const u = j / n;
        if (a[2] + (b[2] - a[2]) * u - walkZ >= WONDER_LOW_TUBE_M) continue;
        out.push(
          circle(
            "boardwalk",
            a[0] + (b[0] - a[0]) * u,
            a[1] + (b[1] - a[1]) * u,
            WONDER_ABYSS.r
          )
        );
      }
    }
  }
  return out;
}

/** The Boardwalk: the carousel, the stalls, the arch's legs, the Abyss's foot. */
function boardwalkBlockers(): Blocker[] {
  const c = WONDER_CAROUSEL;
  const out: Blocker[] = [
    box(
      "boardwalk",
      c.x - c.base / 2,
      c.x + c.base / 2,
      -c.base / 2,
      c.base / 2
    ),
  ];
  const [lx, ly] = WONDER_STALLS.size;
  WONDER_STALLS.xs.forEach((x, i) => {
    const y = wonderStallSide(i) * WONDER_STALLS.y;
    out.push(box("boardwalk", x - lx / 2, x + lx / 2, y - ly / 2, y + ly / 2));
  });
  const { x, legY, leg } = WONDER_ARCH_AT;
  for (const s of SIDES)
    out.push(
      box(
        "boardwalk",
        x - leg / 2,
        x + leg / 2,
        s * legY - leg / 2,
        s * legY + leg / 2
      )
    );
  return [...out, ...abyssBlockers()];
}

/**
 * The AquaTheater's floor: the pool in its raised surround, the diving
 * towers (each its four legs and the space between, as one box) and the
 * roof's posts (where the recipe's `domePlan` puts them).
 */
function aquaBlockers(): Blocker[] {
  const p = WONDER_AQUA_POOL_AT;
  const out: Blocker[] = [
    box(
      "aquatheater",
      p.aft - p.rim,
      p.fwd + p.rim,
      -p.half - p.rim,
      p.half + p.rim
    ),
  ];
  const d = WONDER_DIVE_AT;
  const half = d.legOff + d.leg / 2;
  for (const s of SIDES)
    out.push(
      box("aquatheater", d.x - half, d.x + half, s * d.y - half, s * d.y + half)
    );
  const post = WONDER_ROOF_POSTS.size / 2;
  const g = WONDER_ROOF_POSTS.grow;
  for (const a of WONDER_ROOF_POSTS.anglesDeg)
    for (const s of SIDES) {
      // The kit's `domePlan`: a half-ellipse forward of x, a longer one aft.
      const t = (s * a * Math.PI) / 180;
      const c = Math.cos(t);
      const along = (c >= 0 ? STERN_DOME.fore : STERN_DOME.aft) + g;
      const x = STERN_DOME.x + along * c;
      const y = (STERN_DOME.halfWidthM + g) * Math.sin(t);
      out.push(box("aquatheater", x - post, x + post, y - post, y + post));
    }
  return out;
}

/**
 * The boats in their davits, out to her rail (one box a boat, tagged with
 * its index: the walker skips it once the boat is lowered). The kit's
 * `recessBoats`: each boat's outboard side 0.35 m in from her edge.
 */
function boatBlockers(): Blocker[] {
  const { length, beam } = WONDER_BOAT;
  return WONDER_BOATS.map((b) => {
    const s = b.side === "port" ? 1 : -1;
    const e = edge(b.x);
    const inboard = e - 0.35 - beam;
    const out = e - RAIL_INSET;
    const [y0, y1] = s > 0 ? [inboard, out] : [-out, -inboard];
    return {
      ...box(
        s > 0 ? "boat-deck-p" : "boat-deck-s",
        b.x - length / 2,
        b.x + length / 2,
        y0,
        y1
      ),
      boat: b.index,
    };
  });
}

/**
 * The liferaft racks (the kit's `liferaftRacks`: canisters 1.9 m apart,
 * 1.5 m long, 0.36 m round, 1.1 m in from her edge), out to her rail.
 */
function raftBlockers(): Blocker[] {
  const out: Blocker[] = [];
  const { fromX, count } = WONDER_LIFERAFT_RACKS;
  for (const s of SIDES)
    for (const x0 of fromX) {
      const xs = Array.from({ length: count }, (_, i) => x0 + i * 1.9);
      const lo = Math.min(...xs.map(edge)) - 1.1 - 0.36;
      const hi = Math.max(...xs.map(edge)) - RAIL_INSET;
      const [y0, y1] = s > 0 ? [lo, hi] : [-hi, -lo];
      out.push(
        box(
          s > 0 ? "boat-deck-p" : "boat-deck-s",
          xs[0] - 0.75,
          xs[count - 1] + 0.75,
          y0,
          y1
        )
      );
    }
  return out;
}

const blockers: Blocker[] = [
  ...parkBlockers(),
  ...boardwalkBlockers(),
  ...aquaBlockers(),
  ...boatBlockers(),
  ...raftBlockers(),
];

const sideName = (s: 1 | -1) => (s > 0 ? "port" : "starboard");
const boatDeckOf = (s: 1 | -1) => (s > 0 ? "boat-deck-p" : "boat-deck-s");
/** At a shop front on the Boardwalk (a door behind it). */
const SHOP_DOOR_Y = SLOT_WALL - 0.6;
/**
 * The stairs down to the boat deck: from the shop fronts at `walkX`, into
 * the recess's wide after end (no boats there) and a gap between two boats,
 * both well clear of the promenade's middle.
 */
const BOAT_STAIRS = [
  { name: "aft", walkX: -120, boatX: WONDER_RECESS[0] + 1.2, in: 4 },
  { name: "fwd", walkX: -72.5, boatX: -72.5, in: 3.35 },
] as const;

const stairs: Stair[] = [
  // The steps under the arch, up 2.9 m to the park.
  {
    id: "park-steps",
    from: { area: "boardwalk", at: [BOARDWALK_X[1] - 1.1, 0] },
    to: { area: "central-park", at: [PARK_X[0] + 1.5, 0] },
    widthM: 3,
  },
  // Through the roof's glass band onto the top of the seats.
  {
    id: "aqua-door",
    from: { area: "boardwalk", at: [BOARDWALK_X[0] + 1.1, 0] },
    to: { area: "aqua-seats", at: [wonderDrumX(0) - 1.8, 0] },
    widthM: 3,
  },
  ...BOAT_STAIRS.flatMap((b) =>
    SIDES.map((s): Stair => ({
      id: `${b.name}-boat-stair-${sideName(s)}`,
      from: { area: "boardwalk", at: [b.walkX, s * SHOP_DOOR_Y] },
      to: { area: boatDeckOf(s), at: [b.boatX, s * (edge(b.boatX) - b.in)] },
      widthM: 1.2,
    }))
  ),
];

/** The middle of the promenade beside the boats on one side, at x. */
const promenadeY = (x: number, s: 1 | -1) =>
  s * (edge(x) - (WONDER_RECESS_INSET + 0.35 + WONDER_BOAT.beam) / 2);
/** A boat near midships, for the Lifeboats spot (starboard). */
const MID_BOAT = WONDER_BOATS.find((b) => b.side === "starboard" && b.x > -20)!;

/**
 * Deck spots for the Places panel: the park on its path, the Boardwalk by
 * the carousel, the AquaTheater's seats looking down at the pool, and the
 * starboard promenade beside a lifeboat.
 */
export const WONDER_SPOTS: readonly DeckSpot[] = [
  {
    id: "park",
    label: "Central Park",
    icon: "deck",
    area: "central-park",
    at: [4, 0],
    yaw: 0,
  },
  {
    id: "boardwalk",
    label: "The Boardwalk",
    icon: "deck",
    area: "boardwalk",
    at: [WONDER_CAROUSEL.x + 13, 0],
    yaw: Math.PI,
  },
  {
    id: "aquatheater",
    label: "AquaTheater",
    icon: "pool",
    area: "aqua-seats",
    at: [-160, 0],
    yaw: Math.PI,
  },
  {
    id: "boats",
    label: "Lifeboats",
    icon: "lifeboats",
    area: "boat-deck-s",
    at: [MID_BOAT.x, promenadeY(MID_BOAT.x, -1)],
    yaw: -Math.PI / 2,
  },
];

export const WONDER_WALK: WalkMap = {
  ship: "wonder",
  areas,
  blockers,
  stairs,
  seams: [floor.seam],
  // In Central Park, on the path near its after end, facing forward down it.
  spawn: { area: "central-park", at: [-30, 0], yaw: 0 },
  // Her lean (spec RB4: the Poseidon's flags): eyes along her own up, the
  // heel feel, the swimmer kept off her superstructure as she rolls, and
  // walking ends at 30°, into the sea.
  eyesShipUp: true,
  heelFeel: true,
  swimAroundSuperstructure: true,
  walkEndsAtHeelDeg: 30,
};
