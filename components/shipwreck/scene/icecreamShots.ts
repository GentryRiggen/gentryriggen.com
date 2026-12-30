import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import { getShip } from "@/lib/shipwreck/ships";
import {
  levelToThree,
  shipToThree,
  type ShotContext,
  type View,
} from "./cameraMath";

/**
 * The movie camera on the hot day (README, "The Ice Cream Ship's day"):
 * from the sunny side, close for the first drip and the cherry, then round
 * to the mint scoop's splat, and back out over the puddles.
 */
export const ICECREAM_SHOTS = [
  "melt-sail",
  "melt-drip",
  "melt-cherry",
  "melt-boats",
  "melt-slide",
  "melt-soup",
] as const;
export type IcecreamShot = (typeof ICECREAM_SHOTS)[number];

/** When each shot begins (shown s), on the hot day itself. */
export const ICECREAM_SHOT_T = {
  drip: -4,
  cherry: 66,
  boats: 112,
  slide: 172,
  soup: 236,
} as const;

export function icecreamShot(
  track: Partial<Pick<SimTrack, "frames">> | null,
  t: number
): IcecreamShot {
  const T = ICECREAM_SHOT_T;
  const known = track?.frames?.find((f) => f.t >= 60);
  if (t < T.drip) return "melt-sail";
  // The umbrella, or the chocolate: from out here, all of it.
  if (known && known.waterAboardT < 0.5) return "melt-sail";
  if (t < T.cherry) return "melt-drip";
  if (t < T.boats) return "melt-cherry";
  if (t < T.slide) return "melt-boats";
  if (t < T.soup) return "melt-slide";
  return "melt-soup";
}

function main(ctx: ShotContext): BodyPose {
  return (
    ctx.bodies.find((b) => b.part === "whole") ??
    ctx.bodies.find((b) => b.part === "stern") ??
    ctx.bodies[0]
  );
}

/** Where each stands and looks (m from her middle: ahead, to port, up
 *  from her keel). The sun is off her starboard bow. */
const FROM: Record<IcecreamShot, readonly [number, number, number]> = {
  "melt-sail": [38, -48, 15],
  "melt-drip": [29, -34, 11],
  "melt-cherry": [16, -34, 20],
  "melt-boats": [-20, -44, 13],
  "melt-slide": [30, -40, 14],
  "melt-soup": [36, -44, 24],
};
const AT: Record<IcecreamShot, readonly [number, number, number]> = {
  "melt-sail": [0, 0, 8],
  "melt-drip": [2, 0, 8.4],
  "melt-cherry": [2, -3, 10],
  "melt-boats": [0, -2, 7],
  "melt-slide": [7, -3, 7],
  "melt-soup": [0, 0, 4],
};

/** The camera for one of her shots. */
export function icecreamView(shot: IcecreamShot, ctx: ShotContext): View {
  const it = main(ctx);
  const ship = getShip(ctx.hull ?? "icecream");
  const k = Math.max(0.6, ship.lbp / 40);
  const drift = Math.sin(ctx.wall * 0.05) * 3;
  const [x, y, z] = FROM[shot];
  const [tx, ty, tz] = AT[shot];
  return {
    pos: levelToThree(it, [(x + drift) * k, y * k, z * k]),
    target: levelToThree(it, [tx * k, ty * k, tz * k]),
  };
}

/** Beside the lookout penguin, over her bow. */
export function icecreamBridgeView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [17.6, 4.4, 12.6]),
    target: shipToThree(b, [31, -3, 7.6]),
  };
}

/** Behind her captain, up at her scoops. */
export function icecreamSternView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-33, -9, 15.5]),
    target: shipToThree(b, [4, 0, 9.5]),
  };
}
