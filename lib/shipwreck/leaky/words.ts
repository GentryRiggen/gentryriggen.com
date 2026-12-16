import { leanFromUpright } from "../lean";
import { WINTERHAVEN_TIMES } from "../ships/winterhaven";
import { dollarPeoplePlan } from "./people";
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
 * says so. She was sold for one dollar and began to sink at once [FT]
 * [TIME]; no source says why she leaked, so nothing here does either, and
 * the video is named only where the help and the parents' line name it.
 */
export const LEAKY_MOMENT_KINDS = [
  "leaky-floor-wet",
  "leaky-socks",
  "leaky-glug",
  "leaky-bucket",
  "leaky-cannonball",
  "leaky-gather",
  "leaky-splash",
  "leaky-last-jump",
  "leaky-all-safe",
  "leaky-bow-up",
  "leaky-standing",
  "leaky-on-bottom",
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
const FLOOR_WET_SHARE = 0.2;
const SOCKS_SHARE = 0.45;
const GLUG_SHARE = 0.8;
/** A guest's tilt, end to end (degrees), when everybody gets off her, and
 *  when one end stands up out of the water (the yacht's own people, and so
 *  their lines, go by their plan: `people.ts`). */
const GUEST_OFF_TRIM_DEG = 6;
const GUEST_STANDS_UP_DEG = 20;
/** Her own tilt worth a look once everybody is safe (degrees), and how long
 *  after that line it comes. */
const STANDS_UP_TRIM_DEG = 15;
const AFTER_SAFE_S = 7;
/** Her tilt that counts as standing on one end (degrees). */
const STANDING_DEG = 25;
/** A line gives way to one of her events this close to it (shown s). */
const CLEAR_S = 5;
/** A wait this long with nothing said gets a line of its own (shown s). */
const QUIET_S = 60;
/** Standing on her tail on the lake bottom: only said when it lasts. */
const STANDING_WORTH_S = 12;
/** From her last glug to the line about the bottom of the lake. */
const ON_BOTTOM_AFTER_S = 9;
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

/** A finished sinking's moments, found once (the captions ask per frame). */
const found = new WeakMap<SimTrack, { hers: boolean; list: LeakyMoment[] }>();

/**
 * The leaky story's moments (empty for any other), every one the run's own:
 * the water by how much is aboard, her people by their plan (`people.ts`:
 * who has jumped, and who is in the little boat), so nobody is called safe
 * before they are.
 */
export function leakyMoments(
  track: SimTrack | null,
  ship: LeakyShip & Pick<ShipSpec, "cause">
): LeakyMoment[] {
  if (!track || ship.cause !== "leaky" || track.frames.length === 0) return [];
  const hers = isHers(ship);
  const known = found.get(track);
  if (known && known.hers === hers) return known.list;
  const list = findMoments(track, ship, hers);
  // A track still being worked out is a new object each time: kept only
  // once it has sunk.
  if (track.outcome === "sank") found.set(track, { hers, list });
  return list;
}

function findMoments(
  track: SimTrack,
  ship: LeakyShip & Pick<ShipSpec, "cause">,
  hers: boolean
): LeakyMoment[] {
  const { frames, events, sankAtT } = track;
  const out: LeakyMoment[] = [];
  const add = (kind: LeakyMomentKind, f: SimFrame | undefined) => {
    if (f && f.t > 0) out.push({ kind, t: f.t, realT: f.realT });
  };
  const from = (t: number) => frames.find((f) => f.t >= t);
  // No leaks at all, or every one plugged: dry socks.
  if (ship.leaksPlugged || !track.holes?.length) {
    add("leaky-dry", from(DRY_T));
    if (ship.leaksPlugged) add("leaky-drives-off", from(DRIVES_OFF_T));
    return out;
  }
  const weighs = ship.displacementT ?? Infinity;
  const filled = (share: number) =>
    frames.find((f) => f.waterAboardT >= share * weighs);
  add("leaky-floor-wet", filled(FLOOR_WET_SHARE));
  add("leaky-socks", filled(SOCKS_SHARE));
  add("leaky-glug", filled(GLUG_SHARE));
  if (!hers) {
    // Nobody jumps from a boat that stays up (her R5).
    if (track.outcome !== "floated")
      add(
        "leaky-splash",
        frames.find(
          (f) =>
            Math.abs(f.trimDeg) >= GUEST_OFF_TRIM_DEG ||
            leanFromUpright(f.listDeg) >= GUEST_OFF_TRIM_DEG * 2
        )
      );
    add(
      "leaky-bow-up",
      frames.find((f) => Math.abs(f.trimDeg) >= GUEST_STANDS_UP_DEG)
    );
    return out
      .filter((m) => sankAtT === null || m.t < sankAtT)
      .sort((a, b) => a.t - b.t);
  }
  const plan = dollarPeoplePlan(track, { id: "winterhaven", cause: "leaky" });
  if (plan && sankAtT !== null) {
    const byJump = [...plan.jumps].sort((a, b) => a.jumpT - b.jumpT);
    const [opener, next] = byJump;
    const last = byJump[byJump.length - 1];
    add("leaky-cannonball", from(opener.splashT));
    // A long quiet wait while she fills (her slower leaks).
    const glug = filled(GLUG_SHARE)?.t ?? opener.jumpT;
    if (opener.jumpT - glug >= QUIET_S)
      add("leaky-bucket", from((glug + opener.jumpT) / 2));
    // Between the cannonball's line and the next jump, if there is time.
    if (next.jumpT - opener.splashT >= CLEAR_S * 3)
      add("leaky-gather", from((opener.splashT + CLEAR_S + next.jumpT) / 2));
    add("leaky-splash", from(next.jumpT));
    add("leaky-last-jump", from(last.jumpT));
    add("leaky-all-safe", from(plan.allSafeT));
    const lands = events.find(
      (e) => e.kind === "stern-lands" || e.kind === "bow-lands"
    );
    const clear = (t: number) =>
      !events.some((e) => Math.abs(e.t - t) < CLEAR_S);
    const up = frames.find(
      (f) =>
        f.t >= plan.allSafeT + AFTER_SAFE_S &&
        Math.abs(f.trimDeg) >= STANDS_UP_TRIM_DEG
    );
    if (up && up.t < sankAtT && clear(up.t)) add("leaky-bow-up", up);
    if (lands && sankAtT - lands.t >= STANDING_WORTH_S) {
      const mid = from((lands.t + sankAtT) / 2);
      if (mid && Math.abs(mid.trimDeg) >= STANDING_DEG && clear(mid.t))
        add("leaky-standing", mid);
    }
    add("leaky-on-bottom", from(sankAtT + ON_BOTTOM_AFTER_S));
  }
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

/** What a leaky caption may know of the run beyond its own event. */
export interface LeakyCaptionContext {
  sunk?: boolean;
  /** Degrees, + bow down. */
  trimDeg?: number;
  /** The run has no leaks at all. */
  dry?: boolean;
}

/** Less tilt than this (degrees) is neither end going down. */
const ENDS_DEG = 3;
/** Which end is going down, in words. */
function goingDown(trimDeg = -ENDS_DEG): string {
  if (trimDeg <= -ENDS_DEG) return "Her back is going down.";
  if (trimDeg >= ENDS_DEG) return "Her front is going down.";
  return "She is sitting very low.";
}

/** Her own people's lines: each said only once it is true. */
function peopleCaption(kind: string, trimDeg?: number): string | null {
  switch (kind) {
    case "leaky-cannonball":
      return "Somebody cannot wait. CANNONBALL! One in the water, four to go.";
    case "leaky-gather":
      return `Uh-oh. ${goingDown(trimDeg)} Everybody else, get ready to jump!`;
    case "leaky-splash":
      return "Everybody jump! SPLASH! SPLASH! SPLASH!";
    case "leaky-last-jump":
      return "And the last one. Wheee!";
    case "leaky-all-safe":
      return "All five are safe in the little boat. Very wet. Very safe.";
    default:
      return null;
  }
}

/** The leaky story's caption for an event or a moment, or null. */
export function leakyCaption(
  kind: SimEventKind | LeakyMomentKind | string,
  index: number | undefined,
  ship: Pick<ShipSpec, "id" | "name"> &
    Partial<Pick<ShipSpec, "leaksPlugged" | "shelter">>,
  depth: string,
  ctx: LeakyCaptionContext = {}
): string | null {
  const own = isHers(ship);
  const first = index === 0 || index === undefined;
  if (kind === "leaky-dry")
    return "The floor is dry. The socks are dry. Everybody is amazed.";
  if (ship.leaksPlugged)
    switch (kind) {
      case "collision":
        return own
          ? "Splash! Every leak is plugged. Will she float?"
          : "Every leak is plugged. Will she float?";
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
  if (own) {
    const people = peopleCaption(kind, ctx.trimDeg);
    if (people) return people;
  }
  switch (kind) {
    case "collision":
      if (ctx.dry)
        return own
          ? "Splash! She floats! And not one single drip."
          : "She floats, with not one single drip.";
      return own
        ? "Splash! She floats! Best dollar ever. Wait. What is that dripping sound?"
        : "Drip. Drip. Drip. She has sprung some very big leaks.";
    case "leaky-floor-wet":
      return "The floor is wet. That is not a good sign.";
    case "leaky-socks":
      return "Now the socks are wet. That is worse.";
    case "leaky-glug":
      return "Glug. Glug. Glug.";
    case "leaky-bucket":
      return "Has anybody got a bucket? Nobody has got a bucket.";
    case "leaky-splash":
      return "Everybody off! They are all safe in the little boats.";
    case "leaky-bow-up":
      return `Whoa! Her ${(ctx.trimDeg ?? -1) > 0 ? "back" : "front"} is sticking right up in the air.`;
    case "leaky-standing":
      return `She is standing on her ${(ctx.trimDeg ?? -1) > 0 ? "nose" : "tail"}. Boats do not usually do that.`;
    case "leaky-on-bottom":
      return `Bump. She is parked on the bottom of the lake, ${depth} down.`;
    case "breakup":
      return "Crack! She breaks in two!";
    case "capsized":
      return "Over she goes, upside down!";
    case "stern-under":
      return own
        ? "GLUG! And she is gone. Bye-bye, dollar."
        : "Glug! She is gone.";
    case "stern-lands":
    case "bow-lands":
      if (!first) return null;
      // Her own line about the bottom comes a little later, so this never
      // talks over her last glug.
      if (ctx.sunk)
        return own
          ? null
          : `Bump. She sits on the bottom of the lake, ${depth} down.`;
      return `Bump! Her ${kind === "stern-lands" ? "back" : "front"} is on the bottom of the lake already. ${own ? `It is only ${depth} deep.` : ""}`.trim();
    case "floating-steady":
      return ctx.dry
        ? "Still floating. Still dry."
        : "The water stops coming in. She is staying afloat!";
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
    case "leaky-socks":
      return { words: "Wet socks!", rank: 5 };
    case "leaky-glug":
      return { words: "Glug. Glug. Glug.", rank: 7 };
    case "leaky-bucket":
      return { words: "No bucket!", rank: 5 };
    case "leaky-cannonball":
      return { words: "Cannonball!", rank: 8 };
    case "leaky-gather":
      return { words: "Uh-oh", rank: 5 };
    case "leaky-last-jump":
      return { words: "Wheee!", rank: 5 };
    case "leaky-all-safe":
      return { words: "All five safe!", rank: 8 };
    case "leaky-standing":
      return { words: "Standing up!", rank: 5 };
    case "leaky-on-bottom":
      return null;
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
  "In real life she was sold for one dollar, put in the lake, and started to sink right away. Everybody jumped off, and everybody was fine.";

/** Where a run leaks, for a child: one place, or more than one. */
export type LeakWhere = "back" | "middle" | "front" | "all" | "two";

/** How she goes in words, for the end cards. */
export interface LeakyEndFacts {
  /** "4 minutes". */
  lasted: string;
  /** "10.7 m". */
  depth: string;
  /** How many rooms leaked at the start. */
  holes: number;
  /** Where she leaked (her own runs; missing: not known). */
  where?: LeakWhere;
}

const ROOM_WHERE: Readonly<Record<string, LeakWhere>> = {
  stern: "back",
  cabin: "middle",
  bow: "front",
};

/** Where her leaks are, from the run's holes (undefined: none, or not
 *  her rooms). */
export function leakWhere(
  openings: readonly { compartmentId: string }[]
): LeakWhere | undefined {
  const rooms = new Set<LeakWhere>();
  for (const o of openings) {
    const at = ROOM_WHERE[o.compartmentId];
    if (at) rooms.add(at);
  }
  if (rooms.size === 0) return undefined;
  if (rooms.size === 1) return [...rooms][0];
  return rooms.size === 2 ? "two" : "all";
}

/**
 * How she went down, wherever she leaked: what the runs do (her sims test
 * holds each). The front is the slowest, and it ends with a surprise: she
 * swings over and goes down back first after all.
 */
const HOW_SHE_WENT: Record<LeakWhere, string> = {
  back: "Back end first, with her nose in the air.",
  middle:
    "Leaks in the middle filled her up nice and flat, like a bath. Then she tipped back and slid under.",
  front:
    "Leaks at the front made her bow down very politely. Then she changed her mind and went down back first.",
  two: "Leaks in two places, so the water came in twice as many ways.",
  all: "Leaks everywhere! More holes than boat.",
};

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
      `${facts.where ? `${HOW_SHE_WENT[facts.where]} ` : ""}She lasted ${facts.lasted}. Now she sits on the bottom of the lake, ${facts.depth} down.`,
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
  const real = "The real $1 Yacht started to sink right away.";
  if (track.outcome === "floated")
    return {
      title: `The ${name} stayed afloat!`,
      lines: [
        ship.leaksPlugged
          ? "With every leak plugged, not one drop got in, and she went off across the lake."
          : facts.holes === 0
            ? "No leaks, no glug. She sat in the middle of the lake, nice and dry."
            : "Only some of her rooms leaked. The dry ones held her up, in the middle of the lake.",
        `${real} ${different}`,
      ],
    };
  return {
    title: `Glug! The ${name} sank`,
    lines: [
      `Even a great big ship sinks if she leaks enough! She lasted ${facts.lasted}, and now she sits on the bottom of the lake, ${facts.depth} down.`,
      different,
    ],
  };
}

/** Her "What really happened" note [FT] [SCB] [MAP]. */
export const LEAKY_HISTORY =
  "What really happened: in 2023 she was bought for one dollar, put in a lake in an old quarry in North Carolina, and started to sink right away. The people aboard jumped off and were fine. Her name was Winter Haven, and divers visit her today.";

// ---------------------------------------------------------------------------
// Ram mode (her R9): the jokes are about the boats, and nobody is hurt.

/** A bow meets the little yacht (`rooms`: how many it opened to the water;
 *  null: it only pushed her). */
export function yachtBonked(rammer: string, rooms: number | null): string {
  if (rooms === null)
    return `Bonk! ${rammer} gives the $1 Yacht a little push. She bobs away, looking cross.`;
  if (rooms === 0)
    return `Bonk! ${rammer} cracks her side, but only over the water. She bobs away, looking cross.`;
  return `BONK! ${rammer} did not even notice. The $1 Yacht has a big new window, and the sea is coming in through it.`;
}

/** The little yacht meets a ship. */
export function yachtBonks(target: string): string {
  return `Bonk! The $1 Yacht bounces off. ${target} did not feel a thing.`;
}

/** Ram mode's end card when the yacht was in it: the struck ship's line and
 *  the rammer's. `lasted` is null when the yacht stayed up. */
export function yachtRammedEnd(
  rammer: string,
  lasted: string | null,
  depth: string,
  isCracked: boolean
): { title: string; lines: string[] } {
  if (lasted === null)
    return {
      title: "Bonk! Both stayed afloat!",
      lines: [
        isCracked
          ? "The $1 Yacht has a crack in her side, but it is over the water, so she floated on."
          : "The $1 Yacht is so light that she was only pushed along, and she floated on.",
        `${rammer} does not have one scratch.`,
      ],
    };
  return {
    title: "BONK! The $1 Yacht sank",
    lines: [
      `${rammer}'s bow went right into her, and ${lasted} later she was gone, ${depth} down. Total damage: $1.00.`,
      `${rammer} does not have one scratch.`,
    ],
  };
}

export function yachtRamsEnd(target: string): {
  title: string;
  lines: string[];
} {
  return {
    title: "Bonk! Both stayed afloat!",
    lines: [
      `The $1 Yacht bounced off like a bath toy. ${target} did not feel a thing.`,
      "The $1 Yacht has a bump on her nose, and she floated on.",
    ],
  };
}
