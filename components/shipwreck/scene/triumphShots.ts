import { getShip } from "@/lib/shipwreck/ships";
import {
  TRIUMPH_CALM_TIMES,
  TRIUMPH_TIMES,
} from "@/lib/shipwreck/ships/triumph";
import type { BodyPose } from "@/lib/shipwreck/sim/track";
import { levelToThree, type ShotContext, type View } from "./cameraMath";

/**
 * The Carnival Triumph's days adrift on camera (README "The Carnival
 * Triumph's days"): the fire at her stern before dawn, the smoke thinning
 * at sunrise, her days adrift (wide, Tent City from over her stern, the
 * stink lines close over her Lido deck), the tugs coming, the long tow
 * seen from the lead tug and from high astern, the line snapping, Mobile
 * at night across her decks, and the cheer at the pier with the hearts.
 * Offsets are from her own bow, stern and top (a crossover in her story is
 * framed too). The pier is on her starboard side, so the Mobile shots
 * stand on her port side looking across her at the city. Pure: the camera
 * rig and the tests read the same views.
 */

export type TriumphShot =
  | "gulf-calm"
  | "gulf-fire"
  | "gulf-smoke"
  | "gulf-adrift"
  | "gulf-stink"
  | "gulf-tent-city"
  | "gulf-tugs"
  | "gulf-tow"
  | "gulf-tow-wide"
  | "gulf-snap"
  | "gulf-mobile"
  | "gulf-cheer";

export const TRIUMPH_SHOTS: readonly TriumphShot[] = [
  "gulf-calm",
  "gulf-fire",
  "gulf-smoke",
  "gulf-adrift",
  "gulf-stink",
  "gulf-tent-city",
  "gulf-tugs",
  "gulf-tow",
  "gulf-tow-wide",
  "gulf-snap",
  "gulf-mobile",
  "gulf-cheer",
];

const T = TRIUMPH_TIMES;

/** The fire, close at her stern, until this (shown s). */
export const FIRE_SHOT_S = 240;
/** The smoke thinning, wider, until this (shown s): past sunrise. */
export const SMOKE_SHOT_S = 700;
/** How long each of the cycling shots holds while she drifts (s). */
export const ADRIFT_CYCLE_S = 80;
/** How long each of the cycling shots holds on the tow (s). */
export const TOW_CYCLE_S = 110;
/** The tugs coming, from this long before they arrive (s). */
const TUGS_LEAD_S = 40;
/** The snap shot, from this long before the line parts (s). */
const SNAP_LEAD_S = 25;

/**
 * Her What if "The fire never starts" (R11) on camera: the calm ship at
 * dawn, the sunrise off her quarter, a sunny day and a quiet night
 * circling her and over her decks, then across her decks to Galveston's
 * pier and over her side as she ties up.
 */
function calmShot(t: number): TriumphShot {
  const C = TRIUMPH_CALM_TIMES;
  if (t < FIRE_SHOT_S) return "gulf-calm";
  if (t < SMOKE_SHOT_S) return "gulf-smoke";
  if (t < C.approach) {
    const k = Math.floor((t - SMOKE_SHOT_S) / ADRIFT_CYCLE_S);
    return (["gulf-adrift", "gulf-tent-city", "gulf-calm"] as const)[k % 3];
  }
  if (t < C.docked) return "gulf-mobile";
  return "gulf-cheer";
}

/** Which of her shots plays at shown time t (cinematic camera); `calm`:
 *  her What if with no fire. */
export function triumphShot(t: number, calm = false): TriumphShot {
  if (t < 0) return "gulf-calm";
  if (calm) return calmShot(t);
  if (t < FIRE_SHOT_S) return "gulf-fire";
  if (t < SMOKE_SHOT_S) return "gulf-smoke";
  if (t < T.tugsArrive - TUGS_LEAD_S) {
    // Her days adrift: wide, then the silly bits once they are there.
    const k = Math.floor((t - SMOKE_SHOT_S) / ADRIFT_CYCLE_S);
    const n = t >= T.tents ? 3 : t >= T.stink ? 2 : 1;
    return (["gulf-adrift", "gulf-stink", "gulf-tent-city"] as const)[k % n];
  }
  if (t < T.towStarts + 60) return "gulf-tugs";
  if (t >= T.lineSnaps - SNAP_LEAD_S && t < T.newTug + 40) return "gulf-snap";
  if (t < T.approach) {
    if (t >= T.newTug) return "gulf-tow";
    const k = Math.floor((t - T.towStarts) / TOW_CYCLE_S);
    return (["gulf-tow", "gulf-tow-wide", "gulf-tent-city"] as const)[k % 3];
  }
  if (t < T.docked) return "gulf-mobile";
  return "gulf-cheer";
}

function main(ctx: ShotContext): BodyPose {
  return (
    ctx.bodies.find((b) => b.part === "whole") ??
    ctx.bodies.find((b) => b.part === "bow") ??
    ctx.bodies[0]
  );
}

/** Her bow and stern x, half-beam and open-deck height (a crossover's own). */
function hullOf(ctx: ShotContext): {
  bow: number;
  stern: number;
  half: number;
  deck: number;
} {
  const s = getShip(ctx.hull ?? ctx.ship ?? "triumph");
  const xs = s.stations.map((st) => st.x);
  const top = Math.max(s.depth + 6, ...s.funnels.map((f) => f.topZ));
  return {
    bow: Math.max(...xs),
    stern: Math.min(...xs),
    half: s.beam / 2,
    // Her top open decks: about three fifths of her funnel's top (the
    // Triumph's Lido deck, 39 m under a 65 m funnel).
    deck: top * 0.6,
  };
}

/** The camera for one of her shots. */
export function triumphView(shot: TriumphShot, ctx: ShotContext): View {
  const b = main(ctx);
  const { bow, stern, half, deck } = hullOf(ctx);
  const at = (x: number, y: number, z: number) => levelToThree(b, [x, y, z]);
  const sway = Math.sin(ctx.wall * 0.03);
  switch (shot) {
    case "gulf-calm": {
      // The title's calm ship: circling slowly far off her starboard bow.
      const a = 0.6 + ctx.wall * 0.01;
      return {
        pos: at(Math.cos(a) * 330, -Math.sin(a) * 330, 45),
        target: at(5, 0, deck * 0.5),
      };
    }
    case "gulf-fire":
      // Low off her port quarter in the dark: the smoke from her funnel
      // and stern vents, the glow at her aft windows, the sprinklers' mist.
      return {
        pos: at(stern - 115 + 8 * sway, half + 85, 30),
        target: at(stern + 25, 0, deck * 0.75),
      };
    case "gulf-smoke":
      // Wider off her starboard quarter: the smoke thinning as the sun
      // comes up behind her.
      return {
        pos: at(stern - 170, -(half + 230), 55),
        target: at(-20, 0, deck * 0.85),
      };
    case "gulf-adrift": {
      // Her days adrift: circling slowly round her, high.
      const a = 2.2 + ctx.wall * 0.012;
      return {
        pos: at(Math.cos(a) * 270, Math.sin(a) * 270, 65),
        target: at(0, 0, deck * 0.6),
      };
    }
    case "gulf-stink":
      // Close over her port side by the funnel, looking aft along the
      // Lido deck: the stink lines, the flies, the red bags by the rails.
      return {
        pos: at(-15 + 6 * sway, half + 30, deck + 26),
        target: at(-70, 0, deck + 2),
      };
    case "gulf-tent-city":
      // High over her stern looking forward: Tent City on her open decks,
      // the POOP DECK sign at the stern, the funnel beyond.
      return {
        pos: at(stern - 38, -(22 + 8 * sway), deck + 32),
        target: at(-55, 0, deck),
      };
    case "gulf-tugs":
      // Wide from off her starboard bow: the tugs coming in, the line
      // going across.
      return {
        pos: at(bow + 330, -(half + 250), 70),
        target: at(bow + 60, 0, 10),
      };
    case "gulf-tow":
      // From beside the lead tug, looking back along the line at her bow.
      return {
        pos: at(bow + 215, -42, 16),
        target: at(bow - 25, 0, deck * 0.55),
      };
    case "gulf-tow-wide":
      // High off her starboard quarter: her, the tug ahead on its long
      // line, the tug on her stern steering.
      return {
        pos: at(stern - 250, -(half + 290), 110),
        target: at(bow + 90, 0, 10),
      };
    case "gulf-snap":
      // Off her starboard bow, wide enough for her bow and the lead tug:
      // the line parts, its halves whip and drop to the sea; a new tug
      // comes in.
      return {
        pos: at(bow + 130, -(half + 230), 45),
        target: at(bow + 130, 0, 4),
      };
    case "gulf-mobile":
      // High off her port quarter, across her decks to Mobile at night:
      // the city's lights, the green tower, the terminal, the tugs.
      return {
        pos: at(stern - 130, half + 225, 115),
        target: at(60, -250, 40),
      };
    case "gulf-cheer":
      // Over her port side at the pier: people cheering on her decks,
      // the hearts floating up, the city behind her.
      return {
        pos: at(-70 + 6 * sway, half + 77, deck + 33),
        target: at(-10, 0, deck + 9),
      };
  }
}
