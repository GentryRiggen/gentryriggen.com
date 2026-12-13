import { leanFromUpright } from "../lean";
import type { ShipId } from "../ships/types";
import type { SimTrack } from "../sim/track";
import { type RamFate, ramFate, ramSank } from "./fate";
import {
  RAM_ANGLE_DEG,
  RAM_SPEEDS,
  type RamChoice,
  type RamSea,
  type RamSpeed,
} from "./ramSpec";

/**
 * Ship crash challenges (1.56): small puzzles in ram mode. Each names the
 * ship to bump (`target`), the ship that bumps her (`rammer`, always
 * fixed), a goal, and up to three stars. Pure data and pure rules: the
 * screens read the words and `judge` decides the stars, so no ship id
 * appears in the rendering code.
 *
 * Rulings:
 * - The aim screen starts square on (`RAM_ANGLE_DEG`) at her middle room
 *   (`defaultRamCompartmentId`), on her right side, moving, at
 *   `startSpeed`, in `sea` (or the sunny one). That start loses every
 *   challenge (`__tests__/challengeSims.test.ts` proves it), so each is a
 *   puzzle and Go straight away is never the answer.
 * - A challenge may lock the sea (`sea`): the other sea's button is off.
 *   Speed, angle, room, side and stopped are always the player's.
 * - Stars build on each other: star 2 needs star 1's rule as well, star 3
 *   needs all three. Every star needs the goal. A star's rule may ask for
 *   a speed (at most or at least), a sea, which way she is struck from, a
 *   side, whether she is moving, how fast she sinks, or that she ends
 *   upside down.
 * - Every challenge is winnable with three stars and losable from its
 *   start (the sims-lane test runs both with the real physics); `judge`
 *   itself is pure and tested in the fast lane.
 */

/** What the player must make happen to the struck ship. */
export type ChallengeGoal =
  /** She goes down: sunk, on the floor, or rolled over (`ramSank`). */
  | "sink"
  /** She ends afloat and safe ("afloat", not still filling). */
  | "float"
  /** She rolls over (the "capsized" fate: past 90°). */
  | "roll"
  /** She breaks in two. */
  | "break"
  /** Time runs out with her afloat but still filling with water. */
  | "filling";

/** One star's extra rule (every part given must hold). */
export interface StarRule {
  /** What to do for this star, in a young player's words. */
  words: string;
  /** The rammer's speed at most this ("half": Half or Slow). */
  maxSpeed?: RamSpeed;
  /** The rammer's speed at least this ("half": Half or Full). */
  minSpeed?: RamSpeed;
  /** In this sea. */
  sea?: RamSea;
  /** She is struck coming from ahead (angle over 90°) or from behind
   *  (under 90°). */
  from?: "ahead" | "behind";
  /** She is moving (true) or stopped (false). */
  moving?: boolean;
  /** She goes under (the sim's sinking) within this many minutes. */
  withinMin?: number;
  /** She ends upside down (rolled `UPSIDE_DOWN_DEG` or more). */
  upsideDown?: true;
}

export type ChallengeId =
  | "fitz-float"
  | "lusitania-slow"
  | "stockholm-float"
  | "wonder-sink"
  | "carpathia-break"
  | "arizona-sink"
  | "empress-fast"
  | "icon-float"
  | "heritage-roll"
  | "concordia-filling"
  | "doria-filling"
  | "titanic-filling";

export interface Challenge {
  id: ChallengeId;
  /** The ship to bump. */
  target: ShipId;
  /** The ship that bumps her (locked). */
  rammer: ShipId;
  goal: ChallengeGoal;
  /** The card's big words. */
  title: string;
  /** One more line under the title: the real story, or a nudge. */
  lead: string;
  /** Said after a try that won no star. */
  hint: string;
  /** The speed the aim screen starts at. */
  startSpeed: RamSpeed;
  /** The sea, locked. Missing: the player's choice (starts sunny). */
  sea?: RamSea;
  /** Star 1, 2 and 3: each needs the goal and every rule before it. */
  stars: readonly [StarRule, StarRule, StarRule];
}

/** Lean from upright (degrees) that counts as upside down. */
export const UPSIDE_DOWN_DEG = 150;

/** The challenges, in the grid's order (roughly easier first). */
export const CHALLENGES: readonly Challenge[] = [
  {
    id: "fitz-float",
    target: "fitzgerald",
    rammer: "lusitania",
    goal: "float",
    title: "Keep the Edmund Fitzgerald floating",
    lead: "The Lusitania bumps into her. Can you find a place where the Fitz stays up?",
    hint: "Her long middle holds fill fast. Try somewhere else.",
    startSpeed: "full",
    stars: [
      { words: "Keep her floating" },
      { words: "At Half speed or faster", minSpeed: "half" },
      { words: "At Full speed", minSpeed: "full" },
    ],
  },
  {
    id: "lusitania-slow",
    target: "lusitania",
    rammer: "carpathia",
    goal: "sink",
    title: "Sink the Lusitania with the little Carpathia, gently",
    lead: "The Carpathia was a small, slow ship. Can she do it without going fast?",
    hint: "Slow down! Then try other places near her middle.",
    startSpeed: "full",
    stars: [
      { words: "Sink her at Half speed or slower", maxSpeed: "half" },
      { words: "At Slow speed", maxSpeed: "slow" },
      { words: "Come at her from ahead", from: "ahead" },
    ],
  },
  {
    id: "stockholm-float",
    target: "stockholm",
    rammer: "doria",
    goal: "float",
    title: "Keep the Stockholm floating",
    lead: "In 1956 the real Stockholm crashed into the Andrea Doria and got home. Now the Doria bumps her!",
    hint: "Her middle is her weak spot. Try her ends, or just brush her.",
    startSpeed: "full",
    stars: [
      { words: "Keep her floating" },
      { words: "At Half speed or faster", minSpeed: "half" },
      { words: "At Full speed", minSpeed: "full" },
    ],
  },
  {
    id: "wonder-sink",
    target: "wonder",
    rammer: "carpathia",
    goal: "sink",
    title: "Sink the giant Wonder of the Seas with the little Carpathia",
    lead: "The Carpathia is more than 100 years older and much smaller. Find the giant's weak spot!",
    hint: "Only one room is weak enough. Look near her middle, at Full speed.",
    startSpeed: "full",
    stars: [
      { words: "Sink her" },
      { words: "Come at her from ahead", from: "ahead" },
      { words: "While she is stopped", moving: false },
    ],
  },
  {
    id: "carpathia-break",
    target: "carpathia",
    rammer: "mary",
    goal: "break",
    title: "Break the Carpathia in two with the Queen Mary",
    lead: "In 1942 the real Queen Mary cut a ship in two. Can you do it too?",
    hint: "Slow is too gentle. Go faster, right into her middle.",
    startSpeed: "slow",
    stars: [
      { words: "Break her in two" },
      { words: "At Half speed or slower", maxSpeed: "half" },
      { words: "Come at her from ahead", from: "ahead" },
    ],
  },
  {
    id: "arizona-sink",
    target: "arizona",
    rammer: "heritage",
    goal: "sink",
    title: "Sink the battleship Arizona with a little riverboat",
    lead: "The Arizona is made of thick steel. Find where she keeps her gunpowder!",
    hint: "Her gunpowder rooms are near her ends. Go at Full speed.",
    startSpeed: "full",
    stars: [
      { words: "Sink her" },
      { words: "In the foggy night", sea: "empress" },
      { words: "In under 20 minutes", withinMin: 20 },
    ],
  },
  {
    id: "empress-fast",
    target: "empress",
    rammer: "storstad",
    goal: "sink",
    title: "Sink the Empress of Ireland fast",
    lead: "On the real foggy night the Storstad hit her and she sank in just 14 minutes.",
    hint: "Her middle floods too slowly. Try a room a little nearer her front.",
    startSpeed: "full",
    sea: "empress",
    stars: [
      { words: "Sink her in under 20 minutes", withinMin: 20 },
      { words: "In under 17 minutes", withinMin: 17 },
      { words: "Come at her from ahead", from: "ahead" },
    ],
  },
  {
    id: "icon-float",
    target: "icon",
    rammer: "titanic",
    goal: "float",
    title: "Bump the Icon of the Seas, but keep her floating",
    lead: "The Titanic meets the biggest ship in the world.",
    hint: "Her middle rooms are huge. Try nearer her ends.",
    startSpeed: "full",
    stars: [
      { words: "Keep her floating" },
      { words: "At Half speed or faster", minSpeed: "half" },
      { words: "At Full speed", minSpeed: "full" },
    ],
  },
  {
    id: "heritage-roll",
    target: "heritage",
    rammer: "triumph",
    goal: "roll",
    title: "Roll the riverboat American Heritage over",
    lead: "The big Carnival Triumph bumps into her. Can you tip her right over?",
    hint: "Try her middle, and come at her a little from behind.",
    startSpeed: "full",
    stars: [
      { words: "Roll her over" },
      { words: "While she is moving", moving: true },
      { words: "All the way upside down", upsideDown: true },
    ],
  },
  {
    id: "concordia-filling",
    target: "concordia",
    rammer: "wonder",
    goal: "filling",
    title: "Keep the Costa Concordia filling with water",
    lead: "Make her still be filling up when time runs out.",
    hint: "Try rooms nearer her back, and try going slower.",
    startSpeed: "full",
    stars: [
      { words: "Still filling at the end" },
      { words: "At Half speed or slower", maxSpeed: "half" },
      { words: "At Slow speed", maxSpeed: "slow" },
    ],
  },
  {
    id: "doria-filling",
    target: "doria",
    rammer: "stockholm",
    goal: "filling",
    title: "Keep the Andrea Doria filling with water",
    lead: "The real Andrea Doria floated for 11 hours before she sank. Make her still be filling when time runs out.",
    hint: "Try her engine room, and come at her from behind.",
    startSpeed: "full",
    stars: [
      { words: "Still filling at the end" },
      { words: "At Half speed or slower", maxSpeed: "half" },
      { words: "In the foggy night, like the real one", sea: "empress" },
    ],
  },
  {
    id: "titanic-filling",
    target: "titanic",
    rammer: "mary",
    goal: "filling",
    title: "Keep the Titanic filling with water",
    lead: "The Queen Mary bumps into her. Make her still be filling up when time runs out.",
    hint: "Try rooms near her back end.",
    startSpeed: "full",
    stars: [
      { words: "Still filling at the end" },
      { words: "At Half speed or slower", maxSpeed: "half" },
      { words: "In the foggy night", sea: "empress" },
    ],
  },
];

export const CHALLENGE_IDS: readonly ChallengeId[] = CHALLENGES.map(
  (c) => c.id
);

/** Whether a value names a challenge of this build. */
export function isChallengeId(v: unknown): v is ChallengeId {
  return (CHALLENGE_IDS as readonly unknown[]).includes(v);
}

/** A challenge by id (undefined for an unknown one). */
export function challengeOf(id: string): Challenge | undefined {
  return CHALLENGES.find((c) => c.id === id);
}

/** The challenge after `id` in the grid (the first after the last). */
export function nextChallengeId(id: ChallengeId): ChallengeId {
  const at = CHALLENGE_IDS.indexOf(id);
  return CHALLENGE_IDS[(at + 1) % CHALLENGE_IDS.length];
}

/** The player's aim for a try (the aim screen's choices). */
export interface ChallengeSetup {
  /** The struck ship's main room her bow hits (missing: her middle). */
  hitCompartmentId?: string;
  side: "port" | "starboard";
  stopped: boolean;
  /** Degrees between the two courses (90 square on). */
  angleDeg: number;
  speed: RamSpeed;
  sea: RamSea;
}

/** What happened to the struck ship, read from her track. */
export interface ChallengeResult {
  fate: RamFate;
  /** She broke in two. */
  broke: boolean;
  /** When she went under (s from the blow, as the end card says it), or
   *  null when she did not (the floor and rolling over included). */
  sankAtS: number | null;
  /** Her lean from upright at the end (degrees, 0..180). */
  leanDeg: number;
}

/** A challenge's result from the struck ship's finished track. */
export function challengeResultOf(track: SimTrack): ChallengeResult {
  const last = track.frames[track.frames.length - 1];
  // The end card's time (`ramEndWords`): her stern going under, else the
  // sim's sinking.
  const under = track.events.find((e) => e.kind === "stern-under");
  return {
    fate: ramFate(track),
    broke: track.brokeAtT !== null,
    sankAtS:
      track.outcome === "floated"
        ? null
        : (under?.realT ?? track.sankAtT ?? null),
    leanDeg: last ? leanFromUpright(last.listDeg) : 0,
  };
}

/** The setup the aim screen starts a challenge at (its middle room is the
 *  screen's default: `hitCompartmentId` left out). */
export function startSetupOf(challenge: Challenge): ChallengeSetup {
  return {
    side: "starboard",
    stopped: false,
    angleDeg: RAM_ANGLE_DEG,
    speed: challenge.startSpeed,
    sea: challenge.sea ?? "olympic",
  };
}

/** A setup with the challenge's locks applied (a locked sea wins). */
export function lockedSetup(
  challenge: Challenge,
  setup: ChallengeSetup
): ChallengeSetup {
  return challenge.sea && setup.sea !== challenge.sea
    ? { ...setup, sea: challenge.sea }
    : setup;
}

/** The ram run's choice for a setup (`ramRun`), the locks applied. */
export function challengeChoice(
  challenge: Challenge,
  setup: ChallengeSetup
): RamChoice {
  const s = lockedSetup(challenge, setup);
  return {
    ...(s.hitCompartmentId ? { hitCompartmentId: s.hitCompartmentId } : {}),
    side: s.side,
    stopped: s.stopped,
    angleDeg: s.angleDeg,
    speed: s.speed,
    sea: s.sea,
  };
}

const speedRank = (s: RamSpeed) => RAM_SPEEDS.indexOf(s);

/** Whether the goal is met. */
export function goalMet(goal: ChallengeGoal, r: ChallengeResult): boolean {
  switch (goal) {
    case "sink":
      return ramSank(r.fate);
    case "float":
      return r.fate === "afloat";
    case "roll":
      return r.fate === "capsized";
    case "break":
      return r.broke;
    case "filling":
      return r.fate === "filling";
  }
}

/** Whether one star's rule holds (the goal not included). */
export function starRuleMet(
  rule: StarRule,
  setup: ChallengeSetup,
  r: ChallengeResult
): boolean {
  if (
    rule.maxSpeed !== undefined &&
    speedRank(setup.speed) > speedRank(rule.maxSpeed)
  )
    return false;
  if (
    rule.minSpeed !== undefined &&
    speedRank(setup.speed) < speedRank(rule.minSpeed)
  )
    return false;
  if (rule.sea !== undefined && setup.sea !== rule.sea) return false;
  if (rule.from === "ahead" && !(setup.angleDeg > 90)) return false;
  if (rule.from === "behind" && !(setup.angleDeg < 90)) return false;
  if (rule.moving !== undefined && rule.moving === setup.stopped) return false;
  if (
    rule.withinMin !== undefined &&
    (r.sankAtS === null || r.sankAtS > rule.withinMin * 60)
  )
    return false;
  if (rule.upsideDown && r.leanDeg < UPSIDE_DOWN_DEG) return false;
  return true;
}

export type Stars = 0 | 1 | 2 | 3;

/**
 * The stars a try earns: 0 when the goal is not met, else how many star
 * rules hold in order (star 2 needs star 1's, star 3 needs all three).
 * The challenge's locks are applied to the setup first.
 */
export function judge(
  challenge: Challenge,
  setup: ChallengeSetup,
  result: ChallengeResult
): Stars {
  if (!goalMet(challenge.goal, result)) return 0;
  const s = lockedSetup(challenge, setup);
  let stars = 0;
  for (const rule of challenge.stars) {
    if (!starRuleMet(rule, s, result)) break;
    stars += 1;
  }
  return stars as Stars;
}
