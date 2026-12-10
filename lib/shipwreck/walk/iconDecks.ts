import {
  ICON_BOATS,
  ICON_OVERHANG_M,
  deckZ,
  icon,
  iconBox,
} from "../ships/icon";
import {
  ICON_BOAT,
  ICON_CANYON_HEAD_X,
  ICON_DECK16_RAIL_AFT_X,
  ICON_DOME,
  ICON_FUNNEL_TWIN,
  ICON_LIFERAFT_RACKS,
  ICON_MAST_X,
  ICON_PARK_POOL,
  ICON_RADOMES,
  ICON_RECESS,
  ICON_RECESS_INSET,
  ICON_SIGN,
  ICON_SLIDE_TOWERS,
  ICON_SLIDE_TUBE_R,
  ICON_SUN_DECK,
  ICON_SWOOPS,
  ICON_THRILL,
  ICON_TOWER_TOPS,
  ICON_TOWER_WIDTH,
  type IconPad,
} from "../ships/iconLayout";
import { deckEdgeOf, sidedOutline } from "./deckEdge";
import type { Blocker, DeckSpot, Stair, V2, WalkArea, WalkMap } from "./types";

/**
 * The Icon of the Seas's open top decks (and so the Legend of the Seas's:
 * one hull, `registry.ts` lends her this map), where
 * components/shipwreck/model/iconRecipe.ts draws them, from the same
 * numbers (`ships/iconLayout.ts`); `iconMap.test.ts` checks the edge, the
 * house, the pools, the funnels, the radomes, the slides, Thrill Island,
 * the stern towers' tops, the boats and the dome against the recipe.
 *
 * - `deck-16` (z 58.25): the open deck over her balconies, one piece from
 *   the stern towers' tops forward to the AquaDome's foot. Round the pool
 *   deck's house it is a strip about 6 m wide each side (the house is a
 *   blocker); aft of the house the water park (x −150..−106: the slide
 *   towers and their coils, the low ends of the two long swoops, the splash
 *   pool and Thrill Island's legs are blockers; scenery, never a ride);
 *   aft of that the two stern towers' tops either side of the open canyon
 *   (the FlowRider to starboard, a pool and sun loungers to port); forward
 *   of the house a short strip at the dome's glass. Her sides are rails
 *   over the sea (you can jump them, as on every ship); the canyon's edges,
 *   the towers' after ends and the dome's foot are walls.
 * - `sun-deck` (deck 18, z 63.95): the house's roof, railed all round
 *   (walls: deck 16 is under them), with the two pools, the hot tubs and
 *   loungers, the twin funnels' feet, the signs' fins, the radar mast and
 *   the radomes. You start here, aft of the big pool, facing it.
 * - `boat-deck-p`, `boat-deck-s` (deck 5): the promenade in the boat
 *   recess each side, between its wall (6.6 m in) and her boats (about
 *   2 m wide), as the Concordia's: the boats (and the liferaft racks) are
 *   blockers until each is lowered, and you climb into one from its
 *   inboard side (`boatSpot`).
 *
 * Stairs (the walk's teleport): up to the roof at each side of the house
 * twice and at its after end (from the water park); a stair tower each
 * side twice from deck 16 down to the boat deck, its doors in the recess
 * wall (beside the promenade, so walking along it never takes one).
 *
 * Her lean (spec RB4): she plays any story, the Poseidon's wave too, so the
 * flags are the Poseidon's: eyes along her own up, the heel feel, the
 * swimmer kept off her superstructure, and walking ends at 30°.
 */

const STERN_X = icon.stations[0].x;
/** Her drawn deck edge (her hull has no counter rounding). */
export const iconDeckEdge = deckEdgeOf(icon, { fromX: STERN_X, exponent: 2 });
const edge = iconDeckEdge;
/** Her upper works' edge, from deck 8 up: the deck edge plus the overhang. */
const upEdge = (x: number) => edge(x) + ICON_OVERHANG_M;
const RAIL_INSET = 0.1;
/** Deck 16's rail, 10 cm in from her upper works' edge. */
const rail = (x: number) => upEdge(x) - RAIL_INSET;
/** A stern tower's inner side (the canyon's edge), 10 cm in. */
const towerInner = (x: number) => upEdge(x) - ICON_TOWER_WIDTH + RAIL_INSET;
const SIDES = [1, -1] as const;

/** The pool deck's house (decks 16–17); you walk its roof (deck 18). */
const house = iconBox("top");
export const ICON_HOUSE = {
  fromX: house.fromX,
  toX: house.toX,
  halfWidth: house.halfBreadthM ?? 26,
};
/** The roof's rails: 0.2 m in at its ends, 0.1 m at its sides (the recipe's). */
const ROOF_HW = ICON_HOUSE.halfWidth - 0.1;

/**
 * Deck 16's forward end: a metre short of where the AquaDome's glass
 * (from deck 13) comes through deck 16 on her middle line.
 */
const DOME_SHELL_Z0 = deckZ(13) + ICON_DOME.drumH + 0.5;
const DOME_K_AT_16 = Math.cos(
  Math.asin((deckZ(16) - DOME_SHELL_Z0) / ICON_DOME.domeH)
);
export const ICON_DECK16_FWD_X =
  Math.round((ICON_DOME.x - ICON_DOME.aft * DOME_K_AT_16 - 1) * 100) / 100;

/** One side of a sided outline: [x, +halfWidth(x)] from x0 to x1, thinned. */
function side(hw: (x: number) => number, x0: number, x1: number): V2[] {
  const s = sidedOutline(hw, x0, x1);
  return s.outline.slice(0, s.fwdEdge + 1).map(([x, y]) => [x, -y] as V2);
}

/**
 * Deck 16, one outline (counter-clockwise): the starboard rail forward,
 * across the dome's foot, the port rail aft, across the port tower's
 * after end, up its inner side to the canyon's head, across it, down the
 * starboard tower's inner side, across its after end. Only the two long
 * rails are over the sea; every other edge is a wall.
 */
function deck16(): WalkArea {
  const x0 = ICON_DECK16_RAIL_AFT_X;
  const x1 = ICON_DECK16_FWD_X;
  const outer = side(rail, x0, x1);
  const inner = side(towerInner, x0, ICON_CANYON_HEAD_X + RAIL_INSET);
  const stbdRail = outer.map(([x, y]) => [x, -y] as V2);
  const portRail = [...outer].reverse();
  const portInner = inner;
  const stbdInner = [...inner].reverse().map(([x, y]) => [x, -y] as V2);
  const outline = [...stbdRail, ...portRail, ...portInner, ...stbdInner];
  const rails = new Set<number>();
  for (let i = 0; i < stbdRail.length - 1; i += 1) rails.add(i);
  for (let i = 0; i < portRail.length - 1; i += 1)
    rails.add(stbdRail.length + i);
  const wallEdges: number[] = [];
  for (let i = 0; i < outline.length; i += 1)
    if (!rails.has(i)) wallEdges.push(i);
  return { id: "deck-16", deck: "16", outline, wallEdges };
}

/** The house's roof: railed all round, every edge over deck 16 (walls). */
function sunDeck(): WalkArea {
  const s = sidedOutline(
    () => ROOF_HW,
    ICON_HOUSE.fromX + 0.2,
    ICON_HOUSE.toX - 0.2
  );
  return {
    id: "sun-deck",
    deck: "18",
    outline: s.outline,
    wallEdges: s.outline.map((_, i) => i),
  };
}

/**
 * One side's boat deck: from the recess wall out to her rail, between the
 * recess's ends. The rail is over the sea; the wall and both ends hold as
 * walls (the Concordia's `boatDeck`).
 */
function boatDeck(id: string, s: 1 | -1): WalkArea {
  const [x0, x1] = ICON_RECESS;
  const railHw = (x: number) => Math.max(0.5, edge(x) - RAIL_INSET);
  const outer = side(railHw, x0, x1).map(([x, y]) => [x, s * y] as V2);
  const inner = side((x) => edge(x) - ICON_RECESS_INSET, x0, x1).map(
    ([x, y]) => [x, s * y] as V2
  );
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

const areas: WalkArea[] = [
  deck16(),
  sunDeck(),
  boatDeck("boat-deck-p", 1),
  boatDeck("boat-deck-s", -1),
];

function box(area: string, x0: number, x1: number, y0: number, y1: number) {
  return { kind: "box", area, min: [x0, y0], max: [x1, y1] } as const;
}
function circle(area: string, x: number, y: number, r: number) {
  return { kind: "circle", area, at: [x, y] as V2, r } as const;
}
function pad(area: string, p: IconPad, y = p.c[1]) {
  const [lx, ly] = p.size;
  return box(area, p.c[0] - lx / 2, p.c[0] + lx / 2, y - ly / 2, y + ly / 2);
}

/**
 * The water park's slides at walking height. Each tube coils 2¼ times
 * round its tower, 3.4 m out (the kit's `waterSlide`), about 3.3 m a turn:
 * too close to walk between, so the whole coil is a blocker. Its run-out
 * aft at knee height, and the long swoops' ends where they come down under
 * head height (the tube's middle under 2.6 m), are rows of small circles.
 */
const COIL_R = 3.4;
const PARK_Z = deckZ(16);
/** A tube's middle under this over the deck blocks the walker (1.8 m + the tube's radius). */
export const ICON_LOW_TUBE_M = 2.6;

function rotate(c: V2, turn: number, dx: number, dy: number): V2 {
  const ct = Math.cos(turn);
  const st = Math.sin(turn);
  return [c[0] + dx * ct - dy * st, c[1] + dx * st + dy * ct];
}
/** Circles of the tube's radius every 0.6 m from a to b. */
function tubeRow(area: string, a: V2, b: V2): Blocker[] {
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.6));
  return Array.from({ length: n + 1 }, (_, i) =>
    circle(
      area,
      a[0] + ((b[0] - a[0]) * i) / n,
      a[1] + ((b[1] - a[1]) * i) / n,
      ICON_SLIDE_TUBE_R
    )
  );
}
function slideBlockers(): Blocker[] {
  const out: Blocker[] = [];
  for (const { c, turn } of ICON_SLIDE_TOWERS) {
    out.push(circle("deck-16", c[0], c[1], COIL_R + ICON_SLIDE_TUBE_R));
    // The coil's foot (2¼ turns down), then its run-out at knee height.
    out.push(
      ...tubeRow("deck-16", rotate(c, turn, 0, COIL_R), rotate(c, turn, -6, 3))
    );
  }
  // The swoops: the Bézier's low part, sampled finely.
  for (const p of ICON_SWOOPS) {
    let last: V2 | null = null;
    for (let i = 0; i <= 400; i += 1) {
      const t = i / 400;
      const w = [
        (1 - t) ** 3,
        3 * (1 - t) ** 2 * t,
        3 * (1 - t) * t * t,
        t ** 3,
      ];
      const at = (k: number) => w.reduce((sum, wi, j) => sum + wi * p[j][k], 0);
      if (at(2) - PARK_Z >= ICON_LOW_TUBE_M) continue;
      const q: V2 = [at(0), at(1)];
      if (last && Math.hypot(q[0] - last[0], q[1] - last[1]) < 0.5) continue;
      out.push(circle("deck-16", q[0], q[1], ICON_SLIDE_TUBE_R));
      last = q;
    }
  }
  return out;
}

/** Thrill Island's six legs (its decks are overhead). */
function thrillLegs(): Blocker[] {
  const { fx, fy, leg } = ICON_THRILL;
  const h = leg / 2;
  return fx.flatMap((x) =>
    [fy[0], (fy[0] + fy[1]) / 2, fy[1]].map((y) =>
      box("deck-16", x - h, x + h, y - h, y + h)
    )
  );
}

/** The stern towers' tops: the FlowRider to starboard, the pool and loungers to port. */
function towerTopBlockers(): Blocker[] {
  const { atX, flowRider, pool, loungers } = ICON_TOWER_TOPS;
  const ty = upEdge(atX) - ICON_TOWER_WIDTH / 2;
  return [
    pad("deck-16", { c: [flowRider.x, 0], size: flowRider.size }, -ty),
    pad("deck-16", { c: [pool.x, 0], size: pool.size }, ty),
    pad("deck-16", { c: [loungers.x, 0], size: loungers.size }, ty),
  ];
}

/**
 * The boats in their davits, out to her rail (one box a boat, tagged with
 * its index: the walker skips it once the boat is lowered). The recipe's
 * `recessBoats`: each boat's outboard side 0.35 m in from her edge.
 */
function boatBlockers(): Blocker[] {
  const { length, beam } = ICON_BOAT;
  return ICON_BOATS.map((b) => {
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
  const { fromX, count } = ICON_LIFERAFT_RACKS;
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

const FUNNEL_X = icon.funnels[0].x;

const blockers: Blocker[] = [
  // Deck 16: the pool deck's house (its roof is the sun deck).
  box(
    "deck-16",
    ICON_HOUSE.fromX,
    ICON_HOUSE.toX,
    -ICON_HOUSE.halfWidth,
    ICON_HOUSE.halfWidth
  ),
  // The water park.
  ...slideBlockers(),
  pad("deck-16", ICON_PARK_POOL),
  ...thrillLegs(),
  ...towerTopBlockers(),
  // The sun deck: the twin funnels' feet, the pools, hot tubs and loungers,
  // the signs' fins at its sides, the radar mast, the radomes.
  ...SIDES.map((s) =>
    box(
      "sun-deck",
      FUNNEL_X - ICON_FUNNEL_TWIN.semiA,
      FUNNEL_X + ICON_FUNNEL_TWIN.semiA,
      s * ICON_FUNNEL_TWIN.twinY - ICON_FUNNEL_TWIN.semiB,
      s * ICON_FUNNEL_TWIN.twinY + ICON_FUNNEL_TWIN.semiB
    )
  ),
  ...[
    ...ICON_SUN_DECK.pools,
    ...ICON_SUN_DECK.hotTubs,
    ...ICON_SUN_DECK.loungers,
  ].map((p) => pad("sun-deck", p)),
  ...SIDES.map((s) => {
    const y = s * (ICON_HOUSE.halfWidth - ICON_SIGN.inset);
    const half = (ICON_SIGN.size + 1) / 2;
    return box(
      "sun-deck",
      ICON_SIGN.x - half,
      ICON_SIGN.x + half,
      y - ICON_SIGN.thick / 2,
      y + ICON_SIGN.thick / 2
    );
  }),
  // The radar mast's two legs (its yards are overhead).
  box("sun-deck", ICON_MAST_X - 0.3, ICON_MAST_X + 0.3, -1.9, 1.9),
  ...ICON_RADOMES.map((d) => circle("sun-deck", d.x, d.y, d.r)),
  // The boat decks: her boats and the liferaft racks.
  ...boatBlockers(),
  ...raftBlockers(),
];

const sideName = (s: 1 | -1) => (s > 0 ? "port" : "starboard");
const boatDeckOf = (s: 1 | -1) => (s > 0 ? "boat-deck-p" : "boat-deck-s");
/** Beside the house's side on deck 16 (a door in its wall). */
const BY_HOUSE_Y = ICON_HOUSE.halfWidth + 0.7;
/** On the roof, inside its rail. */
const ROOF_STAIR_Y = ROOF_HW - 1.1;
/** A stair door in the recess wall on one side's boat deck, at x. */
function recessDoor(x: number, s: 1 | -1): V2 {
  return [x, s * (edge(x) - ICON_RECESS_INSET + 0.4)];
}
/** Where the stairs up to the roof and the stair towers stand along the house. */
const ROOF_STAIR_XS = [-60, 40] as const;
const TOWER_XS = [-80, 20] as const;

const stairs: Stair[] = [
  // Up to the roof beside the house, aft and forward, each side.
  ...ROOF_STAIR_XS.flatMap((x, k) =>
    SIDES.map((s): Stair => ({
      id: `sun-stair-${k === 0 ? "aft" : "fwd"}-${sideName(s)}`,
      from: { area: "deck-16", at: [x, s * BY_HOUSE_Y] },
      to: { area: "sun-deck", at: [x, s * ROOF_STAIR_Y] },
      widthM: 1.2,
    }))
  ),
  // Up from the water park at the house's after end.
  {
    id: "sun-stair-park",
    from: { area: "deck-16", at: [ICON_HOUSE.fromX - 1.5, 0] },
    to: { area: "sun-deck", at: [ICON_HOUSE.fromX + 2.5, 0] },
    widthM: 1.2,
  },
  // The stair towers down to the boat deck each side.
  ...TOWER_XS.flatMap((x, k) =>
    SIDES.map((s): Stair => ({
      id: `${k === 0 ? "aft" : "fwd"}-tower-${sideName(s)}`,
      from: { area: "deck-16", at: [x, s * BY_HOUSE_Y] },
      to: { area: boatDeckOf(s), at: recessDoor(x, s) },
      widthM: 1.0,
    }))
  ),
];

/** The middle of the promenade beside the boats on one side, at x. */
const promenadeY = (x: number, s: 1 | -1) =>
  s * (edge(x) - (ICON_RECESS_INSET + 0.35 + ICON_BOAT.beam) / 2);
/** A boat near midships, for the Lifeboats spot (starboard, so its index is low). */
const MID_BOAT = ICON_BOATS.find((b) => b.side === "starboard" && b.x > -10)!;

/**
 * Deck spots for the Places panel (her sister's too, so none names
 * anything only the Icon has): the pool deck on the roof looking across
 * the big pool, the water park among the slides, a stern tower's top by
 * its pool, the glass dome's foot, and the starboard promenade beside a
 * lifeboat.
 */
export const ICON_SPOTS: readonly DeckSpot[] = [
  {
    id: "pool",
    label: "Pool deck",
    icon: "pool",
    area: "sun-deck",
    at: [-40, -16],
    yaw: Math.PI / 2,
  },
  {
    id: "slides",
    label: "Water slides",
    icon: "deck",
    area: "deck-16",
    at: [-110, -2],
    yaw: Math.PI,
  },
  {
    id: "stern",
    label: "Stern",
    icon: "stern",
    area: "deck-16",
    at: [-154, 20],
    yaw: Math.PI,
  },
  {
    id: "dome",
    label: "Glass dome",
    icon: "bow",
    area: "deck-16",
    at: [ICON_HOUSE.toX + 1, 0],
    yaw: 0,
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

export const ICON_WALK: WalkMap = {
  ship: "icon",
  areas,
  blockers,
  stairs,
  // On the roof, aft of the big pool, facing it (and the bow).
  spawn: { area: "sun-deck", at: [-56, 0], yaw: 0 },
  // Her lean (spec RB4: the Poseidon's flags): eyes along her own up, the
  // heel feel, the swimmer kept off her superstructure as she rolls, and
  // walking ends at 30°, into the sea.
  eyesShipUp: true,
  heelFeel: true,
  swimAroundSuperstructure: true,
  walkEndsAtHeelDeg: 30,
};

/** Deck 16's after and forward ends, for the tests. */
export const ICON_DECK16_X: readonly [number, number] = [
  ICON_DECK16_RAIL_AFT_X,
  ICON_DECK16_FWD_X,
];
