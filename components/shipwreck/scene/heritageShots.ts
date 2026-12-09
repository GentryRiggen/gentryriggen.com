import { getShip } from "@/lib/shipwreck/ships";
import { HERITAGE_HIT_X, HOLD_S } from "@/lib/shipwreck/ships/heritage";
import type { SimEvent } from "@/lib/shipwreck/sim/events";
import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import {
  levelToThree,
  shipToThree,
  type ShotContext,
  type V3,
  type View,
} from "./cameraMath";

/**
 * The American Heritage's afternoon on camera (README "The American
 * Heritage's afternoon"): the Atlantic Asphalt coming in from the river
 * at her port side, the blow seen from the wharf, the tanker's bow held
 * in her side ("it hit us again"), her list toward the river, her roll
 * onto her side, and her lying on her side at the wharf with the bridge
 * behind her (her photographs' view). She lies bow upstream with the
 * wharf on her starboard side, so the river shots stand on her port side
 * (+y) and the wharf shots on the wharf (−y, over its apron and shed).
 * Offsets are from the hit (`hitX`) or her own middle, so a crossover at
 * the wharf is framed too. Pure: the camera rig and the tests read the
 * same views.
 */

export type HeritageShot =
  | "river-midday"
  | "river-run-in"
  | "river-closing"
  | "river-hit"
  | "river-pushed"
  | "river-list"
  | "river-roll"
  | "river-rest"
  | "river-under";

export const HERITAGE_SHOTS: readonly HeritageShot[] = [
  "river-midday",
  "river-run-in",
  "river-closing",
  "river-hit",
  "river-pushed",
  "river-list",
  "river-roll",
  "river-rest",
  "river-under",
];

/** The view from the wharf as the tanker closes, from this long before
 *  contact (s). */
export const HERITAGE_CLOSING_S = 10;
/** The blow, close, until this long after contact (shown s). */
export const HERITAGE_HIT_SHOT_S = 12;
/** Her bow held in the side and falling off, until this (shown s). */
export const HERITAGE_PUSHED_S = HOLD_S + 20;
/** Her roll from this long before her bilge meets the river bed (s). */
const ROLL_LEAD_S = 75;
/** Her rest from this long after it (s): about when she is on her side. */
const REST_AFTER_S = 240;
/** Her list: one sweep over the river off her port side and back (s). */
const LIST_SWEEP_S = 300;

function firstOf(events: readonly SimEvent[], kind: string): number | null {
  for (const e of events) if (e.kind === kind) return e.t;
  return null;
}

/** When her bilge first meets the river bed (her own events). */
function landsAt(events: readonly SimEvent[]): number | null {
  return (
    firstOf(events, "aground") ??
    firstOf(events, "bow-lands") ??
    firstOf(events, "stern-lands")
  );
}

/** Which of her shots plays at shown time t (cinematic camera). */
export function heritageShot(
  track: Pick<SimTrack, "events">,
  t: number
): HeritageShot {
  if (t < -HERITAGE_CLOSING_S) return "river-run-in";
  if (t < 0) return "river-closing";
  if (t < HERITAGE_HIT_SHOT_S) return "river-hit";
  if (t < HERITAGE_PUSHED_S) return "river-pushed";
  const lands = landsAt(track.events);
  if (lands !== null && t >= lands + REST_AFTER_S) return "river-rest";
  if (lands !== null && t >= lands - ROLL_LEAD_S) return "river-roll";
  return "river-list";
}

function main(ctx: ShotContext): BodyPose {
  return (
    ctx.bodies.find((b) => b.part === "whole") ??
    ctx.bodies.find((b) => b.part === "bow") ??
    ctx.bodies[0]
  );
}

/** A point `k` of the way from `a` to `b`, at height `y`. */
function between(a: V3, b: V3, k: number, y: number): V3 {
  return [a[0] + (b[0] - a[0]) * k, y, a[2] + (b[2] - a[2]) * k];
}

/** The camera for one of her shots. */
export function heritageView(shot: HeritageShot, ctx: ShotContext): View {
  const b = main(ctx);
  const hitX = ctx.hitX ?? HERITAGE_HIT_X;
  // The struck side's: every river offset below is to port (y > 0),
  // mirrored for a starboard blow (a What if never moves the wharf).
  const m: 1 | -1 = ctx.hitSide === "starboard" ? -1 : 1;
  // Her half-beam (a crossover's own): the wharf's face and the under
  // camera stand off her side, whatever her size.
  const half = getShip(ctx.hull ?? ctx.ship ?? "heritage").beam / 2;
  const hit = levelToThree(b, [hitX, m * half, 5]);
  const ram = (x: number, y: number) =>
    ctx.rammerAt ?? levelToThree(b, [hitX + x, m * y, 6]);
  switch (shot) {
    case "river-midday": {
      // The title's calm ship: drifting slowly over the river off her
      // port side, the wharf and the city beyond her.
      const a = 1.0 + 0.45 * Math.sin(ctx.wall * 0.012);
      return {
        pos: levelToThree(b, [Math.cos(a) * 165, m * Math.sin(a) * 165, 32]),
        target: levelToThree(b, [4, 0, 7]),
      };
    }
    case "river-run-in":
      // Over the river off her port bow, looking back downstream: the
      // tanker coming in at her side, the riverboat at the wharf.
      return {
        pos: levelToThree(b, [hitX + 175, m * 140, 42]),
        target: between(hit, ram(-30, 110), 0.5, 7),
      };
    case "river-closing":
      // From high over the wharf behind her, across her decks: the
      // tanker's bow closing on her river side, as her people saw it.
      return {
        pos: levelToThree(b, [hitX - 75, m * -(half + 34), 32]),
        target: between(hit, ram(-10, 40), 0.65, 5),
      };
    case "river-hit": {
      // Low on the river ahead of the hit, looking aft at the blow: the
      // tanker's bow in her side, the spray; pulling back a little.
      const k = 1 + Math.min(Math.max(0, ctx.t), HERITAGE_HIT_SHOT_S) / 24;
      return {
        pos: levelToThree(b, [hitX + 48 * k, m * 58 * k, 9 + 4 * k]),
        target: levelToThree(b, [hitX - 6, m * 10, 6]),
      };
    }
    case "river-pushed":
      // Higher off her port quarter: the tanker's bow held in her side,
      // pushing again, then falling off slowly into the river.
      return {
        pos: levelToThree(b, [hitX - 120, m * 100, 32]),
        target: between(hit, ram(-20, 40), 0.35, 8),
      };
    case "river-list": {
      // Over the river off her port side, sweeping slowly between her bow
      // and her beam: she settles and leans toward us.
      const u = (ctx.t - 60) / LIST_SWEEP_S;
      const a = 0.45 + 0.4 * (1 - Math.cos(u * Math.PI * 2));
      return {
        pos: levelToThree(b, [Math.cos(a) * 140, m * Math.sin(a) * 140, 26]),
        target: levelToThree(b, [0, m * 4, 7]),
      };
    }
    case "river-roll":
      // Off her port quarter, low over the river: she rolls toward us,
      // her decks coming down to the water.
      return {
        pos: levelToThree(b, [-135, m * 105, 16]),
        target: levelToThree(b, [0, m * 6, 5]),
      };
    case "river-rest": {
      // On the wharf by her stern, a little up, looking upstream along
      // her: on her side, her bottom toward us, her decks flat over the
      // river, the bridge beyond (her photographs' view); a slow drift.
      const d = Math.sin(ctx.wall * 0.02) * 6;
      return {
        pos: levelToThree(b, [-72 + d, m * -(half + 9), 14]),
        target: levelToThree(b, [28, m * 10, 3]),
      };
    }
    case "river-under": {
      // Just under the brown water off her decks, close (the river is
      // opaque a few metres on): along her, toward her bow.
      const tgt = shipToThree(b, [10, 0, 4]);
      tgt[1] = Math.min(-1.5, Math.max(tgt[1], -ctx.seaDepthM + 1.5));
      return {
        pos: levelToThree(b, [-8, m * (half + 6), -2.5]),
        target: tgt,
      };
    }
  }
}

/** Her pilothouse's starboard wing (the wharf side), looking aft along her
 *  balconies (deck 5, ship frame: forward of her stacks). */
export function heritageBridgeView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [26, -8.6, 17.6]),
    target: shipToThree(b, [-40, -7, 14]),
  };
}

/** Over her paddlewheel's housing aft, looking forward along her decks. */
export function heritageSternView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-50, 0, 17]),
    target: shipToThree(b, [20, 0, 15]),
  };
}

/** The Atlantic Asphalt's bridge wing (starboard), looking forward along
 *  her deck to her bow. */
export function asphaltBridgeView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-61, -12.5, 29]),
    target: shipToThree(b, [60, -2, 16]),
  };
}

/** Over her stern, looking forward at her accommodation block. */
export function asphaltSternView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-86, 0, 21]),
    target: shipToThree(b, [-60, 0, 25]),
  };
}
