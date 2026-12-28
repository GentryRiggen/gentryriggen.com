import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import { spillOf } from "@/lib/shipwreck/toys/spill";
import {
  levelToThree,
  shipToThree,
  type ShotContext,
  type View,
} from "./cameraMath";
import { galeStrikeT } from "./galeShots";

/**
 * The toy spill on camera (README "The Tokio Express's toys"): the grey
 * storm; the giant wave rising on her starboard side; then round to her
 * port side, the side she leans to, where her containers come tumbling
 * down at us; close on the one that bursts; back to see her roll the other
 * way; and low over the sea of toys as she sails on through it. The other
 * What ifs (nothing breaks loose) stay on her instead. Pure, as
 * `galeShots.ts`.
 */

export type ToyShot =
  | "toy-storm"
  | "toy-wave"
  | "toy-tumble"
  | "toy-burst"
  | "toy-roll"
  | "toy-sea"
  | "toy-wide";

export const TOY_SHOTS: readonly ToyShot[] = [
  "toy-storm",
  "toy-wave",
  "toy-tumble",
  "toy-burst",
  "toy-roll",
  "toy-sea",
  "toy-wide",
];

/** Shown seconds from the wave striking her each shot starts at. */
export const TOY_SHOT_TIMES = {
  wave: -26,
  tumble: -0.6,
  /** After the burst, and for how long. */
  burstAfter: 0.4,
  roll: 15,
  sea: 30,
  wide: 75,
} as const;

/** Which of her shots plays at shown time t (cinematic camera). */
export function toyShot(track: SimTrack, t: number, ship: ShipLike): ToyShot {
  const strike = galeStrikeT(track);
  if (strike === null) return t >= 60 ? "toy-wide" : "toy-storm";
  const u = t - strike;
  const spill = spillOf(track, ship);
  if (u >= TOY_SHOT_TIMES.wide) return "toy-wide";
  if (u >= TOY_SHOT_TIMES.sea) return spill ? "toy-sea" : "toy-wide";
  if (u >= TOY_SHOT_TIMES.roll) return "toy-roll";
  if (spill && t >= spill.burstT + TOY_SHOT_TIMES.burstAfter)
    return "toy-burst";
  if (u >= TOY_SHOT_TIMES.tumble) return "toy-tumble";
  if (u >= TOY_SHOT_TIMES.wave) return "toy-wave";
  return "toy-storm";
}

type ShipLike = Parameters<typeof spillOf>[1];

function main(ctx: ShotContext): BodyPose {
  return ctx.bodies.find((b) => b.part === "whole") ?? ctx.bodies[0];
}

/** The camera for one of her shots. */
export function toyView(shot: ToyShot, ctx: ShotContext): View {
  const b = main(ctx);
  const at = (x: number, y: number, z: number) => levelToThree(b, [x, y, z]);
  switch (shot) {
    case "toy-storm": {
      const a = -0.6 - ctx.t * 0.0025 + Math.sin(ctx.wall * 0.01) * 0.12;
      return {
        pos: at(Math.cos(a) * 330, Math.sin(a) * 330, 52),
        target: at(0, 0, 20),
      };
    }
    case "toy-wave":
      // High off her starboard bow: the wave, taller than her stacks.
      return { pos: at(270, -215, 48), target: at(-30, -30, 14) };
    case "toy-tumble":
      // Off her port bow, looking up at her deck as it leans at us.
      return { pos: at(150, 150, 66), target: at(6, 14, 10) };
    case "toy-burst":
      // Nearer, where they land: toys flying up out of the sea.
      return { pos: at(118, 150, 26), target: at(8, 34, 16) };
    case "toy-roll":
      // From astern and to port: she swings the other way over.
      return { pos: at(-250, 135, 46), target: at(0, 12, 18) };
    case "toy-sea": {
      // Low among the toys, drifting along her side.
      const k = Math.min(1, Math.max(0, (ctx.t - 30) / 60));
      return {
        pos: at(215 - 120 * k, 165 + 20 * k, 17),
        target: at(10 - 20 * k, 20, 14),
      };
    }
    case "toy-wide": {
      const a = 0.9 + ctx.wall * 0.012;
      return {
        pos: at(Math.cos(a) * 380, Math.sin(a) * 380, 92),
        target: at(0, 0, 8),
      };
    }
  }
}

/** On her bridge's wing, looking forward over her stacks. */
export function tokioBridgeView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-40, -9, 45.5]),
    target: shipToThree(b, [70, 6, 31]),
  };
}

/** Over her stern, looking forward along her after stacks to her house. */
export function tokioSternView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-141, -7, 41]),
    target: shipToThree(b, [-50, 3, 34]),
  };
}
