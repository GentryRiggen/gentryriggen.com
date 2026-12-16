import { leanFromUpright } from "../lean";
import { WINTERHAVEN_TIMES } from "../ships/winterhaven";
import type { ShipSpec } from "../ships/types";
import type { SimEventKind } from "../sim/events";
import type { SimFrame, SimTrack } from "../sim/track";

/**
 * The $1 Yacht's story in words (her R6): the run-in (the crane lowers her
 * into the quarry), a line for each thing that happens as she fills, and
 * her end cards. Pure: nothing from `story.ts`, which calls it for the
 * `"leaky"` cause.
 *
 * The jokes are about the boat, never a person. Everyone is safe, and it
 * says so. She was sold for one dollar and sank within minutes [FT]
 * [TIME]; no source says why she leaked, so nothing here does either, and
 * the video is named only where the help and the parents' line name it.
 */
export const LEAKY_MOMENT_KINDS = [
  "leaky-floor-wet",
  "leaky-glug",
  "leaky-splash",
  "leaky-bow-up",
] as const;
/** Her What if "Plug the leaks": a lovely morning on the water. */
export const LEAKY_DRY_MOMENT_KINDS = [
  "leaky-dry",
  "leaky-drives-off",
] as const;
export type LeakyMomentKind =
  (typeof LEAKY_MOMENT_KINDS)[number] | (typeof LEAKY_DRY_MOMENT_KINDS)[number];

export function isLeakyMoment(kind: string): kind is LeakyMomentKind {
  return (
    (LEAKY_MOMENT_KINDS as readonly string[]).includes(kind) ||
    (LEAKY_DRY_MOMENT_KINDS as readonly string[]).includes(kind)
  );
}

/** Water aboard, as a share of what she weighs, for each line. */
const FLOOR_WET_SHARE = 0.06;
const GLUG_SHARE = 0.45;
/** Her tilt, end to end (degrees), when everybody jumps, and when one end
 *  stands up out of the water. */
const JUMP_TRIM_DEG = 6;
const STANDS_UP_TRIM_DEG = 20;
/** Shown seconds of her dry What if's two lines. */
const DRY_T = 12;
const DRIVES_OFF_T = 45;

type LeakyShip = Pick<ShipSpec, "id"> &
  Partial<Pick<ShipSpec, "leaksPlugged" | "displacementT">>;

/** A leaky story's moment, as the captions walk them. */
export interface LeakyMoment {
  t: number;
  realT: number;
  kind: LeakyMomentKind;
}

/**
 * The leaky story's moments (empty for any other), each the first frame
 * past its mark, so every one is the run's own: water over the floor, half
 * full, everybody off (a tilt worth jumping for, long before she goes
 * under), and one end standing up out of the lake.
 */
export function leakyMoments(
  track: SimTrack | null,
  ship: LeakyShip & Pick<ShipSpec, "cause">
): LeakyMoment[] {
  if (!track || ship.cause !== "leaky" || track.frames.length === 0) return [];
  const { frames, sankAtT } = track;
  const out: LeakyMoment[] = [];
  const add = (kind: LeakyMomentKind, f: SimFrame | undefined) => {
    if (f && f.t > 0 && (sankAtT === null || f.t < sankAtT))
      out.push({ kind, t: f.t, realT: f.realT });
  };
  if (ship.leaksPlugged) {
    add(
      "leaky-dry",
      frames.find((f) => f.t >= DRY_T)
    );
    add(
      "leaky-drives-off",
      frames.find((f) => f.t >= DRIVES_OFF_T)
    );
    return out;
  }
  const weighs = ship.displacementT ?? Infinity;
  const filled = (share: number) =>
    frames.find((f) => f.waterAboardT >= share * weighs);
  add("leaky-floor-wet", filled(FLOOR_WET_SHARE));
  add("leaky-glug", filled(GLUG_SHARE));
  // Nobody jumps from a boat that stays up (her R5).
  if (track.outcome !== "floated")
    add(
      "leaky-splash",
      frames.find(
        (f) =>
          Math.abs(f.trimDeg) >= JUMP_TRIM_DEG ||
          leanFromUpright(f.listDeg) >= JUMP_TRIM_DEG * 2
      )
    );
  add(
    "leaky-bow-up",
    frames.find((f) => Math.abs(f.trimDeg) >= STANDS_UP_TRIM_DEG)
  );
  return out.sort((a, b) => a.t - b.t);
}

/** Is this run her own story (not another ship in the quarry)? */
function isHers(ship: Pick<ShipSpec, "id">): boolean {
  return ship.id === "winterhaven";
}

/** The run-in: the crane lowers her in (a guest is just there, waiting). */
export function leakyRunIn(
  ship: Partial<Pick<ShipSpec, "id" | "name" | "leaksPlugged">>,
  t: number
): string {
  if (ship.id !== "winterhaven")
    return `A sunny morning at a quiet lake. The ${ship.name ?? "ship"} has come to visit, and the lake has grown to make room.`;
  return t < -WINTERHAVEN_TIMES.launchS / 2
    ? "For sale: one yacht. Price: one dollar. What a deal!"
    : "Down she goes on the crane, gently, gently. Into the lake!";
}

/** "bow" or "stern": which end is in the air, from her tilt (degrees, +
 *  bow down). */
function highEnd(trimDeg: number | undefined): "front" | "back" {
  return (trimDeg ?? -1) > 0 ? "back" : "front";
}

/** The leaky story's caption for an event or a moment, or null. */
export function leakyCaption(
  kind: SimEventKind | LeakyMomentKind | string,
  index: number | undefined,
  ship: Pick<ShipSpec, "id" | "name"> &
    Partial<Pick<ShipSpec, "leaksPlugged" | "shelter">>,
  depth: string,
  ctx: { sunk?: boolean; trimDeg?: number } = {}
): string | null {
  const own = isHers(ship);
  const first = index === 0 || index === undefined;
  if (ship.leaksPlugged)
    switch (kind) {
      case "collision":
        return own
          ? "Splash! Every leak is plugged. Will she float?"
          : "Every leak is plugged. Will she float?";
      case "leaky-dry":
        return "The floor is dry. The socks are dry. Everybody is amazed.";
      case "leaky-drives-off":
        return own
          ? "Brrrm! Off she goes across the lake."
          : "Off she goes across the lake.";
      case "sheltered":
        return own
          ? "She made it all the way across. The best dollar ever spent!"
          : "She made it all the way across, nice and dry.";
      default:
        return null;
    }
  switch (kind) {
    case "collision":
      return own
        ? "Splash! She floats! Best dollar ever. Wait. What is that dripping sound?"
        : "Drip. Drip. Drip. She has sprung some very big leaks.";
    case "leaky-floor-wet":
      return "The floor is wet. That is not a good sign.";
    case "leaky-glug":
      return "Glug. Glug. Glug.";
    case "leaky-splash":
      return own
        ? "Everybody jump! SPLASH! All five are safe, and very wet."
        : "Everybody off! They are all safe in the little boats.";
    case "leaky-bow-up":
      return `Whoa! Her ${highEnd(ctx.trimDeg)} is sticking right up in the air.`;
    case "breakup":
      return "Crack! She breaks in two!";
    case "capsized":
      return "Over she goes, upside down!";
    case "stern-under":
      return own
        ? "Glug! And she is gone. Bye-bye, dollar."
        : "Glug! She is gone.";
    case "stern-lands":
    case "bow-lands":
      if (!first) return null;
      return ctx.sunk
        ? `Bump. She sits on the bottom of the lake, ${depth} down.`
        : `Bump! One end of her is sitting on the bottom of the lake already, only ${depth} down.`;
    case "floating-steady":
      return "The water stops coming in. She is staying afloat!";
    case "sheltered":
      return own
        ? "She is still floating! They tie her up at the rock ledge."
        : `She is still floating, safe beside ${ship.shelter?.name ?? "the rock ledge"}.`;
    // Nothing else belongs in a quiet lake: no rockets, lifeboats, steam,
    // funnels or lights to lose on a bright morning.
    default:
      return null;
  }
}

/** The movie's big chapter words, and how much each matters. */
export function leakyMomentChapter(
  kind: LeakyMomentKind,
  ship: Pick<ShipSpec, "id">
): { words: string; rank: number } | null {
  switch (kind) {
    case "leaky-floor-wet":
      return { words: "The floor is wet", rank: 6 };
    case "leaky-glug":
      return { words: "Glug. Glug. Glug.", rank: 7 };
    case "leaky-splash":
      return isHers(ship)
        ? { words: "Everybody jump!", rank: 8 }
        : { words: "Everybody off!", rank: 6 };
    case "leaky-bow-up":
      return { words: "Whoa!", rank: 7 };
    case "leaky-dry":
      return { words: "Dry socks", rank: 5 };
    case "leaky-drives-off":
      return { words: "Off she goes!", rank: 6 };
  }
}

/** Her real morning, for a What if's end [FT] [TIME]. */
const LEAKY_REAL =
  "In real life she was sold for one dollar, lowered into the lake, and sank within minutes. Everybody swam, and everybody was fine.";

/** How she goes in words, for the end cards. */
export interface LeakyEndFacts {
  /** "4 minutes". */
  lasted: string;
  /** "10.7 m". */
  depth: string;
  /** How many rooms leaked at the start. */
  holes: number;
}

/** Her own end card: sank (the real morning, or another leak), or afloat. */
export function leakyEnd(
  track: SimTrack,
  ship: Pick<ShipSpec, "leaksPlugged">,
  facts: LeakyEndFacts
): { title: string; lines: string[] } {
  if (track.outcome === "floated" && ship.leaksPlugged)
    return {
      title: "The best dollar ever spent!",
      lines: [
        "With every leak plugged, she stayed dry and drove off across the lake. Total damage: $0.00.",
        LEAKY_REAL,
      ],
    };
  if (track.outcome === "floated")
    return {
      title: "She stayed afloat!",
      lines: [
        facts.holes === 0
          ? "No leaks, no glug. She sat on the lake looking very pleased with herself. Total damage: $0.00."
          : "Some water got in, but not enough to sink her. Total damage: one mop.",
        LEAKY_REAL,
      ],
    };
  return {
    title: "Glug! She sank.",
    lines: [
      "Total damage: $1.00. Everybody is fine, just very wet.",
      `She lasted ${facts.lasted}. Now she sits on the bottom of the lake, ${facts.depth} down.`,
    ],
  };
}

/** Another ship's end in the quarry. `different`: whose ship it really was
 *  (`crossoverEnd`'s words). */
export function leakyCrossoverEnd(
  track: SimTrack,
  ship: Pick<ShipSpec, "leaksPlugged">,
  name: string,
  facts: LeakyEndFacts,
  different: string
): { title: string; lines: string[] } {
  const real = "The real $1 Yacht sank in minutes.";
  if (track.outcome === "floated")
    return {
      title: `The ${name} stayed afloat!`,
      lines: [
        ship.leaksPlugged
          ? "With every leak plugged, not one drop got in, and she went off across the lake."
          : "The leaks filled the rooms they were in, and no more. She floated on in the middle of the lake.",
        `${real} ${different}`,
      ],
    };
  return {
    title: `Glug! The ${name} sank`,
    lines: [
      `She lasted ${facts.lasted}, then went down to the bottom of the lake, ${facts.depth} down. The lake grew deep enough to hold her.`,
      different,
    ],
  };
}

/** Her "What really happened" note [FT] [SCB] [MAP]. */
export const LEAKY_HISTORY =
  "What really happened: in 2023 she was bought for one dollar, lowered into a lake in an old quarry in North Carolina, and sank within minutes. The people aboard jumped off and were fine. Her name was Winter Haven, and divers visit her today.";
