import { BALLROOM, poseidon } from "../ships/poseidon";
import {
  BALLROOM_C,
  BALLROOM_APOTHEM_M,
  BALLROOM_DOME,
  BALLROOM_EAVES_M,
  BALLROOM_DOOR_DEGS,
  HOUSE_HALF_Y,
  POSEIDON_INTERIOR,
} from "../interior/poseidon";
import { deckRoomWalk } from "../interior/merge";
import { deckEdgeOf, sidedOutline } from "./deckEdge";
import type {
  Blocker,
  DeckSpot,
  Stair,
  UpsideDownWalk,
  V2,
  WalkArea,
  WalkMap,
} from "./types";

/**
 * The Poseidon's open decks as they stand before the wave, where
 * components/shipwreck/model/poseidonRecipe.ts draws them (`poseidonMap.test.ts`
 * checks the edge, the house, the funnel, the mast, the radome and the
 * ballroom's drum against the recipe). Her decks are flat; heights are her
 * game decks (`spec.decks`, 2.8 m apart).
 *
 * - `deck-12`: the open deck over her balconies, x -110..98 (the model's
 *   tiers there), round the ballroom's drum, the pool deck's house, forward
 *   to the bridge's radar mast and a radome. Her sides are rails over the
 *   decks below, so they are walls, not sea railings.
 * - `sun-deck` (deck 14): the roof of the pool deck's house, x -111.8..-24.2,
 *   half-width 13.9: two pools and, aft, the funnel's foot.
 * - `ballroom` (deck 12): the round glass room, from her interior (the one
 *   place its plan is written); a deck room, walked at deck speed.
 *
 * Stairs: a glass door each at the bow, stern and each side of the ballroom,
 * and a flight up to the sun deck on each side of the house.
 *
 * Rulings: the boat recess on deck 4 is only 4.8 m deep, so the boats leave
 * no promenade; deck 4 is left out (a follow-up with the recess deepened, as
 * the Concordia's was). Her lean: from 8° walking uphill is slower and a
 * drift carries you downhill; her rooms close at 20° and deck walking ends at
 * 30° (the wave rolls her 190° in 25 s).
 */

const STERN_X = poseidon.stations[0].x;
/** Her drawn deck edge (the same hull plan as the Concordia's). */
const edge = deckEdgeOf(poseidon, { fromX: STERN_X, exponent: 2 });
const RAIL_INSET = 0.1;

/** Deck 11's forward tier rounds its front over this length (`balconyTiers`). */
const ROUND_FWD_M = 18;
const DECK_11_FWD_END = 103;
/** The tier's half-width at x: her edge, rounded at the front. */
function tierHalfWidth(x: number): number {
  const r0 = DECK_11_FWD_END - ROUND_FWD_M;
  const e = edge(x);
  if (x <= r0) return e;
  const t = Math.min(1, (x - r0) / ROUND_FWD_M);
  return e * Math.sqrt(Math.max(0, 1 - t * t));
}
const deck12Rail = (x: number) => Math.max(0.5, tierHalfWidth(x) - RAIL_INSET);

/** The deck's ends (the model's tiers). */
export const DECK_12_X: readonly [number, number] = [-110, 98];
/** The pool deck's house (the model's `deck-12-aft`, `topAft`). */
export const HOUSE_X: readonly [number, number] = [-112, -24];
const SUN_HALF_WIDTH = 13.9;

function sided(
  id: string,
  deck: string,
  x0: number,
  x1: number,
  halfWidth: (x: number) => number
): WalkArea {
  const s = sidedOutline(halfWidth, x0, x1);
  return {
    id,
    deck,
    outline: s.outline,
    wallEdges: s.outline.map((_, i) => i),
  };
}

/** The ballroom, from her interior. */
const hall = deckRoomWalk(POSEIDON_INTERIOR);

const areas: WalkArea[] = [
  sided("deck-12", "12", DECK_12_X[0], DECK_12_X[1], deck12Rail),
  sided(
    "sun-deck",
    "14",
    HOUSE_X[0] + 0.2,
    HOUSE_X[1] - 0.2,
    () => SUN_HALF_WIDTH
  ),
  ...hall.areas,
];

function box(area: string, x0: number, x1: number, y0: number, y1: number) {
  return { kind: "box", area, min: [x0, y0], max: [x1, y1] } as const;
}
function circle(area: string, x: number, y: number, r: number) {
  return { kind: "circle", area, at: [x, y] as V2, r } as const;
}

/** The funnel's casing on the sun deck, raked back 15°: its foot's oval (8 × 4.4 m semi-axes) with room for the lean. */
const FUNNEL_X = poseidon.funnels[0].x;
const FUNNEL_HALF = { x: 8.6, y: 4.8 };
/** The two pools' flat basins (the model's boxes on deck 14). */
const POOLS = [
  { c: [-98, 0], size: [12, 8] },
  { c: [-40, 6], size: [6, 4] },
] as const;
/** The radar mast's legs and its yard, and the radome (the recipe's). */
export const MAST_X = 96;
export const RADOME = { x: 86, y: 0, r: 2.2 } as const;
/** The ballroom's drum on the open deck (the model's `ballR`). */
export const DRUM_R =
  Math.min(BALLROOM.halfBreadthM, (BALLROOM.toX - BALLROOM.fromX) / 2) - 0.6;

const blockers: Blocker[] = [
  // The pool deck's house: you go in by its doors.
  box("deck-12", HOUSE_X[0], HOUSE_X[1], -HOUSE_HALF_Y, HOUSE_HALF_Y),
  // The ballroom's drum.
  circle("deck-12", BALLROOM_C[0], BALLROOM_C[1], DRUM_R),
  // The bridge's radar mast and the radome.
  box("deck-12", MAST_X - 0.5, MAST_X + 0.5, -2.1, 2.1),
  circle("deck-12", RADOME.x, RADOME.y, RADOME.r),
  // The sun deck: the funnel and the pools.
  box(
    "sun-deck",
    FUNNEL_X - FUNNEL_HALF.x,
    FUNNEL_X + FUNNEL_HALF.x,
    -FUNNEL_HALF.y,
    FUNNEL_HALF.y
  ),
  ...POOLS.map((p) =>
    box(
      "sun-deck",
      p.c[0] - p.size[0] / 2,
      p.c[0] + p.size[0] / 2,
      p.c[1] - p.size[1] / 2,
      p.c[1] + p.size[1] / 2
    )
  ),
  // The ballroom: its tables, from her interior.
  ...hall.blockers,
];

const SIDES = [1, -1] as const;
const DOOR_OUT_M = 2.0;
const DOOR_IN_M = 1.4;
const polar = (deg: number, r: number): V2 => [
  BALLROOM_C[0] + r * Math.cos((deg * Math.PI) / 180),
  r * Math.sin((deg * Math.PI) / 180),
];
const DOOR_NAMES = ["fwd", "port", "aft", "starboard"] as const;

const stairs: Stair[] = [
  // The ballroom's glass doors, a short step each.
  ...BALLROOM_DOOR_DEGS.map((deg, i): Stair => ({
    id: `ballroom-${DOOR_NAMES[i]}`,
    from: {
      area: "deck-12",
      at: polar(deg, BALLROOM_APOTHEM_M + DOOR_OUT_M),
    },
    to: { area: "ballroom", at: polar(deg, BALLROOM_APOTHEM_M - DOOR_IN_M) },
    widthM: 2,
  })),
  // Up to the sun deck, one each side of the house.
  ...SIDES.map((s): Stair => ({
    id: `sun-stair-${s > 0 ? "port" : "starboard"}`,
    from: { area: "deck-12", at: [-60, s * 16] },
    to: { area: "sun-deck", at: [-60, s * 12.4] },
    widthM: 1.2,
  })),
];

/**
 * Deck spots for the Places panel: the ballroom's middle looking aft across
 * the dance floor, the open deck looking at her dome, the bow, the pool and
 * the stern.
 */
export const POSEIDON_SPOTS: readonly DeckSpot[] = [
  {
    id: "ballroom",
    label: "Ballroom",
    icon: "ballroom",
    area: "ballroom",
    at: [BALLROOM_C[0] + 10, 0],
    yaw: Math.PI,
  },
  {
    id: "dome",
    label: "Dome deck",
    icon: "deck",
    area: "deck-12",
    at: [30, -8],
    yaw: 2.7,
  },
  {
    id: "pool",
    label: "Pool deck",
    icon: "pool",
    area: "sun-deck",
    at: [-88, 0],
    yaw: Math.PI,
  },
  {
    id: "bow",
    label: "Bow",
    icon: "bow",
    area: "deck-12",
    at: [92, 8],
    yaw: 0,
  },
  {
    id: "stern",
    label: "Stern",
    icon: "stern",
    area: "sun-deck",
    at: [-108, 9.5],
    yaw: Math.PI,
  },
];

/**
 * The ballroom keel up: you stand on a glass floor across the dome's foot
 * (the old ceiling, 5.1 m over the dance floor), the dome's bowl below you
 * and the dance floor, tables and chairs hanging overhead. It opens once she
 * is within 15° of keel up and her keel is out of the sea, while the water,
 * a ruling (`waterRise`, never the sim's box fill, which her real night
 * floods by 18 s), is under a knee over the glass.
 */
const UPSIDE_DOWN: UpsideDownWalk = {
  room: "ballroom",
  label: "Upside-down ballroom",
  // 165: at 115° (when it first could open) the glass floor is tilted 65° and
  // its low edge is far under the ruled (level) water.
  opensAtHeelDeg: 165,
  deck: "12",
  glassRaiseM: BALLROOM_EAVES_M,
  centre: BALLROOM_C,
  radiusM: BALLROOM_DOME.a - 2,
  sides: 24,
  dome: { a: BALLROOM_DOME.a, rise: BALLROOM_DOME.rise },
  waterRise: {
    settledAtS: poseidon.wave?.rollS ?? 0,
    points: [
      { afterS: 0, overGlassM: -4 },
      // The glass floor is covered at about 2 minutes, the waist (1 m) at
      // about 3.5, so there are minutes to walk it.
      { afterS: 120, overGlassM: 0 },
      { afterS: 210, overGlassM: 1 },
      { afterS: 300, overGlassM: 3 },
    ],
  },
  start: [BALLROOM_C[0] - 6, 0],
  startYaw: 0,
};

export const POSEIDON_WALK: WalkMap = {
  ship: "poseidon",
  areas,
  blockers,
  stairs,
  // Facing the ballroom's dome from the bow side.
  spawn: { area: "deck-12", at: [40, 0], yaw: Math.PI },
  // Her lean (the Concordia's flags): eyes along her own up, the heel feel,
  // the swimmer kept off her superstructure once she rolls, and walking
  // ends at 30°, into the sea.
  eyesShipUp: true,
  heelFeel: true,
  swimAroundSuperstructure: true,
  walkEndsAtHeelDeg: 30,
  upsideDown: UPSIDE_DOWN,
};
