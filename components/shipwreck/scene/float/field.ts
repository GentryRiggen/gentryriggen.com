import { floatsInStory } from "@/lib/shipwreck/float";
import { stageSpec, type PlaybackState } from "@/lib/shipwreck/playback";
import type { Opening, ShipSpec } from "@/lib/shipwreck/ships/types";
import { sampleTrack, type SimTrack } from "@/lib/shipwreck/sim/track";
import { plungeSources } from "../damageFx/plungeWhirl";
import { surroundingsOf } from "../splash/surroundings";

/**
 * Where the player floats: a patch of open sea off her side by the place
 * she (or her first half) goes under, near enough to watch the rest of her
 * go, clear of her hull, the ship that struck her and the shore.
 */
export interface FloatField {
  /** From when (shown s): a little before the first of her goes under. */
  fromT: number;
  /** Its middle (three x, z). */
  x: number;
  z: number;
  /** The heading from it to where the last of her goes under. */
  look: number;
}

/** So the player can be on the water to see her go (shown s). */
const BEFORE_S = 100;
/** Clear water wanted round its middle (m). */
const CLEAR_M = 30;

const known = new WeakMap<SimTrack, FloatField | null>();

/** The field of a finished run, or null when nobody can float in it. */
export function floatFieldOf(
  spec: ShipSpec,
  track: SimTrack,
  openings: readonly Opening[]
): FloatField | null {
  const cached = known.get(track);
  if (cached !== undefined) return cached;
  const field = workOut(spec, track, openings);
  known.set(track, field);
  return field;
}

function workOut(
  spec: ShipSpec,
  track: SimTrack,
  openings: readonly Opening[]
): FloatField | null {
  if (!floatsInStory(spec)) return null;
  const sources = plungeSources(spec, track);
  const src = sources[0];
  if (!src) return null;
  const last = sources[sources.length - 1];
  const isBlocked = surroundingsOf(spec, track, openings);
  const { bodies } = sampleTrack(track, src.t);
  const heading = bodies[0].yaw;
  const first = track.frames[0].t;
  const fromT = Math.max(first, src.t - BEFORE_S);
  const off = Math.max(34, Math.min(85, spec.lbp * 0.28)) + spec.beam / 2;
  // Straight off either side first, then toward her ends.
  for (const far of [1, 1.4])
    for (const lean of [0, 0.5, -0.5])
      for (const side of [1, -1]) {
        const a = heading + side * (Math.PI / 2 + lean);
        const x = src.x + Math.cos(a) * off * far;
        const z = src.z - Math.sin(a) * off * far;
        if (
          isBlocked &&
          [fromT, src.t, track.endT].some((t) => isBlocked(x, -z, t, CLEAR_M))
        )
          continue;
        return { fromT, x, z, look: Math.atan2(z - last.z, last.x - x) };
      }
  return null;
}

/** The field if the player can climb onto the wreckage right now. */
export function floatFieldNow(s: PlaybackState): FloatField | null {
  if (!s.track || !s.done || s.preview || s.track.frames.length === 0)
    return null;
  const field = floatFieldOf(stageSpec(s), s.track, s.openings);
  return field && s.t >= field.fromT ? field : null;
}
