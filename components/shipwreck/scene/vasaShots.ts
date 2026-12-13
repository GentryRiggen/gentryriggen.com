import { VASA_TIMES } from "@/lib/shipwreck/ships/vasa";
import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import {
  levelToThree,
  shipToThree,
  type ShotContext,
  type View,
} from "./cameraMath";
import { firstWaterT, heelPastT } from "./vasaMoments";

/**
 * The Vasa's afternoon on camera (README "The Vasa's afternoon"): under
 * sail in the breeze from ahead and to starboard, the town and the Tre
 * Kronor's tower behind her; each gust from high off her starboard
 * quarter, the sun behind us, the dark patch sweeping under us onto her;
 * the sea at her lower gunports from low on the water by her port side;
 * her going over from ahead (she lies over to port, the right of the
 * frame), the town beyond; and after, her mast tops over the water from
 * off where she went down, the boats rowing in. Her moments from the
 * run's own track (when the sea first comes aboard, when she heels past
 * 45°, when she sinks), so a What if is framed by its own. Pure: the
 * camera rig and the tests read the same views.
 */

export type VasaShot =
  "vasa-sail" | "vasa-gust" | "vasa-ports" | "vasa-over" | "vasa-gone";

export const VASA_SHOTS: readonly VasaShot[] = [
  "vasa-sail",
  "vasa-gust",
  "vasa-ports",
  "vasa-over",
  "vasa-gone",
];

/** Shown seconds around her moments each shot starts. */
export const VASA_SHOT_TIMES = {
  /** The gust shot from this long before the first gust. */
  gust: -8,
  /** Low by her ports from this long before the sea comes in. */
  ports: -4,
  /** Her going over from when she heels past 45° (`heelPastT`). */
  over: 0,
  /** Her mast tops from this long before she sinks. */
  gone: -20,
  /** Back under sail this long after the last gust (she rides it out). */
  sails: 40,
} as const;

type ShotTrack = Pick<SimTrack, "sankAtT"> & Partial<Pick<SimTrack, "frames">>;

/** The run's moments, worked out once per track. */
interface Moments {
  water: number | null;
  over: number | null;
}
const memo = new WeakMap<object, Moments>();

function momentsOf(track: ShotTrack): Moments {
  const frames = track.frames;
  if (!frames) return { water: null, over: null };
  let m = memo.get(frames);
  if (!m) {
    m = { water: firstWaterT(frames), over: heelPastT(frames) };
    // A run still computing may gain them: only keep a found pair.
    if (m.over !== null) memo.set(frames, m);
  }
  return m;
}

/** Which of her shots plays at shown time t (cinematic camera). */
export function vasaShot(track: ShotTrack, t: number): VasaShot {
  const m = momentsOf(track);
  if (track.sankAtT !== null && t >= track.sankAtT + VASA_SHOT_TIMES.gone)
    return "vasa-gone";
  if (m.over !== null && t >= m.over + VASA_SHOT_TIMES.over) return "vasa-over";
  if (m.water !== null && t >= m.water + VASA_SHOT_TIMES.ports)
    return "vasa-ports";
  // Riding it out: back under sail once the last gust has passed.
  if (t >= VASA_TIMES.gust2 + VASA_SHOT_TIMES.sails) return "vasa-sail";
  if (t >= VASA_TIMES.gust1 + VASA_SHOT_TIMES.gust) return "vasa-gust";
  return "vasa-sail";
}

function main(ctx: ShotContext): BodyPose {
  return (
    ctx.bodies.find((b) => b.part === "whole") ??
    ctx.bodies.find((b) => b.part === "stern") ??
    ctx.bodies[0]
  );
}

/** The camera for one of her shots. */
export function vasaView(shot: VasaShot, ctx: ShotContext): View {
  const b = main(ctx);
  switch (shot) {
    case "vasa-sail": {
      // Ahead and off her starboard bow, a slow drift: her sunlit side
      // under sail, the town and the Tre Kronor's tower behind her.
      const d = Math.sin(ctx.wall * 0.03) * 12;
      return {
        pos: levelToThree(b, [118 + d, -96, 20]),
        target: levelToThree(b, [-6, 2, 16]),
      };
    }
    case "vasa-gust":
      // High off her starboard quarter, the sun behind us: the gust's dark
      // water sweeping under us and onto her, her lean away to port.
      return {
        pos: levelToThree(b, [-100, 70, 50]),
        target: levelToThree(b, [10, -30, 4]),
      };
    case "vasa-ports":
      // Low on the water off her port side: the lower gunports coming
      // down to the sea, and the sea pouring in.
      return {
        pos: levelToThree(b, [30, 46, 3.2]),
        target: levelToThree(b, [-4, 4, 5]),
      };
    case "vasa-over":
      // From ahead and to starboard: she lies over to port (the right of
      // the frame), her masts down on the water, the town beyond.
      return {
        pos: levelToThree(b, [120, -70, 26]),
        target: levelToThree(b, [0, 14, 3]),
      };
    case "vasa-gone": {
      // Off where she went down, low: her mast tops over the water, the
      // rowing boats coming in, the town beyond. A slow drift.
      const d = Math.sin(ctx.wall * 0.02) * 0.12;
      const tgt = shipToThree(b, [0, 0, 0]);
      tgt[1] = 12;
      const a = 0.55 + d;
      return {
        pos: [tgt[0] + Math.cos(a) * 110, 14, tgt[2] + Math.sin(a) * 110],
        target: tgt,
      };
    }
  }
}

/**
 * On her poop deck (a sailing ship has no bridge: her captain conned her
 * from aft), at its forward edge on the starboard side (the high side as
 * she heels to port), looking forward over the quarterdeck and the waist
 * to her masts and bow.
 */
export function vasaBridgeView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-12.6, -2.2, 16.0]),
    target: shipToThree(b, [24, -2.5, 12]),
  };
}

/** Over her taffrail, high at her carved stern, looking forward along her. */
export function vasaSternView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-26, -2.8, 21]),
    target: shipToThree(b, [20, -4, 14]),
  };
}
