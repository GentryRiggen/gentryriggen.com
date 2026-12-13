import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import { rogueGroup, waveStartT } from "@/lib/shipwreck/sim/wave";
import {
  levelToThree,
  shipToThree,
  type ShotContext,
  type View,
} from "./cameraMath";

/**
 * The Queen Mary's winter gale on camera (README "The Queen Mary's
 * gale"): grey and darkened on the big seas; the giant wave rising out of
 * the gale on her starboard side, seen from high off her starboard bow
 * (it passes under us and closes on her); the crest breaking against her; her heel from ahead, so the angle
 * reads (she lies over to port, to the right of the frame); her roll back
 * from astern; and her steaming on into the dusk. Her moments come from
 * the run's own wave (`waveStartT` of its rogue group: the blow), so a
 * What-if wave is framed by its own time. Pure: the camera rig and the
 * tests read the same views.
 */

export type GaleShot =
  "gale" | "gale-wave" | "gale-hit" | "gale-heel" | "gale-roll" | "gale-on";

export const GALE_SHOTS: readonly GaleShot[] = [
  "gale",
  "gale-wave",
  "gale-hit",
  "gale-heel",
  "gale-roll",
  "gale-on",
];

/** Shown seconds around the strike each shot starts (its crest at her). */
export const GALE_SHOT_TIMES = {
  /** The wave rising on her starboard side, from this long before. */
  wave: -30,
  /** The crest breaking against her. */
  hit: -1.5,
  /** Her heel, from ahead. */
  heel: 2.5,
  /** Her roll back, from astern. */
  roll: 14,
  /** Steaming on into the dusk. */
  on: 60,
} as const;

/**
 * When the wave strikes her (shown s): the run's rogue group's time, or
 * null for a run without one (the wave from ahead is in her ride).
 */
export function galeStrikeT(
  track: Partial<Pick<SimTrack, "storm">>
): number | null {
  const g = rogueGroup(track.storm);
  return g ? waveStartT(g) : null;
}

/** Which of her shots plays at shown time t (cinematic camera). */
export function galeShot(
  track: Partial<Pick<SimTrack, "storm">>,
  t: number
): GaleShot {
  const strike = galeStrikeT(track);
  // From ahead (no blow): the gale, then steaming on once it has passed.
  if (strike === null) return t >= GALE_SHOT_TIMES.on ? "gale-on" : "gale";
  const u = t - strike;
  if (u >= GALE_SHOT_TIMES.on) return "gale-on";
  if (u >= GALE_SHOT_TIMES.roll) return "gale-roll";
  if (u >= GALE_SHOT_TIMES.heel) return "gale-heel";
  if (u >= GALE_SHOT_TIMES.hit) return "gale-hit";
  if (u >= GALE_SHOT_TIMES.wave) return "gale-wave";
  return "gale";
}

function main(ctx: ShotContext): BodyPose {
  return (
    ctx.bodies.find((b) => b.part === "whole") ??
    ctx.bodies.find((b) => b.part === "stern") ??
    ctx.bodies[0]
  );
}

/** The camera for one of her shots. */
export function galeView(shot: GaleShot, ctx: ShotContext): View {
  const b = main(ctx);
  switch (shot) {
    case "gale": {
      // Grey on the big seas: a slow circle from off her starboard bow
      // toward her beam, a little high (the title's shot too).
      const a = -0.55 - ctx.t * 0.0025 + Math.sin(ctx.wall * 0.01) * 0.12;
      const tgt = levelToThree(b, [0, 0, 22]);
      return {
        pos: levelToThree(b, [Math.cos(a) * 420, Math.sin(a) * 420, 60]),
        target: tgt,
      };
    }
    case "gale-wave":
      // High off her starboard bow, on the wave's side: the giant wave
      // rising out of the gale in front of us, a long wall taller than
      // her hull, passing under us and closing on her side.
      return {
        pos: levelToThree(b, [300, -240, 46]),
        target: levelToThree(b, [-40, -40, 12]),
      };
    case "gale-hit":
      // Off her starboard bow, higher and nearer her line: the crest
      // breaking against her side, its spray thrown up over her decks.
      return {
        pos: levelToThree(b, [330, -210, 56]),
        target: levelToThree(b, [-20, -15, 18]),
      };
    case "gale-heel":
      // From ahead, a little to port and low: she lies over to port, to
      // the right of the frame, her masts and funnels leaning.
      return {
        pos: levelToThree(b, [330, 40, 30]),
        target: levelToThree(b, [0, 0, 22]),
      };
    case "gale-roll":
      // From astern and to starboard, the wave gone on past her: she rolls
      // back upright, over to starboard and back.
      return {
        pos: levelToThree(b, [-380, -110, 40]),
        target: levelToThree(b, [0, 0, 20]),
      };
    case "gale-on": {
      // Steaming on into the dusk: a slow drift off her starboard quarter
      // to her beam, high and wide.
      const a = -2.2 + Math.min(1, ctx.t / 600) * 0.6 + ctx.wall * 0.002;
      return {
        pos: levelToThree(b, [Math.cos(a) * 480, Math.sin(a) * 480, 90]),
        target: levelToThree(b, [0, 0, 20]),
      };
    }
  }
}

/**
 * Her bridge's starboard wing (the high side as she heels to port, and
 * the side the wave comes from), looking aft along her boats and out over
 * the sea.
 */
export function maryBridgeView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [88, -13.8, 40]),
    target: shipToThree(b, [-60, -34, 36]),
  };
}

/**
 * Over her after terraces (a little to starboard, the high side), looking
 * forward over her decks to the funnels.
 */
export function marySternView(ctx: ShotContext): View {
  const b = main(ctx);
  return {
    pos: shipToThree(b, [-138, -4, 36]),
    target: shipToThree(b, [10, 0, 40]),
  };
}
