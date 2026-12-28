/**
 * Eleven ways to catch a bug that aren't a net or a jar. Every one is real:
 * people who study bugs do these (a dance-off is the spider's own idea).
 * Texts are read aloud: at most 120 characters, and true.
 */
import type { BugId, PlaceId } from "./bugs";

export const TRICK_IDS = [
  "shake",
  "stomp",
  "eyes",
  "dip",
  "lamp",
  "fwoop",
  "flash",
  "seek",
  "snack",
  "dance",
  "purple",
] as const;
export type TrickId = (typeof TRICK_IDS)[number];

export interface Trick {
  id: TrickId;
  name: string;
  /** Where it is done, which gives it its ground and its light. */
  scene: PlaceId;
  /** Said on arriving: what to do. */
  hello: string;
  /** Said once in a while: why it works, and that people really do it. */
  real: string;
  /** Everybody who may turn up, the ones only found here first. */
  bugs: readonly BugId[];
  /** How many different bugs must be met before it opens. */
  opensAt: number;
}

export const TRICKS: Readonly<Record<TrickId, Trick>> = {
  shake: {
    id: "shake",
    name: "Shake the Tree",
    scene: "meadow",
    hello:
      "Tap the branch to shake it. Then slide the umbrella to catch who falls out!",
    real: "Bug scientists really do this! They tap a branch and hold something underneath. It's called a beating tray.",
    bugs: [
      "inchworm",
      "shieldbug",
      "acornweevil",
      "thornbug",
      "ladybug",
      "stickinsect",
      "mantis",
    ],
    opensAt: 3,
  },
  stomp: {
    id: "stomp",
    name: "Worm Dance",
    scene: "backyard",
    hello:
      "Stomp, stomp, stomp! Tap the ground to shake it, and see who comes up.",
    real: "People really do this. It's called worm charming, and there's even a world championship!",
    bugs: ["earthworm", "molecricket", "millipede", "centipede"],
    opensAt: 5,
  },
  eyes: {
    id: "eyes",
    name: "Eyes in the Dark",
    scene: "night",
    hello:
      "Shh, it's dark! Slide your flashlight slowly. Is somebody looking back at you?",
    real: "Really try it! Hold a flashlight beside your eyes and look over the grass. Green sparkles may be spiders!",
    bugs: ["wolfspider", "elephanthawkmoth", "firefly"],
    opensAt: 6,
  },
  dip: {
    id: "dip",
    name: "Pond Dip",
    scene: "pond",
    hello: "Slide your net through the water, then see who's wriggling in it.",
    real: "Tip a pond net into a white tray and wait. Everything that wriggles is alive!",
    bugs: [
      "whirligig",
      "waterboatman",
      "dragonflynymph",
      "waterscorpion",
      "divingbeetle",
      "caddisfly",
    ],
    opensAt: 8,
  },
  lamp: {
    id: "lamp",
    name: "Moth Night",
    scene: "night",
    hello:
      "Tap the lamp to turn it on. Then wait, and see who comes to the sheet.",
    real: "Hang up a white sheet, shine a light on it, and moths will come. Anybody can do it at home!",
    bugs: [
      "rosymaplemoth",
      "elephanthawkmoth",
      "cockchafer",
      "lacewing",
      "atlasmoth",
      "lunamoth",
    ],
    opensAt: 11,
  },
  fwoop: {
    id: "fwoop",
    name: "Fwoop!",
    scene: "log",
    hello:
      "These bugs are too tiny to pick up. Hold the tube near one, and fwoop!",
    real: "This bug sucker is a real tool. It's called a pooter! A little net keeps bugs out of your mouth.",
    bugs: [
      "springtail",
      "tortoisebeetle",
      "velvetmite",
      "gardenant",
      "ladybug",
    ],
    opensAt: 14,
  },
  flash: {
    id: "flash",
    name: "Flashlight Talk",
    scene: "night",
    hello: "Watch the light blink. Then tap your flashlight the same way!",
    real: "Every kind of firefly has its own blinks. With a little flashlight, you really can get an answer!",
    bugs: ["glowworm", "headlightbeetle", "railroadworm", "firefly"],
    opensAt: 16,
  },
  seek: {
    id: "seek",
    name: "Which One's Alive?",
    scene: "jungle",
    hello:
      "One of these isn't what it looks like. Watch closely, and tap the bug!",
    real: "Hiding by matching is called camouflage. Hold still and watch: a bug has to move sometimes!",
    bugs: [
      "leafinsect",
      "deadleafbutterfly",
      "thornbug",
      "orchidmantis",
      "stickinsect",
    ],
    opensAt: 18,
  },
  snack: {
    id: "snack",
    name: "Sniff and Snack",
    scene: "backyard",
    hello: "Pick a snack to put on the plate. Who will smell it and come?",
    real: "Scientists put out smelly food to see who comes. Yes, sometimes it really is poop!",
    bugs: [
      "mosquito",
      "dungbeetle",
      "housefly",
      "gardenant",
      "deadleafbutterfly",
      "stagbeetle",
    ],
    opensAt: 20,
  },
  dance: {
    id: "dance",
    name: "Spider Dance",
    scene: "desert",
    hello:
      "This tiny spider wants a dance-off! Watch his moves, then copy them.",
    real: "Peacock spiders really dance. The boys wave their legs and lift a bright fan to say hello to the girls.",
    bugs: ["peacockspider", "jumpingspider"],
    opensAt: 22,
  },
  purple: {
    id: "purple",
    name: "Magic Purple Light",
    scene: "desert",
    hello:
      "It's dark in the desert. Slide the purple light around. What's glowing?",
    real: "Scorpions really glow under a purple light, called ultraviolet. Nobody knows for sure why!",
    bugs: ["scorpion"],
    opensAt: 24,
  },
};

/** The ones that are built, in the order they open. */
export const READY_TRICKS: readonly TrickId[] = [
  "shake",
  "stomp",
  "eyes",
  "dip",
  "lamp",
  "fwoop",
  "flash",
  "seek",
  "snack",
  "dance",
  "purple",
];
