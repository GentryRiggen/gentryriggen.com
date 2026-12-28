import { leanFromUpright } from "./lean";
import { REVENGE_TIMES } from "./ships/revenge";
import { SANDBAR_TIMES } from "./ships/sandbar";
import type { ShipSpec } from "./ships/types";
import type { SimEventKind } from "./sim/events";
import type { SimFrame, SimTrack } from "./sim/track";

/**
 * The sandbar's evening in words (the Queen Anne's Revenge's, or a ship in
 * it): the run-in, a line for each thing that happens, and her end cards.
 * Pure: nothing from `story.ts`, which calls it for the `"sandbar"` cause.
 *
 * Everybody got off her, and it says so. What is known and what is ours is
 * told apart where it matters: that she ran aground, that everyone lived and
 * that Blackbeard left with the treasure are history; the mast, the lean and
 * her planks are ours (`ships/revenge.ts`).
 */
export const BAR_MOMENT_KINDS = [
  // Holed.
  "bar-mast",
  "bar-planks",
  "bar-leans",
  "bar-treasure",
  "bar-slides",
  "bar-settles",
  // Whole: past it, or a gentle bump and hauled off again.
  "bar-past",
  "bar-bump",
  "bar-hauls",
] as const;
export type BarMomentKind = (typeof BAR_MOMENT_KINDS)[number];

export function isBarMoment(kind: string): kind is BarMomentKind {
  return (BAR_MOMENT_KINDS as readonly string[]).includes(kind);
}

type BarShip = Pick<ShipSpec, "id" | "name">;

/** Water aboard this soon after says the blow opened her (t, shown s). */
const WET_T = 0.4;
const KNOWN_T = 10;
/** Her lean worth a line (degrees). */
const LEANS_DEG = 8;
/** After her last boat: the treasure's line. */
const TREASURE_AFTER_S = 22;
const SETTLES_AFTER_S = 8;

/** Did the bar stop her, and did it open her? (From the run itself.) */
export function barFacts(track: Pick<SimTrack, "events" | "frames">): {
  struck: boolean;
  holed: boolean;
} {
  const known = track.frames.find((f) => f.t >= KNOWN_T);
  return {
    struck: track.events.some((e) => e.kind === "bow-lands" && e.t < KNOWN_T),
    holed: (known?.waterAboardT ?? 0) > WET_T,
  };
}

export interface BarMoment {
  t: number;
  realT: number;
  kind: BarMomentKind;
}

/** The evening's moments, from the run (empty for any other story). */
export function barMoments(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "id" | "cause">
): BarMoment[] {
  if (!track || ship.cause !== "sandbar") return [];
  const frames = track.frames;
  if ((frames[frames.length - 1]?.t ?? 0) < KNOWN_T) return [];
  const T = SANDBAR_TIMES;
  const { struck, holed } = barFacts(track);
  const out: BarMoment[] = [];
  const at = (kind: BarMomentKind, f: SimFrame | undefined) => {
    if (f) out.push({ kind, t: f.t, realT: f.realT });
  };
  const from = (t: number) => frames.find((f) => f.t >= t);
  if (!holed) {
    at(struck ? "bar-bump" : "bar-past", from(12));
    if (struck) at("bar-hauls", from(T.hauls + 6));
    return out;
  }
  const own = ship.id === "revenge";
  if (own) at("bar-mast", from(REVENGE_TIMES.mast + 1.2));
  at("bar-planks", from(own ? 26 : 14));
  at(
    "bar-leans",
    frames.find(
      (f) =>
        f.t > 40 && f.t < T.slides && leanFromUpright(f.listDeg) >= LEANS_DEG
    )
  );
  if (own) at("bar-treasure", from(REVENGE_TIMES.boats[1] + TREASURE_AFTER_S));
  at("bar-slides", from(T.slides + 6));
  const rest = from(T.off + SETTLES_AFTER_S);
  if (rest && rest.groundedParts.length > 0) at("bar-settles", rest);
  return out.sort((a, b) => a.t - b.t);
}

/** The run-in: in under sail with the sun low, then the bar ahead. */
export function barRunIn(ship: BarShip, t: number, preRollS = 40): string {
  if (t >= -preRollS * 0.35)
    return "Look out! There's a sandbar hiding just under the water.";
  return ship.id === "revenge"
    ? "It's June 1718. The pirate Blackbeard is sailing his biggest ship, the Queen Anne's Revenge, toward a harbour in North Carolina."
    : `It's June 1718, off North Carolina. The ${ship.name} is coming in to Blackbeard's harbour, in the Queen Anne's Revenge's place.`;
}

/** The caption for an event or a moment (null: none). */
export function barCaption(
  e: { kind: SimEventKind | BarMomentKind | string; index?: number },
  ship: BarShip,
  ctx: { dry?: boolean; listDeg?: number; first?: boolean }
): string | null {
  const own = ship.id === "revenge";
  const side = (ctx.listDeg ?? 0) < 0 ? "left" : "right";
  const lean = Math.round(leanFromUpright(ctx.listDeg ?? 0));
  switch (e.kind) {
    case "collision":
      return ctx.dry
        ? "Here comes the sandbar…"
        : own
          ? "CRUNCH! She sails straight onto the sandbar!"
          : `CRUNCH! The ${ship.name} runs straight onto the sandbar!`;
    case "bar-mast":
      return "Crack! Her front mast comes crashing down into the sea!";
    case "bar-planks":
      return own
        ? "Her planks have cracked open, and the sea is pouring in."
        : "The crunch has opened her up, and the sea is pouring in.";
    case "bar-leans":
      return `She's leaning over! She has tipped ${lean}° to her ${side}.`;
    case "boat-lowered":
      return e.index === 0 || ctx.first
        ? "The boats row away. There's plenty of time for everybody to get off."
        : null;
    case "last-boat":
      return "The last boat is away.";
    case "bar-treasure":
      return "Blackbeard has moved the treasure to his smaller ship, the Adventure. Sneaky!";
    case "bar-slides":
      return "The current swings her off the sandbar and into deeper water.";
    case "bar-settles":
      return own
        ? "Bump. She sits down on the bottom. It's so shallow that her masts still stand up out of the sea!"
        : "Bump. She sits down on the bottom, in the shallow water.";
    case "bar-past":
      return "Phew! No crunch. She glides safely past the sandbar.";
    case "bar-bump":
      return "Bump! Just a gentle one. She's stuck on the sand, but her planks hold.";
    case "bar-hauls":
      return own
        ? "Heave! Her crew drop an anchor behind her and pull her back off the sand."
        : "Heave! She's pulled back off the sand.";
    case "sheltered":
      return "She's floating safely, without a leak.";
    case "lights-out":
      return own ? null : "The power fails. The lights go out.";
    case "stern-under":
      return "The sea closes over her. She has sunk.";
    case "capsized":
      return "She rolls right over!";
    default:
      return null;
  }
}

/** What a What if changed, in words ("the tide high"). */
function choices(ctx: BarEndContext): string[] {
  return [
    ...(ctx.highTide ? ["the tide high"] : []),
    ...(ctx.slowIn ? ["her sails nearly all down"] : []),
    ...(ctx.steerClear ? ["a turn into the deep channel"] : []),
  ];
}

export interface BarEndContext {
  highTide?: boolean;
  slowIn?: boolean;
  steerClear?: boolean;
}

const REVENGE_REAL =
  "In real life she hit the sandbar and stuck fast. Everybody got off, and Blackbeard left her there.";

/** The treasure and the wreck, for the real evening's end. */
export const REVENGE_FOUND =
  "Blackbeard sailed away with the treasure on a smaller ship. The Queen Anne's Revenge lay hidden under the sand for 278 years, until divers found her in 1996.";

function list(parts: readonly string[]): string {
  if (parts.length < 2) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/** Her own end card's title and lines. */
export function barEnd(
  track: SimTrack,
  ctx: BarEndContext
): { title: string; lines: string[] } {
  const { struck, holed } = barFacts(track);
  if (!holed) {
    const changed = choices(ctx);
    const lead = changed.length > 0 ? `With ${list(changed)}, ` : "This time ";
    if (struck)
      return {
        title: "Just a bump!",
        lines: [
          `${lead}she only bumped the sand. Her planks held, and her crew pulled her back off with an anchor.`,
          REVENGE_REAL,
        ],
      };
    return {
      title: "She missed the sandbar!",
      lines: [
        ctx.steerClear
          ? `${lead}she sailed past the sandbar and dropped her anchor in the harbour.`
          : `${lead}there was just enough water to sail right over the sandbar, and she dropped her anchor in the harbour.`,
        REVENGE_REAL,
      ],
    };
  }
  return {
    title: "The Queen Anne's Revenge ran aground",
    lines: [
      "She crunched onto the sandbar, filled with water and sat down in the shallows with her masts still up in the air. Everybody got off.",
      REVENGE_FOUND,
    ],
  };
}

/** Another ship in her evening (`story.ts` adds that she is another ship). */
export function barCrossoverEnd(
  track: SimTrack,
  name: string,
  ctx: BarEndContext
): { title: string; line: string; real: string } {
  const { struck, holed } = barFacts(track);
  const real =
    "The real Queen Anne's Revenge stuck fast on this sandbar, and everybody got off her.";
  if (!holed)
    return struck
      ? {
          title: `Just a bump for the ${name}!`,
          line: "She only bumped the sand. Nothing cracked open, and she was pulled back off again.",
          real,
        }
      : {
          title: `The ${name} missed the sandbar!`,
          line: ctx.steerClear
            ? "She took the deep channel, and went safely past the sandbar."
            : "The tide was high enough to carry her right over the sandbar.",
          real,
        };
  const sank = track.sankAtT !== null;
  return {
    title: sank ? `The ${name} sank by the sandbar` : `The ${name} ran aground`,
    line: sank
      ? "She crunched onto the sandbar, filled with water and went down beside it. Everybody got off."
      : "She crunched onto the sandbar and filled with water, but the sea there is so shallow that she sat down on the bottom, still partly up in the air. Everybody got off.",
    real,
  };
}

export const REVENGE_HISTORY =
  "What really happened: in June 1718 Blackbeard's ship ran aground on a sandbar in North Carolina. A sloop called the Adventure tried to pull her off, and she got stuck too! Divers have brought up cannons, an anchor, a bell and tiny grains of gold. Nobody has ever found a treasure chest.";

/** The Queen Anne's Revenge in another ship's story: who she really was. */
export const REVENGE_NOTE =
  "The real Queen Anne's Revenge ran aground on a sandbar in North Carolina in 1718.";
