/**
 * "Fire the cannons!" (the Queen Anne's Revenge), pure: a rolling
 * broadside, gun by gun from her bow, out over the sea at floating barrels.
 * A toy: nothing in the run, the story or the save knows about it. It runs
 * on the wall clock, so it works at any speed and while paused.
 *
 * The rules:
 * - Only ever at barrels and at the empty sea. While anybody is in the
 *   water or in a boat, or another ship is about (another ship's story),
 *   she fires blanks: the bang and the smoke, no ball (`isLive`).
 * - Only the guns over the water fire, on the side the player is looking
 *   at; with too few of them left there is no button (`gunsReady`).
 * - One gun every `ROLL_S`: under three flashes a second, each a small
 *   patch at a muzzle, never the screen.
 */

export type GunSide = "port" | "starboard";

/** Between one gun and the next (s): under three flashes a second. */
export const ROLL_S = 0.36;
/** Before she can fire again after her last gun (s): the crews reload. */
export const RELOAD_S = 1.6;
/** A muzzle this far over the sea can fire (m). */
export const MUZZLE_DRY_M = 0.7;
/** Fewer guns than this over the water: she can't. */
export const LEAST_GUNS = 5;

/** A ball's speed (m/s): slow (a real one's was 300 or more), so a child
 *  can see it fly. */
export const BALL_MS = 66;
const G = 9.81;
/** How far off the barrels float (m), and how far a ball ever goes. */
export const BARREL_OUT_M = [38, 66] as const;
export const RANGE_MAX_M = 100;
/** A gun reaches a barrel this far fore and aft of it (share of range). */
const TRAIN = 0.55;
/** A barrel comes bobbing back up this long after it burst (s). */
export const BARREL_BACK_S = 12;

export function hash01(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** A barrel afloat (earth frame: x, y level), burst until `backAt`. */
export interface Barrel {
  x: number;
  y: number;
  seed: number;
  burstAt: number;
}

/**
 * The barrels along her way in, both sides: `from` to `to` along her
 * course, a loose row either side.
 */
export function barrelRow(from: number, to: number, step = 21): Barrel[] {
  const out: Barrel[] = [];
  const n = Math.max(1, Math.round((to - from) / step));
  for (let i = 0; i < n; i += 1)
    for (const s of [1, -1]) {
      const k = i * 2 + (s > 0 ? 0 : 1);
      const [near, far] = BARREL_OUT_M;
      out.push({
        x: from + step * (i + 0.2 + 0.6 * hash01(k, 1)),
        y: s * (near + (far - near) * hash01(k, 2)),
        seed: hash01(k, 3),
        burstAt: -Infinity,
      });
    }
  return out;
}

export function isAfloat(b: Barrel, now: number): boolean {
  return now - b.burstAt > BARREL_BACK_S;
}

/** A gun as it stands now: its muzzle and its way out (earth, z up). */
export interface GunNow {
  index: number;
  x: number;
  y: number;
  z: number;
  /** Its way out over the sea (unit, level). */
  ux: number;
  uy: number;
}

export interface Shot {
  gun: GunNow;
  side: GunSide;
  /** Seconds after the order. */
  delay: number;
  /** The ball's speed (earth), or null: a blank. */
  v: [number, number, number] | null;
  /** Its flight (s), and where it comes down. */
  flight: number;
  at: [number, number];
  /** The barrel it bursts, or null. */
  barrel: number | null;
}

/** The guns that can fire: their muzzles over the water. */
export function dryGuns(guns: readonly GunNow[]): GunNow[] {
  return guns.filter((g) => g.z > MUZZLE_DRY_M);
}

/** A ball's speed from a muzzle to a point on the sea, the low way. */
export function aim(
  g: Pick<GunNow, "x" | "y" | "z">,
  x: number,
  y: number
): { v: [number, number, number]; flight: number } {
  const dx = x - g.x;
  const dy = y - g.y;
  const d = Math.max(1, Math.hypot(dx, dy));
  const flight = d / BALL_MS;
  // Up just enough to be back at the sea after its flight.
  const vz = (G * flight) / 2 - g.z / flight;
  return { v: [dx / flight, dy / flight, vz], flight };
}

/**
 * A broadside: every dry gun in turn from her bow, each at the nearest
 * barrel it bears on that no gun before it is after, else at the open sea.
 * About one ball in three goes just wide first (a splash beside it), and
 * the last guns get what is left.
 */
export function broadside(
  guns: readonly GunNow[],
  side: GunSide,
  barrels: readonly Barrel[],
  now: number,
  isLive: boolean,
  seed = 1
): Shot[] {
  const taken = new Set<number>();
  return dryGuns(guns).map((g, i): Shot => {
    const delay = i * ROLL_S + (hash01(seed, i) - 0.5) * 0.06 + 0.05;
    const shot: Shot = {
      gun: g,
      side,
      delay,
      v: null,
      flight: 0,
      at: [g.x, g.y],
      barrel: null,
    };
    if (!isLive) return shot;
    let best = -1;
    let bestD = Infinity;
    barrels.forEach((b, k) => {
      if (taken.has(k) || !isAfloat(b, now + delay)) return;
      const dx = b.x - g.x;
      const dy = b.y - g.y;
      const out = dx * g.ux + dy * g.uy;
      const along = Math.abs(dx * -g.uy + dy * g.ux);
      if (out < 20 || out > RANGE_MAX_M || along > out * TRAIN) return;
      const d = Math.hypot(dx, dy) + along;
      if (d < bestD) {
        bestD = d;
        best = k;
      }
    });
    const wide = hash01(seed + 7, i);
    if (best >= 0) {
      const b = barrels[best];
      if (wide < 0.32) {
        const off = 3 + 5 * hash01(seed + 9, i);
        shot.at = [b.x + g.ux * off, b.y + g.uy * off];
      } else {
        taken.add(best);
        shot.at = [b.x, b.y];
        shot.barrel = best;
      }
    } else {
      const r = 60 + 34 * wide;
      const yaw = (hash01(seed + 3, i) - 0.5) * 0.24;
      const c = Math.cos(yaw);
      const s = Math.sin(yaw);
      shot.at = [
        g.x + (g.ux * c - g.uy * s) * r,
        g.y + (g.ux * s + g.uy * c) * r,
      ];
    }
    const a = aim(g, shot.at[0], shot.at[1]);
    shot.v = a.v;
    shot.flight = a.flight;
    return shot;
  });
}

/** How far a gun has kicked back `s` seconds after it fired (0..1): in a
 *  tenth of a second, then hauled out again. */
export function recoil(s: number): number {
  if (s <= 0 || s >= 2.2) return 0;
  if (s < 0.1) return Math.sin((s / 0.1) * (Math.PI / 2));
  if (s < 0.5) return 1;
  const u = (s - 0.5) / 1.7;
  return 1 - u * u * (3 - 2 * u);
}
