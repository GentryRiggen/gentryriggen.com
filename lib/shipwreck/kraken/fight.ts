import { hash01 } from "../cannons/cannons";
import { KRAKEN_TIMES } from "./run";

/**
 * The fight with the kraken, pure: which arms are up, round her, struck or
 * gone, on the fight's own clock (`clock`, s: real time while the run plays,
 * so a pause freezes it and no speed button hurries it).
 *
 * The rules (ours), easy on purpose:
 * - Eight arms come up round her, never in the same order, and take hold.
 * - A ball makes an arm flinch. The `BALLS_EACH`th makes it let go and slap
 *   back into the sea. Some time later it comes up again.
 * - `HITS_TO_WIN` arms let go and it gives up. Three broadsides or so do it.
 * - It pulls harder all the time: with nothing hitting it for `PULL_S`
 *   after it has hold of her, it drags her under. Each hit wins back
 *   `HIT_BACK_S`.
 */
export const ARM_COUNT = 8;
export const HITS_TO_WIN = 8;
export const BALLS_EACH = 3;
export const PULL_S = 42;
export const HIT_BACK_S = 7;

/** From breaking the surface to standing up, and to having hold (s). */
export const RISE_S = 3.2;
export const REACH_S = 3.4;
/** After a ball: it flinches, falls, slaps the sea and slides under. */
export const FLINCH_S = 0.9;
export const FALL_S = 0.75;
export const SINK_S = 2.6;
export const SLAP_AT_S = FLINCH_S + FALL_S;
export const GONE_AT_S = SLAP_AT_S + SINK_S;
/** Then this long before it dares to come back (s). */
const BACK_S = 4;
/** The first arm breaks the surface, and the last (s). */
export const FIRST_ARM_S = 8.5;
const LAST_S = 14;

export type ArmSide = 1 | -1;

/** One arm: which grip it takes (`arms.ts`), and when. */
export interface Arm {
  /** Its grip, 0 to 7 (each is on its own side of her). */
  grip: number;
  seed: number;
  /** It starts to come up (clock, s). */
  upAt: number;
  /** Balls that have struck it since it came up, and the last one's time. */
  balls: number;
  ballAt: number;
  /** The ball that made it let go (clock, s), or null. */
  hitAt: number | null;
  /** Its slap on the sea has been seen to (the scene's splash). */
  hasSlapped: boolean;
  hasRisen: boolean;
}

export interface Fight {
  seed: number;
  /** Mirrored: her port side gets the starboard arms (−1). */
  mirror: ArmSide;
  arms: Arm[];
  hits: number;
  clock: number;
  /** It has given up (clock, s). */
  wonAt: number | null;
}

export function newFight(seed: number): Fight {
  // The order they come up in: a shuffle, a different one each time.
  const order = Array.from({ length: ARM_COUNT }, (_, i) => i).sort(
    (a, b) => hash01(seed, a + 3) - hash01(seed, b + 3)
  );
  const step = (LAST_S - FIRST_ARM_S) / (ARM_COUNT - 1);
  const arms = Array.from({ length: ARM_COUNT }, (_, grip): Arm => {
    const k = order.indexOf(grip);
    return {
      grip,
      seed: hash01(seed, grip + 40),
      upAt: FIRST_ARM_S + step * (k + 0.7 * (hash01(seed, grip + 20) - 0.5)),
      balls: 0,
      ballAt: -Infinity,
      hitAt: null,
      hasSlapped: false,
      hasRisen: false,
    };
  });
  return {
    seed,
    mirror: hash01(seed, 90) < 0.5 ? 1 : -1,
    arms,
    hits: 0,
    clock: 0,
    wonAt: null,
  };
}

function smooth(u: number): number {
  const v = Math.min(1, Math.max(0, u));
  return v * v * (3 - 2 * v);
}

/** How an arm stands at a moment: the shares `arms.ts` bends it by. */
export interface ArmPose {
  /** Out of the sea: 0 under it, 1 up. */
  rise: number;
  /** Round her: 0 swaying free, 1 has hold. */
  hold: number;
  /** Falling on the sea: 0 up, 1 flat on it. */
  slap: number;
  /** Shivering from the ball (0–1). */
  flinch: number;
}

function flinchOf(s: number): number {
  return s >= 0 && s < 3 ? 0.7 * Math.exp(-s * 2.6) : 0;
}

export function armPose(a: Arm, clock: number): ArmPose {
  const up = clock - a.upAt;
  const hold = (c: number) => smooth((c - a.upAt - RISE_S) / REACH_S);
  if (a.hitAt === null || clock < a.hitAt)
    return {
      rise: smooth(up / RISE_S),
      hold: hold(clock),
      slap: 0,
      flinch: flinchOf(clock - a.ballAt),
    };
  const s = clock - a.hitAt;
  const fall = Math.min(1, Math.max(0, (s - FLINCH_S) / FALL_S));
  return {
    rise:
      smooth((a.hitAt - a.upAt) / RISE_S) *
      (1 - smooth((s - SLAP_AT_S - 0.35) / (SINK_S - 0.35))),
    hold: hold(a.hitAt) * (1 - smooth(s / (FLINCH_S * 0.75))),
    // (It falls faster and faster.)
    slap: fall * fall,
    flinch: s < SLAP_AT_S ? Math.exp(-s * 2.2) : 0,
  };
}

/** Can a ball hit it? Up out of the sea, and not already struck. */
export function isTarget(a: Arm, clock: number): boolean {
  return a.hitAt === null && clock - a.upAt > RISE_S * 0.55;
}

/** How hard it pulls her now (0–1): every arm with hold of her. */
export function gripOf(f: Fight): number {
  let g = 0;
  for (const a of f.arms) g += armPose(a, f.clock).hold;
  return g / ARM_COUNT;
}

/** When it drags her under if nothing more hits it (clock, s). */
export function dragsAt(f: Fight): number {
  return KRAKEN_TIMES.hold + PULL_S + f.hits * HIT_BACK_S;
}

/** The clock on by `dt`: arms that were struck come back. */
export function stepFight(f: Fight, dt: number): "on" | "won" | "lost" {
  f.clock += dt;
  if (f.wonAt !== null) return "won";
  for (const a of f.arms)
    if (a.hitAt !== null && f.clock > a.hitAt + GONE_AT_S + BACK_S) {
      a.upAt = f.clock;
      a.hitAt = null;
      a.balls = 0;
      a.hasSlapped = false;
      a.hasRisen = false;
    }
  return f.clock >= dragsAt(f) ? "lost" : "on";
}

/** What a ball did: nothing there, a flinch, an arm off her, or the end. */
export type Strike = "miss" | "flinch" | "let-go" | "won";

/** Something has struck arm `i` (a ball, a rocket's bang, a jet of water),
 *  worth this many balls. */
export function strikeArm(f: Fight, i: number, balls = 1): Strike {
  const a = f.arms[i];
  if (!a || f.wonAt !== null || a.hitAt !== null) return "miss";
  a.balls += balls;
  a.ballAt = f.clock;
  if (a.balls < BALLS_EACH) return "flinch";
  a.hitAt = f.clock;
  f.hits += 1;
  if (f.hits < HITS_TO_WIN) return "let-go";
  f.wonAt = f.clock;
  // All of them let go, one after another, and none comes back.
  let k = 0;
  for (const b of f.arms) {
    if (b.hitAt !== null) continue;
    k += 1;
    b.hitAt = f.clock + 0.35 * k;
  }
  return "won";
}
