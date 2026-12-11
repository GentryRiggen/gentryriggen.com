import { shownAtClock } from "@/lib/shipwreck/ships/clockLapse";
import {
  TRIUMPH_CLOCK_LAPSE,
  TRIUMPH_TIMES,
  triumphDeckZ,
} from "@/lib/shipwreck/ships/triumph";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";

/**
 * The Carnival Triumph's days adrift on her decks (spec R7, R8; README
 * "The Carnival Triumph's days"), pure of three.js: where her fire's smoke,
 * glow and mist come from, and the silly, kind bits (all small, cartoon-
 * like, never gross): green stink lines, a few flies, little closed red
 * bags by the rails, Tent City's bedsheet tents, mattresses and lanterns,
 * an "OUT OF ORDER" sign on a Lido door, the "POOP DECK" sign aft and
 * pink hearts at the pier on Valentine's Day. Each piece has the shown
 * second it appears (`fromT`), from `TRIUMPH_TIMES`; once there it stays
 * to the end. `TriumphDeck.tsx` draws them, posed with her.
 *
 * Places are ship frame (m: x forward, y to port, z up from the keel).
 * Hers are on her real open decks, from her model (`triumphRecipe.ts`):
 * the Lido's open deck (deck 11's floor, aft of the forward block), the
 * sun terraces either side of the pools, the funnel's raised deck and the
 * Sky deck on the forward block. Another ship in her story (a crossover)
 * gets the same pieces on her own top decks (`openDecksOf`, from her
 * superstructure boxes).
 */

export type DeckItemKind = "tent" | "mattress" | "bag";

/** One of the props (a tent, a mattress or a bag). */
export interface DeckItem {
  kind: DeckItemKind;
  x: number;
  y: number;
  z: number;
  /** Turned about the vertical (rad). */
  yaw: number;
  /** Its colour (sRGB hex). */
  color: number;
  /** Shown second it appears. */
  fromT: number;
}

/** A rectangle of open deck: x, the band of y (both sides if `both`), z. */
export interface OpenDeck {
  x0: number;
  x1: number;
  /** |y| from y0 to y1 on each side (`both`), else y from y0 to y1. */
  y0: number;
  y1: number;
  both: boolean;
  z: number;
}

/** A point with the moment it starts (ship frame, shown s). */
export interface TimedSpot {
  x: number;
  y: number;
  z: number;
  fromT: number;
}

export interface TriumphDeckLayout {
  items: DeckItem[];
  /** The "POOP DECK" sign: the board's middle, facing aft (−x). */
  poopSign: { x: number; y: number; z: number; width: number };
  /** The "OUT OF ORDER" door: its middle on a wall facing `face` (±1 x). */
  outOfOrder: { x: number; y: number; z: number; face: 1 | -1 };
  /** Tent City's lanterns (lit at night, `lanternLevel`). */
  lanterns: TimedSpot[];
  /** Where a few flies loop (each swarm's middle). */
  flies: TimedSpot[];
  /** Where green stink lines rise. */
  stink: TimedSpot[];
  /** Where pink hearts float up from at the pier. */
  hearts: TimedSpot[];
  /** The fire's orange glow at her aft lower windows. */
  glows: TimedSpot[];
  /** Where her smoke comes out: the funnel's top and the stern's vents. */
  funnelTop: [number, number, number];
  vents: [number, number, number][];
}

/** A clock time on Day d (h, m) as a shown second of her story. */
export function shownOnDay(d: number, h: number, m = 0): number {
  const clock = (d - 1) * 86400 + h * 3600 + m * 60 - (5 * 3600 + 27 * 60);
  return (
    Math.round(shownAtClock({ clockLapse: TRIUMPH_CLOCK_LAPSE }, clock) * 10) /
    10
  );
}

/**
 * The silly bits' moments (shown s): the first wave at the spec's times,
 * "more" waves later (ours: Day 2 for the flies and more stink and bags,
 * Day 2 evening for more tents, Day 3 for the last stink lines).
 */
export const TRIUMPH_DECK_TIMES = {
  stink: TRIUMPH_TIMES.stink,
  stink2: TRIUMPH_TIMES.flies,
  stink3: shownOnDay(3, 12),
  bags: TRIUMPH_TIMES.bags,
  bags2: shownOnDay(2, 10),
  tents: TRIUMPH_TIMES.tents,
  tents2: shownOnDay(2, 18),
  flies: TRIUMPH_TIMES.flies,
  toilets: TRIUMPH_TIMES.toilets,
  hearts: TRIUMPH_TIMES.docked,
} as const;

/** Each wave's pieces pop up one by one over this long (shown s). */
export const WAVE_SPREAD_S = 40;

/** Bedsheet tents in bright colours (sRGB, ours). */
export const TENT_COLOURS = [
  0xf2c230, 0x3fa8e0, 0xe85d9a, 0x6cc24a, 0xf08a24, 0x9b6ad6, 0xf4f1e8,
  0x2fc4b2,
] as const;
/** Mattresses: white, pale blue and pale yellow (ours). */
export const MATTRESS_COLOURS = [0xf1efe6, 0xc9dcf0, 0xf2e6b8] as const;
/** The bags' red (ours: a bright, friendly red). */
export const BAG_RED = 0xd42a2a;

/** A small deterministic hash in [0, 1). */
export function hash01(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** Her deck-3 half-breadth at x (from her stations' top offsets). */
export function deckHalfBreadth(spec: Pick<ShipSpec, "stations">, x: number) {
  const st = spec.stations;
  if (st.length === 0) return 5;
  const top = (i: number) => st[i].offsets[st[i].offsets.length - 1][1];
  if (x <= st[0].x) return top(0);
  for (let i = 1; i < st.length; i += 1)
    if (x <= st[i].x) {
      const u = (x - st[i - 1].x) / Math.max(1e-6, st[i].x - st[i - 1].x);
      return top(i - 1) + (top(i) - top(i - 1)) * u;
    }
  return top(st.length - 1);
}

// ---------------------------------------------------------------------------
// Her decks (from `triumphRecipe.ts`).

const LIDO_Z = triumphDeckZ(11);
const TERRACE_Z = LIDO_Z + 1.4;
const FUNNEL_DECK_Z = triumphDeckZ(12);
const SKY_Z = triumphDeckZ(14);

/** Her open decks, named (ship frame). */
const HERS = {
  /** The Lido's after end, aft of the pool's glass roof: the poop deck. */
  poop: { x0: -112, x1: -102, y0: -13, y1: 13, both: false, z: LIDO_Z },
  /** Between the glass roof and the funnel's deck, side to side. */
  mid: { x0: -70.5, x1: -60, y0: -15, y1: 15, both: false, z: LIDO_Z },
  /** Beside the funnel's raised deck. */
  funnelSides: { x0: -57, x1: -25, y0: 12, y1: 16, both: true, z: LIDO_Z },
  /** Beside the pool's glass roof. */
  glassSides: { x0: -98, x1: -74, y0: 10.5, y1: 15, both: true, z: LIDO_Z },
  /** The sun terraces either side of the pools. */
  terraces: { x0: -20, x1: 20, y0: 11.5, y1: 16, both: true, z: TERRACE_Z },
  /** The Sky deck on the forward block, aft of its house. */
  sky: { x0: 28, x1: 48, y0: -13, y1: 13, both: false, z: SKY_Z },
  /** The funnel's raised deck, fore and aft of the trunk. */
  funnelDeck: {
    x0: -57,
    x1: -50,
    y0: -9,
    y1: 9,
    both: false,
    z: FUNNEL_DECK_Z,
  },
} as const satisfies Record<string, OpenDeck>;

/**
 * Another ship's top decks (a crossover in her story): the top of her
 * highest boxes, split in an aft, a middle and a forward part, kept 2.5 m
 * in from her sides. Ours: a look that puts the pieces on her own decks.
 */
export function openDecksOf(
  spec: Pick<ShipSpec, "superstructure" | "stations" | "depth" | "decks">
): OpenDeck[] {
  const boxes = spec.superstructure;
  if (boxes.length === 0) {
    const xs = spec.stations.map((s) => s.x);
    const lo = Math.min(...xs) + 10;
    const hi = Math.max(...xs) - 20;
    const hb = deckHalfBreadth(spec, 0) - 2.5;
    return [{ x0: lo, x1: hi, y0: -hb, y1: hb, both: false, z: spec.depth }];
  }
  const top = Math.max(...boxes.map((b) => b.topZ));
  const high = boxes.filter((b) => b.topZ >= top - 3.5);
  const out: OpenDeck[] = [];
  for (const b of high) {
    const mid = (b.fromX + b.toX) / 2;
    const hb = Math.max(
      2,
      Math.min(b.halfBreadthM ?? 99, deckHalfBreadth(spec, mid)) - 2.5
    );
    const len = b.toX - b.fromX;
    const parts = len > 60 ? 3 : len > 25 ? 2 : 1;
    for (let k = 0; k < parts; k += 1) {
      const x0 = b.fromX + (len * k) / parts + 2;
      const x1 = b.fromX + (len * (k + 1)) / parts - 2;
      out.push({ x0, x1, y0: -hb, y1: hb, both: false, z: b.topZ });
    }
  }
  return out;
}

/** A point in an open deck at (u, v) in [0, 1]² (v across its band). */
function inDeck(d: OpenDeck, u: number, v: number, side: 1 | -1 = 1) {
  const x = d.x0 + (d.x1 - d.x0) * u;
  const y = d.both
    ? side * (d.y0 + (d.y1 - d.y0) * v)
    : d.y0 + (d.y1 - d.y0) * v;
  return { x, y, z: d.z };
}

/** The `i`th of `n` in a wave from `t0`, one by one. */
function waveT(t0: number, i: number, n: number): number {
  return Math.round((t0 + (WAVE_SPREAD_S * i) / Math.max(1, n)) * 10) / 10;
}

/** Lays `n` items of a kind over the decks, spread out (deterministic). */
function layItems(
  out: DeckItem[],
  kind: DeckItemKind,
  decks: readonly OpenDeck[],
  n: number,
  t0: number,
  seed: number
): void {
  for (let i = 0; i < n; i += 1) {
    const d = decks[i % decks.length];
    const k = Math.floor(i / decks.length);
    const per = Math.ceil(n / decks.length);
    // Along the deck in even steps (a little jitter), across at random.
    const u = (k + 0.5 + (hash01(i, seed) - 0.5) * 0.4) / per;
    const v = 0.2 + 0.6 * hash01(i, seed + 1);
    const side: 1 | -1 = i % 2 === 0 ? 1 : -1;
    const p = inDeck(d, Math.min(0.95, Math.max(0.05, u)), v, side);
    const palette =
      kind === "tent"
        ? TENT_COLOURS
        : kind === "mattress"
          ? MATTRESS_COLOURS
          : [BAG_RED];
    out.push({
      kind,
      ...p,
      // Tents and mattresses lie along her or across her, a little askew.
      yaw:
        (hash01(i, seed + 2) < 0.5 ? 0 : Math.PI / 2) +
        (hash01(i, seed + 3) - 0.5) * 0.5,
      color: palette[Math.floor(hash01(i, seed + 4) * palette.length)],
      fromT: waveT(t0, i, n),
    });
  }
}

/** Bags in a row along a deck's outer edge, by the rail. */
function bagRow(
  out: DeckItem[],
  x0: number,
  x1: number,
  y: number,
  z: number,
  n: number,
  t0: number,
  seed: number
): void {
  for (let i = 0; i < n; i += 1) {
    const u = (i + 0.5) / n;
    out.push({
      kind: "bag",
      x: x0 + (x1 - x0) * u + (hash01(i, seed) - 0.5) * 0.25,
      y,
      z,
      yaw: (hash01(i, seed + 1) - 0.5) * 0.8,
      color: BAG_RED,
      fromT: waveT(t0, i, n),
    });
  }
}

/** Spots for things over a list of decks (lanterns, flies, stink lines). */
function spotsOver(
  decks: readonly OpenDeck[],
  n: number,
  t0: number,
  up: number,
  seed: number
): TimedSpot[] {
  const out: TimedSpot[] = [];
  for (let i = 0; i < n; i += 1) {
    const d = decks[i % decks.length];
    const side: 1 | -1 = i % 2 === 0 ? 1 : -1;
    const p = inDeck(
      d,
      0.15 + 0.7 * hash01(i, seed),
      0.3 + 0.4 * hash01(i, seed + 1),
      side
    );
    out.push({ ...p, z: p.z + up, fromT: waveT(t0, i, n) });
  }
  return out;
}

/** Her layout (the Carnival Triumph herself). */
function triumphLayout(spec: ShipSpec): TriumphDeckLayout {
  const T = TRIUMPH_DECK_TIMES;
  const items: DeckItem[] = [];
  layItems(
    items,
    "tent",
    [HERS.terraces, HERS.mid, HERS.funnelSides],
    14,
    T.tents,
    11
  );
  layItems(items, "mattress", [HERS.mid, HERS.terraces], 8, T.tents, 21);
  layItems(
    items,
    "tent",
    [HERS.sky, HERS.glassSides, HERS.poop, HERS.funnelDeck],
    12,
    T.tents2,
    31
  );
  layItems(
    items,
    "mattress",
    [HERS.sky, HERS.funnelDeck, HERS.glassSides],
    10,
    T.tents2,
    41
  );
  // Bags by the rails: along the funnel's sides and the terraces first,
  // then by the glass roof and at the poop deck's rail.
  for (const s of [1, -1]) {
    bagRow(items, -56, -27, s * 16.6, LIDO_Z, 10, T.bags, 51 + s);
    bagRow(items, -18, 18, s * 16.4, TERRACE_Z, 8, T.bags, 61 + s);
    bagRow(items, -97, -75, s * 15.3, LIDO_Z, 8, T.bags2, 71 + s);
  }
  bagRow(items, -111.2, -111.2, 0, LIDO_Z, 1, T.bags2, 80);
  for (const s of [1, -1])
    bagRow(items, -111.4, -111.4, s * 7, LIDO_Z, 1, T.bags2, 81 + s);

  const funnel = spec.funnels[0];
  return {
    items,
    poopSign: { x: -112.6, y: 0, z: LIDO_Z + 1.75, width: 4.2 },
    outOfOrder: { x: 25.85, y: 9.5, z: LIDO_Z + 1.05, face: -1 },
    lanterns: [
      ...spotsOver(
        [HERS.terraces, HERS.mid, HERS.funnelSides],
        8,
        T.tents,
        1.1,
        91
      ),
      ...spotsOver(
        [HERS.sky, HERS.glassSides, HERS.poop],
        6,
        T.tents2,
        1.1,
        92
      ),
    ],
    flies: [
      { x: -107, y: 4, z: LIDO_Z + 1.6, fromT: T.flies },
      { x: -66, y: -6, z: LIDO_Z + 1.6, fromT: T.flies + 10 },
      { x: -42, y: 14, z: LIDO_Z + 1.4, fromT: T.flies + 20 },
      { x: -88, y: -13, z: LIDO_Z + 1.4, fromT: T.stink3 },
    ],
    stink: [
      // Day 1: over the stern and the first bags.
      { x: -121, y: 4, z: triumphDeckZ(10) + 0.5, fromT: T.stink },
      { x: -45, y: 16, z: LIDO_Z + 0.8, fromT: T.stink + 12 },
      { x: -104, y: -5, z: LIDO_Z + 0.6, fromT: T.stink + 24 },
      { x: -40, y: -16, z: LIDO_Z + 0.8, fromT: T.stink + 36 },
      // Day 2: more.
      { x: -66, y: 8, z: LIDO_Z + 0.6, fromT: T.stink2 },
      { x: -123, y: -6, z: triumphDeckZ(9) + 0.5, fromT: T.stink2 + 8 },
      { x: -86, y: 14, z: LIDO_Z + 0.6, fromT: T.stink2 + 16 },
      { x: 0, y: -15, z: TERRACE_Z + 0.6, fromT: T.stink2 + 24 },
      { x: -30, y: 15, z: LIDO_Z + 0.8, fromT: T.stink2 + 32 },
      { x: -127, y: 0, z: triumphDeckZ(7) + 0.5, fromT: T.stink2 + 40 },
      // Day 3: the last few.
      { x: 36, y: 6, z: SKY_Z + 0.6, fromT: T.stink3 },
      { x: -86, y: -14, z: LIDO_Z + 0.6, fromT: T.stink3 + 10 },
      { x: 10, y: 15, z: TERRACE_Z + 0.6, fromT: T.stink3 + 20 },
      { x: -108, y: 9, z: LIDO_Z + 0.6, fromT: T.stink3 + 30 },
    ],
    hearts: spotsOver(
      [HERS.terraces, HERS.mid, HERS.sky, HERS.poop, HERS.funnelSides],
      16,
      T.hearts,
      1.5,
      93
    ),
    glows: sternGlows(
      spec,
      -127.4,
      triumphDeckZ(4) + 1.4,
      triumphDeckZ(5) + 1.4
    ),
    funnelTop: [funnel.x - 4, 0, funnel.topZ - 3],
    vents: [
      [-123, 6, triumphDeckZ(9) + 0.5],
      [-123, -6, triumphDeckZ(9) + 0.5],
    ],
  };
}

/** The orange glow at her aft windows: across her stern and down her sides. */
function sternGlows(
  spec: ShipSpec,
  sternX: number,
  z1: number,
  z2: number
): TimedSpot[] {
  const out: TimedSpot[] = [];
  const w = deckHalfBreadth(spec, sternX) - 2;
  for (const z of [z1, z2])
    for (const f of [-0.75, -0.25, 0.25, 0.75])
      out.push({ x: sternX - 0.6, y: f * w, z, fromT: 0 });
  for (const s of [1, -1])
    for (const dx of [6, 14, 22]) {
      const x = sternX + dx;
      out.push({ x, y: s * (deckHalfBreadth(spec, x) + 0.4), z: z1, fromT: 0 });
    }
  return out;
}

/** Another ship's layout in her story: the same pieces on her top decks. */
function crossoverLayout(spec: ShipSpec): TriumphDeckLayout {
  const T = TRIUMPH_DECK_TIMES;
  const decks = openDecksOf(spec);
  const items: DeckItem[] = [];
  layItems(items, "tent", decks, 10, T.tents, 11);
  layItems(items, "mattress", decks, 8, T.tents, 21);
  layItems(items, "tent", decks, 8, T.tents2, 31);
  layItems(items, "mattress", decks, 8, T.tents2, 41);
  for (const d of decks.slice(0, 3)) {
    const edge = Math.max(Math.abs(d.y0), Math.abs(d.y1)) + 1.2;
    for (const s of [1, -1])
      bagRow(items, d.x0, d.x1, s * edge, d.z, 6, T.bags, 51 + s);
  }
  const xs = spec.stations.map((s) => s.x);
  const sternX = Math.min(...xs);
  const aft = decks.reduce((a, b) => (b.x0 < a.x0 ? b : a), decks[0]);
  const fore = decks.reduce((a, b) => (b.x1 > a.x1 ? b : a), decks[0]);
  const funnel = spec.funnels[0];
  const topZ = Math.max(...decks.map((d) => d.z));
  return {
    items,
    poopSign: { x: aft.x0 - 0.4, y: 0, z: aft.z + 1.75, width: 4.2 },
    outOfOrder: { x: fore.x1 + 0.2, y: 0, z: fore.z + 1.05, face: 1 },
    lanterns: spotsOver(decks, 10, T.tents, 1.1, 91),
    flies: spotsOver(decks.slice(0, 2), 3, T.flies, 1.5, 94),
    stink: spotsOver(decks, 10, T.stink, 0.6, 95),
    hearts: spotsOver(decks, 14, T.hearts, 1.5, 93),
    glows: sternGlows(spec, sternX + 1.5, spec.depth - 3, spec.depth - 1),
    funnelTop: funnel
      ? [funnel.x, 0, funnel.topZ - 1]
      : [sternX + 40, 0, topZ + 8],
    vents: [
      [sternX + 4, 4, spec.depth + 2],
      [sternX + 4, -4, spec.depth + 2],
    ],
  };
}

/**
 * Her deck pieces (hers on her decks; another ship's on her own). Her What
 * if "The fire never starts" (R11): only the POOP DECK sign (a real deck
 * name) and the plain Lido door; nothing silly, no glow.
 */
export function triumphDeckLayout(spec: ShipSpec): TriumphDeckLayout {
  const all =
    spec.id === "triumph" ? triumphLayout(spec) : crossoverLayout(spec);
  if (!spec.fireNeverStarts) return all;
  return {
    ...all,
    items: [],
    lanterns: [],
    flies: [],
    stink: [],
    hearts: [],
    glows: [],
  };
}

/** The "OUT OF ORDER" card's moment for a run (never with no fire). */
export function outOfOrderT(spec: Pick<ShipSpec, "fireNeverStarts">): number {
  return spec.fireNeverStarts ? NEVER_T : TRIUMPH_DECK_TIMES.toilets;
}

/** A shown second no run reaches (a piece that never appears). */
export const NEVER_T = 1e7;

// ---------------------------------------------------------------------------
// The fire (R7): when it shows (shown s).

/** The flames' glow at her stern windows (0–1): from the start to out. */
export function fireGlowAt(t: number): number {
  const out = TRIUMPH_TIMES.flamesOut;
  if (t < 0 || t >= out) return 0;
  // Up fast, then dying down as the mist and then the CO2 work.
  const up = Math.min(1, t / 4);
  const down =
    1 -
    Math.max(
      0,
      (t - TRIUMPH_TIMES.sprinklers) / (out - TRIUMPH_TIMES.sprinklers)
    ) **
      1.5;
  return up * Math.max(0, down);
}

/** Her smoke's strength (0–1): thick with the fire, thinning to none. */
export function fireSmokeAt(t: number): number {
  const { flamesOut, smokeThins } = TRIUMPH_TIMES;
  if (t < 0 || t >= smokeThins) return 0;
  if (t < flamesOut) return Math.min(1, 0.3 + t / 20);
  const u = (t - flamesOut) / (smokeThins - flamesOut);
  return 0.9 * (1 - u) * (1 - u);
}

/** How dark her smoke is (0 white-grey to 1 dark): dark with the flames. */
export function smokeDarkAt(t: number): number {
  const { flamesOut } = TRIUMPH_TIMES;
  if (t < flamesOut) return 0.85;
  return Math.max(0, 0.85 - (t - flamesOut) / 120);
}

/** The water-mist sprinklers' white puff at her vents (0–1). */
export function mistAt(t: number): number {
  const s = TRIUMPH_TIMES.sprinklers;
  const end = TRIUMPH_TIMES.flamesOut + 30;
  if (t < s || t >= end) return 0;
  return Math.min(1, (t - s) / 3) * (1 - ((t - s) / (end - s)) ** 2);
}

// ---------------------------------------------------------------------------
// Her lanterns (Tent City at night) and her lamps.

/** Her lanterns' two scene lights, at night (candela at full). */
export const ADRIFT_LANTERN_CD = 140;

/** Her two lantern lights (ship frame): Tent City's middle, aft and fore. */
export function adriftLanternsOf(spec: ShipSpec): [number, number, number][] {
  if (spec.id === "triumph")
    return [
      [-64, 0, LIDO_Z + 2.6],
      [0, 0, TERRACE_Z + 2.6],
    ];
  const decks = openDecksOf(spec);
  const aft = decks[0];
  const fore = decks[decks.length - 1];
  return [
    [Math.round((aft.x0 + aft.x1) / 2), 0, aft.z + 2.6],
    [Math.round((fore.x0 + fore.x1) / 2), 0, fore.z + 2.6],
  ];
}

/**
 * Her lanterns' level (0–1) at shown t: on once Tent City is up, as dark
 * as it is (`lightsShare`: the days pipeline's share of her lights, 1 at
 * night, a few percent by day; 1 when it is always night).
 */
export function adriftLanternLevel(t: number, lightsShare: number): number {
  if (t < TRIUMPH_DECK_TIMES.tents) return 0;
  return Math.min(1, Math.max(0, (lightsShare - 0.08) / 0.6));
}

// ---------------------------------------------------------------------------
// What shows at shown t (for the tests and the sound).

export interface DeckShown {
  tents: number;
  mattresses: number;
  bags: number;
  stink: number;
  flies: number;
  hearts: number;
  outOfOrder: boolean;
}

/** How many of each piece are out at shown t. */
export function deckShownAt(
  layout: TriumphDeckLayout,
  t: number,
  toiletsT: number = TRIUMPH_DECK_TIMES.toilets
): DeckShown {
  const count = (list: readonly { fromT: number }[]) =>
    list.reduce((n, p) => n + (p.fromT <= t ? 1 : 0), 0);
  return {
    tents: count(layout.items.filter((i) => i.kind === "tent")),
    mattresses: count(layout.items.filter((i) => i.kind === "mattress")),
    bags: count(layout.items.filter((i) => i.kind === "bag")),
    stink: count(layout.stink),
    flies: count(layout.flies),
    hearts: count(layout.hearts),
    outOfOrder: t >= toiletsT,
  };
}
