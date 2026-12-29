import { leanFromUpright } from "./lean";
import { ARABIA_BOAT_TIMES } from "./ships/arabia";
import { SNAG_TIMES } from "./ships/snag";
import type { ShipSpec } from "./ships/types";
import type { SimEventKind } from "./sim/events";
import type { SimFrame, SimTrack } from "./sim/track";

/**
 * The snag's evening in words (the steamboat Arabia's, or a ship in it).
 * Pure: nothing from `story.ts`, which calls it for the `"snag"` cause.
 *
 * Everybody got ashore, and it says so. The mule that was tied up below is
 * in the grown-ups' line only (`parentLine.ts`), in one plain sentence.
 */
export const SNAG_MOMENT_KINDS = [
  // Holed.
  "snag-through",
  "snag-fills",
  "snag-leans",
  "snag-ashore",
  "snag-settles",
  // Her walls hold.
  "snag-walls",
  // Whole: past it, or a gentle bump and off again.
  "snag-past",
  "snag-bump",
  "snag-backs",
] as const;
export type SnagMomentKind = (typeof SNAG_MOMENT_KINDS)[number];

export function isSnagMoment(kind: string): kind is SnagMomentKind {
  return (SNAG_MOMENT_KINDS as readonly string[]).includes(kind);
}

type SnagShip = Pick<ShipSpec, "id" | "name">;

const KNOWN_T = 10;
const WET_T = 0.4;
const LEANS_DEG = 8;

/** Did the tree open her, and did she stay up all the same? */
export function snagFacts(track: Pick<SimTrack, "events" | "frames">): {
  holed: boolean;
  safe: boolean;
} {
  const known = track.frames.find((f) => f.t >= KNOWN_T);
  return {
    holed: (known?.waterAboardT ?? 0) > WET_T,
    safe: track.events.some((e) => e.kind === "sheltered"),
  };
}

export interface SnagMoment {
  t: number;
  realT: number;
  kind: SnagMomentKind;
}

/** The evening's moments, from the run (empty for any other story). */
export function snagMoments(
  track: SimTrack | null,
  ship: Pick<ShipSpec, "id" | "cause">
): SnagMoment[] {
  if (!track || ship.cause !== "snag") return [];
  const frames = track.frames;
  if ((frames[frames.length - 1]?.t ?? 0) < KNOWN_T) return [];
  const { holed, safe } = snagFacts(track);
  const out: SnagMoment[] = [];
  const at = (kind: SnagMomentKind, f: SimFrame | undefined) => {
    if (f) out.push({ kind, t: f.t, realT: f.realT });
  };
  const from = (t: number) => frames.find((f) => f.t >= t);
  if (!holed) {
    // She stops for a moment on a tree she only bumped.
    const f = from(12);
    const bumped = f ? Math.abs(f.bodies[0].x) < 6 : false;
    at(bumped ? "snag-bump" : "snag-past", f);
    if (bumped) at("snag-backs", from(SNAG_TIMES.backs + 6));
    return out;
  }
  at("snag-through", from(SNAG_TIMES.through + 1));
  at("snag-fills", from(20));
  if (safe) {
    at("snag-walls", from(60));
    return out;
  }
  at(
    "snag-leans",
    frames.find((f) => f.t > 30 && leanFromUpright(f.listDeg) >= LEANS_DEG)
  );
  at("snag-ashore", from(ARABIA_BOAT_TIMES[1] + 24));
  const down = track.events.find((e) => e.kind === "stern-lands");
  if (down) at("snag-settles", from(down.t + 6));
  return out.sort((a, b) => a.t - b.t);
}

/** The run-in: up the river in the evening sun, then the ripple ahead. */
export function snagRunIn(ship: SnagShip, t: number, preRollS = 36): string {
  if (t >= -preRollS * 0.36)
    return "Look out! There's a whole tree hiding just under the water. River pilots call that a snag.";
  return ship.id === "arabia"
    ? "It's September 1856. The steamboat Arabia is paddling up the Missouri River, full of things for new shops far away."
    : `It's September 1856, on the Missouri River. The ${ship.name} is steaming along in the steamboat Arabia's place.`;
}

/** The caption for an event or a moment (null: none). */
export function snagCaption(
  e: { kind: SimEventKind | SnagMomentKind | string; index?: number },
  ship: SnagShip,
  ctx: { dry?: boolean; listDeg?: number; first?: boolean }
): string | null {
  const own = ship.id === "arabia";
  const side = (ctx.listDeg ?? 0) < 0 ? "left" : "right";
  const lean = Math.round(leanFromUpright(ctx.listDeg ?? 0));
  switch (e.kind) {
    case "collision":
      return ctx.dry
        ? "Here comes the hidden tree…"
        : own
          ? "CRASH! She runs right onto the tree!"
          : `CRASH! The ${ship.name} runs right onto the tree!`;
    case "snag-through":
      return own
        ? "The trunk has smashed through her bottom and right up through her deck!"
        : "The giant trunk has smashed a hole in her side!";
    case "snag-fills":
      return own
        ? "The river is pouring into her hold, over all the barrels and boxes."
        : "The river is pouring in.";
    case "snag-leans":
      return `She's leaning over! She has tipped ${lean}° to her ${side}.`;
    case "boat-lowered":
      return e.index === 0 || ctx.first
        ? "The boats are taking people to the shore. It's very close."
        : null;
    case "last-boat":
      return null;
    case "snag-ashore":
      return "Everybody gets safely to the shore. Wagons take them to the town of Parkville.";
    case "snag-settles":
      return own
        ? "Bump. She's sitting on the bottom of the river, and her top decks are still up in the air!"
        : "Bump. She's sitting on the bottom of the river.";
    case "snag-walls":
      return own
        ? "The water has filled her front room, and there it stops. The wall is holding!"
        : "The water can't get past her walls. She's still floating!";
    case "snag-past":
      return "Phew! She slides safely past the tree.";
    case "snag-bump":
      return "Bump! Just a gentle one. Her planks hold.";
    case "snag-backs":
      return own
        ? "Her paddle wheels turn backwards and pull her off the tree."
        : "She backs away from the tree.";
    case "sheltered":
      return "She's floating safely.";
    case "lights-out":
      return own ? null : "The power fails. The lights go out.";
    case "stern-under":
      return "The river closes over her. She has sunk.";
    case "capsized":
      return "She rolls right over!";
    default:
      return null;
  }
}

export interface SnagEndContext {
  slowIn?: boolean;
  steerClear?: boolean;
  doorsClosed?: boolean;
}

const ARABIA_REAL =
  "In real life the tree went right through her, and she was on the bottom in minutes. Everybody got ashore.";

/** What happened next, for the real evening's end. */
export const ARABIA_NEXT =
  "Then the river did something amazing. It moved! It buried her in mud, and wandered away. For 131 years nobody could find her. Can you?";

/** Her own end card's title and lines. */
export function snagEnd(
  track: SimTrack,
  ctx: SnagEndContext
): { title: string; lines: string[] } {
  const { holed, safe } = snagFacts(track);
  if (!holed)
    return ctx.steerClear
      ? {
          title: "She missed the tree!",
          lines: [
            "The pilot saw a ripple on the water and steered round it. The Arabia tied up safely, with all her barrels and boxes.",
            ARABIA_REAL,
          ],
        }
      : {
          title: "Just a bump!",
          lines: [
            "Going slowly, she only bumped the tree. Her planks held, and her paddle wheels pulled her back off.",
            ARABIA_REAL,
          ],
        };
  if (safe)
    return {
      title: "The wall held!",
      lines: [
        "The tree made a hole in her, but the water only filled her front room. A strong wall kept the rest of her dry. Some river boats really had a wall there, for just this.",
        ARABIA_REAL,
      ],
    };
  return {
    title: "The Arabia sank in the river",
    lines: [
      "A hidden tree went right through her, and she sat down on the bottom of the river with her top decks still in the air. Everybody got ashore.",
      ARABIA_NEXT,
    ],
  };
}

/** Another ship in her evening. */
export function snagCrossoverEnd(
  track: SimTrack,
  name: string,
  ctx: SnagEndContext
): { title: string; line: string; real: string } {
  const { holed } = snagFacts(track);
  const real =
    "The real steamboat Arabia sank here in minutes, and everybody got ashore.";
  if (!holed)
    return ctx.steerClear
      ? {
          title: `The ${name} missed the tree!`,
          line: "She steered round the hidden tree and went on up the river.",
          real,
        }
      : {
          title: `Just a bump for the ${name}!`,
          line: "She only bumped the tree, and backed away without a scratch.",
          real,
        };
  const down =
    track.sankAtT !== null ||
    track.outcome === "aground" ||
    track.outcome === "sank" ||
    track.outcome === "capsized";
  return down
    ? {
        title: `The ${name} sank in the river`,
        line: "The hidden tree, grown as big as she is, made a hole in her, and she went down to the bottom of the river. Everybody got ashore.",
        real,
      }
    : {
        title: `The ${name} stayed afloat!`,
        line: "The hidden tree, grown as big as she is, made a hole in her front. But she has walls inside that keep water in one place, so she floated on.",
        real,
      };
}

export const ARABIA_HISTORY =
  "What really happened: the river moved half a mile away, and she lay asleep under a farmer's corn, as deep as a five-storey house is tall. In 1987 a family of treasure hunters found her with a metal detector, and that winter they dug her up. Her jars, boots and buttons were almost as good as new!";

/** The Arabia in another ship's story: who she really was. */
export const ARABIA_NOTE =
  "The real Arabia hit a sunken tree in the Missouri River in 1856, and was found under a cornfield in 1987.";
