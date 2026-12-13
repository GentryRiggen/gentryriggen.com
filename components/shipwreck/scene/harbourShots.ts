import { ELIZABETH_TIMES } from "@/lib/shipwreck/ships/elizabeth";
import type { SimEvent } from "@/lib/shipwreck/sim/events";
import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import {
  levelToThree,
  shipToThree,
  type ShotContext,
  type View,
} from "./cameraMath";

/**
 * The Queen Elizabeth's fire in Hong Kong harbour on camera (README "The
 * Queen Elizabeth's day and night"): the fire by day from over the water
 * off her starboard quarter (the fireboats in front, Hong Kong Island's
 * hills behind), low behind her port fireboats with their arcs crossing to
 * her, then the night from off her stern as she leans to starboard, her
 * roll from off her starboard side (she rolls toward us, the fireboats
 * backing off), and her rest on her side from high over the harbour. Shown
 * seconds throughout (her story's moments from `ELIZABETH_TIMES`). Pure:
 * the camera rig and the tests read the same views.
 */

export type HarbourShot =
  | "harbour-fire"
  | "harbour-boats"
  | "harbour-night"
  | "harbour-roll"
  | "harbour-rest";

export const HARBOUR_SHOTS: readonly HarbourShot[] = [
  "harbour-fire",
  "harbour-boats",
  "harbour-night",
  "harbour-roll",
  "harbour-rest",
];

/** By day: the wide shot, then the fireboats, this long each (shown s). */
const DAY_CYCLE_S = 600;
/** The roll shot from this long before she reaches the floor (shown s). */
const ROLL_LEAD_S = 300;
/** Her rest from this long after the rule takes her (shown s). */
const REST_AFTER_S = 200;

function firstOf(events: readonly SimEvent[], kind: string): number | null {
  for (const e of events) if (e.kind === kind) return e.t;
  return null;
}

/** Which of her shots plays at shown time t (cinematic camera). */
export function harbourShot(
  track: Pick<SimTrack, "events">,
  t: number
): HarbourShot {
  const ev = track.events;
  const rests = firstOf(ev, "aground") ?? firstOf(ev, "floating-steady");
  if (rests !== null && t >= rests + REST_AFTER_S) return "harbour-rest";
  const lands = firstOf(ev, "bow-lands") ?? firstOf(ev, "stern-lands");
  if (lands !== null && t >= lands - ROLL_LEAD_S) return "harbour-roll";
  if (t >= ELIZABETH_TIMES.dusk) return "harbour-night";
  return Math.floor(Math.max(0, t) / DAY_CYCLE_S) % 2 === 0
    ? "harbour-fire"
    : "harbour-boats";
}

function main(ctx: ShotContext): BodyPose {
  return (
    ctx.bodies.find((b) => b.part === "whole") ??
    ctx.bodies.find((b) => b.part === "stern") ??
    ctx.bodies[0]
  );
}

/** The camera for one of her shots. */
export function harbourView(shot: HarbourShot, ctx: ShotContext): View {
  const b = main(ctx);
  switch (shot) {
    case "harbour-fire": {
      // High over the water off her starboard quarter, drifting slowly:
      // the fires over her decks, the fireboats below, the smoke leaning
      // away on the north-east wind.
      const d = Math.sin(ctx.wall * 0.02) * 30;
      return {
        pos: levelToThree(b, [-300 + d, -260, 80]),
        target: levelToThree(b, [10, 0, 32]),
      };
    }
    case "harbour-boats":
      // Low behind her port fireboats, abreast the fire: the monitors'
      // arcs crossing to her.
      return {
        pos: levelToThree(b, [-60, 180, 24]),
        target: levelToThree(b, [10, 0, 34]),
      };
    case "harbour-night":
      // From off her stern, low: the fire in the dark, her lean to
      // starboard (to the right of the frame), the city's lights beyond.
      return {
        pos: levelToThree(b, [-320, 40, 30]),
        target: levelToThree(b, [0, 0, 22]),
      };
    case "harbour-roll":
      // Off her starboard side: she rolls toward us.
      return {
        pos: levelToThree(b, [-140, -340, 50]),
        target: levelToThree(b, [0, -10, 12]),
      };
    case "harbour-rest": {
      // High over the harbour: on her starboard side on the harbour floor,
      // her funnels flat over the water, her port side and bottom up, a
      // slow drift.
      const tgt = shipToThree(b, [0, 0, 8]);
      tgt[1] = Math.max(tgt[1], 2);
      const a = 4.2 + Math.sin(ctx.wall * 0.015) * 0.25;
      return {
        pos: [tgt[0] + Math.cos(a) * 320, 120, tgt[2] - Math.sin(a) * 320],
        target: tgt,
      };
    }
  }
}

/**
 * Over her bridge's port wing (the high side as she leans to starboard,
 * so the camera stays out of the water), looking aft along her boats.
 */
export function elizabethBridgeView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [88, 19, 43.5]),
    target: shipToThree(b, [-60, 14, 36]),
  };
}

/**
 * Over her after house's roof (a little to port, the high side), looking
 * forward over her decks to the funnels.
 */
export function elizabethSternView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-140, 4, 42]),
    target: shipToThree(b, [10, 0, 38]),
  };
}
