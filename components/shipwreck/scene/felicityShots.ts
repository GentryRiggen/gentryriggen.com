import { getShip } from "@/lib/shipwreck/ships";
import { FELICITY_TIMES, FELICITY_TOW } from "@/lib/shipwreck/ships/felicity";
import type { BodyPose, SimTrack } from "@/lib/shipwreck/sim/track";
import {
  levelToThree,
  shipToThree,
  type ShotContext,
  type View,
} from "./cameraMath";

/**
 * The Felicity Ace's two weeks on camera (README "The Felicity Ace's
 * burning cars"): the fire breaking out at sea, the car-alarm chorus close
 * along her side, her days burning (a slow circle, her stern ramp, low
 * over the swell, over her top deck), the salvors' tugs spraying her, the
 * long tow, then her leaning over and going down on the last morning.
 * Offsets are from her own bow, stern and top (a crossover in her story is
 * framed too). She lists to starboard, so the last shots stand on that
 * side and see her top deck come round. Pure.
 */

export type FelicityShot =
  | "cars-calm"
  | "cars-fire"
  | "cars-chorus"
  | "cars-round"
  | "cars-ramp"
  | "cars-roof"
  | "cars-low"
  | "cars-tugs"
  | "cars-tow"
  | "cars-tow-wide"
  | "cars-list"
  | "cars-going"
  | "cars-gone";

export const FELICITY_SHOTS: readonly FelicityShot[] = [
  "cars-calm",
  "cars-fire",
  "cars-chorus",
  "cars-round",
  "cars-ramp",
  "cars-roof",
  "cars-low",
  "cars-tugs",
  "cars-tow",
  "cars-tow-wide",
  "cars-list",
  "cars-going",
  "cars-gone",
];

const T = FELICITY_TIMES;
/** The fire breaking out, until the alarms take over (shown s). */
export const FIRE_OUT_S = 200;
/** The chorus, close, until her days get going (shown s). */
export const CHORUS_S = 520;
/** How long each shot of her burning days holds (shown s). */
export const DAYS_CYCLE_S = 90;
/** How long each shot of the tow holds (shown s). */
const TOW_CYCLE_S = 120;
/** Her going under, from this long before she sinks (s). */
const GOING_LEAD_S = 260;

const DAYS = ["cars-round", "cars-ramp", "cars-chorus", "cars-low"] as const;
const TOW = ["cars-tow-wide", "cars-tow", "cars-roof"] as const;
const CALM = ["cars-calm", "cars-low", "cars-ramp", "cars-roof"] as const;

/** Which of her shots plays at shown time t (cinematic camera); `calm`:
 *  her What if with no fire. */
export function felicityShot(
  track: Pick<SimTrack, "sankAtT">,
  t: number,
  calm = false
): FelicityShot {
  if (t < 0) return "cars-calm";
  if (track.sankAtT !== null) {
    if (t >= track.sankAtT + 25) return "cars-gone";
    if (t >= track.sankAtT - GOING_LEAD_S) return "cars-going";
  }
  if (calm) return CALM[Math.floor(t / DAYS_CYCLE_S) % CALM.length];
  if (t < FIRE_OUT_S) return "cars-fire";
  if (t < CHORUS_S) return "cars-chorus";
  if (t < FELICITY_TOW.arriveFrom)
    return DAYS[Math.floor((t - CHORUS_S) / DAYS_CYCLE_S) % DAYS.length];
  if (t < FELICITY_TOW.linesOn) {
    const k = Math.floor((t - FELICITY_TOW.arriveFrom) / TOW_CYCLE_S);
    return k % 3 === 2 ? "cars-roof" : "cars-tugs";
  }
  if (t < T.openings - 60)
    return TOW[Math.floor((t - FELICITY_TOW.linesOn) / TOW_CYCLE_S) % 3];
  return "cars-list";
}

function main(ctx: ShotContext): BodyPose {
  return (
    ctx.bodies.find((b) => b.part === "whole") ??
    ctx.bodies.find((b) => b.part === "bow") ??
    ctx.bodies[0]
  );
}

/** Her bow and stern x, half-beam and top deck (a crossover's own). */
function hullOf(ctx: ShotContext) {
  const s = getShip(ctx.hull ?? ctx.ship ?? "felicity");
  const xs = s.stations.map((st) => st.x);
  return {
    bow: Math.max(...xs),
    stern: Math.min(...xs),
    half: s.beam / 2,
    top: Math.max(s.depth + 4, ...s.superstructure.map((b) => b.topZ)),
  };
}

/** The camera for one of her shots. */
export function felicityView(shot: FelicityShot, ctx: ShotContext): View {
  const b = main(ctx);
  const { bow, stern, half, top } = hullOf(ctx);
  const at = (x: number, y: number, z: number) => levelToThree(b, [x, y, z]);
  const sway = Math.sin(ctx.wall * 0.03);
  switch (shot) {
    case "cars-calm": {
      // The title's calm ship: a slow circle off her starboard bow.
      const a = 0.62 + ctx.wall * 0.01;
      return {
        pos: at(Math.cos(a) * 255, -Math.sin(a) * 255, 42),
        target: at(4, 0, top * 0.32),
      };
    }
    case "cars-fire":
      // Off her port bow: the first smoke and glow at her vents, the
      // first hazard lights, all of her tall side.
      return {
        pos: at(bow + 75, half + 125 + 10 * sway, 32),
        target: at(6, 0, top * 0.42),
      };
    case "cars-chorus":
      // Close along her port side from by her bow: HONK! BEEP BEEP!
      return {
        pos: at(bow - 8 + 14 * sway, half + 74, 24),
        target: at(-12, half, top * 0.45),
      };
    case "cars-round": {
      // Her days adrift: a slow circle, high, the smoke going off.
      const a = 2.5 + ctx.wall * 0.015;
      return {
        pos: at(Math.cos(a) * 235, Math.sin(a) * 235, 62),
        target: at(0, 0, top * 0.5),
      };
    }
    case "cars-ramp":
      // Off her starboard quarter: the big stern ramp no car will use.
      return {
        pos: at(stern - 88, -(half + 62 + 8 * sway), 26),
        target: at(stern + 42, 0, top * 0.48),
      };
    case "cars-roof":
      // Over her stern, looking forward along her long flat top.
      return {
        pos: at(stern - 62, 30 + 10 * sway, top + 34),
        target: at(stern + 78, 0, top - 8),
      };
    case "cars-low":
      // A rower's view off her port beam: a wall of toasting cars.
      return {
        pos: at(-62, half + 120 + 8 * sway, 11),
        target: at(6, 0, top * 0.42),
      };
    case "cars-tugs":
      // Off her starboard bow, past the tugs: their water going over her.
      return {
        pos: at(bow + 45, -(half + 155 + 10 * sway), 46),
        target: at(-4, -18, top * 0.35),
      };
    case "cars-tow":
      // From beside the lead tug, looking back along the line at her bow.
      return {
        pos: at(bow + 205, -46, 18),
        target: at(bow - 20, 0, top * 0.4),
      };
    case "cars-tow-wide":
      // Off her port bow: the little tug, the long line, the big ship.
      return {
        pos: at(bow + 265, half + 260, 66),
        target: at(bow + 112, 0, 2),
      };
    case "cars-list":
      // Off her starboard bow: her top deck comes round as she leans.
      return {
        pos: at(bow + 62, -(half + 150 + 8 * sway), 34),
        target: at(0, -8, 14),
      };
    case "cars-going": {
      // The same side, further off: right over on her side, stern first.
      const aim = shipToThree(b, [10, 0, 14]);
      aim[1] = Math.max(aim[1], 3);
      return { pos: at(150, -250 + 12 * sway, 44), target: aim };
    }
    case "cars-gone": {
      // A slow drift over the place she went down.
      const aim = at(0, 0, 4);
      aim[1] = 4;
      const a = 0.7 + Math.sin(ctx.wall * 0.015) * 0.2;
      return {
        pos: [aim[0] + Math.cos(a) * 280, 38, aim[2] + Math.sin(a) * 280],
        target: aim,
      };
    }
  }
}
