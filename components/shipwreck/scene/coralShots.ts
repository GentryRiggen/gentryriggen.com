import { LEX_EXPLOSION } from "@/lib/shipwreck/ships/lexington";
import type { SimEvent } from "@/lib/shipwreck/sim/events";
import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import {
  levelToThree,
  shipToThree,
  type ShotContext,
  type View,
} from "./cameraMath";

/**
 * The Lexington's day on camera (README "The Lexington's day"): her task
 * force steaming south-east under the midday sun; the torpedo planes
 * coming in low on her port side, their wakes running in; the dive
 * bombers over her; steaming on, level again; each blast up out of her
 * flight deck from off her starboard bow; the fire and its smoke through
 * the afternoon (a close shot and a wide one in turn); abandon ship with
 * the destroyers alongside; the Phelps's torpedoes from high over her
 * quarter; her going down; the sea where she went. Her moments come from
 * the run's own events (her blasts, the first boat, the Phelps's hits,
 * her sinking), so a What if is framed by its own. Pure: the camera rig
 * and the tests read the same views.
 */

export type CoralShot =
  | "coral-fleet"
  | "coral-torpedo"
  | "coral-bombs"
  | "coral-steaming"
  | "coral-blast"
  | "coral-fire"
  | "coral-fire-wide"
  | "coral-abandon"
  | "coral-phelps"
  | "coral-sinking"
  | "coral-gone";

export const CORAL_SHOTS: readonly CoralShot[] = [
  "coral-fleet",
  "coral-torpedo",
  "coral-bombs",
  "coral-steaming",
  "coral-blast",
  "coral-fire",
  "coral-fire-wide",
  "coral-abandon",
  "coral-phelps",
  "coral-sinking",
  "coral-gone",
];

/** Shown seconds around her moments each shot starts or ends. */
export const CORAL_SHOT_TIMES = {
  /** The torpedo planes from this long before the first hit. */
  torpedo: -22,
  /** The dive bombers from this long after the first hit. */
  bombs: 45,
  /** Steaming on from this long after the first hit. */
  steaming: 140,
  /** Each blast from this long before it, for this long after. */
  blastBefore: -5,
  blastAfter: 50,
  /** The fire's close and wide shots, this long each in turn. */
  fireCycle: 240,
  /** Abandon ship from this long before the first boat. */
  abandon: -40,
  /** The Phelps from this long before her first torpedo. */
  phelps: -45,
  /** Her going down from this long before she sinks. */
  sinking: -70,
  /** The sea where she went from this long after. */
  gone: 20,
} as const;

type ShotTrack = Pick<SimTrack, "events" | "sankAtT">;

function firstOf(
  events: readonly SimEvent[],
  test: (e: SimEvent) => boolean
): number | null {
  for (const e of events) if (test(e)) return e.t;
  return null;
}

/** Which of her shots plays at shown time t (cinematic camera). */
export function coralShot(track: ShotTrack, t: number): CoralShot {
  const ev = track.events;
  const T = CORAL_SHOT_TIMES;
  if (track.sankAtT !== null && t >= track.sankAtT + T.gone)
    return "coral-gone";
  if (track.sankAtT !== null && t >= track.sankAtT + T.sinking)
    return "coral-sinking";
  const phelps = firstOf(
    ev,
    (e) => e.kind === "explosion" && e.index === LEX_EXPLOSION.firstPhelps
  );
  if (phelps !== null && t >= phelps + T.phelps) return "coral-phelps";
  const abandon = firstOf(ev, (e) => e.kind === "boat-lowered");
  if (abandon !== null && t >= abandon + T.abandon) return "coral-abandon";
  // Her blasts: each one's own shot, the fire between them.
  let firstBlast: number | null = null;
  for (const e of ev) {
    if (
      e.kind !== "explosion" ||
      e.index === undefined ||
      e.index >= LEX_EXPLOSION.firstPhelps
    )
      continue;
    if (firstBlast === null) firstBlast = e.t;
    if (t >= e.t + T.blastBefore && t < e.t + T.blastAfter)
      return "coral-blast";
  }
  if (firstBlast !== null && t >= firstBlast) {
    const k = Math.floor((t - firstBlast) / T.fireCycle);
    return k % 2 === 0 ? "coral-fire" : "coral-fire-wide";
  }
  if (t >= T.steaming) return "coral-steaming";
  if (t >= T.bombs) return "coral-bombs";
  if (t >= T.torpedo) return "coral-torpedo";
  return "coral-fleet";
}

function main(ctx: ShotContext): BodyPose {
  return (
    ctx.bodies.find((b) => b.part === "whole") ??
    ctx.bodies.find((b) => b.part === "stern") ??
    ctx.bodies[0]
  );
}

/** The camera for one of her shots. */
export function coralView(shot: CoralShot, ctx: ShotContext): View {
  const b = main(ctx);
  switch (shot) {
    case "coral-fleet": {
      // High off her port bow (the midday sun over her port quarter), a
      // slow drift: the carrier steaming into the trade wind, her escorts
      // round her, the planes coming in high.
      const d = Math.sin(ctx.wall * 0.025) * 30;
      return {
        pos: levelToThree(b, [380 + d, 300, 85]),
        target: levelToThree(b, [-20, -60, 18]),
      };
    }
    case "coral-torpedo":
      // Far out on her port bow, behind the torpedo planes: the planes
      // low over the water, the wakes running in to her side.
      return {
        pos: levelToThree(b, [330, 880, 75]),
        target: levelToThree(b, [70, 120, 10]),
      };
    case "coral-bombs":
      // Off her port beam, low, looking up over her: the dive bombers
      // coming down, the near misses' columns, the hits' flashes.
      return {
        pos: levelToThree(b, [160, 430, 26]),
        target: levelToThree(b, [0, 0, 95]),
      };
    case "coral-steaming": {
      // Off her port quarter (the midday sun behind us), drifting: level
      // again and landing her planes, making 25 knots with her escorts.
      const d = Math.sin(ctx.wall * 0.02) * 40;
      return {
        pos: levelToThree(b, [-330 + d, 270, 60]),
        target: levelToThree(b, [30, 0, 14]),
      };
    }
    case "coral-blast":
      // Off her port bow: the fireball up out of her forward flight deck,
      // the smoke tower going up.
      return {
        pos: levelToThree(b, [420, 330, 50]),
        target: levelToThree(b, [20, 0, 75]),
      };
    case "coral-fire": {
      // Off her starboard beam (the afternoon sun behind us), a slow
      // drift: the flames along her hangar and deck, the smoke pouring
      // off aft.
      const d = Math.sin(ctx.wall * 0.02) * 30;
      return {
        pos: levelToThree(b, [90 + d, -360, 50]),
        target: levelToThree(b, [-20, 0, 32]),
      };
    }
    case "coral-fire-wide":
      // High and wide off her starboard bow: the whole smoke plume
      // streaming away downwind, her escorts standing by.
      return {
        pos: levelToThree(b, [360, -700, 170]),
        target: levelToThree(b, [-150, 0, 70]),
      };
    case "coral-abandon":
      // High off her starboard quarter, looking forward down the gap
      // between her side and the destroyers alongside: the lines down her
      // side, the life rafts and the boats on the water by her.
      return {
        pos: levelToThree(b, [-250, -110, 95]),
        target: levelToThree(b, [-10, -26, 0]),
      };
    case "coral-phelps":
      // High off her starboard quarter, across her to her port side: the
      // Phelps standing off, her torpedoes' wakes running in.
      return {
        pos: levelToThree(b, [-420, -330, 170]),
        target: levelToThree(b, [60, 260, 0]),
      };
    case "coral-sinking": {
      // Off her starboard bow, low: she goes down level, burning, the last
      // explosions as she goes.
      const tgt = shipToThree(b, [0, 0, 10]);
      tgt[1] = Math.max(tgt[1], 4);
      const p = levelToThree(b, [380, -330, 30]);
      return { pos: p, target: tgt };
    }
    case "coral-gone": {
      // Off where she went down, a slow drift: the sea, the smoke drifting
      // off, the Phelps beyond.
      const tgt = levelToThree(b, [0, 0, 6]);
      const a = 0.6 + Math.sin(ctx.wall * 0.015) * 0.2;
      return {
        pos: [tgt[0] + Math.cos(a) * 420, 40, tgt[2] + Math.sin(a) * 420],
        target: tgt,
      };
    }
  }
}

/**
 * On her island's navigating bridge (starboard, about frame 88), looking
 * forward over her flight deck and bow.
 */
export function lexingtonBridgeView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [24, -14, 32]),
    target: shipToThree(b, [130, -4, 22]),
  };
}

/**
 * Over her after round-down on the centre line, looking forward along her
 * flight deck, her parked planes, the island and the funnel.
 */
export function lexingtonSternView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-140, 0, 30]),
    target: shipToThree(b, [40, 0, 24]),
  };
}
