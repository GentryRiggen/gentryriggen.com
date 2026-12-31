import {
  BACK_IDS,
  CAR_IDS,
  COLOR_IDS,
  FINISH_IDS,
  HORN_IDS,
  NOSE_IDS,
  PATTERN_IDS,
  TRAIL_IDS,
  WHEEL_IDS,
  WHO_IDS,
  type BackId,
  type CarId,
  type ColorId,
  type FinishId,
  type HornId,
  type NoseId,
  type PatternId,
  type TrailId,
  type WheelId,
  type WhoId,
} from "./cars";
import {
  cleanShop,
  shopCrazy,
  shopMix,
  shopStats,
  type MixLook,
  type Shop,
} from "./custom";
import type { Stats } from "./drive";
import { SECRET_IDS, type TopperId } from "./ids";

/**
 * How a car looks, and what each car is like to drive. Every car keeps its
 * own look, and all of it is free.
 */
export interface CarLook extends Shop {
  /** The paint, and the second one. */
  a: ColorId;
  b: ColorId;
  finish: FinishId;
  pattern: PatternId;
  wheels: WheelId;
  /** Small, right, big, enormous. */
  wheelSize: number;
  who: WhoId;
  roof: TopperId;
  back: BackId;
  nose: NoseId;
  trail: TrailId;
  horn: HornId;
  /** Tiny, right, big, giant. */
  size: number;
}
export const WHEEL_SIZES = [0.75, 1, 1.3, 1.7] as const;
export const CAR_SIZES = [0.6, 1, 1.45, 2.1] as const;
export const SIZE_NAMES = ["Tiny", "Normal", "Big", "Giant"] as const;
export const WHEEL_SIZE_NAMES = ["Small", "Normal", "Big", "Enormous"] as const;

export const COLORS: Readonly<Record<ColorId, { name: string; hex: number }>> =
  {
    cherry: { name: "Cherry", hex: 0xc5162e },
    tomato: { name: "Tomato", hex: 0xe8362a },
    sunset: { name: "Sunset", hex: 0xf2571a },
    mango: { name: "Mango", hex: 0xff9a1f },
    lemon: { name: "Lemon", hex: 0xffd23a },
    lime: { name: "Lime", hex: 0x9acb1f },
    leaf: { name: "Leaf", hex: 0x3aa03c },
    forest: { name: "Forest", hex: 0x1d5a3a },
    mint: { name: "Mint", hex: 0x8fe0bd },
    lagoon: { name: "Lagoon", hex: 0x0e9c97 },
    sky: { name: "Sky", hex: 0x55b7ea },
    ocean: { name: "Ocean", hex: 0x1a5fc0 },
    midnight: { name: "Midnight", hex: 0x16264d },
    grape: { name: "Grape", hex: 0x6b3fa0 },
    lilac: { name: "Lilac", hex: 0xb99be6 },
    flamingo: { name: "Flamingo", hex: 0xef4c8b },
    bubblegum: { name: "Bubblegum", hex: 0xffa6cf },
    chocolate: { name: "Chocolate", hex: 0x5b3421 },
    sand: { name: "Sand", hex: 0xd2ac74 },
    vanilla: { name: "Vanilla", hex: 0xf6e7c4 },
    snow: { name: "Snow", hex: 0xfafcff },
    silver: { name: "Silver", hex: 0xaeb8c0 },
    gravel: { name: "Gravel", hex: 0x59636b },
    ink: { name: "Ink", hex: 0x14171c },
  };

type Motor =
  | "petrol"
  | "big"
  | "race"
  | "electric"
  | "putter"
  | "space"
  | "v8"
  | "v12"
  | "turbo"
  | "diesel";
export interface CarKind {
  name: string;
  /** Said when it is picked. */
  line: string;
  motor: Motor;
  /** Times the buggy's own. */
  top?: number;
  grip?: number;
  spring?: number;
  weight?: number;
  /** Slides about like this much ice. */
  slip?: number;
  look: Partial<CarLook>;
}

export const CARS: Readonly<Record<CarId, CarKind>> = {
  buggy: {
    name: "Beach buggy",
    line: "The one and only. Good at everything!",
    motor: "petrol",
    look: { a: "sunset", b: "vanilla", roof: "surfboard" },
  },
  monster: {
    name: "Monster truck",
    line: "Big wheels, big springs, big everything.",
    motor: "big",
    top: 0.97,
    grip: 1.1,
    spring: 1.22,
    look: {
      a: "leaf",
      b: "ink",
      pattern: "flames",
      horn: "roar",
      wheels: "monster",
    },
  },
  hotrod: {
    name: "Hot rod",
    line: "All engine. The rest is just for show.",
    motor: "big",
    top: 1.1,
    grip: 0.9,
    look: {
      a: "ink",
      b: "tomato",
      pattern: "flames",
      wheels: "spinner",
      horn: "ahooga",
    },
  },
  racer: {
    name: "Racing car",
    line: "The fastest thing on the bottom of the sea.",
    motor: "race",
    top: 1.18,
    grip: 1.15,
    spring: 0.95,
    look: {
      a: "ocean",
      b: "lemon",
      pattern: "stripes",
      trail: "stars",
      horn: "laser",
    },
  },
  icecream: {
    name: "Ice cream van",
    line: "Everybody loves the one with the tune.",
    motor: "petrol",
    look: {
      a: "bubblegum",
      b: "snow",
      horn: "tune",
      trail: "hearts",
      roof: "none",
    },
  },
  fire: {
    name: "Fire engine",
    line: "Nee naw! Mind out of the way!",
    motor: "big",
    top: 1.04,
    look: {
      a: "tomato",
      b: "snow",
      horn: "siren",
      roof: "none",
      trail: "bubbles",
    },
  },
  police: {
    name: "Police car",
    line: "Somebody has been speeding. It's you.",
    motor: "petrol",
    top: 1.09,
    look: { a: "midnight", b: "snow", horn: "siren", roof: "none" },
  },
  bus: {
    name: "Double-decker",
    line: "Room for one more on top!",
    motor: "big",
    top: 0.95,
    spring: 1.08,
    look: { a: "cherry", b: "vanilla", horn: "beep", roof: "none" },
  },
  digger: {
    name: "Digger",
    line: "It can pick up anything. Mostly it knocks things over.",
    motor: "big",
    top: 0.94,
    grip: 1.2,
    look: { a: "mango", b: "ink", horn: "beep", roof: "none" },
  },
  rover: {
    name: "Moon rover",
    line: "Made for the Moon, so everything here is easy.",
    motor: "electric",
    grip: 1.25,
    weight: 0.72,
    look: {
      a: "snow",
      b: "mango",
      who: "spaceman",
      horn: "laser",
      roof: "none",
      trail: "stars",
    },
  },
  shark: {
    name: "Shark car",
    line: "Dun dun. Dun dun. Dun dun dun dun!",
    motor: "race",
    top: 1.1,
    look: {
      a: "gravel",
      b: "tomato",
      who: "shark",
      horn: "roar",
      roof: "none",
      trail: "bubbles",
    },
  },
  quack: {
    name: "Duckmobile",
    line: "Quack. Quack quack. Quack!",
    motor: "putter",
    weight: 0.85,
    look: {
      a: "lemon",
      b: "mango",
      horn: "quack",
      roof: "none",
      trail: "bubbles",
    },
  },
  bathtub: {
    name: "Bathtub",
    line: "The tide's out, but bath time isn't.",
    motor: "putter",
    slip: 1.25,
    look: {
      a: "mint",
      b: "snow",
      horn: "train",
      roof: "none",
      trail: "bubbles",
    },
  },
  hotdog: {
    name: "Hot dog",
    line: "With ketchup, mustard and four wheels.",
    motor: "petrol",
    top: 1.05,
    look: {
      a: "chocolate",
      b: "lemon",
      who: "crab",
      horn: "ahooga",
      roof: "none",
      trail: "fire",
    },
  },
  rocket: {
    name: "Rocket",
    line: "Three, two, one. Hold on to your hat!",
    motor: "space",
    top: 1.16,
    spring: 1.12,
    grip: 0.92,
    look: {
      a: "snow",
      b: "tomato",
      who: "spaceman",
      horn: "laser",
      roof: "none",
      trail: "fire",
      pattern: "checks",
    },
  },
  pirate: {
    name: "Pirate ship",
    line: "Arrr! She sails best with no sea at all.",
    motor: "putter",
    spring: 1.08,
    look: {
      a: "chocolate",
      b: "lemon",
      who: "octopus",
      horn: "train",
      roof: "none",
      trail: "bubbles",
    },
  },
  rex: {
    name: "T. rex",
    line: "Very big teeth. Very small steering wheel.",
    motor: "big",
    grip: 1.1,
    spring: 1.12,
    look: {
      a: "lime",
      b: "forest",
      who: "dino",
      horn: "roar",
      roof: "none",
      pattern: "zebra",
    },
  },
  saucer: {
    name: "Flying saucer",
    line: "No wheels. No idea. Take me to your leader!",
    motor: "space",
    weight: 0.66,
    slip: 1.2,
    look: {
      a: "silver",
      b: "lime",
      who: "robot",
      horn: "laser",
      roof: "none",
      trail: "rainbow",
      finish: "chrome",
    },
  },
  sub: {
    name: "Submarine",
    line: "Oh dear. It was built for when the sea was in.",
    motor: "putter",
    weight: 0.92,
    look: {
      a: "lemon",
      b: "tomato",
      who: "diver",
      horn: "train",
      roof: "none",
      trail: "bubbles",
    },
  },
  toilet: {
    name: "The Throne",
    line: "When you've got to go, you've got to go fast.",
    motor: "putter",
    top: 1.06,
    look: { a: "snow", b: "sky", horn: "fart", roof: "none", trail: "paper" },
  },
  titanic: {
    name: "Little Titanic",
    line: "The whole ship, small enough to park.",
    motor: "big",
    grip: 0.94,
    look: {
      a: "ink",
      b: "mango",
      horn: "train",
      roof: "none",
      trail: "bubbles",
    },
  },
  supercar: {
    name: "Zaffiro V12",
    line: "Low, loud and very, very fast. Don't scratch it!",
    motor: "v12",
    top: 1.16,
    grip: 1.18,
    spring: 0.94,
    look: { a: "lemon", b: "ink", wheels: "alloy", roof: "none" },
  },
  muscle: {
    name: "Brawler 440",
    line: "A great big engine with a car wrapped round it.",
    motor: "v8",
    top: 1.12,
    grip: 0.9,
    weight: 1.08,
    slip: 1.25,
    look: {
      a: "tomato",
      b: "ink",
      pattern: "stripes",
      wheels: "dish",
      roof: "none",
      horn: "ahooga",
    },
  },
  rally: {
    name: "Kivi Rally",
    line: "Mud, snow, gravel, jumps. It likes all of them.",
    motor: "turbo",
    top: 1.07,
    grip: 1.28,
    spring: 1.1,
    look: {
      a: "snow",
      b: "tomato",
      wheels: "mesh",
      roof: "none",
      who: "dino",
    },
  },
  pickup: {
    name: "Ridgeback",
    line: "Throw it all in the back. There's room.",
    motor: "diesel",
    top: 1.02,
    grip: 1.1,
    spring: 1.08,
    weight: 1.1,
    look: { a: "ocean", b: "silver", wheels: "trail", roof: "none" },
  },
  offroad: {
    name: "Basecamp 4x4",
    line: "Up the hill, through the mud, and home for tea.",
    motor: "diesel",
    top: 0.99,
    grip: 1.32,
    spring: 1.12,
    look: {
      a: "sand",
      b: "snow",
      wheels: "trail",
      roof: "none",
      who: "diver",
    },
  },
  roadster: {
    name: "Larkspur Roadster",
    line: "No roof, no rush. Well, a bit of a rush.",
    motor: "petrol",
    top: 1.06,
    grip: 1.08,
    weight: 0.92,
    look: { a: "forest", b: "vanilla", wheels: "wire", roof: "none" },
  },
  hypercar: {
    name: "Quasar X",
    line: "Is it a car, or a very low spaceship?",
    motor: "v12",
    top: 1.18,
    grip: 1.22,
    spring: 0.92,
    look: {
      a: "lagoon",
      b: "ink",
      wheels: "alloy",
      roof: "none",
      who: "spaceman",
    },
  },
  drift: {
    name: "Kaminari RS",
    line: "It goes round corners sideways. On purpose!",
    motor: "turbo",
    top: 1.09,
    grip: 0.86,
    slip: 1.5,
    look: { a: "mango", b: "ink", wheels: "dish", roof: "none", trail: "snow" },
  },
  interceptor: {
    name: "Interceptor",
    line: "Lights on, siren on. Nobody gets away!",
    motor: "v8",
    top: 1.12,
    grip: 1.12,
    look: {
      a: "ink",
      b: "snow",
      wheels: "alloy",
      roof: "none",
      horn: "siren",
    },
  },
  lowrider: {
    name: "Velvet Lowrider",
    line: "Long, low and in no hurry at all.",
    motor: "v8",
    top: 1.0,
    grip: 0.96,
    look: {
      a: "grape",
      b: "vanilla",
      finish: "glitter",
      wheels: "wire",
      roof: "none",
      horn: "tune",
      trail: "stars",
    },
  },
  bigrig: {
    name: "Highway King",
    line: "Honk honk! The king of the road is coming through.",
    motor: "diesel",
    top: 1.0,
    grip: 1.05,
    spring: 0.96,
    weight: 1.15,
    look: {
      a: "cherry",
      b: "silver",
      wheels: "dish",
      roof: "none",
      horn: "train",
    },
  },
  quad: {
    name: "Dune Hopper",
    line: "Hold on tight. It hops!",
    motor: "petrol",
    top: 1.03,
    grip: 1.12,
    spring: 1.25,
    weight: 0.82,
    look: { a: "lime", b: "ink", wheels: "trail", roof: "none" },
  },
  dragster: {
    name: "Longshot Dragster",
    line: "It only knows one direction. Very fast forwards!",
    motor: "v8",
    top: 1.22,
    grip: 0.88,
    spring: 0.94,
    look: {
      a: "cherry",
      b: "ink",
      wheels: "dish",
      roof: "none",
      trail: "fire",
    },
  },
  kart: {
    name: "Pocket Kart",
    line: "Tiny car. Enormous grin.",
    motor: "putter",
    top: 1.08,
    grip: 1.34,
    spring: 0.98,
    weight: 0.8,
    look: { a: "lemon", b: "ink", wheels: "alloy", roof: "none" },
  },
  lemans: {
    name: "Midnight Racer",
    line: "Built to race all day and all night without stopping for a nap.",
    motor: "v12",
    top: 1.2,
    grip: 1.24,
    spring: 0.92,
    look: {
      a: "midnight",
      b: "mango",
      wheels: "mesh",
      roof: "none",
      trail: "stars",
    },
  },
  camper: {
    name: "Sunny Camper",
    line: "It's got a bed, a kettle and a very wobbly roof.",
    motor: "petrol",
    top: 0.98,
    spring: 1.12,
    look: {
      a: "lagoon",
      b: "vanilla",
      wheels: "dish",
      roof: "surfboard",
      horn: "tune",
    },
  },
  taxi: {
    name: "City Cab",
    line: "Where to? The bottom of the sea? Hop in!",
    motor: "petrol",
    top: 1.07,
    grip: 1.1,
    look: {
      a: "lemon",
      b: "ink",
      wheels: "dish",
      roof: "none",
    },
  },
  limo: {
    name: "Extra Long Limo",
    line: "The front gets there first. The back comes along later.",
    motor: "v8",
    top: 1.05,
    grip: 0.94,
    weight: 1.12,
    look: {
      a: "ink",
      b: "silver",
      wheels: "alloy",
      roof: "none",
      trail: "stars",
    },
  },
  tractor: {
    name: "Muddy Tractor",
    line: "Slow and steady wins the... oh, forget it. Go, go, go!",
    motor: "diesel",
    top: 0.96,
    grip: 1.36,
    spring: 1.14,
    weight: 1.1,
    look: { a: "lagoon", b: "mango", wheels: "trail", roof: "none" },
  },
  mixer: {
    name: "Cement Mixer",
    line: "Round and round and round it goes. Don't get dizzy!",
    motor: "diesel",
    top: 0.98,
    grip: 1.12,
    weight: 1.14,
    look: {
      a: "sunset",
      b: "snow",
      wheels: "dish",
      roof: "none",
      horn: "beep",
    },
  },
  train: {
    name: "Steam Train",
    line: "All aboard! It lost its tracks, and it doesn't care.",
    motor: "putter",
    top: 1.08,
    grip: 1.08,
    weight: 1.1,
    look: {
      a: "forest",
      b: "cherry",
      wheels: "wire",
      roof: "none",
      horn: "train",
      trail: "bubbles",
    },
  },
  trolley: {
    name: "Shopping Trolley",
    line: "One wheel always goes the wrong way. Always.",
    motor: "putter",
    top: 1.04,
    grip: 0.88,
    slip: 1.45,
    weight: 0.82,
    look: { a: "tomato", b: "silver", roof: "none", trail: "paper" },
  },
  banana: {
    name: "Banana",
    line: "It's very fast, and it's full of vitamins.",
    motor: "race",
    top: 1.12,
    slip: 1.35,
    look: {
      a: "lemon",
      b: "chocolate",
      who: "crab",
      wheels: "melon",
      roof: "none",
    },
  },
  burger: {
    name: "Cheeseburger",
    line: "Extra cheese, extra pickles, extra wheels.",
    motor: "big",
    spring: 1.2,
    look: {
      a: "tomato",
      b: "leaf",
      wheels: "donut",
      roof: "none",
      horn: "fart",
    },
  },
  skate: {
    name: "Giant Roller Skate",
    line: "Somewhere, there's a giant hopping about on one foot.",
    motor: "electric",
    top: 1.12,
    slip: 1.3,
    look: {
      a: "flamingo",
      b: "sky",
      pattern: "stars",
      roof: "none",
      trail: "rainbow",
    },
  },
  dragon: {
    name: "Dragon",
    line: "Please don't sneeze. Please don't sneeze!",
    motor: "big",
    top: 1.12,
    spring: 1.24,
    weight: 0.86,
    look: {
      a: "grape",
      b: "mango",
      who: "dino",
      roof: "none",
      horn: "roar",
      trail: "fire",
    },
  },
  croc: {
    name: "Snappy the Crocodile",
    line: "Sit behind the teeth. Not in front of the teeth.",
    motor: "big",
    grip: 1.2,
    top: 1.05,
    look: {
      a: "leaf",
      b: "lemon",
      who: "duck",
      roof: "none",
      horn: "roar",
      trail: "slime",
    },
  },
  guitar: {
    name: "Rock Guitar",
    line: "It goes all the way up to eleven!",
    motor: "v8",
    top: 1.14,
    look: {
      a: "cherry",
      b: "vanilla",
      pattern: "bolts",
      finish: "glitter",
      roof: "none",
      horn: "tune",
      trail: "stars",
    },
  },
  boneshaker: {
    name: "Bonecrusher",
    line: "He's been asleep for sixty-six million years, and he woke up hungry!",
    motor: "big",
    top: 1.14,
    grip: 1.24,
    spring: 1.2,
    look: {
      a: "vanilla",
      b: "ink",
      who: "dino",
      roof: "none",
      horn: "roar",
      trail: "fire",
    },
  },
  chariot: {
    name: "The Sea King's Chariot",
    line: "Two seahorses, one driver, and no reverse gear at all.",
    motor: "electric",
    top: 1.2,
    grip: 1.2,
    look: {
      a: "lagoon",
      b: "lemon",
      finish: "pearl",
      roof: "none",
      horn: "tune",
      trail: "bubbles",
    },
  },
  jumpjet: {
    name: "Jump Jet",
    line: "This is your captain speaking. I have no idea how to land!",
    motor: "space",
    top: 1.26,
    spring: 1.24,
    weight: 0.55,
    look: {
      a: "gravel",
      b: "mango",
      who: "spaceman",
      roof: "none",
      horn: "laser",
      trail: "fire",
    },
  },
  nugget: {
    name: "The Golden Nugget",
    line: "Solid gold! Well, mostly gold. Some of it's cheese.",
    motor: "v8",
    top: 1.12,
    grip: 1.34,
    spring: 1.3,
    look: {
      a: "mango",
      b: "ink",
      finish: "gold",
      wheels: "monster",
      roof: "none",
      horn: "train",
      trail: "stars",
    },
  },
  kingcrab: {
    name: "King Crab",
    line: "Eight legs, two claws, one crown. Snip snip, coming through!",
    motor: "putter",
    top: 1.14,
    grip: 1.42,
    spring: 1.28,
    look: {
      a: "tomato",
      b: "lemon",
      who: "crab",
      roof: "none",
      horn: "beep",
      trail: "bubbles",
    },
  },
  stomper: {
    name: "The Moonstomper",
    line: "One small step for a duck. Four enormous steps for everybody else.",
    motor: "space",
    top: 1.1,
    grip: 1.5,
    spring: 1.42,
    weight: 0.5,
    look: {
      a: "snow",
      b: "mango",
      who: "spaceman",
      roof: "none",
      horn: "laser",
      trail: "stars",
    },
  },
  bigcup: {
    name: "The Winner's Cup",
    line: "And the winner is... whoever is holding on to the handles!",
    motor: "v12",
    top: 1.28,
    grip: 1.2,
    spring: 1.04,
    look: {
      a: "mango",
      b: "ink",
      finish: "gold",
      wheels: "spinner",
      roof: "none",
      horn: "ahooga",
      trail: "fire",
    },
  },
  toastbird: {
    name: "The Toastbird",
    line: "Golden brown at the speed of sound. Mind the crumbs!",
    motor: "race",
    top: 1.18,
    grip: 1.05,
    spring: 1.38,
    weight: 0.48,
    look: {
      a: "silver",
      b: "tomato",
      finish: "chrome",
      roof: "none",
      horn: "beep",
      trail: "fire",
    },
  },
  dodgem: {
    name: "Thunderbump",
    line: "Ten thousand volts and no brakes. Bump first, say sorry later!",
    motor: "electric",
    top: 1.24,
    grip: 0.92,
    slip: 1.45,
    weight: 1.12,
    look: {
      a: "grape",
      b: "lemon",
      finish: "glitter",
      who: "robot",
      roof: "none",
      horn: "ahooga",
      trail: "stars",
    },
  },
  billy: {
    name: "Billy GT",
    line: "He can climb anything, and he has eaten the map.",
    motor: "turbo",
    top: 1.12,
    grip: 1.6,
    spring: 1.36,
    look: {
      a: "snow",
      b: "tomato",
      roof: "none",
      horn: "moo",
      trail: "snow",
    },
  },
  glitch: {
    name: "The Glitch",
    line: "It's the fastest car in the ga- in the ga- in the game!",
    motor: "electric",
    top: 1.32,
    grip: 1.3,
    spring: 0.96,
    look: {
      a: "flamingo",
      b: "ink",
      who: "robot",
      wheels: "square",
      roof: "none",
      horn: "laser",
      trail: "rainbow",
    },
  },
};

/** Never free: each is found in five pieces, out in its own far place. */
export const EARNED_CARS = [
  "boneshaker",
  "chariot",
  "jumpjet",
  "nugget",
  "kingcrab",
] as const satisfies readonly CarId[];

/** Never free either: one for every flag in a land (lands/prizes.ts). */
export const PRIZE_CARS = [
  "stomper",
  "bigcup",
  "toastbird",
  "dodgem",
  "billy",
  "glitch",
] as const satisfies readonly CarId[];
const NOT_FREE: readonly CarId[] = [...EARNED_CARS, ...PRIZE_CARS];

/** The garage's two shelves. */
export const REAL_CARS: readonly CarId[] = [
  "supercar",
  "muscle",
  "rally",
  "pickup",
  "offroad",
  "roadster",
  "hypercar",
  "drift",
  "interceptor",
  "lowrider",
  "bigrig",
  "quad",
  "dragster",
  "kart",
  "lemans",
  "camper",
  "taxi",
  "limo",
  "tractor",
  "mixer",
];
export const SILLY_CARS: readonly CarId[] = CAR_IDS.filter(
  (id) => !REAL_CARS.includes(id) && !NOT_FREE.includes(id)
);

/** Anybody's from the start: what everybody else drives, too. */
export const FREE_CARS: readonly CarId[] = CAR_IDS.filter(
  (id) => !NOT_FREE.includes(id)
);

/** The last lot to arrive: they get a shelf to themselves, at the top. */
export const NEW_CARS: readonly CarId[] = CAR_IDS.slice(
  CAR_IDS.indexOf("dragster"),
  CAR_IDS.indexOf("guitar") + 1
);

const PLAIN: CarLook = {
  a: "sunset",
  b: "vanilla",
  finish: "shiny",
  pattern: "plain",
  wheels: "beach",
  wheelSize: 1,
  who: "duck",
  roof: "surfboard",
  back: "none",
  nose: "none",
  trail: "fire",
  horn: "beep",
  size: 1,
};
export const lookOf = (car: CarId): CarLook => ({
  ...PLAIN,
  ...CARS[car].look,
});

export const ROOFS: readonly TopperId[] = ["none", "surfboard", ...SECRET_IDS];

/** Every part of a look and what it may be. */
export const CHOICES = {
  a: COLOR_IDS,
  b: COLOR_IDS,
  finish: FINISH_IDS,
  pattern: PATTERN_IDS,
  wheels: WHEEL_IDS,
  who: WHO_IDS,
  roof: ROOFS,
  back: BACK_IDS,
  nose: NOSE_IDS,
  trail: TRAIL_IDS,
  horn: HORN_IDS,
} as const;

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);
const pick = <T extends string>(x: unknown, ids: readonly T[], or: T): T =>
  ids.find((id) => id === x) ?? or;
const step = (x: unknown, most: number, or: number) =>
  typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= most ? x : or;

/** A look from a save: whatever it can't be is the car's own. */
export function cleanLook(raw: unknown, car: CarId): CarLook {
  const own = lookOf(car);
  if (!isObject(raw)) return own;
  return {
    a: pick(raw.a, COLOR_IDS, own.a),
    b: pick(raw.b, COLOR_IDS, own.b),
    finish: pick(raw.finish, FINISH_IDS, own.finish),
    pattern: pick(raw.pattern, PATTERN_IDS, own.pattern),
    wheels: pick(raw.wheels, WHEEL_IDS, own.wheels),
    wheelSize: step(raw.wheelSize, 3, own.wheelSize),
    who: pick(raw.who, WHO_IDS, own.who),
    roof: pick(raw.roof, ROOFS, own.roof),
    back: pick(raw.back, BACK_IDS, own.back),
    nose: pick(raw.nose, NOSE_IDS, own.nose),
    trail: pick(raw.trail, TRAIL_IDS, own.trail),
    horn: pick(raw.horn, HORN_IDS, own.horn),
    size: step(raw.size, 3, own.size),
    ...cleanShop(raw, own),
  };
}

/** The dice in the garage, and everybody else on the road. */
export function anyLook(roll: () => number, isTame = false): CarLook {
  const one = <T>(list: readonly T[]) => list[Math.floor(roll() * list.length)];
  /** Often nothing: all of it at once is a mess. */
  const some = <T>(list: readonly T[], share: number) =>
    roll() < share ? one(list) : list[0];
  const a = one(COLOR_IDS);
  let b = one(COLOR_IDS);
  while (b === a) b = one(COLOR_IDS);
  return {
    a,
    b,
    finish: some(FINISH_IDS, 0.6),
    pattern: some(PATTERN_IDS, 0.75),
    wheels: one(WHEEL_IDS),
    wheelSize: one([0, 1, 1, 1, 2, 2, 3]),
    who: one(WHO_IDS),
    roof: some(ROOFS, 0.6),
    back: some(BACK_IDS, 0.6),
    nose: some(NOSE_IDS, 0.55),
    trail: one(TRAIL_IDS),
    horn: one(HORN_IDS),
    size: isTame ? 1 : one([0, 1, 1, 1, 1, 2, 2, 3]),
  };
}
/** "Mix!": her own driver, horn and size, and a build that hangs together. */
export function mixLook(roll: () => number, now: CarLook): CarLook {
  const mix: MixLook = shopMix(roll);
  return {
    ...now,
    ...mix,
    // Most patterns fight with a stripe.
    pattern:
      mix.stripe === "none" && roll() < 0.3
        ? (["flames", "camo", "bolts"] as const)[Math.floor(roll() * 3)]
        : "plain",
    roof: "none",
  };
}
/** "Crazy!": anything at all. */
export const crazyLook = (roll: () => number): CarLook => ({
  ...anyLook(roll),
  ...shopCrazy(roll),
});
/** Somebody else on the road: half of them know what they are doing. */
export function theirLook(roll: () => number, car: CarId): CarLook {
  const any = anyLook(roll, true);
  if (roll() < 0.5) return any;
  const { who, horn, trail } = any;
  return {
    ...mixLook(roll, { ...lookOf(car), who, horn, trail }),
    // Seen from far off, and one more thing to draw.
    neon: "none",
    lamps: "none",
    plate: "none",
  };
}
export const anyCar = (roll: () => number): CarId =>
  FREE_CARS[Math.floor(roll() * FREE_CARS.length)];

// ---- How it goes

export const TUNE_IDS = ["speed", "grip", "bounce"] as const;
export type TuneId = (typeof TUNE_IDS)[number];
export type Tune = Record<TuneId, number>;
export const TUNE_TOP = 4;
export const TUNES: Readonly<Record<TuneId, { name: string; what: string }>> = {
  speed: { name: "Speed", what: "How fast it goes" },
  grip: { name: "Grip", what: "How well it holds on" },
  bounce: { name: "Bounce", what: "How high it jumps" },
};
export const TUNE_START: Tune = { speed: 2, grip: 2, bounce: 2 };

/** What the engine, tyres, springs, turbo and magnet do, 0 to 4 each. */
export function statsAt(l: {
  engine: number;
  tyres: number;
  springs: number;
  turbo: number;
  magnet: number;
}): Stats {
  return {
    // A little slower to the wheel than the thumb is: less darting about.
    steer: 0.85,
    top: 53 + 4.2 * l.engine,
    turbo: 1.4 + 0.045 * l.turbo,
    tank: 1.9 + 0.65 * l.turbo,
    grip: 4.8 + 0.7 * l.tyres,
    slip: 1 - 0.17 * l.tyres,
    drag: 1 - 0.16 * l.tyres,
    spring: 1 + 0.075 * l.springs,
    reach: 6.5 + 3.4 * l.magnet,
    isSmasher: true,
  };
}

/** The car as it stands: its own nature, its size, and the three dials. */
export function statsFor(car: CarId, look: CarLook, tune: Tune): Stats {
  const k = CARS[car];
  const s = statsAt({
    engine: tune.speed,
    turbo: tune.speed,
    tyres: tune.grip,
    springs: tune.bounce,
    magnet: 2,
  });
  const size = CAR_SIZES[look.size];
  // Big wheels climb and hold a little better.
  const w = look.wheelSize - 1;
  const shop = shopStats(look);
  return {
    ...s,
    top: s.top * (k.top ?? 1) * shop.top,
    grip: s.grip * (k.grip ?? 1) * (1 + 0.05 * w) * shop.grip,
    drag: s.drag * (1 - 0.1 * w) * shop.drag,
    spring: s.spring * (k.spring ?? 1) * shop.spring,
    slip: s.slip * (k.slip ?? 1),
    size,
    weight: k.weight,
  };
}

// ---- What the garage calls things

export const FINISHES: Readonly<Record<FinishId, string>> = {
  shiny: "Shiny",
  matte: "Matte",
  chrome: "Chrome",
  glitter: "Glitter",
  glow: "Glow",
  rainbow: "Rainbow",
  metallic: "Metallic",
  pearl: "Pearl flip",
  candy: "Candy",
  satin: "Satin",
  carbon: "Carbon",
  gold: "Gold",
};
export const PATTERNS: Readonly<Record<PatternId, string>> = {
  plain: "Plain",
  stripes: "Stripes",
  flames: "Flames",
  spots: "Spots",
  checks: "Checks",
  zebra: "Zebra",
  stars: "Stars",
  bolts: "Lightning",
  camo: "Camouflage",
  drips: "Drips",
};
export const WHEELS: Readonly<Record<WheelId, string>> = {
  beach: "Beach",
  monster: "Monster",
  paddle: "Paddles",
  spinner: "Spinners",
  donut: "Donuts",
  melon: "Melons",
  cookie: "Cookies",
  moon: "Moons",
  flower: "Flowers",
  square: "Square?!",
  alloy: "Five spoke",
  mesh: "Mesh",
  dish: "Deep dish",
  trail: "Off-road",
  wire: "Wire",
};
export const WHOS: Readonly<Record<WhoId, string>> = {
  duck: "Captain Duck",
  octopus: "Inky",
  crab: "Snips",
  diver: "Deep Dave",
  shark: "Chomp",
  robot: "Bolts",
  spaceman: "Major Tim",
  dino: "Rexy",
};
export const BACKS: Readonly<Record<BackId, string>> = {
  none: "Nothing",
  wing: "Wing",
  bigwing: "Big wing",
  fin: "Shark fin",
  fairy: "Fairy wings",
  jet: "Jets",
  propeller: "Propeller",
  balloons: "Balloons",
  tail: "Dino tail",
  ducktail: "Ducktail",
  gtwing: "GT wing",
  dragwing: "Drag wing",
};
export const NOSES: Readonly<Record<NoseId, string>> = {
  none: "Nothing",
  bullbar: "Bull bar",
  plough: "Plough",
  teeth: "Teeth",
  horns: "Horns",
  drill: "Drill",
  moustache: "Moustache",
  glove: "Boxing glove",
};
export const TRAILS: Readonly<Record<TrailId, string>> = {
  fire: "Fire",
  bubbles: "Bubbles",
  stars: "Stars",
  rainbow: "Rainbow",
  hearts: "Hearts",
  slime: "Slime",
  snow: "Snow",
  paper: "Toilet paper",
};
export const HORNS: Readonly<Record<HornId, string>> = {
  beep: "Beep beep",
  ahooga: "Ahooga",
  quack: "Quack",
  moo: "Moo",
  train: "Train",
  tune: "Ice cream",
  siren: "Siren",
  laser: "Laser",
  roar: "Roar",
  fart: "Fart",
};
