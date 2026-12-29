import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import { getShip } from "@/lib/shipwreck/ships";
import {
  levelToThree,
  shipToThree,
  type ShotContext,
  type View,
} from "./cameraMath";

/**
 * The movie camera on the Arabia's evening (README, "The Arabia's
 * evening"): from the shore side, the sun on her white paint, close for
 * the tree, then out wide as she settles on the bed of the river.
 */
export const ARABIA_SHOTS = [
  "snag-steam",
  "snag-strike",
  "snag-deck",
  "snag-lean",
  "snag-boats",
  "snag-settle",
  "snag-rest",
] as const;
export type ArabiaShot = (typeof ARABIA_SHOTS)[number];

/** When each shot begins (shown s). */
export const ARABIA_SHOT_T = {
  strike: -5,
  deck: 9,
  lean: 40,
  boats: 128,
  settle: 200,
  rest: 262,
} as const;

export function arabiaShot(
  track: Partial<Pick<SimTrack, "frames">> | null,
  t: number
): ArabiaShot {
  const T = ARABIA_SHOT_T;
  const known = track?.frames?.find((f) => f.t >= 10);
  // Whole: from her beam, but for the bump.
  if (known && known.waterAboardT < 0.4)
    return t > -5 && t < 30 ? "snag-strike" : "snag-steam";
  if (t < T.strike) return "snag-steam";
  if (t < T.deck) return "snag-strike";
  if (t < T.lean) return "snag-deck";
  if (t < T.boats) return "snag-lean";
  if (t < T.settle) return "snag-boats";
  if (t < T.rest) return "snag-settle";
  return "snag-rest";
}

function main(ctx: ShotContext): BodyPose {
  return (
    ctx.bodies.find((b) => b.part === "whole") ??
    ctx.bodies.find((b) => b.part === "stern") ??
    ctx.bodies[0]
  );
}

/** Where each stands and looks (m from her middle: ahead, to port, up
 *  from her keel). */
const FROM: Record<ArabiaShot, readonly [number, number, number]> = {
  "snag-steam": [44, 43, 8],
  "snag-strike": [39, 17, 6.4],
  "snag-deck": [31, 17, 11],
  "snag-lean": [40, 40, 13],
  "snag-boats": [-12, 47, 11],
  "snag-settle": [47, 33, 15],
  "snag-rest": [-38, 41, 14],
};
const AT: Record<ArabiaShot, readonly [number, number, number]> = {
  "snag-steam": [0, 0, 8],
  "snag-strike": [15, 0, 5.4],
  "snag-deck": [15.5, 0, 5],
  "snag-lean": [2, 0, 7],
  "snag-boats": [0, 4, 7],
  "snag-settle": [2, 0, 7],
  "snag-rest": [2, 0, 8],
};

/** The camera for one of her shots. */
export function arabiaView(shot: ArabiaShot, ctx: ShotContext): View {
  const it = main(ctx);
  const ship = getShip(ctx.hull ?? "arabia");
  const k = ship.lbp / 50.5;
  const close = shot === "snag-strike" || shot === "snag-deck";
  const drift = close ? 0 : Math.sin(ctx.wall * 0.05) * 5;
  const [x, y, z] = FROM[shot];
  const [tx, ty, tz] = AT[shot];
  return {
    pos: levelToThree(it, [(x + drift) * k, y * k, z * k]),
    target: levelToThree(it, [tx * k, ty * k, tz * k]),
  };
}

/** From her pilothouse roof, between the chimneys, up the river. */
export function arabiaBridgeView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-1.5, 4.6, 16.2]),
    target: shipToThree(b, [23, 0.4, 4.5]),
  };
}

/** Behind her, over her wheels to her chimneys. */
export function arabiaSternView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-40, 14, 19]),
    target: shipToThree(b, [6, 0, 7]),
  };
}
