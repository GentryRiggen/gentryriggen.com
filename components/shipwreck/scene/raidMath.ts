import type { QualityTier } from "@/lib/shipwreck/playback";
import type { BombSpec, Opening, ShipSpec } from "@/lib/shipwreck/ships/types";

/**
 * The air raid's pure maths (the Arizona's morning, spec R11; README "The
 * Arizona's morning"): where the planes fly on each pass, where each bomb
 * falls and lands, and the blast's middle. Times are her real seconds from
 * the alarm (`SimFrame.realT`); places are her level frame (metres, x
 * forward, y to port, z up from the sea), the frame her mooring holds.
 */

/** Planes in each formation (three, as in the photographs of the raid). */
export const PLANES_PER_PASS = 3;
/** How long a formation is in sight either side of its pass (real s). */
export const PASS_HALF_S = 30;
/** Their speed over the harbour (m/s), and their height. */
export const PLANE_SPEED_MS = 60;
export const PLANE_HEIGHT_M = 95;
/** They come in high and swoop low over her: height gained per m² away. */
const SWOOP = 0.00007;
/** Drawn bigger than life so a young player sees them (ours). */
export const PLANE_SCALE = 1.6;
/** A bomb falls for this long before it lands (shortened to stay in view). */
export const BOMB_FALL_S = 9;
/** A splash's column: how tall, how long it rises and how long it lasts. */
export const SPLASH_HEIGHT_M = 48;
export const SPLASH_RISE_S = 2.2;
export const SPLASH_LIFE_S = 14;
/** The fireball's growth and life (real s), and its size (m). */
export const FIREBALL_GROW_S = 3;
export const FIREBALL_LIFE_S = 10;
export const FIREBALL_R_M = 55;
/** The black smoke column: how high its puffs rise, how long each lives. */
export const SMOKE_TOP_M = 320;
export const SMOKE_LIFE_S = 45;
/** Today's memorial fades in over this long (real s). */
export const MEMORIAL_FADE_S = 20;

/** Billboard counts by tier (planes are instanced at every tier). */
export const RAID_COUNTS: Record<
  QualityTier,
  { splashPuffs: number; flames: number; smoke: number; fireball: number }
> = {
  high: { splashPuffs: 14, flames: 50, smoke: 70, fireball: 36 },
  medium: { splashPuffs: 10, flames: 34, smoke: 48, fireball: 26 },
  low: { splashPuffs: 7, flames: 20, smoke: 30, fireball: 16 },
};

/** Where a pass's formation crosses her, and from which way (radians). */
function passCourse(k: number): { x: number; y: number; dir: number } {
  // Ours: each formation from a different quarter, over her middle.
  const dirs = [2.6, -2.2, 0.5, -0.4];
  return { x: [-30, 10, 30, 40][k % 4], y: 0, dir: dirs[k % 4] };
}

/**
 * Plane `j` of pass `k` at real time `rt` into `out` (level frame x, y, z
 * and its heading, radians from +x toward +y), or false when out of sight.
 */
export function planeAt(
  bomb: Pick<BombSpec, "passes">,
  k: number,
  j: number,
  rt: number,
  out: [number, number, number, number]
): boolean {
  const passT = bomb.passes[k];
  if (passT === undefined) return false;
  const tau = rt - passT;
  if (tau < -PASS_HALF_S || tau > PASS_HALF_S) return false;
  const c = passCourse(k);
  const dx = Math.cos(c.dir);
  const dy = Math.sin(c.dir);
  // A vee: the leader ahead, the wingmen back and out to each side.
  const back = j === 0 ? 0 : 16;
  const side = j === 0 ? 0 : j === 1 ? 15 : -15;
  const d = PLANE_SPEED_MS * tau - back;
  out[0] = c.x + dx * d - dy * side;
  out[1] = c.y + dy * d + dx * side;
  out[2] = PLANE_HEIGHT_M + SWOOP * d * d + 6 * j + 5 * Math.sin(0.15 * rt + k);
  out[3] = c.dir;
  return true;
}

/** One bomb's landing: when, where (level frame), and in the water or on her. */
export interface Impact {
  t: number;
  x: number;
  y: number;
  /** Lands in the water beside her (a splash) or on her deck (a hit). */
  water: boolean;
  /** The big bomb (its hit, or its miss when nothing was chosen). */
  big: boolean;
}

/**
 * Every bomb that lands near her this run: the near misses (always), and
 * the big bomb on her where the run's openings say (`openings` from
 * `bomb.hitT` on; her real hit at `bomb.hitX`), or in the water beside
 * her when nothing was chosen (the What-if miss).
 */
export function impacts(
  spec: Pick<ShipSpec, "beam" | "bomb" | "compartments">,
  openings: readonly Pick<Opening, "t" | "x" | "compartmentId">[]
): Impact[] {
  const bomb = spec.bomb;
  if (!bomb) return [];
  const half = spec.beam / 2;
  const out: Impact[] = bomb.nearMisses.map((m) => ({
    t: m.t,
    x: m.x,
    y: (m.side === "port" ? 1 : -1) * (half + m.offM),
    water: true,
    big: false,
  }));
  const hit = openings.filter((o) => (o.t ?? 0) >= bomb.hitT);
  if (hit.length === 0) {
    out.push({
      t: bomb.hitT,
      x: bomb.hitX,
      y: (bomb.side === "port" ? 1 : -1) * (half + 14),
      water: true,
      big: true,
    });
  } else {
    // Her real spot: where the bomb struck (turret 2), not the blast's middle.
    const spot = hit.some((o) => o.compartmentId === bomb.spot)
      ? bomb.hitX
      : hit[0].x;
    out.push({ t: bomb.hitT, x: spot, y: 0, water: false, big: true });
  }
  return out.sort((a, b) => a.t - b.t);
}

/** The blast's middle along her (level x): her openings at `bomb.blastT`. */
export function blastX(
  bomb: Pick<BombSpec, "blastT" | "hitX">,
  openings: readonly Pick<Opening, "t" | "x">[]
): number | null {
  const at = openings.filter((o) => (o.t ?? 0) === bomb.blastT);
  if (at.length === 0) return null;
  return at.reduce((a, o) => a + o.x, 0) / at.length;
}

/** 0..1 smoothstep. */
export function smooth(a: number, b: number, v: number): number {
  const u = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

/** A stable pseudo-random 0..1 for (a, b). */
export function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
