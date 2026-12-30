import { leanFromUpright } from "./lean";
import { ICECREAM_BOAT_TIMES } from "./ships/icecream";
import { MELT_TIMES } from "./ships/melt";
import type { ShipSpec } from "./ships/types";
import type { SimEventKind } from "./sim/events";
import type { SimFrame, SimTrack } from "./sim/track";

/**
 * The hot day in words (the Ice Cream Ship's, or a ship in it). Pure:
 * nothing from `story.ts`, which calls it for the `"melt"` cause. Silly on
 * purpose: nobody is ever in trouble, and everybody gets pudding.
 */
export const MELT_MOMENT_KINDS = [
  "melt-soggy",
  "melt-cherry",
  "melt-boats",
  "melt-slide",
  "melt-puddle",
  // The umbrella, and the chocolate.
  "melt-shade",
  "melt-choc",
] as const;
export type MeltMomentKind = (typeof MELT_MOMENT_KINDS)[number];

export function isMeltMoment(kind: string): kind is MeltMomentKind {
  return (MELT_MOMENT_KINDS as readonly string[]).includes(kind);
}

type MeltShip = Pick<ShipSpec, "id" | "name">;

/** Did she stay up (the umbrella or the chocolate)? */
export function meltIsSafe(track: Pick<SimTrack, "events">): boolean {
  return track.events.some((e) => e.kind === "sheltered");
}

export interface MeltMoment {
  t: number;
  realT: number;
  kind: MeltMomentKind;
}

/** The day's moments, from the run (empty for any other story). */
export function meltMoments(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "id" | "cause" | "shelter">
): MeltMoment[] {
  if (!track || ship.cause !== "melt") return [];
  const frames = track.frames;
  const out: MeltMoment[] = [];
  const at = (kind: MeltMomentKind, f: SimFrame | undefined) => {
    if (f) out.push({ kind, t: f.t, realT: f.realT });
  };
  const from = (t: number) => frames.find((f) => f.t >= t);
  const wet = (frames.find((f) => f.t >= 60)?.waterAboardT ?? 0) > 0.5;
  if (!wet) {
    // Only a run that stays dry; which one, its shelter's name says.
    if (meltIsSafe(track)) at("melt-choc", from(30));
    return out;
  }
  // On a cloudy day everything comes later: her boats say how much.
  const boat = track.events.find((e) => e.kind === "boat-lowered");
  const k = Math.max(1, (boat?.t ?? 0) / ICECREAM_BOAT_TIMES[0]);
  at("melt-soggy", from(MELT_TIMES.soggy * k));
  at("melt-cherry", from(MELT_TIMES.cherry * k));
  at("melt-boats", from((ICECREAM_BOAT_TIMES[1] + 6) * k));
  at("melt-slide", from(MELT_TIMES.slide * k + 2));
  if (track.sankAtT !== null) at("melt-puddle", from(track.sankAtT + 8));
  return out.sort((a, b) => a.t - b.t);
}

/** The run-in: a calm blue sea, and a very hot sun. */
export function meltRunIn(ship: MeltShip, t: number, preRollS = 30): string {
  if (t >= -preRollS * 0.4)
    return "Uh-oh. It's getting hot. Really, REALLY hot.";
  return ship.id === "icecream"
    ? "Here comes the Ice Cream Ship! She's made of waffle cone, with three giant scoops on top."
    : `It's the hottest day ever, and the ${ship.name} is out in the Ice Cream Ship's place.`;
}

/** The caption for an event or a moment (null: none). */
export function meltCaption(
  e: { kind: SimEventKind | MeltMomentKind | string; index?: number },
  ship: MeltShip,
  ctx: { dry?: boolean; listDeg?: number; first?: boolean }
): string | null {
  const own = ship.id === "icecream";
  switch (e.kind) {
    case "collision":
      return ctx.dry
        ? "The sun is blazing. Will she melt?"
        : own
          ? "Drip. Drip. Drip! She's starting to melt!"
          : `Drip. Drip. Drip! Even the ${ship.name} is starting to melt!`;
    case "melt-soggy":
      return own
        ? "Her waffle is going soggy! Water is squishing in."
        : "Her sides are going soggy! Water is squishing in.";
    case "melt-cherry":
      return own ? "Boing! There goes the cherry!" : null;
    case "melt-boats":
      return "Everybody gets into the boats. Everybody gets a spoon.";
    case "melt-slide":
      return own ? "The mint scoop is sliding… SPLAT!" : null;
    case "melt-puddle":
      return own
        ? "Now she's soup! The fish think this is the best day ever."
        : "Glug! She's gone down like a dropped ice cream.";
    case "melt-choc":
      return own
        ? "Her waffle is staying crunchy. Not one drip gets in!"
        : "Not one drip gets in!";
    case "boat-lowered":
      return e.index === 0 || ctx.first
        ? own
          ? "Launch the banana boats!"
          : "The boats are going down."
        : null;
    case "last-boat":
      return null;
    case "sheltered":
      return "She made it! Time for pudding.";
    case "lights-out":
      return own ? null : "The power fails. The lights go out.";
    case "stern-under":
      return "Gloop! The sea closes over her.";
    case "capsized":
      return `Flop! She has tipped over ${Math.round(leanFromUpright(ctx.listDeg ?? 90))}°.`;
    default:
      return null;
  }
}

export interface MeltEndContext {
  slowIn?: boolean;
  steerClear?: boolean;
  doorsClosed?: boolean;
}

const REAL =
  "She's made up, but the US Navy really did have a floating ice cream factory!";

/** Her own end card's title and lines. */
export function meltEnd(
  track: SimTrack,
  ctx: MeltEndContext
): { title: string; lines: string[] } {
  if (meltIsSafe(track))
    return ctx.steerClear
      ? {
          title: "Cool as an ice cube!",
          lines: [
            "The giant umbrella kept the sun off her, and not one scoop melted.",
            REAL,
          ],
        }
      : {
          title: "Saved by chocolate!",
          lines: [
            "Her top went drippy, but water can't get through chocolate. Real cones have chocolate inside for just this: to stay crunchy!",
            REAL,
          ],
        };
  const down =
    track.sankAtT !== null ||
    track.outcome === "sank" ||
    track.outcome === "aground" ||
    track.outcome === "capsized";
  if (!down)
    return {
      title: "Still floating, just about!",
      lines: ["She's very soggy, but she's still up.", REAL],
    };
  return {
    title: "She melted!",
    lines: [
      ctx.slowIn
        ? "Even on a cloudy day, ice cream melts in the end. It only took longer. Everybody got off, with a spoon."
        : "The hot sun turned her into soup, and down she went. Everybody got off, with a spoon.",
      REAL,
    ],
  };
}

/** Another ship on her hot day. */
export function meltCrossoverEnd(
  track: SimTrack,
  name: string,
  ctx: MeltEndContext
): { title: string; line: string; real: string } {
  const real = "The Ice Cream Ship melted here on the hottest day ever.";
  if (meltIsSafe(track))
    return ctx.steerClear
      ? {
          title: `The ${name} stayed cool!`,
          line: "She sat under the biggest umbrella in the world, and nothing melted.",
          real,
        }
      : {
          title: `The ${name}, dipped in chocolate!`,
          line: "Water can't get through chocolate, so she floated all day long.",
          real,
        };
  const down =
    track.sankAtT !== null ||
    track.outcome === "sank" ||
    track.outcome === "aground" ||
    track.outcome === "capsized";
  return down
    ? {
        title: `The ${name} melted!`,
        line: "It was so hot that even she went soggy, and down she went. Everybody got off, with a spoon.",
        real,
      }
    : {
        title: `The ${name} stayed afloat!`,
        line: "She went soggy at the edges, but she's still floating.",
        real,
      };
}

export const ICECREAM_HISTORY =
  "What's real: nobody has ever built a ship out of waffle cone. But in the Second World War the US Navy had a floating ice cream factory. It had no engine, so other boats pulled it along, and it could make about 10 gallons of ice cream every seven minutes!";

/** The Ice Cream Ship in another ship's story. */
export const ICECREAM_NOTE =
  "The Ice Cream Ship is made up, but the US Navy really had a floating ice cream factory.";
