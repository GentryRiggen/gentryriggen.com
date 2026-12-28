import type { QualityTier } from "@/lib/shipwreck/playback";
import {
  LEXINGTON_TIMES,
  LEX_EXPLOSION,
} from "@/lib/shipwreck/ships/lexington";
import {
  LEX_BEAM,
  LEX_DECK,
  LEX_LBP,
  frameX,
} from "@/lib/shipwreck/ships/lexingtonHull";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimEvent } from "@/lib/shipwreck/sim/events";

/**
 * The Coral Sea's pure maths (the Lexington's day, spec R10; README "The
 * Lexington's day"): the attack's planes and bombs, the blasts, the fire
 * growing along her, her escorts, abandon ship's boats and rafts, and the
 * Phelps. No three.js: the scene, the cameras, the sound and the tests read
 * the same numbers.
 *
 * Times are shown seconds (`LEXINGTON_TIMES`; her clock runs ×1 through the
 * attack and round the first blast, faster through the afternoon). Places
 * are her level frame (metres, x forward, y to port, z up from the sea;
 * her yaw but not her list), or her ship frame (on her: the fire, the
 * blasts), in the Lexington's numbers; another ship in her story takes
 * them at the same share of her length and beam (`onHull`).
 *
 * What happens comes from the run: her blasts, abandon ship and the
 * Phelps's torpedoes are the track's events (a What if without them has
 * none of what they bring); the planes, the bombs and the near misses are
 * every run's (her bombs opened no plating, so the sim has no openings for
 * them [WDR]).
 */

const DEG = Math.PI / 180;
const T = LEXINGTON_TIMES;
const HALF_LBP = LEX_LBP / 2;
const HALF_BEAM = LEX_BEAM / 2;

// ---------------------------------------------------------------------------
// Counts per tier.

/** Billboards and small craft per tier (planes are instanced at every tier). */
export const CORAL_COUNTS: Record<
  QualityTier,
  {
    /** Puffs in each splash column (three columns can stand at once). */
    splashPuffs: number;
    /** A blast's fireball (flames) and its smoke tower (puffs). */
    fireball: number;
    tower: number;
    /** The fire along her: flames, and the smoke pouring off downwind. */
    flames: number;
    smoke: number;
    /** Life rafts on the water at abandon ship. */
    rafts: number;
    /** The attack's anti-aircraft fire: black shell bursts (puffs) and
     *  tracer rounds (flames). */
    flak: number;
    tracers: number;
    /** The escorts' ring on the horizon (the ones alongside and the Phelps
     *  are drawn at every tier: they are the story). */
    ring: boolean;
  }
> = {
  high: {
    splashPuffs: 16,
    fireball: 40,
    tower: 60,
    flames: 90,
    smoke: 150,
    rafts: 28,
    flak: 36,
    tracers: 48,
    ring: true,
  },
  medium: {
    splashPuffs: 12,
    fireball: 28,
    tower: 40,
    flames: 64,
    smoke: 100,
    rafts: 18,
    flak: 24,
    tracers: 32,
    ring: true,
  },
  low: {
    splashPuffs: 8,
    fireball: 18,
    tower: 24,
    flames: 36,
    smoke: 56,
    rafts: 10,
    flak: 12,
    tracers: 16,
    ring: false,
  },
};

/** Splash columns standing at once (each takes `splashPuffs`). */
export const MAX_SPLASHES = 3;

// ---------------------------------------------------------------------------
// Another ship in her story: her places at the same share of length/beam.

/** The ship-frame x of a Lexington x on `spec` (the same share of length). */
export function onHull(spec: Pick<ShipSpec, "lbp">, x: number): number {
  return (x / HALF_LBP) * (spec.lbp / 2);
}

/** The same for a Lexington y (the same share of beam). */
export function acrossHull(spec: Pick<ShipSpec, "beam">, y: number): number {
  return (y / HALF_BEAM) * (spec.beam / 2);
}

/**
 * Her top at x (m over the keel): the Lexington's flight deck; another
 * ship's highest full-width superstructure box there, else her deck edge.
 */
export function deckTopAt(
  spec: Pick<ShipSpec, "id" | "superstructure" | "sheerZ">,
  x: number
): number {
  if (spec.id === "lexington") return LEX_DECK.flight;
  let z = spec.sheerZ(x);
  for (const b of spec.superstructure)
    if (b.halfBreadthM === undefined && x >= b.fromX && x <= b.toX)
      z = Math.max(z, b.topZ);
  return z;
}

// ---------------------------------------------------------------------------
// The planes.

/** Drawn bigger than life so a young player sees them (ours, AirRaid's). */
export const CORAL_PLANE_SCALE = 1.8;
/** Level flight (m/s): the torpedo planes and the formations. */
export const PLANE_MS = 55;

/**
 * A formation's level pass in her level frame: it crosses (x, y) at `t`
 * on heading `dir` (radians from her bow toward port), `n` planes in a vee
 * at `z` m. Ours: the attackers came from several quarters [SHR].
 */
export interface LevelPass {
  t: number;
  x: number;
  y: number;
  dir: number;
  z: number;
  n: number;
}

/**
 * The formations (ours): dive bombers coming in high from ahead and to
 * port before the torpedoes (seen on the run-in), two torpedo planes
 * low across her bow from starboard whose torpedoes missed, and the last
 * planes leaving to the north-west.
 */
export const LEVEL_PASSES: readonly LevelPass[] = [
  { t: -55, x: 200, y: 260, dir: -2.4, z: 520, n: 3 },
  { t: -40, x: 120, y: 180, dir: -2.6, z: 560, n: 3 },
  { t: 14, x: 230, y: 0, dir: 1.45, z: 28, n: 1 },
  { t: 26, x: 300, y: 0, dir: 1.7, z: 24, n: 1 },
  { t: 160, x: 60, y: 120, dir: 2.3, z: 260, n: 3 },
];
/** A pass is in sight this long either side of its crossing (s). */
export const PASS_HALF_S = 40;

/**
 * Plane `j` of a level pass at shown `t` into `out` (level x, y, z, heading
 * in her level frame, pitch), or false when out of sight.
 */
export function levelPassAt(
  p: LevelPass,
  j: number,
  t: number,
  out: [number, number, number, number, number]
): boolean {
  const tau = t - p.t;
  if (tau < -PASS_HALF_S || tau > PASS_HALF_S || j >= p.n) return false;
  const back = j === 0 ? 0 : 18;
  const side = j === 0 ? 0 : j === 1 ? 16 : -16;
  const d = PLANE_MS * tau - back;
  const c = Math.cos(p.dir);
  const s = Math.sin(p.dir);
  out[0] = p.x + c * d - s * side;
  out[1] = p.y + s * d + c * side;
  out[2] = p.z + 5 * j + 3 * Math.sin(0.2 * t + j);
  out[3] = p.dir;
  out[4] = 0;
  return true;
}

/** A torpedo plane's run: drops its torpedo this far out (m, Torpedo.tsx's
 *  track length, so the wake starts where it splashed). */
export const DROP_RANGE_M = 700;
/** Its height coming in, at the drop, and its climb after (m, m/s). */
const TORPEDO_PLANE_IN_M = 45;
const TORPEDO_PLANE_DROP_M = 18;
const TORPEDO_PLANE_CLIMB_MS = 9;

/**
 * The torpedo plane at `tau` s after its drop, along the track (earth
 * frame): `hx, hy` where the torpedo struck, `ox, oy` the unit way out
 * from her side along its track. Into `out` (earth x, y, z, heading,
 * pitch); false when out of sight. It flies in low along the track, drops
 * its torpedo at `DROP_RANGE_M`, and climbs away over and past her course.
 */
export function torpedoPlaneAt(
  hx: number,
  hy: number,
  ox: number,
  oy: number,
  tau: number,
  out: [number, number, number, number, number]
): boolean {
  if (tau < -26 || tau > 30) return false;
  const d = DROP_RANGE_M - PLANE_MS * tau;
  out[0] = hx + ox * d;
  out[1] = hy + oy * d;
  const climb = Math.max(0, tau - 3);
  out[2] =
    tau < 0
      ? TORPEDO_PLANE_DROP_M +
        (TORPEDO_PLANE_IN_M - TORPEDO_PLANE_DROP_M) * smooth(0, -14, tau)
      : TORPEDO_PLANE_DROP_M + TORPEDO_PLANE_CLIMB_MS * climb;
  out[3] = Math.atan2(-oy, -ox);
  out[4] = tau > 3 ? Math.atan2(TORPEDO_PLANE_CLIMB_MS, PLANE_MS) : 0;
  return true;
}

/** The dive: its angle (70°), speed (m/s) and release height (m). Ours. */
export const DIVE_DEG = 70;
export const DIVE_MS = 90;
export const RELEASE_M = 260;
const G = 9.81;
/** How long a bomb falls from the release (s), from the dive's speed. */
export const BOMB_FALL_S = (() => {
  const vz = DIVE_MS * Math.sin(DIVE_DEG * DEG);
  return (-vz + Math.sqrt(vz * vz + 2 * G * RELEASE_M)) / G;
})();
/** How far ahead of the release a bomb lands (m along the dive). */
const BOMB_RUN_M = DIVE_MS * Math.cos(DIVE_DEG * DEG) * BOMB_FALL_S;

/** A bomb that lands on or beside her. */
export interface BombDrop {
  /** Shown s it lands. */
  t: number;
  /** Where (level frame for a near miss; ship frame for a hit). */
  x: number;
  y: number;
  z: number;
  /** In the water beside her (a splash) or on her (a hit's flash). */
  water: boolean;
  /** The dive's heading (radians in her level frame). */
  dir: number;
}

/**
 * The bombs on her own hull: two hits [WDR] (the port 5-inch ready-service
 * locker, frames 55–58, and the funnel's port side, about frame 103) and
 * the near misses on both sides (the one by frame 87 [WDR]; the others
 * ours: their times, places and number).
 */
const LEX_BOMBS: readonly BombDrop[] = [
  { t: 32, x: 80, y: -(HALF_BEAM + 20), z: 0, water: true, dir: 0.3 },
  {
    t: T.nearMiss,
    x: frameX(87),
    y: HALF_BEAM + 9,
    z: 0,
    water: true,
    dir: -0.5,
  },
  {
    t: T.bomb1,
    x: frameX(56.5),
    y: HALF_BEAM - 0.5,
    z: LEX_DECK.flight - 2.5,
    water: false,
    dir: -0.2,
  },
  { t: 94, x: -62, y: -(HALF_BEAM + 24), z: 0, water: true, dir: 2.8 },
  {
    t: T.bomb2,
    x: frameX(103),
    y: -8,
    z: LEX_DECK.flight + 9,
    water: false,
    dir: 0.6,
  },
  { t: 128, x: -96, y: HALF_BEAM + 16, z: 0, water: true, dir: -2.9 },
];

/** The bombs on a ship in her story (at the same share of length/beam). */
export function bombsFor(
  spec: Pick<ShipSpec, "id" | "lbp" | "beam" | "superstructure" | "sheerZ">
): BombDrop[] {
  return LEX_BOMBS.map((b) => {
    if (spec.id === "lexington") return { ...b };
    const x = onHull(spec, b.x);
    const y = b.water
      ? Math.sign(b.y) * (spec.beam / 2 + (Math.abs(b.y) - HALF_BEAM))
      : acrossHull(spec, b.y);
    const z = b.water ? 0 : deckTopAt(spec, x) + (b.z - LEX_DECK.flight);
    return { ...b, x, y, z };
  });
}

/**
 * The dive bomber of bomb `b` at shown `t` (level frame) into `out` (x,
 * y, z, heading, pitch), or false out of sight: down its dive at 70° to
 * the release at `RELEASE_M`, then pulling out low over her and climbing
 * away.
 */
export function diveAt(
  b: BombDrop,
  t: number,
  out: [number, number, number, number, number]
): boolean {
  const tau = t - (b.t - BOMB_FALL_S);
  if (tau < -7 || tau > 14) return false;
  const c = Math.cos(b.dir);
  const s = Math.sin(b.dir);
  const ch = Math.cos(DIVE_DEG * DEG);
  const sh = Math.sin(DIVE_DEG * DEG);
  // The release point, back along the dive from where the bomb lands.
  const rx = b.x - c * BOMB_RUN_M;
  const ry = b.y - s * BOMB_RUN_M;
  const rz = RELEASE_M + b.z;
  if (tau <= 0) {
    out[0] = rx + c * ch * DIVE_MS * tau;
    out[1] = ry + s * ch * DIVE_MS * tau;
    out[2] = rz - sh * DIVE_MS * tau;
    out[3] = b.dir;
    out[4] = -DIVE_DEG * DEG;
    return true;
  }
  // The pull-out: the dive's fall eases to level (3 s), then a climb.
  const PULL = 3;
  const vz0 = sh * DIVE_MS;
  const u = Math.min(tau, PULL);
  const drop = vz0 * u - (vz0 / (2 * PULL)) * u * u;
  const climb = Math.max(0, tau - PULL) ** 2 * 1.2;
  const run = ch * DIVE_MS * tau + 9 * tau * tau;
  out[0] = rx + c * run;
  out[1] = ry + s * run;
  out[2] = rz - drop + climb;
  const vz = tau < PULL ? -(vz0 * (1 - tau / PULL)) : 2.4 * (tau - PULL);
  out[3] = b.dir;
  out[4] = Math.atan2(vz, ch * DIVE_MS + 18 * tau);
  return true;
}

/**
 * Bomb `b`'s place at shown `t` while it falls (level frame for a near
 * miss; ship frame for a hit, as its target), or false.
 */
export function bombAt(
  b: BombDrop,
  t: number,
  out: [number, number, number]
): boolean {
  const tau = t - (b.t - BOMB_FALL_S);
  if (tau < 0 || tau >= BOMB_FALL_S) return false;
  const c = Math.cos(b.dir);
  const s = Math.sin(b.dir);
  const ch = Math.cos(DIVE_DEG * DEG);
  const sh = Math.sin(DIVE_DEG * DEG);
  const run = ch * DIVE_MS * tau;
  out[0] = b.x - c * (BOMB_RUN_M - run);
  out[1] = b.y - s * (BOMB_RUN_M - run);
  out[2] = Math.max(
    b.z,
    b.z + RELEASE_M - sh * DIVE_MS * tau - 0.5 * G * tau * tau
  );
  return true;
}

// ---------------------------------------------------------------------------
// Her anti-aircraft fire.

/**
 * Her guns and her screen's fired back through the attack [SHR]: her
 * twelve 5-inch/25s (shells bursting round the planes as black puffs),
 * her quad 1.1-inch mounts and 20 mm guns (tracer rounds, glowing, in
 * streams), and her escorts' guns the same. Ours: how many, where they
 * burst and how the streams go. Most miss, as most did: no plane is shot
 * down here (the story is hers).
 */

/** The guns fire from the first planes in range to the attack's end
 *  (shown s: the first formation's pass, the last planes leaving). */
export const AA_FROM = -75;
export const AA_TO = 195;
/** A 5-inch shell's burst: grows, stands and drifts, fades (shown s). */
export const FLAK_GROW_S = 1.2;
export const FLAK_LIFE_S = 7;
/** A burst comes this often (shown s per slot round all the slots). */
export const FLAK_EVERY_S = 0.55;
/** Only planes this high get shell bursts (m): the low ones get tracers. */
export const FLAK_MIN_Z = 140;
/** A tracer stream: its range (m), rounds' speed (m/s) and how long a
 *  burst of fire lasts and pauses (shown s). */
export const TRACER_RANGE_M = 1600;
export const TRACER_MS = 800;
const TRACER_ON_S = 2.4;
const TRACER_OFF_S = 1.3;

/**
 * Her own gun positions that fire tracers, in her level frame (x, y, z up
 * from the sea): the quad 1.1-inch mounts on her starboard flight deck,
 * fore and aft of the island (`LEX_QUAD_SITES`, the model's, at y −12.2),
 * and 20 mm guns on her port catwalks (ours). Another ship in her story
 * fires from the same share of her length and beam, from her top.
 */
export function aaGuns(
  spec: Pick<
    ShipSpec,
    "id" | "lbp" | "beam" | "draught" | "superstructure" | "sheerZ"
  >
): V3L[] {
  const sites: [number, number][] = [
    [48, -12.2],
    [-32, -12.2],
    [70, HALF_BEAM - 1],
    [-70, HALF_BEAM - 1],
  ];
  return sites.map(([x, y]) => {
    const hx = onHull(spec, x);
    return [hx, acrossHull(spec, y), deckTopAt(spec, hx) - spec.draught + 1];
  });
}
type V3L = [number, number, number];

/**
 * Shell burst slot `i` of `n` at shown `t`: when it burst (`born`), or
 * null while the slot is between bursts. Bursts come every
 * `FLAK_EVERY_S` round the slots, each standing `FLAK_LIFE_S`.
 */
export function flakBorn(i: number, n: number, t: number): number | null {
  const cycle = n * FLAK_EVERY_S;
  const k = Math.floor((t - i * FLAK_EVERY_S) / cycle);
  const born = k * cycle + i * FLAK_EVERY_S;
  return t - born <= FLAK_LIFE_S ? born : null;
}

/**
 * Where a shell burst at `born` near the plane at `p` (level x, y, z and
 * heading): behind it and off to a side (they mostly missed), into `out`.
 */
export function flakPlace(
  p: readonly number[],
  born: number,
  i: number,
  out: V3L
): V3L {
  const back = 25 + 60 * hash(i, born);
  const side = (hash(born, i + 1) - 0.5) * 90;
  const up = (hash(i + 2, born) - 0.4) * 60;
  const c = Math.cos(p[3]);
  const sn = Math.sin(p[3]);
  out[0] = p[0] - c * back - sn * side;
  out[1] = p[1] - sn * back + c * side;
  out[2] = Math.max(FLAK_MIN_Z * 0.6, p[2] + up);
  return out;
}

/**
 * A tracer stream's round `j` of `n` at shown `t`: how far along its
 * flight from the gun to the plane (0..1), or −1 while the gun pauses
 * between bursts or the round is not in the air. `stream` staggers the
 * guns' bursts; `dist` is the gun's range to its plane (m).
 */
export function tracerRound(
  stream: number,
  j: number,
  n: number,
  t: number,
  dist: number
): number {
  if (dist > TRACER_RANGE_M || n <= 0) return -1;
  const period = TRACER_ON_S + TRACER_OFF_S;
  const ph = (((t + stream * 1.7) % period) + period) % period;
  if (ph > TRACER_ON_S) return -1;
  const flight = Math.max(0.2, dist / TRACER_MS);
  // The rounds go out evenly through one flight, about 7 a second.
  const u = (((t / flight + j / n) % 1) + 1) % 1;
  // None leaves before the burst began.
  return u * flight > ph ? -1 : u;
}

// ---------------------------------------------------------------------------
// The blasts.

/** What each of her explosions looks like (`LEX_EXPLOSION`'s numbers). */
export interface BlastLook {
  /** Ship frame (the Lexington's numbers). */
  x: number;
  y: number;
  z: number;
  /** The fireball's reach (m) and the smoke tower's height (m). */
  r: number;
  tower: number;
  /** Out of her side (the 3:25 PM blast), not up out of her deck. */
  side: boolean;
  /** A water column at her side (the Phelps's torpedoes), not fire. */
  water: boolean;
}

/** The forward lift (`LEX_LIFTS`, the model's) and the after one. */
const FWD_LIFT_X = 44;
const AFT_LIFT_X = -40;

/**
 * Her explosions by number: 0 the 12:47 blast, the biggest, up out of her
 * flight deck at the forward lift (it blew the lift up [WDR]); 1 the 1:19
 * blast (ours: by the forward lift); 2 the second big one, 2:42, in the
 * forward lift's well [WDR]; 3 the 3:25 blast out of her port side at the
 * second deck (`LEX_BLAST_HOLE`); 4 the torpedo warheads at 5:27, the
 * after lift blown off [WDR]; 5–7 the Phelps's torpedoes (water columns
 * at their openings); 8 the explosions as she went [SHR].
 */
export function blastLook(index: number): BlastLook {
  switch (index) {
    case 0:
      return {
        x: FWD_LIFT_X,
        y: 0,
        z: LEX_DECK.flight,
        r: 55,
        tower: 380,
        side: false,
        water: false,
      };
    case 1:
      return {
        x: 28,
        y: 0,
        z: LEX_DECK.flight,
        r: 30,
        tower: 220,
        side: false,
        water: false,
      };
    case 2:
      return {
        x: FWD_LIFT_X,
        y: 0,
        z: LEX_DECK.flight,
        r: 48,
        tower: 340,
        side: false,
        water: false,
      };
    case 3:
      return {
        x: frameX(45),
        y: HALF_BEAM,
        z: LEX_DECK.second + 1,
        r: 28,
        tower: 200,
        side: true,
        water: false,
      };
    case 4:
      return {
        x: AFT_LIFT_X,
        y: 0,
        z: LEX_DECK.flight,
        r: 42,
        tower: 300,
        side: false,
        water: false,
      };
    case LEX_EXPLOSION.sinking:
      return {
        x: 0,
        y: 0,
        z: LEX_DECK.second,
        r: 32,
        tower: 200,
        side: false,
        water: false,
      };
    default:
      return {
        x: 0,
        y: 0,
        z: 0,
        r: 0,
        tower: 0,
        side: false,
        water: true,
      };
  }
}

/** A fireball's growth and life, and a tower's life (shown s). */
export const FIREBALL_GROW_S = 2.5;
export const FIREBALL_LIFE_S = 12;
export const TOWER_LIFE_S = 70;

/** Her explosions in a run (index and time), from the track's events. */
export function explosionsOf(
  events: readonly SimEvent[]
): { t: number; index: number }[] {
  const out: { t: number; index: number }[] = [];
  for (const e of events)
    if (e.kind === "explosion" && e.index !== undefined)
      out.push({ t: e.t, index: e.index });
  return out;
}

/** Whether `index` is one of her gasoline vapour's blasts (0–4). */
export function isVapourBlast(index: number): boolean {
  return index >= LEX_EXPLOSION.firstBlast && index < LEX_EXPLOSION.firstPhelps;
}

/** Whether `index` is one of the Phelps's torpedoes striking (5–7). */
export function isPhelpsHit(index: number): boolean {
  return index >= LEX_EXPLOSION.firstPhelps && index < LEX_EXPLOSION.sinking;
}

// ---------------------------------------------------------------------------
// The fire (R10): no fire in the sim; it grows from the blast times.

/** The fire along her at a moment (the Lexington's ship-frame x). */
export interface FireSpan {
  /** Its after and forward ends (m). */
  aft: number;
  fwd: number;
  /** How hard it burns (0 none, 1 her whole hangar ablaze). */
  k: number;
}

/**
 * The fire's growth (ours, from the accounts: it began forward round the
 * first blast and the forward lift, spread aft along her hangar through
 * the afternoon as the later blasts came, and was out of control by
 * abandon ship [WDR] [SHR]): [the blast it starts from, after end, forward
 * end, strength]. Each row is reached at its blast; between them it
 * spreads evenly.
 */
const FIRE_KEYS: readonly (readonly [
  blast: number,
  shiftS: number,
  aft: number,
  fwd: number,
  k: number,
])[] = [
  [0, 0, FWD_LIFT_X, FWD_LIFT_X + 4, 0],
  [0, 90, 24, 66, 0.5],
  [1, 0, 10, 80, 0.65],
  [2, 0, -20, 96, 0.85],
  [3, 0, -48, 104, 0.92],
  [4, 0, -122, 112, 1],
];

/**
 * The fire at shown `t` from the run's blast times (`blasts[i]` the time
 * of blast i, or undefined when the run has none: no blasts, no fire).
 */
export function fireAt(
  blasts: readonly (number | undefined)[],
  t: number,
  out: FireSpan = { aft: 0, fwd: 0, k: 0 }
): FireSpan {
  out.aft = 0;
  out.fwd = 0;
  out.k = 0;
  const b0 = blasts[0];
  if (b0 === undefined || t < b0) return out;
  let prev: readonly [number, number, number, number] | null = null;
  for (const [i, shift, aft, fwd, k] of FIRE_KEYS) {
    const bt = blasts[i];
    if (bt === undefined) continue;
    const at = bt + shift;
    if (t <= at) {
      if (!prev) return out;
      const u = (t - prev[0]) / Math.max(1e-6, at - prev[0]);
      out.aft = prev[1] + (aft - prev[1]) * u;
      out.fwd = prev[2] + (fwd - prev[2]) * u;
      out.k = prev[3] + (k - prev[3]) * u;
      return out;
    }
    prev = [at, aft, fwd, k];
  }
  if (prev) {
    out.aft = prev[1];
    out.fwd = prev[2];
    out.k = prev[3];
  }
  return out;
}

/** The run's vapour blast times by number (0–4), from its explosions. */
export function blastTimes(
  explosions: readonly { t: number; index: number }[]
): (number | undefined)[] {
  const out: (number | undefined)[] = [];
  for (const e of explosions) if (isVapourBlast(e.index)) out[e.index] = e.t;
  return out;
}

// ---------------------------------------------------------------------------
// The escorts, the boats and rafts, the Phelps.

export type EscortKind = "cruiser" | "destroyer";

/** Each kind's length (m): a New Orleans-class cruiser (588 ft) and a
 *  Farragut-class destroyer (341 ft) [WP]; drawn from one shape each. */
export const ESCORT_LENGTH_M: Record<EscortKind, number> = {
  cruiser: 179,
  destroyer: 104,
};

export interface Escort {
  kind: EscortKind;
  /** Her station in the screen (level frame, m: ahead, to port). */
  station: readonly [number, number];
  /** Alongside her at abandon ship (level frame), if she came alongside. */
  alongside?: readonly [number, number];
  /** The Phelps: she stays, and fires the torpedoes. */
  phelps?: true;
  /** Part of the ring (dropped at the low tier). */
  ring?: true;
}

/**
 * Her screen (ours: Task Force 17's cruisers and destroyers [WPcs] round
 * her at one to two kilometres; which ship stood where is not recorded).
 * At abandon ship three destroyers come alongside (ours: two on her
 * starboard side, one to port), and the Phelps stays for the end.
 */
export const ESCORTS: readonly Escort[] = [
  { kind: "cruiser", station: [1500, 1150], ring: true },
  { kind: "cruiser", station: [-1350, -1250], ring: true },
  { kind: "cruiser", station: [350, -2000], ring: true },
  { kind: "destroyer", station: [2300, -350], ring: true },
  { kind: "destroyer", station: [-2200, 500], ring: true },
  { kind: "destroyer", station: [900, 1750], alongside: [66, -HALF_BEAM - 21] },
  {
    kind: "destroyer",
    station: [-800, -1800],
    alongside: [-66, -HALF_BEAM - 21],
  },
  { kind: "destroyer", station: [-900, 1700], alongside: [4, HALF_BEAM + 21] },
  { kind: "destroyer", station: [1700, -1500], phelps: true },
];

/** Abandon ship's moments for the escorts (shown s, from the run). */
export interface FleetMoments {
  /** The first boat (abandon ship), or null if she was never abandoned. */
  abandon: number | null;
  /** The Phelps's torpedoes: each hit's time, side and ship-frame x. */
  phelps: readonly { t: number; side: "port" | "starboard"; x: number }[];
}

/** They come alongside over this long before abandon ship (shown s). */
export const ALONGSIDE_IN_S = 240;
/** They stay until her captain is off and this long after (shown s). */
const ALONGSIDE_STAY_S = 80;
/** And steam off to this far (m) over this long (shown s). */
const STANDBY_M = 700;
const STANDBY_S = 200;
/** All of them are well off this long after her captain (shown s). */
export const ALONGSIDE_GONE_S = ALONGSIDE_STAY_S + STANDBY_S;
/** The Phelps stands off her side this far (m) as she fires. */
export const PHELPS_OFF_M = DROP_RANGE_M + 60;
/** And closes in from her station this long before her first torpedo. */
export const PHELPS_IN_S = 300;
/** How far ahead of her she swings round her bow to her other side (m). */
const PHELPS_ROUND_M = 600;

/**
 * Escort `k`'s place at shown `t` (level frame) into `out` (x, y,
 * heading in her level frame); false if she is not drawn.
 */
export function escortAt(
  k: number,
  t: number,
  m: FleetMoments,
  halfBeam: number,
  out: [number, number, number]
): boolean {
  const e = ESCORTS[k];
  if (!e) return false;
  out[0] = e.station[0];
  out[1] = e.station[1];
  out[2] = 0;
  if (e.phelps) {
    const hits = m.phelps;
    if (hits.length === 0) return true;
    const off = halfBeam + PHELPS_OFF_M;
    const first = hits[0];
    const at = (h: (typeof hits)[number]) =>
      [h.x, (h.side === "port" ? 1 : -1) * off] as const;
    const start = first.t - PHELPS_IN_S;
    if (t < start) return true;
    if (t < first.t) {
      const [x, y] = at(first);
      const u = smooth(start, first.t - 20, t);
      out[0] = e.station[0] + (x - e.station[0]) * u;
      out[1] = e.station[1] + (y - e.station[1]) * u;
      return true;
    }
    // From hit to hit: along her side, or round her bow to the other side.
    for (let i = 0; i < hits.length - 1; i += 1) {
      const a = hits[i];
      const b = hits[i + 1];
      if (t >= b.t - 20) continue;
      const [ax, ay] = at(a);
      const [bx, by] = at(b);
      const u = smooth(a.t + 20, b.t - 20, t);
      if (a.side === b.side) {
        out[0] = ax + (bx - ax) * u;
        out[1] = ay + (by - ay) * u;
        return true;
      }
      // Round her bow: half an ellipse from one beam to the other.
      const s = a.side === "port" ? 1 : -1;
      const ang = s * (Math.PI / 2) * (1 - 2 * u);
      const A = PHELPS_ROUND_M;
      out[0] = ax + (bx - ax) * u + A * Math.cos(ang);
      out[1] = off * Math.sin(ang);
      // Her heading along the arc (toward the other side).
      out[2] = Math.atan2(-s * off * Math.cos(ang), s * A * Math.sin(ang));
      return true;
    }
    const [lx, ly] = at(hits[hits.length - 1]);
    out[0] = lx;
    out[1] = ly;
    return true;
  }
  if (!e.alongside || m.abandon === null) return true;
  const inFrom = m.abandon - ALONGSIDE_IN_S;
  if (t < inFrom) return true;
  const [ax, ay] = e.alongside;
  const leave = T.captainOff + ALONGSIDE_STAY_S;
  if (t < leave) {
    const u = smooth(inFrom, m.abandon - 15, t);
    out[0] = e.station[0] + (ax - e.station[0]) * u;
    out[1] = e.station[1] + (ay - e.station[1]) * u;
    return true;
  }
  const u = smooth(leave, leave + STANDBY_S, t);
  out[0] = ax;
  out[1] = ay + Math.sign(ay) * STANDBY_M * u;
  return true;
}

/** A small craft on the water (level frame): a boat or a raft. */
export interface Craft {
  x: number;
  y: number;
  heading: number;
  /** 0 gone, 1 on the water. */
  shown: number;
}

/** The boats shuttle between a destroyer and her side (shown s a round trip). */
export const BOAT_TRIP_S = 90;
/** The rafts are picked up by this long after her captain is off (shown s). */
const RAFTS_GONE_S = 260;

/**
 * Boat `j` (from her `boat-lowered` event at `from`) at shown `t`: a
 * destroyer's whaleboat rowing between the destroyer it came from and her
 * side, until her captain is off.
 */
export function boatAt(
  j: number,
  from: number,
  t: number,
  halfBeam: number,
  out: Craft
): Craft {
  out.shown = 0;
  if (t < from) return out;
  const ship = ESCORTS.filter((e) => e.alongside)[j % 3];
  const [dx, dy] = ship.alongside!;
  const side = Math.sign(dy);
  const near = side * (halfBeam + 4);
  const far = dy - side * 7;
  const x = dx + ((j * 37) % 50) - 25;
  const ph = ((t - from) / BOAT_TRIP_S + j * 0.37) % 1;
  const u = 0.5 - 0.5 * Math.cos(ph * 2 * Math.PI);
  out.x = x;
  out.y = far + (near - far) * u;
  out.heading = Math.PI / 2;
  const end = T.captainOff + 120;
  out.shown = 1 - smooth(end, end + 30, t);
  return out;
}

/**
 * Raft `i` of `n` at shown `t`: life rafts let down her sides from
 * abandon ship on (ours: most on her starboard side, by the destroyers),
 * drifting slowly off her, picked up after her captain is off.
 */
export function raftAt(
  i: number,
  n: number,
  abandon: number,
  t: number,
  halfBeam: number,
  out: Craft
): Craft {
  out.shown = 0;
  const born = abandon + (i / n) * 420;
  if (t < born) return out;
  const r1 = hash(i, 3);
  const r2 = hash(i, 7);
  const side = hash(i, 11) < 0.7 ? -1 : 1;
  const drift = Math.min(28, (t - born) * 0.02);
  out.x = -115 + 230 * r1;
  out.y = side * (halfBeam + 3 + 14 * r2 + drift);
  out.heading = r2 * Math.PI;
  const gone = T.captainOff + RAFTS_GONE_S * (0.5 + 0.5 * r1);
  out.shown = smooth(born, born + 4, t) * (1 - smooth(gone, gone + 20, t));
  return out;
}

/** Lines down her sides at abandon ship (her crew went down them [SHR]). */
export const ROPES = 16;
/** Drawn this thick (m): bigger than life so a young player sees them
 *  (ours, as the planes are). */
export const ROPE_DRAWN_M = 0.4;

/**
 * Rope `i` of `ROPES` at shown `t` (from abandon ship at `abandon`): where
 * it hangs from her deck edge (the Lexington's ship-frame x; `side` 1
 * port, −1 starboard: most by the destroyers to starboard, ours) and how
 * shown (0..1). They go over the side in the first minutes and hang there
 * until her captain is off (the last man down [SHR]) and a little after.
 */
export function ropeAt(
  i: number,
  abandon: number,
  t: number,
  out: { x: number; side: 1 | -1; shown: number }
): { x: number; side: 1 | -1; shown: number } {
  const starboard = i < 11;
  const k = starboard ? i : i - 11;
  const n = starboard ? 11 : ROPES - 11;
  out.side = starboard ? -1 : 1;
  out.x = -118 + (236 * (k + 0.5)) / n + (hash(i, 31) - 0.5) * 8;
  const born = abandon + 8 + 70 * hash(i, 37);
  const end = T.captainOff + 60;
  out.shown =
    t < born ? 0 : smooth(born, born + 3, t) * (1 - smooth(end, end + 20, t));
  return out;
}

// ---------------------------------------------------------------------------
// Helpers.

/** 0..1 smoothstep (a > b runs it backwards). */
export function smooth(a: number, b: number, v: number): number {
  const u = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

/** A stable pseudo-random 0..1 for (a, b). */
export function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
