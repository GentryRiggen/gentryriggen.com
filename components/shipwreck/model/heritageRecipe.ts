import { HOUSE_FWD_X } from "@/lib/shipwreck/ships/heritage";
import type { HullStation, ShipSpec } from "@/lib/shipwreck/ships/types";
import { SIDES, cruiseFrame, type CruiseFrame } from "./cruiseKit";
import { createHullSurface } from "./hullSurface";
import { NAME_STERN_UV } from "./nameLayout";
import {
  hash01,
  type Block,
  type BoatRecipe,
  type BoxPart,
  type DavitRecipe,
  type FretBay,
  type FretPost,
  type FunnelRecipe,
  type LightSpot,
  type MastRecipe,
  type NameBoard,
  type Placement,
  type ShipLayout,
  type ShipPaint,
  type ShipRecipe,
  type V3,
  type Wire,
} from "./titanicRecipe";

/**
 * The American Heritage's details (2015; American Cruise Lines' stern
 * paddlewheeler, as she was at the Thalia Street Wharf on 13 November
 * 2026): built on her data (`heritage.ts`: her hull, five decks, houses
 * and stack), from her photographs (README, "The American Heritage").
 * Her name only: no company marks.
 *
 * Her look: a low black hull with a red-brown bottom, the main deck's
 * white house set in from her side behind a walkway; four white tiers
 * over it (decks 2–5), each deck's edge a white fascia with a thin red
 * and a navy stripe, carried on turned posts with gingerbread brackets
 * and fenced by white balustrades (`fretwork`, instanced); stateroom
 * doors behind the balconies; the tiers' fronts rounded and stepping
 * back over her open foredeck; the pilothouse forward on deck 5 under
 * its red scrolled crest; two black stacks with crown tops abaft it; a
 * radar mast and a white dome; the red paddlewheel standing clear abaft
 * her transom on its arms from the main deck; the landing stage's boom on the foredeck; a skiff
 * in davits aft on deck 5; life floats on the sun deck; a red board with
 * gold letters high on both sides near the front, and her name in white
 * on both bows.
 *
 * Rulings (ours, from the photographs; every number here):
 * - The drawn hull stops at her main deck (3.6 m): her data's stations
 *   carry the main-deck house's walls up to deck 2 (the sim's side), which
 *   the model draws as a white house over a black hull instead. Drawing
 *   only; the sim keeps its offsets.
 * - Each deck's floor is a slab `SLAB` m deep, out to her full beam
 *   (`DECK_HW`, the photographs' balconies flush with her side) from
 *   `SLAB_AFT` (over the wheel) to a rounded front (`SLAB_FWD`, rounded
 *   over `FRONT_R`), stepping back 2 m a deck over the foredeck.
 * - The houses behind the balconies are her data's boxes (`heritage.ts`
 *   superstructure); the main deck's from `MAIN_HOUSE_AFT` (abaft it the
 *   wheel's well) to her data's `HOUSE_FWD_X`, its walls 1 m in.
 * - Posts every `POST_PITCH` m (a stateroom), one stateroom door or
 *   window between each pair.
 * - The wheel: `WHEEL_R` m radius, `WHEEL_W` m wide, its axle at the main
 *   deck, standing whole abaft her transom (`WHEEL_CLEAR` m clear of it,
 *   as her photographs show it) on two arms along the main deck, braced
 *   from deck 2's after edge, its bearings and the hydraulic motor at
 *   their ends; twelve buckets, four flanges of twelve arms. Its after
 *   edge is 3 m past her 90 m overall (`HERITAGE_WHEEL_AFT_X`): the model
 *   is 93 m with it. It does not turn (she is moored; the model's parts
 *   are merged).
 * - Stacks 0.45 m round, `STACK_Y` either side of her centre line on her
 *   data's stack x; crown tops of ten flared leaves.
 * - Lifesaving fit unsourced: ten life floats on the sun deck and one
 *   skiff in davits aft on deck 5.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel.
 */

// Paint (sRGB), ours from her photographs.
export const HERITAGE_WHITE = 0xf2f0ea;
const DECK_GREY = 0xc4c1b8;
const MAIN_DECK = 0x6e706c;
const SUN_DECK = 0x9aa197;
const PUTTING_GREEN = 0x4f7a3c;
export const HERITAGE_RED = 0xa3262a;
export const HERITAGE_NAVY = 0x1d2a4c;
const BLACK = 0x1c1c1c;
const BOTTOM = 0x6b2a1f;
const GOLD = 0xd8b04a;
export const WHEEL_RED = 0xb02a2a;
const WHEEL_HUB = 0x5a1c1c;
const FLOAT_ORANGE = 0xc8682e;
const SCANNER = 0x2a2b2e;
const ROOF_GREY = 0x8d8f8c;
const STAIR_GREY = 0xb9b7b0;

/** Her own paint (`acl-2026`). */
export const HERITAGE_PAINT: ShipPaint = {
  funnel: BLACK,
  funnelTop: BLACK,
  // The red stripe along her main deck's edge.
  sheerLine: HERITAGE_RED,
  name: "AMERICAN HERITAGE",
  // No port under her name; the boards show the stern row alone.
  port: "",
  letters: {
    // White on her black bows; the gold board's letters are the stern row.
    bow: HERITAGE_WHITE,
    stern: GOLD,
    font: "serif",
    condensed: true,
  },
  mast: BLACK,
  hull: { topsides: BLACK, bottom: BOTTOM, relief: 0.25 },
  boat: { hull: HERITAGE_WHITE, bottom: 0x8a8f94 },
  fittings: HERITAGE_WHITE,
  vent: HERITAGE_WHITE,
};

/** Deck slabs: depth, half-width, after end, each deck's rounded front. */
const SLAB = 0.35;
const DECK_HW = 8.0;
const SLAB_AFT = -44.0;
const FRONT_R = 7.0;
export const SLAB_FWD: Readonly<Record<string, number>> = {
  "Deck 2": 38.5,
  "Deck 3": 36.5,
  "Deck 4": 34.5,
  "Deck 5": 33.0,
};
/** Her four balcony tiers, bottom up (deck 5's an open promenade). */
export const HERITAGE_TIERS = ["Deck 2", "Deck 3", "Deck 4", "Deck 5"] as const;
/** The main deck's house: after end (the wheel's well abaft it). */
const MAIN_HOUSE_AFT = -40.5;
const MAIN_HOUSE_HW = 7.0;
/** The houses' rounded fronts. */
const HOUSE_R = 6.0;
/** Posts' pitch (a stateroom) and how far in from a slab's edge. */
const POST_PITCH = 2.9;
const POST_IN = 0.12;
/** The paddlewheel (header). */
export const WHEEL_R = 2.5;
export const WHEEL_W = 7.0;
/** The wheel's gap to her transom, and its axle's x (header). */
export const WHEEL_CLEAR = 0.5;
const WHEEL_BUCKETS = 12;
const WHEEL_FLANGES = [-3.4, -1.15, 1.15, 3.4];
/** Her stacks either side of the centre line. */
const STACK_Y = 2.0;
const STACK_R = 0.45;
/** The landing stage's boom: its mast on the foredeck. */
const BOOM_MAST_X = 39.0;

/** The wheel's axle: `WHEEL_CLEAR` abaft her transom (`stern`, her
 *  hull's after end) and its radius more. */
export function heritageWheelX(stern: number): number {
  return stern - WHEEL_CLEAR - WHEEL_R;
}

/** Her data's stations cut at her main deck (header): the drawn hull. */
function hullStations(spec: ShipSpec): HullStation[] {
  return spec.stations.map((s) => ({
    ...s,
    offsets: s.offsets.filter(([z]) => z <= spec.depth + 1e-6),
  }));
}

/** A point on a slab's outline: straight sides, then the rounded front. */
interface OutlinePoint {
  x: number;
  y: number;
  /** The rail's direction there (radians about z). */
  yaw: number;
}

/**
 * Posts' places along one side of a deck's edge, from `x0` aft to the tip
 * of its front (rounded over `R`, `hw` its half-width), `inset` in from
 * the edge: the straight run every `POST_PITCH` from `x0`, then four
 * bays round the quarter ellipse to the middle of the front.
 */
function outline(
  x0: number,
  x1: number,
  hw: number,
  R: number,
  inset: number,
  s: 1 | -1
): OutlinePoint[] {
  const out: OutlinePoint[] = [];
  const straightEnd = x1 - R;
  for (let x = x0; x < straightEnd - 0.6; x += POST_PITCH)
    out.push({ x, y: s * (hw - inset), yaw: 0 });
  const a = R - inset;
  const b = hw - inset;
  for (let k = 0; k <= 4; k += 1) {
    const t = (k / 4) * (Math.PI / 2);
    out.push({
      x: straightEnd + a * Math.sin(t),
      y: s * b * Math.cos(t),
      yaw: Math.atan2(-s * b * Math.sin(t), a * Math.cos(t)),
    });
  }
  return out;
}

export function heritageRecipe(
  spec: ShipSpec,
  // One real paint (her fun paints are painted over it by `recipeFor`).
  _livery: string = "acl-2026"
): ShipRecipe {
  void _livery;
  const base = cruiseFrame(spec);
  const hull = createHullSurface({
    stations: hullStations(spec),
    sheerZ: spec.sheerZ,
  });
  const frame: CruiseFrame = {
    ...base,
    hull,
    edge: (x) => hull.topHalfBreadth(x),
  };
  const { deckIndex, deckZ, Z, edge } = frame;
  const paint = HERITAGE_PAINT;
  const stern = hull.xMin;
  const stem = hull.xMax;
  const box = (id: string) => {
    const b = spec.superstructure.find((s) => s.id === id);
    if (!b) throw new Error(`no box ${id}`);
    return b;
  };
  const MAIN = "Main";
  const zMain = Z(MAIN);
  const tierH = Z("Deck 2") - zMain;

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: HOUSE_FWD_X,
    poopTo: stern,
    bridgeDeckFrom: SLAB_AFT,
    bridgeDeckTo: SLAB_FWD["Deck 2"],
    boatDeckFrom: SLAB_AFT,
    boatDeckTo: SLAB_FWD["Deck 5"],
    promenadeEnclosedFrom: stem,
    aHouseInset: DECK_HW - MAIN_HOUSE_HW,
    // Red-brown from her waterline down, black above: no boot-top.
    loadWaterline: spec.draught,
    bootTop: 0,
  };

  // -------------------------------------------------------------------------
  // Tiers: the main deck's floor and house; each deck's slab with its
  // white fascia, red and navy stripes; the houses behind the balconies;
  // deck 5's house (the sun deck on its roof) and the pilothouse.
  const blocks: Block[] = [
    {
      id: "main-deck",
      x0: stern + 0.05,
      x1: stem - 0.3,
      deck: MAIN,
      dz: -0.02,
      h: 0.02,
      wall: "white",
      wallColor: MAIN_DECK,
      roof: "paint",
      roofColor: MAIN_DECK,
      ends: false,
    },
    {
      id: "main-house",
      x0: MAIN_HOUSE_AFT,
      x1: HOUSE_FWD_X,
      deck: MAIN,
      h: tierH - SLAB,
      halfWidth: MAIN_HOUSE_HW,
      roundFwd: 2,
      wall: "white",
      wallColor: HERITAGE_WHITE,
      roof: "none",
    },
  ];
  for (const deck of HERITAGE_TIERS) {
    const x1 = SLAB_FWD[deck];
    blocks.push({
      id: `slab-${deck}`,
      x0: SLAB_AFT,
      x1,
      deck,
      dz: -SLAB,
      h: SLAB,
      halfWidth: DECK_HW,
      roundFwd: FRONT_R,
      wall: "white",
      wallColor: HERITAGE_WHITE,
      roof: "paint",
      roofColor: DECK_GREY,
      under: true,
    });
    // The stripes just proud of the fascia: red over navy.
    const g = 0.015;
    for (const [id, dz, color] of [
      ["red", -0.13, HERITAGE_RED],
      ["navy", -0.26, HERITAGE_NAVY],
    ] as const)
      blocks.push({
        id: `stripe-${id}-${deck}`,
        x0: SLAB_AFT - g,
        x1: x1 + g,
        deck,
        dz,
        h: 0.1,
        halfWidth: DECK_HW + g,
        roundFwd: FRONT_R + g,
        wall: "white",
        wallColor: color,
        roof: "none",
      });
  }
  // The houses behind the balconies, decks 2–4 (her data's boxes).
  for (const [id, deck] of [
    ["deck2", "Deck 2"],
    ["deck3", "Deck 3"],
    ["deck4", "Deck 4"],
  ] as const) {
    const b = box(id);
    blocks.push({
      id: `house-${deck}`,
      x0: b.fromX,
      x1: b.toX,
      deck,
      h: tierH - SLAB,
      halfWidth: b.halfBreadthM,
      roundFwd: HOUSE_R,
      wall: "white",
      wallColor: HERITAGE_WHITE,
      roof: "none",
    });
  }
  const d5 = box("deck5");
  const pilot = box("pilothouse");
  const d5HW = d5.halfBreadthM ?? 5.5;
  const pilotHW = pilot.halfBreadthM ?? 4.5;
  const pilotH = pilot.topZ - (pilot.baseZ ?? Z("Deck 5"));
  blocks.push(
    {
      id: "house-Deck 5",
      x0: d5.fromX,
      x1: d5.toX,
      deck: "Deck 5",
      h: d5.topZ - (d5.baseZ ?? Z("Deck 5")),
      halfWidth: d5HW,
      roundFwd: 3,
      wall: "white",
      wallColor: HERITAGE_WHITE,
      roof: "paint",
      roofColor: SUN_DECK,
    },
    {
      id: "stripe-red-sun-deck",
      x0: d5.fromX - 0.015,
      x1: d5.toX + 0.015,
      deck: "Deck 5",
      dz: d5.topZ - Z("Deck 5") - 0.14,
      h: 0.1,
      halfWidth: d5HW + 0.015,
      roundFwd: 3.015,
      wall: "white",
      wallColor: HERITAGE_RED,
      roof: "none",
    },
    {
      id: "pilothouse",
      x0: pilot.fromX,
      x1: pilot.toX,
      deck: "Deck 5",
      h: pilotH,
      halfWidth: pilotHW,
      roundFwd: 2.5,
      wall: "white",
      wallColor: HERITAGE_WHITE,
      roof: "none",
    },
    {
      id: "pilothouse-roof",
      x0: pilot.fromX - 0.4,
      x1: pilot.toX + 0.5,
      deck: "Deck 5",
      dz: pilotH,
      h: 0.25,
      halfWidth: pilotHW + 0.4,
      roundFwd: 2.9,
      wall: "white",
      wallColor: HERITAGE_RED,
      roof: "paint",
      roofColor: ROOF_GREY,
      under: true,
    }
  );
  const pilotRoofZ = Z("Deck 5") + pilotH + 0.25;

  // -------------------------------------------------------------------------
  // Her gingerbread: posts under each deck's edge (the main deck's on
  // her walkway, clamped inside her side), balustrades along every edge
  // and across the stern; the foredeck's rail open at the bow.
  const posts: FretPost[] = [];
  const bays: FretBay[] = [];
  const postH = tierH - SLAB;
  const railFrom = SLAB_AFT + POST_IN;
  /** Bays joining a run of feet, in order. */
  const run = (pts: V3[]) => {
    for (let i = 0; i < pts.length - 1; i += 1)
      bays.push({ a: pts[i], b: pts[i + 1] });
  };
  /** A deck's balcony: its outline both sides, posts if `post`, and the
   *  stern across. */
  const balcony = (deck: string, slabDeck: string, post: boolean) => {
    const z = Z(deck);
    const x1 = SLAB_FWD[slabDeck];
    for (const s of SIDES) {
      const pts = outline(railFrom, x1, DECK_HW, FRONT_R, POST_IN, s);
      // The tip is shared: draw it from port only.
      const feet = pts.map((p): V3 => [p.x, p.y, z]);
      run(feet);
      if (post)
        for (const p of s > 0 ? pts : pts.slice(0, -1))
          posts.push({ p: [p.x, p.y, z], h: postH, yaw: p.yaw });
    }
    // Across the stern, starboard to port.
    const hw = DECK_HW - POST_IN;
    const n = Math.ceil((2 * hw) / POST_PITCH);
    const across: V3[] = [];
    for (let i = 0; i <= n; i += 1)
      across.push([railFrom, -hw + (2 * hw * i) / n, z]);
    run(across);
    if (post)
      for (const p of across.slice(1, -1))
        posts.push({ p, h: postH, yaw: Math.PI / 2 });
  };
  // Decks 2–4: posts carry the deck over; deck 5 open (rails only).
  balcony("Deck 2", "Deck 2", true);
  balcony("Deck 3", "Deck 3", true);
  balcony("Deck 4", "Deck 4", true);
  balcony("Deck 5", "Deck 5", false);
  // The main deck: posts under deck 2's edge, inside her side; her
  // walkway's rail to the house's front, then the foredeck's along her
  // side, open at the bow for the landing stage.
  {
    const inside = (x: number, y: number) =>
      Math.sign(y) * Math.min(Math.abs(y), edge(x) - POST_IN);
    for (const s of SIDES) {
      const pts = outline(
        railFrom + POST_PITCH,
        SLAB_FWD["Deck 2"],
        DECK_HW,
        FRONT_R,
        POST_IN,
        s
      ).filter((p) => p.x > MAIN_HOUSE_AFT - 0.6 && Math.abs(p.y) > 0.5);
      for (const p of pts)
        posts.push({
          p: [p.x, inside(p.x, p.y), zMain],
          h: postH,
          yaw: p.yaw,
        });
      const walk: V3[] = [];
      for (let x = MAIN_HOUSE_AFT; x < HOUSE_FWD_X; x += POST_PITCH)
        walk.push([x, inside(x, s * DECK_HW), zMain]);
      for (let x = HOUSE_FWD_X; x <= stem - 2.4; x += 2.2)
        walk.push([x, s * (edge(x) - POST_IN), zMain]);
      run(walk);
    }
  }
  // The sun deck on deck 5's house: a rail round its roof.
  {
    const z = d5.topZ;
    const hw = d5HW - POST_IN;
    const x0 = d5.fromX + POST_IN;
    const x1 = d5.toX - 4.2;
    for (const s of SIDES) {
      const pts: V3[] = [];
      for (let x = x0; x < x1; x += POST_PITCH) pts.push([x, s * hw, z]);
      pts.push([x1, s * hw, z]);
      run(pts);
    }
    for (const x of [x0, x1]) {
      const across: V3[] = [];
      for (let i = 0; i <= 4; i += 1) across.push([x, -hw + (hw * i) / 2, z]);
      run(across);
    }
  }

  // -------------------------------------------------------------------------
  // Lights: a stateroom door between each pair of posts, decks 2–4 (its
  // window on the main deck and deck 5), the fronts' lounge windows, the
  // pilothouse's band of windows.
  const lights: LightSpot[] = [];
  let serial = 0;
  const pane = (p: V3, n: V3, w: number, h: number, deck: string) =>
    lights.push({
      kind: "window",
      p: [p[0] + n[0] * 0.03, p[1] + n[1] * 0.03, p[2] + n[2] * 0.03],
      n,
      w,
      h,
      deck: deckIndex(deck),
      seed: hash01(serial++, 2015),
    });
  /** Windows round a rounded front (a quarter ellipse each side). */
  const front = (
    x1: number,
    R: number,
    hw: number,
    z: number,
    count: number,
    w: number,
    h: number,
    deck: string
  ) => {
    for (let i = 0; i < count; i += 1) {
      const phi = -1.2 + (2.4 * (i + 0.5)) / count;
      const x = x1 - R + R * Math.cos(phi);
      const y = hw * Math.sin(phi);
      const nx = Math.cos(phi) / R;
      const ny = Math.sin(phi) / hw;
      const l = Math.hypot(nx, ny);
      pane([x, y, z], [nx / l, ny / l, 0], w, h, deck);
    }
  };
  for (const s of SIDES) {
    // The main deck's house: a window a stateroom.
    for (
      let x = MAIN_HOUSE_AFT + POST_PITCH / 2;
      x < HOUSE_FWD_X - 2.5;
      x += POST_PITCH
    )
      pane([x, s * MAIN_HOUSE_HW, zMain + 1.55], [0, s, 0], 1.3, 1.15, MAIN);
    // Decks 2–4: a balcony door a stateroom, in the house's straight run.
    for (const [id, deck] of [
      ["deck2", "Deck 2"],
      ["deck3", "Deck 3"],
      ["deck4", "Deck 4"],
    ] as const) {
      const b = box(id);
      const hw = b.halfBreadthM ?? DECK_HW - 1.5;
      for (
        let x = railFrom + POST_PITCH / 2;
        x < b.toX - HOUSE_R - 0.8;
        x += POST_PITCH
      ) {
        if (x < b.fromX + 0.8) continue;
        pane([x, s * hw, Z(deck) + 1.15], [0, s, 0], 1.5, 2.0, deck);
      }
    }
    // Deck 5's house: windows.
    for (let x = d5.fromX + POST_PITCH / 2; x < d5.toX - 3.2; x += POST_PITCH)
      pane([x, s * d5HW, Z("Deck 5") + 1.6], [0, s, 0], 1.6, 1.1, "Deck 5");
    // The pilothouse's sides.
    for (const x of [21.2, 22.8])
      pane([x, s * pilotHW, Z("Deck 5") + 2.0], [0, s, 0], 1.3, 1.2, "Deck 5");
  }
  // The fronts: the main deck's house, the lounges on decks 2–4, deck 5's
  // house and the pilothouse all round.
  front(HOUSE_FWD_X, 2, MAIN_HOUSE_HW, zMain + 1.55, 5, 1.6, 1.3, MAIN);
  for (const [id, deck] of [
    ["deck2", "Deck 2"],
    ["deck3", "Deck 3"],
    ["deck4", "Deck 4"],
  ] as const) {
    const b = box(id);
    front(
      b.toX,
      HOUSE_R,
      b.halfBreadthM ?? 6.5,
      Z(deck) + 1.2,
      7,
      1.9,
      1.9,
      deck
    );
  }
  front(d5.toX, 3, d5HW, Z("Deck 5") + 1.6, 4, 1.6, 1.1, "Deck 5");
  front(pilot.toX, 2.5, pilotHW, Z("Deck 5") + 2.1, 7, 1.25, 1.3, "Deck 5");
  // The houses' after ends, decks 2–4: doors to the stern balconies.
  for (const [id, deck] of [
    ["deck2", "Deck 2"],
    ["deck3", "Deck 3"],
    ["deck4", "Deck 4"],
  ] as const) {
    const b = box(id);
    for (const y of [-4.4, -1.5, 1.5, 4.4])
      pane([b.fromX, y, Z(deck) + 1.15], [-1, 0, 0], 1.5, 2.0, deck);
  }

  // -------------------------------------------------------------------------
  // Her two stacks side by side on deck 5's house, abaft the pilothouse:
  // black, a crown of flared leaves on each.
  const funnels: FunnelRecipe[] = spec.funnels.map((f, i) => ({
    index: i,
    x: f.x,
    twinY: STACK_Y,
    baseZ: f.baseZ,
    topZ: f.topZ,
    dummy: f.dummy,
    semiA: STACK_R,
    semiB: STACK_R,
    rake: 0,
    blackTop: 0.4,
    bands: [],
    pipes: [],
    hasWhistle: false,
  }));

  const boxes: BoxPart[] = [];
  // Each crown: a collar round the top and eight leaves flaring out.
  const crowns: { x: number; y: number; z: number }[] = [];
  for (const f of funnels)
    for (const s of SIDES) {
      crowns.push({ x: f.x, y: s * STACK_Y, z: f.topZ });
      for (let i = 0; i < 8; i += 1) {
        const a = ((i + 0.5) / 8) * Math.PI * 2;
        const r = STACK_R + 0.12;
        boxes.push({
          c: [
            f.x + r * Math.cos(a),
            s * STACK_Y + r * Math.sin(a),
            f.topZ + 0.55,
          ],
          size: [0.06, 0.16, 1.2],
          color: BLACK,
          yaw: a,
          pitch: -0.34,
        });
      }
    }

  // -------------------------------------------------------------------------
  // The pilothouse's red crest: a run of red waves round its roof's front
  // and along its sides, each rising slowly and breaking forward in a
  // white curl, tallest over the middle of the front.
  const slides: NonNullable<ShipRecipe["slides"]> = [];
  {
    const R = 2.9;
    const hw = pilotHW + 0.3;
    const x1 = pilot.toX + 0.4;
    const xBack = pilot.fromX + 1.2;
    // The roof's edge from the middle of the front back along the port
    // side, densely, then resampled every `STEP` m.
    const edgePts: [number, number][] = [];
    for (let k = 0; k <= 40; k += 1) {
      const t = (k / 40) * (Math.PI / 2);
      edgePts.push([x1 - R + R * Math.cos(t), hw * Math.sin(t)]);
    }
    edgePts.push([xBack, hw]);
    const dist = [0];
    for (let i = 1; i < edgePts.length; i += 1)
      dist.push(
        dist[i - 1] +
          Math.hypot(
            edgePts[i][0] - edgePts[i - 1][0],
            edgePts[i][1] - edgePts[i - 1][1]
          )
      );
    const total = dist[dist.length - 1];
    const at = (d: number): [number, number] => {
      let i = 1;
      while (i < dist.length - 1 && dist[i] < d) i += 1;
      const k = (d - dist[i - 1]) / Math.max(1e-6, dist[i] - dist[i - 1]);
      return [
        edgePts[i - 1][0] + (edgePts[i][0] - edgePts[i - 1][0]) * k,
        edgePts[i - 1][1] + (edgePts[i][1] - edgePts[i - 1][1]) * k,
      ];
    };
    const STEP = 0.25;
    const PERIOD = 1.8;
    // Height over the roof at d: a base falling away from the middle and a
    // wave that rises toward the front and drops at each crest.
    const height = (d: number): number => {
      const u = d / total;
      const f = (PERIOD - (d % PERIOD)) / PERIOD;
      return 0.3 + 0.75 * (1 - u) ** 2 + (0.3 + 0.35 * (1 - u)) * f ** 1.6;
    };
    for (const s of SIDES) {
      for (let d = 0; d < total - 1e-6; d += STEP) {
        const e = Math.min(total, d + STEP);
        const [ax, ay] = at(d);
        const [bx, by] = at(e);
        const h = height((d + e) / 2);
        boxes.push({
          c: [(ax + bx) / 2, (s * (ay + by)) / 2, pilotRoofZ + h / 2],
          size: [Math.hypot(bx - ax, by - ay) + 0.03, 0.06, h],
          color: HERITAGE_RED,
          yaw: Math.atan2(s * (by - ay), bx - ax),
        });
      }
      // A white curl on each crest, breaking toward the front.
      for (let d = 0.02; d < total - 0.3; d += PERIOD) {
        const [cx, cy] = at(d + 0.12);
        const [fx, fy] = at(Math.max(0, d - 0.2));
        const tl = Math.hypot(fx - cx, fy - cy) || 1;
        const tx = (fx - cx) / tl;
        const ty = (s * (fy - cy)) / tl;
        const cz = pilotRoofZ + height(d + 0.01) + 0.02;
        const pts: V3[] = [];
        for (let i = 0; i <= 9; i += 1) {
          const a = Math.PI * 0.5 - (i / 9) * Math.PI * 1.6;
          const r = 0.26 * (1 - i / 14);
          const along = r * Math.cos(a);
          pts.push([
            cx + tx * along,
            s * cy + ty * along,
            cz + r * Math.sin(a) - 0.26,
          ]);
        }
        slides.push({ points: pts, r: 0.045, color: HERITAGE_WHITE });
      }
    }
  }

  for (const c of crowns)
    for (const [dz, r] of [
      [-0.75, STACK_R + 0.1],
      [-0.05, STACK_R + 0.08],
    ] as const)
      slides.push({
        points: Array.from({ length: 17 }, (_, i): V3 => {
          const a = (i / 16) * Math.PI * 2;
          return [c.x + r * Math.cos(a), c.y + r * Math.sin(a), c.z + dz];
        }),
        r: 0.09,
        color: BLACK,
      });

  // -------------------------------------------------------------------------
  // The paddlewheel abaft her transom: buckets, flanges (rims) and their
  // arms, the hub; the arms carrying it, their braces and bearings.
  const wheelX = heritageWheelX(stern);
  const wheelZ = zMain;
  for (let i = 0; i < WHEEL_BUCKETS; i += 1) {
    const a = (i / WHEEL_BUCKETS) * Math.PI * 2;
    const r = WHEEL_R - 0.42;
    boxes.push({
      c: [wheelX + r * Math.cos(a), 0, wheelZ + r * Math.sin(a)],
      size: [0.84, WHEEL_W, 0.08],
      color: WHEEL_RED,
      pitch: a,
    });
  }
  const ring = (y: number, r: number): V3[] =>
    Array.from({ length: 29 }, (_, i) => {
      const a = (i / 28) * Math.PI * 2;
      return [wheelX + r * Math.cos(a), y, wheelZ + r * Math.sin(a)];
    });
  for (const y of WHEEL_FLANGES) {
    slides.push({ points: ring(y, WHEEL_R), r: 0.07, color: WHEEL_RED });
    slides.push({
      points: ring(y, WHEEL_R - 0.86),
      r: 0.05,
      color: WHEEL_RED,
    });
    for (let i = 0; i < WHEEL_BUCKETS; i += 1) {
      const a = ((i + 0.5) / WHEEL_BUCKETS) * Math.PI * 2;
      const r = (WHEEL_R + 0.3) / 2;
      boxes.push({
        c: [wheelX + r * Math.cos(a), y, wheelZ + r * Math.sin(a)],
        size: [WHEEL_R - 0.3, 0.1, 0.1],
        color: WHEEL_RED,
        pitch: a,
      });
    }
  }
  const armY = WHEEL_W / 2 + 0.5;
  slides.push({
    points: [
      [wheelX, -armY - 0.2, wheelZ],
      [wheelX, armY + 0.2, wheelZ],
    ],
    r: 0.3,
    color: WHEEL_HUB,
  });
  // The arms from the main deck out to the axle's bearings, each braced
  // from deck 2's after edge; the hydraulic motor on the starboard one.
  const armFrom = stern + 3.0;
  const braceTop: V3 = [SLAB_AFT + 0.4, 0, Z("Deck 2") - SLAB - 0.1];
  for (const s of SIDES) {
    boxes.push(
      {
        c: [(armFrom + wheelX) / 2, s * armY, zMain + 0.05],
        size: [armFrom - wheelX, 0.35, 0.6],
        color: BLACK,
      },
      {
        c: [wheelX, s * armY, zMain],
        size: [0.9, 0.5, 0.9],
        color: BLACK,
      }
    );
    const a: V3 = [braceTop[0], s * armY, braceTop[2]];
    const b: V3 = [wheelX + 0.5, s * armY, zMain + 0.35];
    const dx = b[0] - a[0];
    const dz = b[2] - a[2];
    boxes.push({
      c: [(a[0] + b[0]) / 2, s * armY, (a[2] + b[2]) / 2],
      size: [Math.hypot(dx, dz), 0.28, 0.28],
      color: BLACK,
      pitch: Math.atan(dz / dx),
    });
  }
  boxes.push({
    c: [wheelX, -(armY + 0.6), zMain],
    size: [1.1, 0.7, 1.1],
    color: BLACK,
  });

  // -------------------------------------------------------------------------
  // The foredeck: the landing stage's boom on its mast, the stage itself
  // (a gangway with rails) laid out over her bow, stairs up to deck 2 and
  // on to deck 3.
  const masts: MastRecipe[] = [
    {
      id: "fore",
      x: BOOM_MAST_X,
      baseZ: zMain,
      topZ: zMain + 9.5,
      r0: 0.17,
      r1: 0.1,
      rake: 0,
      yard: false,
    },
  ];
  const boomFoot: V3 = [BOOM_MAST_X + 0.3, 0, zMain + 0.8];
  const boomPitch = 0.5;
  const boomLen = 9;
  const boomTip: V3 = [
    boomFoot[0] + boomLen * Math.cos(boomPitch),
    0,
    boomFoot[2] + boomLen * Math.sin(boomPitch),
  ];
  boxes.push({
    c: [(boomFoot[0] + boomTip[0]) / 2, 0, (boomFoot[2] + boomTip[2]) / 2],
    size: [boomLen, 0.24, 0.24],
    color: BLACK,
    pitch: boomPitch,
  });
  const stage = { x0: 39.6, x1: 49.0, z0: zMain + 0.55, rise: 0.06, hw: 0.8 };
  const stageZ = (x: number) => stage.z0 + (x - stage.x0) * stage.rise;
  const stageMid = (stage.x0 + stage.x1) / 2;
  const stageLen = stage.x1 - stage.x0;
  boxes.push({
    c: [stageMid, 0, stageZ(stageMid)],
    size: [stageLen, 2 * stage.hw, 0.14],
    color: HERITAGE_WHITE,
    pitch: Math.atan(stage.rise),
  });
  for (const s of SIDES) {
    boxes.push({
      c: [stageMid, s * stage.hw, stageZ(stageMid) + 0.95],
      size: [stageLen, 0.05, 0.05],
      color: HERITAGE_WHITE,
      pitch: Math.atan(stage.rise),
    });
    for (let x = stage.x0 + 0.5; x < stage.x1; x += 1.6)
      boxes.push({
        c: [x, s * stage.hw, stageZ(x) + 0.48],
        size: [0.05, 0.05, 0.95],
        color: HERITAGE_WHITE,
      });
  }
  // A stair up each side of the foredeck to deck 2's front balcony, and
  // one up each side from deck 2 to deck 3 at the front quarter.
  for (const s of SIDES)
    for (const [x0, y, z0] of [
      [37.6, 5.2, zMain],
      [33.8, 7.0, Z("Deck 2")],
    ] as const) {
      const run = 3.4;
      const rise = tierH;
      const len = Math.hypot(run, rise);
      const pitch = -Math.atan2(rise, run);
      // Two stringers, the treads between, a handrail each side.
      for (const k of [-0.5, 0.5]) {
        boxes.push({
          c: [x0 - run / 2, s * (y + k), z0 + rise / 2],
          size: [len, 0.06, 0.3],
          color: HERITAGE_WHITE,
          pitch,
        });
        boxes.push({
          c: [x0 - run / 2, s * (y + k), z0 + rise / 2 + 0.9],
          size: [len, 0.05, 0.05],
          color: HERITAGE_WHITE,
          pitch,
        });
      }
      const steps = 10;
      for (let i = 0; i < steps; i += 1) {
        const k = (i + 0.5) / steps;
        boxes.push({
          c: [x0 - run * k, s * y, z0 + rise * k],
          size: [0.3, 1.0, 0.05],
          color: STAIR_GREY,
        });
      }
    }

  // -------------------------------------------------------------------------
  // On deck 5's house (the sun deck): the putting green, the radar dome,
  // two air-conditioning casings, ten life floats along its sides; the
  // radar mast on the pilothouse roof.
  const sunZ = d5.topZ;
  boxes.push(
    { c: [-24, 0, sunZ + 0.03], size: [9, 7, 0.06], color: PUTTING_GREEN },
    { c: [8, 2.6, sunZ + 0.5], size: [3, 2.2, 1.0], color: 0xd6d6d0 },
    { c: [8, -2.6, sunZ + 0.5], size: [3, 2.2, 1.0], color: 0xd6d6d0 }
  );
  for (const s of SIDES)
    for (let i = 0; i < 5; i += 1)
      boxes.push({
        c: [-14 + i * 2.1, s * (d5HW - 1.0), sunZ + 0.25],
        size: [1.8, 1.0, 0.45],
        color: FLOAT_ORANGE,
      });
  const radomes = [
    { p: [-3, 0, sunZ + 1.0] as V3, r: 0.95 },
    { p: [24.5, 2.2, pilotRoofZ + 0.6] as V3, r: 0.5 },
  ];
  {
    const mx = 23.5;
    boxes.push(
      {
        c: [mx, 0, pilotRoofZ + 1.1],
        size: [0.18, 0.18, 2.2],
        color: HERITAGE_WHITE,
      },
      {
        c: [mx, 0, pilotRoofZ + 1.6],
        size: [0.5, 1.6, 0.08],
        color: HERITAGE_WHITE,
      },
      {
        c: [mx + 0.1, 0, pilotRoofZ + 2.3],
        size: [0.3, 2.6, 0.14],
        color: SCANNER,
      }
    );
  }

  // -------------------------------------------------------------------------
  // The skiff in davits on deck 5 aft, starboard; benches on the open
  // deck aft; bitts and the windlass on the foredeck.
  const skiff: BoatRecipe = {
    index: 0,
    label: "Skiff",
    kind: "cutter",
    side: "starboard",
    x: -37.5,
    y: -(DECK_HW - 2.2),
    z: Z("Deck 5") + 0.45,
    length: 5.2,
    beam: 1.9,
    depth: 0.75,
    hasDavits: true,
    edgeY: -(DECK_HW - POST_IN),
    deckZ: Z("Deck 5"),
  };
  const boats = [skiff];
  // Her davits are small (a skiff's): drawn here, not the liners' 4.5 m
  // arms. A post at the deck's edge, its arm out over the skiff.
  const davits: DavitRecipe[] = [];
  for (const dx of [-1.8, 1.8]) {
    const x = skiff.x + dx;
    const foot = skiff.edgeY + 0.15;
    const head = skiff.deckZ + 2.1;
    boxes.push(
      {
        c: [x, foot, skiff.deckZ + 1.05],
        size: [0.14, 0.14, 2.1],
        color: HERITAGE_WHITE,
      },
      {
        c: [x, (foot + skiff.y) / 2, head],
        size: [0.12, Math.abs(skiff.y - foot) + 0.2, 0.12],
        color: HERITAGE_WHITE,
      }
    );
  }
  const benches: Placement[] = [-41, -39, -37, -35].map((x) => ({
    p: [x, DECK_HW - 2.2, Z("Deck 5")],
    yaw: Math.PI,
    scale: 1,
  }));
  const bollards: Placement[] = [];
  for (const s of SIDES)
    for (const x of [38.8, 41.6])
      bollards.push({
        p: [x, s * (edge(x) - 0.7), zMain],
        yaw: 0,
        scale: 1,
      });

  // -------------------------------------------------------------------------
  // The wires: the boom's topping lift from the masthead, the stage's
  // falls from the boom's tip.
  const mastHead: V3 = [BOOM_MAST_X, 0, zMain + 9.4];
  const wires: Wire[] = [
    { a: mastHead, b: boomTip, kind: "rig" },
    ...SIDES.map((s): Wire => ({
      a: boomTip,
      b: [stage.x1 - 1.5, s * stage.hw, stageZ(stage.x1 - 1.5) + 0.95],
      kind: "rig",
    })),
  ];

  // -------------------------------------------------------------------------
  // Under water: her two Z-drives under the run, each a pod on a strut
  // with its propeller aft; no rudders (they steer).
  const PODS = SIDES.map((s) => ({ x: -40.4, y: s * 3.1, z: -0.05 }));
  const propellers = PODS.map((p, i) => ({
    hub: [p.x - 1.0, p.y, p.z] as V3,
    radius: 0.55,
    blades: 4,
    phase: 0.4 + 0.8 * i,
  }));
  const bossings: ShipRecipe["bossings"] = PODS.map((p) => ({
    from: [p.x + 1.4, p.y, p.z] as V3,
    to: [p.x - 0.8, p.y, p.z] as V3,
    r0: 0.34,
    r1: 0.26,
    nose: true as const,
  }));
  for (const p of PODS) {
    const zTop = hull.zBottom(p.x) + 0.4;
    boxes.push({
      c: [p.x, p.y, (p.z + 0.2 + zTop) / 2],
      size: [0.9, 0.18, zTop - p.z - 0.2],
      color: BOTTOM,
    });
  }

  // -------------------------------------------------------------------------
  // Her name: in white on both bows; in gold on a red board high on both
  // sides near the front, on deck 5's rail.
  const boardX = 17;
  const boardY = DECK_HW + 0.06;
  const boardZ = Z("Deck 5") + 0.6;
  for (const s of SIDES)
    boxes.push({
      c: [boardX, s * boardY, boardZ],
      size: [7.0, 0.08, 0.95],
      color: HERITAGE_RED,
    });
  const names: NameBoard[] = [
    ...SIDES.map((s): NameBoard => ({
      where: "bow",
      x: 37.0,
      z: zMain - 0.62,
      side: s > 0 ? "port" : "starboard",
      width: 6.6,
      height: 0.7,
    })),
    ...SIDES.map((s): NameBoard => ({
      where: "bow",
      x: boardX,
      z: boardZ,
      side: s > 0 ? "port" : "starboard",
      width: 6.6,
      height: 0.82,
      uv: NAME_STERN_UV,
      plane: boardY + 0.045,
    })),
  ];

  // Her ensign aft on deck 5 (the landing stage is where a jack would be).
  const staffs = [
    {
      foot: [SLAB_AFT + 0.4, 0, Z("Deck 5")] as V3,
      top: [SLAB_AFT, 0, Z("Deck 5") + 5.5] as V3,
    },
  ];

  return {
    spec,
    hull,
    layout,
    deckIndex,
    deckZ,
    houses: [],
    domes: [],
    funnels,
    masts,
    boats,
    davits,
    lights,
    vents: [],
    benches,
    bollards,
    capstans: [],
    cranes: [],
    hatches: [],
    rails: [],
    wires,
    funnelGuys: funnels.map(() => []),
    propellers,
    rudder: { outline: [], thickness: 0, ys: [] },
    bossings,
    anchors: [],
    names,
    paint,
    blocks,
    boxes,
    drums: [],
    ledgeDecks: [MAIN],
    staffs,
    slides,
    radomes,
    fretwork: { posts, bays, color: HERITAGE_WHITE },
  };
}
