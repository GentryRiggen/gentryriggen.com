import { normandie } from "@/lib/shipwreck/ships/normandie";
import type { SimEvent } from "@/lib/shipwreck/sim/events";
import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import {
  levelToThree,
  shipToThree,
  type ShotContext,
  type View,
} from "./cameraMath";
import { fireOutT } from "./fireEffects";

/**
 * The fire at Pier 88 on camera (README "The Normandie's night at Pier
 * 88"): the fire at its height from over the river off her port quarter
 * (the fireboats in front, the pier beyond her, Manhattan behind her bow),
 * close over the fireboats with the arcs crossing to her, then the night
 * from astern as she leans toward the river, her roll from off her port
 * side, and her rest on her side in the mud from over the slip. The pier
 * is on her starboard side, so every shot stands on the river (port) side
 * or off her ends. Pure: the camera rig and the tests read the same views.
 */

export type NormandieShot =
  "pier-fire" | "pier-hoses" | "pier-night" | "pier-roll" | "pier-rest";

export const NORMANDIE_SHOTS: readonly NormandieShot[] = [
  "pier-fire",
  "pier-hoses",
  "pier-night",
  "pier-roll",
  "pier-rest",
];

/** While the fire burns: the wide shot, then the hoses, this long each (shown s). */
const FIRE_CYCLE_S = 1200;
/** The roll shot from this long before she reaches the mud (shown s). */
const ROLL_LEAD_S = 1800;
/** Her rest from this long after the rule takes her (shown s). */
const REST_AFTER_S = 600;
/** When her fire is out (the story's hoses stop). */
const OUT_T = fireOutT(normandie.hoses);

function firstOf(events: readonly SimEvent[], kind: string): number | null {
  for (const e of events) if (e.kind === kind) return e.t;
  return null;
}

/** Which of her shots plays at shown time t (cinematic camera). */
export function normandieShot(
  track: Pick<SimTrack, "events">,
  t: number
): NormandieShot {
  const ev = track.events;
  const rests = firstOf(ev, "aground") ?? firstOf(ev, "floating-steady");
  if (rests !== null && t >= rests + REST_AFTER_S) return "pier-rest";
  const lands = firstOf(ev, "bow-lands") ?? firstOf(ev, "stern-lands");
  if (lands !== null && t >= lands - ROLL_LEAD_S) return "pier-roll";
  if (t >= OUT_T) return "pier-night";
  return Math.floor(Math.max(0, t) / FIRE_CYCLE_S) % 2 === 0
    ? "pier-fire"
    : "pier-hoses";
}

function main(ctx: ShotContext): BodyPose {
  return (
    ctx.bodies.find((b) => b.part === "whole") ??
    ctx.bodies.find((b) => b.part === "stern") ??
    ctx.bodies[0]
  );
}

/** The camera for one of her shots. */
export function normandieView(shot: NormandieShot, ctx: ShotContext): View {
  const b = main(ctx);
  switch (shot) {
    case "pier-fire": {
      // High over the river off her port quarter, drifting slowly: the
      // fire over her decks, the fireboats below, the smoke leaning
      // forward over the pier, Manhattan's lights behind her bow.
      const d = Math.sin(ctx.wall * 0.02) * 30;
      return {
        pos: levelToThree(b, [-300 + d, 250, 75]),
        target: levelToThree(b, [30, 0, 30]),
      };
    }
    case "pier-hoses":
      // Low over the slip behind the fireboats, abreast the fire: the
      // monitors' arcs crossing to her, the pier's over her far side.
      return {
        pos: levelToThree(b, [-70, 175, 24]),
        target: levelToThree(b, [10, 0, 32]),
      };
    case "pier-night":
      // From off her stern on the river, low: her list toward the river
      // (to the left of the frame), the pier's lamps along her right.
      return {
        pos: levelToThree(b, [-300, 60, 24]),
        target: levelToThree(b, [0, 0, 18]),
      };
    case "pier-roll":
      // Off her port side over the slip: she rolls toward us.
      return {
        pos: levelToThree(b, [-120, 330, 45]),
        target: levelToThree(b, [0, 10, 12]),
      };
    case "pier-rest": {
      // Over the slip, high: on her port side in the mud, her funnels
      // flat over the water, her starboard side and bottom up toward the
      // pier, a slow drift.
      const tgt = shipToThree(b, [0, 0, 8]);
      tgt[1] = Math.max(tgt[1], 2);
      const a = 2.0 + Math.sin(ctx.wall * 0.015) * 0.25;
      return {
        pos: [tgt[0] + Math.cos(a) * 300, 110, tgt[2] - Math.sin(a) * 300],
        target: tgt,
      };
    }
  }
}

/** Her bridge's starboard wing (the pier side), looking aft along her boats. */
export function normandieBridgeView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [93, -17.4, 36.6]),
    target: shipToThree(b, [-60, -14, 33]),
  };
}

/** Her stern deck over the after house, looking forward to the funnels. */
export function normandieSternView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-128, 0, 34.5]),
    target: shipToThree(b, [10, 0, 38]),
  };
}
