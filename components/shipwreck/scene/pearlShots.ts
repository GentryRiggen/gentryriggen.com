import { arizona } from "@/lib/shipwreck/ships/arizona";
import { memorialRealT } from "@/lib/shipwreck/story";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import type { BodyPose } from "@/lib/shipwreck/sim/track";
import {
  levelToThree,
  shipToThree,
  type ShotContext,
  type View,
} from "./cameraMath";

/**
 * The Arizona's morning on camera (README "The Arizona's morning"). The
 * low sun is over her port side, so every shot stands off to port with it
 * behind us: she is lit, and Ford Island, its hangars and the hills are
 * behind her. The quiet harbour; the raid over her from low ahead;
 * the blast from off her bow; the fire, near and high in turn; her at rest
 * on the bottom; and today, high over the memorial and her outline under
 * the clear water. Her moments are the run's own. Pure.
 */

export type PearlShot =
  | "pearl-morning"
  | "pearl-raid"
  | "pearl-blast"
  | "pearl-fire"
  | "pearl-fire-high"
  | "pearl-rest"
  | "pearl-today";

export const PEARL_SHOTS: readonly PearlShot[] = [
  "pearl-morning",
  "pearl-raid",
  "pearl-blast",
  "pearl-fire",
  "pearl-fire-high",
  "pearl-rest",
  "pearl-today",
];

/** Shown seconds around her moments each shot starts or ends. */
export const PEARL_SHOT_TIMES = {
  /** The raid from this long after the first planes. */
  raid: 180,
  /** The blast from this long before the bomb, for this long after it. */
  blastBefore: -25,
  blastAfter: 90,
  /** The fire's near and high shots, this long each in turn. */
  fireCycle: 210,
  /** At rest from this long before she is all on the bottom. */
  rest: -20,
} as const;

type ShotTrack = Pick<SimTrack, "events"> & Partial<Pick<SimTrack, "frames">>;

/** The track's real seconds at shown time t (its last frame at or before). */
function realAt(frames: SimTrack["frames"] | undefined, t: number): number {
  if (!frames || frames.length === 0) return t;
  let lo = 0;
  let hi = frames.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const f = frames[hi].t <= t ? frames[hi] : frames[lo];
  return f.realT ?? f.t;
}

/** Which of her shots plays at shown time t (cinematic camera). */
export function pearlShot(track: ShotTrack, t: number): PearlShot {
  const T = PEARL_SHOT_TIMES;
  const at = (kind: string): number | null =>
    track.events.find((e) => e.kind === kind)?.t ?? null;
  const today = memorialRealT(track, arizona);
  if (today !== null && realAt(track.frames, t) >= today) return "pearl-today";
  const stern = at("stern-lands");
  const bow = at("bow-lands");
  if (stern !== null && bow !== null && t >= Math.max(stern, bow) + T.rest)
    return "pearl-rest";
  const hit = at("torpedo-hit") ?? at("explosion");
  if (hit !== null && t >= hit + T.blastBefore) {
    const after = t - hit - T.blastAfter;
    if (after < 0) return "pearl-blast";
    return Math.floor(after / T.fireCycle) % 2 === 0
      ? "pearl-fire"
      : "pearl-fire-high";
  }
  return t < T.raid ? "pearl-morning" : "pearl-raid";
}

function main(ctx: ShotContext): BodyPose {
  return ctx.bodies.find((b) => b.part === "whole") ?? ctx.bodies[0];
}

/** The camera for one of her shots. */
export function pearlView(shot: PearlShot, ctx: ShotContext): View {
  const b = main(ctx);
  const drift = Math.sin(ctx.wall * 0.03);
  switch (shot) {
    case "pearl-morning":
      return {
        pos: levelToThree(b, [215 + 20 * drift, 185, 30]),
        target: shipToThree(b, [5, 0, 18]),
      };
    case "pearl-raid":
      // Low and nearly ahead of her, looking up: the planes above.
      return {
        pos: levelToThree(b, [250, 95 + 15 * drift, 15]),
        target: levelToThree(b, [0, 0, 40]),
      };
    case "pearl-blast":
      return {
        pos: levelToThree(b, [255, 175, 36]),
        target: levelToThree(b, [35, 0, 32]),
      };
    case "pearl-fire":
      return {
        pos: levelToThree(b, [195 + 15 * drift, 165, 26]),
        target: levelToThree(b, [10, 0, 22]),
      };
    case "pearl-fire-high":
      return {
        pos: levelToThree(b, [120 + 20 * drift, 250, 105]),
        target: levelToThree(b, [5, 0, 12]),
      };
    case "pearl-rest":
      return {
        pos: levelToThree(b, [165 + 20 * drift, 175, 58]),
        target: levelToThree(b, [0, 0, 10]),
      };
    case "pearl-today": {
      // A slow arc off her port quarter (the sun on the memorial's long
      // side), high enough to see down into the water.
      const a = 2.45 + 0.2 * Math.sin(ctx.wall * 0.05);
      // On a tall screen further back, so the memorial fits across. Its own
      // framing: her length would push the memorial off to the side.
      const k = ctx.lens && ctx.lens.aspect < 1 ? 1.75 : 1;
      return {
        pos: levelToThree(b, [
          Math.cos(a) * 135 * k,
          Math.sin(a) * 135 * k,
          62 * k,
        ]),
        target: levelToThree(b, [-12, 0, 0]),
        framed: true,
      };
    }
  }
}
