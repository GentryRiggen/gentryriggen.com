import type { Gust, ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimFrame, SimTrack } from "@/lib/shipwreck/sim/track";

/**
 * The Vasa's wind and moments on the scene (README "The Vasa's
 * afternoon"), pure: the gusts as the water shows them, read from the same
 * `heel.wind.gusts` the sim heels her with (so the dark patch reaches her
 * as her heel begins); the salute; when the sea first comes in through her
 * gunports; when she goes over (the rowing boats set off).
 */

/** The wind she sails in (`spec.heel.wind`), if any. */
export type Wind = NonNullable<NonNullable<ShipSpec["heel"]>["wind"]>;

const KN_MS = 1852 / 3600;

function smooth01(u: number): number {
  const v = u <= 0 ? 0 : u >= 1 ? 1 : u;
  return v * v * (3 - 2 * v);
}

/**
 * A gust's share (0..1) at shown second t: its rise, hold and fall, the
 * same smoothstep shape as the sim's `windKnAt`.
 */
export function gustShare(g: Gust, t: number): number {
  const u = t - g.t;
  if (u <= 0) return 0;
  if (u < g.riseS) return smooth01(u / g.riseS);
  if (u < g.riseS + g.holdS) return 1;
  return 1 - smooth01((u - g.riseS - g.holdS) / g.fallS);
}

/**
 * How dark each gust's patch is at its strongest (0..1): the strongest gust
 * darkest, a weaker one by its share of the strongest's rise over the
 * breeze (never under 0.55, so the first gust still reads).
 */
export function gustDarkness(wind: Wind): number[] {
  const gusts = wind.gusts ?? [];
  const top = Math.max(0, ...gusts.map((g) => g.kn - wind.kn));
  return gusts.map((g) =>
    top <= 0 ? 0 : 0.55 + 0.45 * Math.max(0, (g.kn - wind.kn) / top)
  );
}

/** A gust front's speed over the water (m/s): its own wind's. */
export function gustFrontMs(g: Gust): number {
  return Math.max(1, g.kn * KN_MS);
}

/**
 * The gust's share at a point `upwindM` metres upwind of her at shown t:
 * the front comes down the wind at its own speed, so the water there feels
 * now what she feels `upwindM / speed` seconds later. 0 downwind of her
 * once it has passed is the same rule with a negative distance.
 */
export function gustShareAt(g: Gust, t: number, upwindM: number): number {
  return gustShare(g, t + upwindM / gustFrontMs(g));
}

/**
 * Where the wind comes from in scene axes: the unit vector pointing upwind
 * (x along her heading, z to starboard), from the sim's `fromDeg` (0 ahead,
 * −90 her starboard beam, ship frame + to port).
 */
export function upwindDir(wind: Wind, yaw = 0): [number, number] {
  const a = (wind.fromDeg * Math.PI) / 180 + yaw;
  // Ship frame (x fwd, y port) into scene axes (x, z = −y).
  return [Math.cos(a), -Math.sin(a)];
}

/** The salute (shown s): fired as she gets under way, a puff of smoke. */
export const SALUTE_T = -58;
/** How long the puff lasts (shown s). */
export const SALUTE_PUFF_S = 30;
/**
 * Where the salute is fired (ship frame: x fwd, y port, z over the keel):
 * her foremost upper gunport on her starboard side, toward the crowd on
 * Södermalm's quay (ours; "a salute was fired" [CMU]). The smoke drifts
 * downwind, back across her.
 */
export const SALUTE_PORT: readonly [number, number, number] = [16, -4.6, 8.9];

/** When the sea first comes aboard in a run (shown s), or null. */
export function firstWaterT(frames: readonly SimFrame[]): number | null {
  for (const f of frames) if (f.waterAboardT > 0.5) return f.t;
  return null;
}

/** Her heel past which she is going over: the boats set off. */
export const OVER_DEG = 45;

/** When she first heels past `deg` (shown s), or null. */
export function heelPastT(
  frames: readonly SimFrame[],
  deg = OVER_DEG
): number | null {
  for (const f of frames) if (Math.abs(f.listDeg) >= deg) return f.t;
  return null;
}

/**
 * Where the rescuers row to and when they set off: from her going over,
 * to where her first body lies at the end of the run (scene axes: x along
 * her heading, z to starboard). Null when she rides it out.
 */
export function rescueOf(
  track: Pick<SimTrack, "frames">
): { t: number; x: number; z: number } | null {
  const t = heelPastT(track.frames);
  if (t === null || track.frames.length === 0) return null;
  const end = track.frames[track.frames.length - 1].bodies[0];
  return { t, x: end.x, z: -end.y };
}
