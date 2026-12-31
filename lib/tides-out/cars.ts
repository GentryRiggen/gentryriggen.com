/**
 * Every car, and everything a car can wear. Nothing is bought, and all but a
 * few cars are free (the ones to find and to win: looks.ts). Append only: a
 * save holds these ids.
 */
export const CAR_IDS = [
  "buggy",
  "monster",
  "hotrod",
  "racer",
  "icecream",
  "fire",
  "police",
  "bus",
  "digger",
  "rover",
  "shark",
  "quack",
  "bathtub",
  "hotdog",
  "rocket",
  "pirate",
  "rex",
  "saucer",
  "sub",
  "toilet",
  "titanic",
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
  "train",
  "trolley",
  "banana",
  "burger",
  "skate",
  "dragon",
  "croc",
  "guitar",
  "boneshaker",
  "chariot",
  "jumpjet",
  "nugget",
  "kingcrab",
  "stomper",
  "bigcup",
  "toastbird",
  "dodgem",
  "billy",
  "glitch",
] as const;
export type CarId = (typeof CAR_IDS)[number];

export const FINISH_IDS = [
  "shiny",
  "matte",
  "chrome",
  "glitter",
  "glow",
  "rainbow",
  "metallic",
  "pearl",
  "candy",
  "satin",
  "carbon",
  "gold",
] as const;
export type FinishId = (typeof FINISH_IDS)[number];

export const PATTERN_IDS = [
  "plain",
  "stripes",
  "flames",
  "spots",
  "checks",
  "zebra",
  "stars",
  "bolts",
  "camo",
  "drips",
] as const;
export type PatternId = (typeof PATTERN_IDS)[number];

export const WHEEL_IDS = [
  "beach",
  "monster",
  "paddle",
  "spinner",
  "donut",
  "melon",
  "cookie",
  "moon",
  "flower",
  "square",
  "alloy",
  "mesh",
  "dish",
  "trail",
  "wire",
] as const;
export type WheelId = (typeof WHEEL_IDS)[number];

export const WHO_IDS = [
  "duck",
  "octopus",
  "crab",
  "diver",
  "shark",
  "robot",
  "spaceman",
  "dino",
] as const;
export type WhoId = (typeof WHO_IDS)[number];

export const BACK_IDS = [
  "none",
  "wing",
  "bigwing",
  "fin",
  "fairy",
  "jet",
  "propeller",
  "balloons",
  "tail",
  "ducktail",
  "gtwing",
  "dragwing",
] as const;
export type BackId = (typeof BACK_IDS)[number];

export const NOSE_IDS = [
  "none",
  "bullbar",
  "plough",
  "teeth",
  "horns",
  "drill",
  "moustache",
  "glove",
] as const;
export type NoseId = (typeof NOSE_IDS)[number];

export const TRAIL_IDS = [
  "fire",
  "bubbles",
  "stars",
  "rainbow",
  "hearts",
  "slime",
  "snow",
  "paper",
] as const;
export type TrailId = (typeof TRAIL_IDS)[number];

export const HORN_IDS = [
  "beep",
  "ahooga",
  "quack",
  "moo",
  "train",
  "tune",
  "siren",
  "laser",
  "roar",
  "fart",
] as const;
export type HornId = (typeof HORN_IDS)[number];

/** Things lying about to be knocked over, pushed and launched. */
export const TOY_IDS = [
  "pin",
  "crate",
  "barrel",
  "cone",
  "domino",
  "tyre",
  "gnome",
  "flamingo",
  "fridge",
  "jelly",
  "melon",
  "duck",
  "piano",
  "toilet",
  "dino",
  "cow",
  "pizza",
  "sofa",
  "ball",
] as const;
export type ToyId = (typeof TOY_IDS)[number];

/** Big things to play on that stay where they are. */
export const FUN_IDS = [
  "trampoline",
  "hoop",
  "cannon",
  "box",
  "lanes",
  "goal",
  "sign",
  "jobboard",
  "ufo",
  "arch",
] as const;
export type FunId = (typeof FUN_IDS)[number];

/** Paints. Any two on any car. */
export const COLOR_IDS = [
  "cherry",
  "tomato",
  "sunset",
  "mango",
  "lemon",
  "lime",
  "leaf",
  "forest",
  "mint",
  "lagoon",
  "sky",
  "ocean",
  "midnight",
  "grape",
  "lilac",
  "flamingo",
  "bubblegum",
  "chocolate",
  "sand",
  "vanilla",
  "snow",
  "silver",
  "gravel",
  "ink",
] as const;
export type ColorId = (typeof COLOR_IDS)[number];
