/**
 * What the games console (/games) knows about each game beyond the site's
 * own list. Names, taglines, versions and news come from GAMES and the
 * changelogs, so a release shows up by itself; a new game needs one entry
 * here (`__tests__/upToDate.test.ts` fails until it has one).
 */

/** The filters on "All games", in order. */
export const KINDS = {
  build: "Build",
  move: "Fly and drive",
  wreck: "Sink and smash",
  explore: "Explore",
  battle: "Battle",
} as const;

export type Kind = keyof typeof KINDS;

/** What drifts in front of a game's picture (components/…/Motes.tsx). */
export interface MoteSpec {
  shape: "dot" | "streak" | "ring";
  colors: readonly string[];
  /** How many on a big screen. */
  count: number;
  /** Radius, or half a streak's length, in px: smallest and largest. */
  size: readonly [number, number];
  /** Px a second. */
  drift: readonly [x: number, y: number];
  /** How far it sways from side to side, px. */
  sway: number;
}

export interface ConsoleGame {
  kinds: readonly Kind[];
  /** Words people may search for that the site's list doesn't say. */
  words: string;
  /** The game's light: sets --tint for everything on the screen. */
  tint: string;
  /** Its name in its own letters (sizes included). */
  title: string;
  /** Where the picture's subject is, for a tall screen that crops it. */
  focus: string;
  motes: MoteSpec;
}

const BIG = "text-[clamp(2.75rem,8.5vw,6.5rem)] leading-[.95]";

export const CONSOLE_GAMES: Readonly<Record<string, ConsoleGame>> = {
  tattletale: {
    kinds: ["explore"],
    words:
      "hide and seek prop hunt seeker gran grandma house living room boat ship armory armor knight castle museum dinosaur skeleton trex bones hiding detective lamp photo album friend together multiplayer two players",
    tint: "[--tint:#ffc35c]",
    title:
      "font-[family-name:var(--font-gc-tattle),Georgia,serif] text-[clamp(3rem,9.5vw,7.25rem)] leading-[.92] font-black tracking-[-.01em]",
    focus: "object-[50%_50%]",
    motes: {
      shape: "dot",
      colors: ["#ffffff", "#dfe8ff"],
      count: 64,
      size: [0.9, 2.6],
      drift: [-7, 24],
      sway: 18,
    },
  },
  floodgate: {
    kinds: ["build", "wreck"],
    words: "water dam river valley dig mill flood",
    tint: "[--tint:#e3b65c]",
    title:
      "font-[family-name:var(--font-gc-flood),Impact,sans-serif] text-[clamp(4rem,12vw,9rem)] leading-[.85] tracking-[.03em] uppercase",
    focus: "object-[45%_50%]",
    motes: {
      shape: "streak",
      colors: ["#bfe3f5", "#8fc7e6"],
      count: 70,
      size: [5, 14],
      drift: [-60, 420],
      sway: 0,
    },
  },
  "tides-out": {
    kinds: ["move", "explore"],
    words: "car racing buggy sea ocean beach moon titanic toilet",
    tint: "[--tint:#ff8a4a]",
    title: `font-[family-name:var(--font-gc-tide),serif] ${BIG}`,
    focus: "object-[52%_50%]",
    motes: {
      shape: "ring",
      colors: ["#ffffff", "#bff3ee"],
      count: 46,
      size: [2, 9],
      drift: [8, -55],
      sway: 14,
    },
  },
  "bug-safari": {
    kinds: ["explore"],
    words: "insect ladybug beetle butterfly nature science animals",
    tint: "[--tint:#a8dc6a]",
    title: `font-[family-name:var(--font-gc-bug),ui-rounded,sans-serif] text-[clamp(3.25rem,10vw,7.5rem)] leading-[.9]`,
    focus: "object-[100%_50%]",
    motes: {
      shape: "dot",
      colors: ["#fff7c2", "#ffffff", "#ffe27a"],
      count: 40,
      size: [1, 3.2],
      drift: [14, -9],
      sway: 26,
    },
  },
  wingworks: {
    kinds: ["build", "move"],
    words: "airplane aeroplane flying hangar island jet propeller",
    tint: "[--tint:#ffb27d]",
    title: `${BIG} font-semibold tracking-[-.05em]`,
    focus: "object-[64%_50%]",
    motes: {
      shape: "dot",
      colors: ["#fff1d6", "#ffd9a3"],
      count: 44,
      size: [0.8, 2.4],
      drift: [10, 5],
      sway: 16,
    },
  },
  hardpoint: {
    kinds: ["battle"],
    words: "robot robots cards deck strategy ranked walker",
    tint: "[--tint:#79dcf7]",
    title:
      "font-[family-name:var(--font-gc-hard),sans-serif] text-[clamp(2.25rem,7vw,5.75rem)] leading-none font-light tracking-[.16em] uppercase",
    focus: "object-[74%_50%]",
    motes: {
      shape: "dot",
      colors: ["#ffcf7a", "#79dcf7", "#ffb35c"],
      count: 50,
      size: [0.8, 2.2],
      drift: [26, -34],
      sway: 10,
    },
  },
  shipwreck: {
    kinds: ["wreck", "explore"],
    words: "ship boat sinking titanic ocean history kraken pirate dive",
    tint: "[--tint:#ffcf87]",
    title: `${BIG} font-semibold tracking-[.02em]`,
    focus: "object-[40%_50%]",
    motes: {
      shape: "dot",
      colors: ["#dbeafe", "#ffffff"],
      count: 60,
      size: [0.7, 2],
      drift: [-22, 30],
      sway: 9,
    },
  },
  "planet-smasher": {
    kinds: ["wreck"],
    words: "space earth asteroid nuke black hole destroy",
    tint: "[--tint:#ff8ac4]",
    title: `${BIG} -rotate-2 font-black tracking-[-.03em] uppercase origin-bottom-left`,
    focus: "object-[48%_50%]",
    motes: {
      shape: "streak",
      colors: ["#fde047", "#f9a8d4", "#ffffff"],
      count: 26,
      size: [4, 16],
      drift: [-170, 110],
      sway: 0,
    },
  },
  "plane-builder": {
    kinds: ["move"],
    words: "airplane aeroplane flying slingshot coins upgrade canyon",
    tint: "[--tint:#ffd166]",
    title: `${BIG} font-extrabold tracking-[-.03em]`,
    focus: "object-[64%_50%]",
    motes: {
      shape: "streak",
      colors: ["#ffffff", "#ffe3bf"],
      count: 30,
      size: [8, 26],
      drift: [-260, 16],
      sway: 0,
    },
  },
  "ship-builder": {
    kinds: ["build"],
    words: "boat ocean liner titanic blueprint lifeboats sail",
    tint: "[--tint:#a9d6ff]",
    title: `font-mono text-[clamp(2.25rem,7vw,5.5rem)] leading-none font-semibold tracking-[-.06em]`,
    focus: "object-[52%_50%]",
    motes: {
      shape: "ring",
      colors: ["#ffffff", "#a9d6ff"],
      count: 30,
      size: [1.5, 5],
      drift: [16, -22],
      sway: 12,
    },
  },
};
