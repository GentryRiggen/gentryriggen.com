import type { QualityTier } from "@/lib/shipwreck/playback";
import type { HoseSpec, ShipSpec, WreckId } from "@/lib/shipwreck/ships/types";

/**
 * The fire at Pier 88 on screen (spec R13, R14; README "The Normandie's
 * night at Pier 88"), pure of three.js: when and where the flames burn,
 * the smoke, the hoses' arcs and the fireboats, and how many of each a
 * quality tier draws. `FireAtPier.tsx` draws them; the sound's fire bed
 * reads the same timeline.
 *
 * Everything places itself from the ship on the stage (her length, her
 * top boxes, her beam), never from the Normandie's numbers: another ship
 * in the fire story (a crossover) burns over her own decks.
 *
 * The timeline [WP-N, WP-L, USNI, NYA]: sparks lit the kapok in her Grand
 * Salon (amidships, on the promenade deck) at 2:30 PM (shown t = 0); a
 * north-west wind drove the fire forward through her three upper decks
 * within about an hour; it was under control about 5:45–6 PM and out by
 * 8 PM, when the hoses stopped (`fireOutT`: their last `toT`). How bright
 * at each moment, the spread's speed and the smoulder are ours (a look).
 */

/** The flames full this long after the fire starts (s): within the hour. */
export const FIRE_FULL_S = 3600;
/** Under control about 5:45 PM (3 h 15 min after 2:30 PM) [WP-L, USNI]. */
export const FIRE_CONTROL_S = 3.25 * 3600;
/** From under control down to a smoulder (s; ours: 5:45 to 6 PM). */
export const FIRE_DAMP_S = 900;
/** The smoulder's share of the full fire, fading to nothing by 8 PM (ours). */
export const SMOULDER = 0.25;
/** A small fire at 2:30 PM, growing (ours: kapok flares up at once). */
export const FIRE_START = 0.15;
/** Smoke hangs on after the fire is out (s; ours). */
export const SMOKE_LINGER_S = 1800;
/** After the control the smoke stays this thick a while (ours: wet, white). */
export const SMOKE_AFTER_CONTROL = 0.6;
/** The fire starts this long on the promenade deck before the boat deck
 *  catches, and as long again before the sun deck (s; ours). */
export const DECK_DELAY_S = 480;
/** The forward spread reaches the forward end of her burning decks this
 *  long after the start (s; ours, inside "within about an hour"). */
export const SPREAD_FORWARD_S = 3000;
/** Aft, against the wind, it creeps this share of the way to the after
 *  end in the same time, and no further (ours). */
export const SPREAD_AFT_SHARE = 0.35;

/** The wind, north-west (from 315° true): smoke leans toward 135° [NYA]. */
export const WIND_FROM_DEG = 315;
/** How fast the smoke drifts with it (m/s, ours; a fresh winter breeze). */
export const SMOKE_DRIFT_MS = 5;
/** How fast it rises (m/s, ours). */
export const SMOKE_RISE_MS = 3.2;

/**
 * How a story's fire looks over time (all on her story clock, seconds from
 * the fire's start: `storyClockS`, the same as shown time with no lapse).
 * The Normandie's is `PIER_FIRE` (the constants above); the Queen
 * Elizabeth's is `HARBOUR_FIRE`.
 */
export interface FireLook {
  /** Flames full this long after the start (s). */
  fullS: number;
  /** Under control at this clock second (Infinity: never, in her story). */
  controlS: number;
  /** From under control down to a smoulder (s). */
  dampS: number;
  /** The smoulder's share of the full fire. */
  smoulder: number;
  /** The fire's share at the start, growing. */
  start: number;
  /** A deck catches this long after the one under it (s). */
  deckDelayS: number;
  /**
   * Where it starts. `null`: one fire midships, spreading forward with the
   * wind over `spreadForwardS` and aft only `spreadAftShare` of the way
   * (the Normandie). A list: fires at these shares of her burning decks'
   * length (0 aft, 1 forward), all at once, each spreading both ways at
   * `spreadMs`.
   */
  origins: readonly number[] | null;
  spreadForwardS: number;
  spreadAftShare: number;
  /** m/s along her, for `origins`. */
  spreadMs: number;
  /** The wind comes from this true bearing (deg): the smoke leans away. */
  windFromDeg: number;
  /** Smoke drift and rise (m/s). */
  smokeDriftMs: number;
  smokeRiseMs: number;
  /** Smoke hangs on after the fire is out (s). */
  smokeLingerS: number;
  /** After the control the smoke stays this thick a while. */
  smokeAfterControl: number;
  /**
   * The flames go on after her hoses stop (she burned for days): `outT`
   * does not end them.
   */
  burnsOn: boolean;
  /**
   * Her fireboats back off from a side she heels toward
   * (`fireboatSideAway`): out in the open harbour, where they lay all
   * round her. At Pier 88 they keep to the slip until the hoses stop.
   */
  clearOnHeel: boolean;
}

/** The Normandie's fire at Pier 88 (the constants above). */
export const PIER_FIRE: FireLook = {
  fullS: FIRE_FULL_S,
  controlS: FIRE_CONTROL_S,
  dampS: FIRE_DAMP_S,
  smoulder: SMOULDER,
  start: FIRE_START,
  deckDelayS: DECK_DELAY_S,
  origins: null,
  spreadForwardS: SPREAD_FORWARD_S,
  spreadAftShare: SPREAD_AFT_SHARE,
  spreadMs: 0,
  windFromDeg: WIND_FROM_DEG,
  smokeDriftMs: SMOKE_DRIFT_MS,
  smokeRiseMs: SMOKE_RISE_MS,
  smokeLingerS: SMOKE_LINGER_S,
  smokeAfterControl: SMOKE_AFTER_CONTROL,
  burnsOn: false,
  clearOnHeel: false,
};

/**
 * The Queen Elizabeth's fire in Hong Kong harbour (README "The Queen
 * Elizabeth's fire"): fires broke out in several places at once [OLM,
 * citing the SCMP: four], spread through her upper decks within hours
 * and were never put out: she burned on after she rolled over, into 13
 * January [RMG]. Where the four start, how fast it spreads and the
 * north-east monsoon wind (Hong Kong's January wind) are ours.
 */
export const HARBOUR_FIRE: FireLook = {
  fullS: 3 * 3600,
  controlS: Infinity,
  dampS: 0,
  smoulder: 1,
  start: 0.25,
  deckDelayS: 900,
  origins: [0.18, 0.42, 0.63, 0.86],
  spreadForwardS: 0,
  spreadAftShare: 1,
  // About 4 m a minute: a few hours to burn her whole length.
  spreadMs: 0.07,
  windFromDeg: 45,
  smokeDriftMs: 4,
  smokeRiseMs: 3.2,
  smokeLingerS: 1800,
  smokeAfterControl: 1,
  burnsOn: true,
  clearOnHeel: true,
};

/** Her story's fire look (any ship in it burns the same way). */
export function fireLookFor(story: WreckId): FireLook {
  return story === "elizabeth" ? HARBOUR_FIRE : PIER_FIRE;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smooth(a: number, b: number, v: number): number {
  const u = clamp01((v - a) / (b - a));
  return u * u * (3 - 2 * u);
}

/** When the fire is out: the hoses' last `toT` (0: no hoses, no fire). */
export function fireOutT(hoses?: readonly HoseSpec[]): number {
  if (!hoses || hoses.length === 0) return 0;
  let out = 0;
  for (const h of hoses) out = Math.max(out, h.toT);
  return out;
}

/** The flames' strength at clock t (0..1): full from `fullS`, gone at `outT`
 *  (unless the fire `burnsOn`). */
export function flameIntensity(
  t: number,
  outT: number,
  look: FireLook = PIER_FIRE
): number {
  if (!(outT > 0) || t < 0) return 0;
  const grow = look.start + (1 - look.start) * smooth(0, look.fullS, t);
  if (look.burnsOn) return grow;
  if (t >= outT) return 0;
  const control = Math.min(look.controlS, outT);
  const damp = Math.min(control + look.dampS, outT);
  if (t <= control) return grow;
  if (t <= damp)
    return (
      grow * (1 - (1 - look.smoulder) * ((t - control) / (damp - control)))
    );
  return grow * look.smoulder * (1 - (t - damp) / (outT - damp));
}

/**
 * The smoke's strength at clock t (0..1): with the flames while they grow,
 * thick and white-grey after the control, thinning to nothing
 * `smokeLingerS` after the fire is out.
 */
export function smokeIntensity(
  t: number,
  outT: number,
  look: FireLook = PIER_FIRE
): number {
  if (!(outT > 0) || t < 0) return 0;
  if (look.burnsOn) return flameIntensity(t, outT, look);
  const end = outT + look.smokeLingerS;
  if (t >= end) return 0;
  const control = Math.min(look.controlS, outT);
  if (t <= control) return flameIntensity(t, outT, look);
  const atControl = flameIntensity(control, outT, look);
  const settle = control + look.dampS;
  if (t <= settle)
    return (
      atControl +
      (look.smokeAfterControl - atControl) * ((t - control) / look.dampS)
    );
  return look.smokeAfterControl * (1 - (t - settle) / (end - settle));
}

/** How wet her smoke is at clock t (0 black, 1 grey-white): from the control. */
export function smokeWet(t: number, look: FireLook = PIER_FIRE): number {
  if (!Number.isFinite(look.controlS)) return 0;
  return smooth(look.controlS, look.controlS + look.dampS, t);
}

// ---------------------------------------------------------------------------
// How many of each a tier draws (one draw call per effect at every tier).

export interface FireCounts {
  /** Flame billboards (additive). */
  flames: number;
  /** Smoke puffs (blended), steam from where the water lands included. */
  smoke: number;
  /** Steam puffs where the hoses' water lands (a share of `smoke`). */
  steam: number;
  /** Arcs from the pier's hoses. */
  pierArcs: number;
  /** Fireboats on her river side, and the monitors each one plays. */
  fireboats: number;
  monitors: number;
  /** Segments along each arc's ribbon. */
  arcSegments: number;
  /** Manhattan's blocks drawn (of `SKYLINE_BLOCKS`). */
  skyline: number;
}

export const FIRE_COUNTS: Record<QualityTier, FireCounts> = {
  high: {
    flames: 180,
    smoke: 110,
    steam: 18,
    pierArcs: 5,
    fireboats: 3,
    monitors: 2,
    arcSegments: 20,
    skyline: 340,
  },
  medium: {
    flames: 120,
    smoke: 72,
    steam: 12,
    pierArcs: 4,
    fireboats: 3,
    monitors: 1,
    arcSegments: 14,
    skyline: 230,
  },
  low: {
    flames: 64,
    smoke: 40,
    steam: 6,
    pierArcs: 2,
    fireboats: 2,
    monitors: 1,
    arcSegments: 10,
    skyline: 140,
  },
};

// ---------------------------------------------------------------------------
// Where she burns.

/** A burning box: ship frame (m), from her data. */
export interface FireBox {
  fromX: number;
  toX: number;
  baseZ: number;
  topZ: number;
  /** Half its breadth (m). */
  half: number;
  /** 0 the lowest burning deck, up. */
  level: number;
}

type FireShip = Pick<
  ShipSpec,
  "superstructure" | "hoses" | "beam" | "sheerZ" | "stations" | "lbp"
>;

/**
 * Her burning boxes: those her hoses pour into (the Normandie's promenade,
 * boat and sun decks; a crossover's every box), else her three highest.
 */
export function fireBoxesOf(spec: FireShip): FireBox[] {
  const named = new Set<string>();
  for (const h of spec.hoses ?? []) for (const id of h.into) named.add(id);
  let boxes = spec.superstructure.filter((b) => b.id && named.has(b.id));
  if (boxes.length === 0)
    boxes = [...spec.superstructure]
      .sort((a, b) => b.topZ - a.topZ)
      .slice(0, 3);
  const out = boxes.map((b) => {
    const mid = (b.fromX + b.toX) / 2;
    const baseZ = b.baseZ ?? spec.sheerZ(mid);
    const half = Math.min(
      b.halfBreadthM ?? Infinity,
      spec.beam / 2 + (b.overhangM ?? 0)
    );
    return {
      fromX: b.fromX,
      toX: b.toX,
      baseZ,
      topZ: Math.max(b.topZ, baseZ + 1),
      half,
      level: 0,
    };
  });
  // Levels by height: the lowest deck burns first.
  const tops = [...new Set(out.map((b) => b.topZ))].sort((a, b) => a - b);
  for (const b of out) b.level = tops.indexOf(b.topZ);
  return out;
}

/** Where along her it started: midships (x = 0), inside her burning decks. */
export function fireOriginX(boxes: readonly FireBox[]): number {
  if (boxes.length === 0) return 0;
  const lo = Math.min(...boxes.map((b) => b.fromX));
  const hi = Math.max(...boxes.map((b) => b.toX));
  return Math.max(lo, Math.min(hi, 0));
}

/** One place flames come out of her (ship frame) and when it catches. */
export interface FireSpot {
  x: number;
  y: number;
  z: number;
  /** Shown t it catches (Infinity: never, aft of the spread). */
  startT: number;
  /** 0..1: out of a window on her side (1) or through the roof (0). */
  side: number;
}

function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** When the fire reaches x on a deck `level` up (clock s; ours). */
export function catchesAt(
  x: number,
  level: number,
  origin: number,
  lo: number,
  hi: number,
  look: FireLook = PIER_FIRE
): number {
  const delay = level * look.deckDelayS;
  if (look.origins) {
    // Several fires at once, each spreading both ways: the nearest wins.
    let best = Infinity;
    for (const share of look.origins) {
      const o = lo + (hi - lo) * share;
      best = Math.min(best, Math.abs(x - o) / Math.max(1e-3, look.spreadMs));
    }
    return delay + best;
  }
  if (x >= origin) {
    const span = Math.max(1, hi - origin);
    return delay + ((x - origin) / span) * look.spreadForwardS;
  }
  const reach = (origin - lo) * look.spreadAftShare;
  if (origin - x > reach) return Infinity;
  return delay + ((origin - x) / Math.max(1, reach)) * look.spreadForwardS;
}

/**
 * `n` places along her burning decks, picked by length (deterministic):
 * three in five through the roof, the rest out of her windows on either
 * side, each with the moment it catches.
 */
export function fireSpots(
  spec: FireShip,
  n: number,
  look: FireLook = PIER_FIRE
): FireSpot[] {
  const boxes = fireBoxesOf(spec);
  if (boxes.length === 0 || n <= 0) return [];
  const origin = fireOriginX(boxes);
  const lo = Math.min(...boxes.map((b) => b.fromX));
  const hi = Math.max(...boxes.map((b) => b.toX));
  const lens = boxes.map((b) => Math.max(1, b.toX - b.fromX));
  const total = lens.reduce((a, b) => a + b, 0);
  const out: FireSpot[] = [];
  for (let i = 0; i < n; i += 1) {
    let pick = hash(i, 1) * total;
    let k = 0;
    while (k < boxes.length - 1 && pick > lens[k]) {
      pick -= lens[k];
      k += 1;
    }
    const b = boxes[k];
    const x = b.fromX + 3 + hash(i, 2) * Math.max(0, b.toX - b.fromX - 6);
    const onSide = hash(i, 3) < 0.4;
    const port = hash(i, 4) < 0.5 ? 1 : -1;
    const y = onSide
      ? port * (b.half + 0.3)
      : (hash(i, 5) * 2 - 1) * b.half * 0.75;
    const z = onSide
      ? b.baseZ + (b.topZ - b.baseZ) * (0.35 + 0.4 * hash(i, 6))
      : b.topZ + 0.3;
    out.push({
      x,
      y,
      z,
      startT: catchesAt(x, b.level, origin, lo, hi, look),
      side: onSide ? 1 : 0,
    });
  }
  return out;
}

/** How hard one spot burns at clock t (0..1): the fire's, once it caught. */
export function spotLevel(
  spot: FireSpot,
  t: number,
  outT: number,
  look: FireLook = PIER_FIRE
): number {
  if (!(t >= spot.startT)) return 0;
  return (
    flameIntensity(t, outT, look) * smooth(spot.startT, spot.startT + 300, t)
  );
}

// ---------------------------------------------------------------------------
// The hoses.

/**
 * How hard hose `i` runs now, from the frame (0 off; 1 its real rate; the
 * What if's "a lot" up to 1.5). Missing frame data: off.
 */
export function hoseStrength(
  hoseM3s: readonly number[] | undefined,
  hoses: readonly HoseSpec[] | undefined,
  i: number
): number {
  const now = hoseM3s?.[i] ?? 0;
  const real = hoses?.[i]?.m3s ?? 0;
  if (!(now > 0) || !(real > 0)) return 0;
  return Math.min(1.5, now / real);
}

/** Whether any hose runs now (the arcs are drawn only then). */
export function anyHoseOn(hoseM3s: readonly number[] | undefined): boolean {
  if (!hoseM3s) return false;
  for (const v of hoseM3s) if (v > 0) return true;
  return false;
}

/** Her river (port) side: the fireboats lie this far off her side (m; ours). */
export const FIREBOAT_OFF_M = 26;
/** A fireboat: length, beam, height of her monitor tower (m; ours, a
 *  1930s New York fireboat about 40 m long). */
export const FIREBOAT = { lengthM: 36, beamM: 8, towerM: 9 } as const;
/** Once the hoses stop they back off into the slip this far (m)... */
export const FIREBOAT_AWAY_M = 160;
/** ...over this long (shown s; ours). */
export const FIREBOAT_AWAY_S = 1800;

/**
 * The fireboats' places (x along her, y off her port side, or her starboard
 * side for `side` −1; level frame).
 */
export function fireboatSpots(
  spec: FireShip,
  n: number,
  side: 1 | -1 = 1
): { x: number; y: number }[] {
  const boxes = fireBoxesOf(spec);
  const lo = boxes.length ? Math.min(...boxes.map((b) => b.fromX)) : -40;
  const hi = boxes.length ? Math.max(...boxes.map((b) => b.toX)) : 40;
  const out: { x: number; y: number }[] = [];
  for (let i = 0; i < n; i += 1) {
    const u = n === 1 ? 0.5 : i / (n - 1);
    out.push({
      x: lo + (hi - lo) * (0.15 + 0.7 * u),
      y: side * (spec.beam / 2 + FIREBOAT_OFF_M + (i % 2) * 9),
    });
  }
  return out;
}

/** How far out the fireboats have backed off at shown t (m). */
export function fireboatAway(t: number, outT: number): number {
  if (!(outT > 0) || t <= outT) return 0;
  return FIREBOAT_AWAY_M * smooth(outT, outT + FIREBOAT_AWAY_S, t);
}

/** She heels toward a side's fireboats from this list (deg; ours)... */
export const FIREBOAT_CLEAR_FROM_DEG = 12;
/** ...and they have backed right off by this one. */
export const FIREBOAT_CLEAR_BY_DEG = 35;

/**
 * How far one side's fireboats have backed off (m): once the hoses stop
 * (`fireboatAway`), or, where the look says so (`clearOnHeel`), sooner
 * as she heels toward them (`listDeg` + to starboard; `side` +1 port, −1
 * starboard), so her rolling sides never come down on them.
 */
export function fireboatSideAway(
  t: number,
  outT: number,
  listDeg: number,
  side: 1 | -1,
  look: FireLook = PIER_FIRE
): number {
  if (!look.clearOnHeel) return fireboatAway(t, outT);
  const toward = side === -1 ? listDeg : -listDeg;
  const heel =
    FIREBOAT_AWAY_M *
    smooth(FIREBOAT_CLEAR_FROM_DEG, FIREBOAT_CLEAR_BY_DEG, toward);
  return Math.max(fireboatAway(t, outT), heel);
}

/** One hose's arc: from a nozzle (level frame) to her deck (ship frame). */
export interface ArcPlan {
  /** Index into `spec.hoses`. */
  hose: number;
  /** The nozzle: x along her, y (+ port), z over the still water (m). */
  from: [number, number, number];
  /** Where it lands on her: ship frame. */
  aim: [number, number, number];
  /** A fireboat's monitor (which boat), or null (the pier). */
  boat: number | null;
  /** The fireboat's side: +1 port, −1 starboard (0 the pier). */
  boatSide: 1 | -1 | 0;
  /** 0..1, for its own flicker and width. */
  seed: number;
}

/**
 * The arcs for her hoses: every port-side hose plays from the fireboats'
 * monitors, every starboard one from the pier (its apron and its shed's
 * roof, `pier`), each aimed at her burning decks on its own side. With no
 * pier (`null`, out in the harbour) the starboard hoses play from
 * fireboats on her starboard side too.
 */
export function arcPlans(
  spec: FireShip,
  counts: Pick<FireCounts, "pierArcs" | "fireboats" | "monitors">,
  pier: { apronY: number; roofZ: number; deckZ: number } | null
): ArcPlan[] {
  const hoses = spec.hoses ?? [];
  const boxes = fireBoxesOf(spec);
  if (boxes.length === 0) return [];
  const lo = Math.min(...boxes.map((b) => b.fromX));
  const hi = Math.max(...boxes.map((b) => b.toX));
  const top = boxes.reduce((a, b) => (b.topZ > a.topZ ? b : a), boxes[0]);
  const boats = fireboatSpots(spec, counts.fireboats);
  const out: ArcPlan[] = [];
  const aimAt = (x: number, side: 1 | -1): [number, number, number] => {
    // The deck there: the highest burning box over x (else the top one).
    let b: FireBox | null = null;
    for (const c of boxes)
      if (x >= c.fromX && x <= c.toX && (!b || c.topZ > b.topZ)) b = c;
    const on = b ?? top;
    return [x, side * Math.max(0, on.half - 3), on.topZ + 0.5];
  };
  const fromBoats = (i: number, sideBoats: typeof boats, side: 1 | -1) => {
    sideBoats.forEach((bt, j) => {
      for (let m = 0; m < counts.monitors; m += 1) {
        const seed = hash(i * 31 + j * 7 + m, 9);
        const x = bt.x + (m - (counts.monitors - 1) / 2) * 8;
        out.push({
          hose: i,
          from: [x, bt.y - side, FIREBOAT.towerM],
          aim: aimAt(Math.max(lo, Math.min(hi, x + (seed - 0.5) * 30)), side),
          boat: j,
          boatSide: side,
          seed,
        });
      }
    });
  };
  hoses.forEach((h, i) => {
    if (h.side === "port") fromBoats(i, boats, 1);
    else if (!pier) fromBoats(i, fireboatSpots(spec, counts.fireboats, -1), -1);
    else {
      for (let j = 0; j < counts.pierArcs; j += 1) {
        const seed = hash(i * 17 + j, 11);
        const u = counts.pierArcs === 1 ? 0.5 : j / (counts.pierArcs - 1);
        const x = lo + (hi - lo) * (0.1 + 0.8 * u);
        const roof = j % 2 === 0;
        out.push({
          hose: i,
          from: [
            x + (seed - 0.5) * 10,
            pier.apronY - (roof ? 5 : 1.5),
            roof ? pier.roofZ + 1.5 : pier.deckZ + 1.5,
          ],
          aim: aimAt(x + (seed - 0.5) * 16, -1),
          boat: null,
          boatSide: 0,
          seed,
        });
      }
    }
  });
  return out;
}

/**
 * A point along an arc (a jet's curve, a quadratic Bézier lifted over both
 * ends): `a` to `b` (three.js), `u` 0..1, into `out`. The lift is
 * `liftM` plus a third of the run across.
 */
export function arcPoint(
  a: readonly number[],
  b: readonly number[],
  liftM: number,
  u: number,
  out: number[]
): number[] {
  const run = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const cx = (a[0] + b[0]) / 2;
  const cz = (a[2] + b[2]) / 2;
  const cy = Math.max(a[1], b[1]) + liftM + run / 3;
  const v = 1 - u;
  out[0] = v * v * a[0] + 2 * v * u * cx + u * u * b[0];
  out[1] = v * v * a[1] + 2 * v * u * cy + u * u * b[1];
  out[2] = v * v * a[2] + 2 * v * u * cz + u * u * b[2];
  return out;
}

/**
 * The wind's way in three.js (x, z; unit): toward `WIND_FROM_DEG` + 180°,
 * for a scene whose +x is `headingDeg` true.
 */
export function windToThree(
  headingDeg: number,
  fromDeg: number = WIND_FROM_DEG
): [number, number] {
  const rel = ((fromDeg + 180 - headingDeg) * Math.PI) / 180;
  // Clockwise from her bow: ship-frame (cos, −sin) → three (x, −y).
  return [Math.cos(rel), Math.sin(rel)];
}
