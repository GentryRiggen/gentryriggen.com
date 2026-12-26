/** Little rescues: a bug in trouble, and what a kind explorer does. */
import type { BugId, PlaceId } from "./bugs";

export const HELP_IDS = ["flip", "sip", "raft"] as const;
export type HelpId = (typeof HELP_IDS)[number];

export interface Help {
  /** What is done about it: turned over, given a drink, sent a boat. */
  id: HelpId;
  places: readonly PlaceId[];
  bug: BugId;
  /** Said when it is spotted. */
  ask: string;
  /** Said when it is done. */
  thanks: string;
}

const onItsBack = (
  bug: BugId,
  name: string,
  places: readonly PlaceId[],
  thanks: string
): Help => ({
  id: "flip",
  places,
  bug,
  ask: `Oh no! This ${name} is stuck on its back. Hold your finger on it to help.`,
  thanks,
});

const thirsty = (
  bug: BugId,
  places: readonly PlaceId[],
  ask: string,
  thanks: string
): Help => ({ id: "sip", places, bug, ask, thanks });

/** Everybody who gets into trouble on dry land. */
export const LAND_RESCUES: readonly Help[] = [
  onItsBack(
    "stagbeetle",
    "beetle",
    ["log", "jungle", "night"],
    "You did it! If you see a beetle on its back, let it hold a leaf or a stick, and it can turn over."
  ),
  onItsBack(
    "ladybug",
    "ladybug",
    ["meadow", "backyard", "log"],
    "Up you get! A ladybug on its back waves its legs and looks for something to hold."
  ),
  onItsBack(
    "shieldbug",
    "shield bug",
    ["meadow"],
    "All better! Shield bugs have six legs to walk on, but they need something to grab first."
  ),
  onItsBack(
    "acornweevil",
    "weevil",
    ["meadow"],
    "Hooray! With a nose that long, it's easy to tip over."
  ),
  onItsBack(
    "cockchafer",
    "May bug",
    ["meadow", "backyard", "log", "night"],
    "Off it goes! May bugs are clumsy fliers. They bump into things and land upside down."
  ),
  onItsBack(
    "hercules",
    "giant beetle",
    ["jungle"],
    "You did it! He's big and strong, but anybody can need a hand sometimes."
  ),
  onItsBack(
    "tigerbeetle",
    "tiger beetle",
    ["beach"],
    "Zoom! There it goes. It runs so fast that it has to stop to see where it is."
  ),
  onItsBack(
    "fogbeetle",
    "beetle",
    ["desert"],
    "You did it! It stands on its head to drink the fog, so it knows all about upside down."
  ),
  onItsBack(
    "dungbeetle",
    "dung beetle",
    ["desert"],
    "Hooray! Now it can get back to rolling. It can walk backwards, pushing with its back legs."
  ),
  thirsty(
    "bumblebee",
    ["meadow", "backyard"],
    "This bee is too tired to fly. Hold your finger on it to give it a drink.",
    "Yum! A tired bee needs a rest and some flowers. You can gently move it onto a flower with a leaf."
  ),
  thirsty(
    "monarch",
    ["meadow", "backyard"],
    "This butterfly is tired and thirsty. Hold your finger on it to give it a drink.",
    "Slurp! Butterflies drink through a long, curly straw. Flowers are the best place for one to rest."
  ),
  thirsty(
    "earthworm",
    ["backyard", "log"],
    "This worm is drying out! Hold your finger on it to give it some water.",
    "Ahh! Worms breathe through their skin, so it has to stay wet. Put a lost worm back on damp dirt."
  ),
  thirsty(
    "snail",
    ["meadow", "backyard", "log"],
    "This snail is much too dry. Hold your finger on it to give it some water.",
    "Look, it's off! When it's too dry, a snail shuts itself in its shell and waits for rain."
  ),
  thirsty(
    "slug",
    ["backyard", "log"],
    "This slug is drying out! Hold your finger on it to give it some water.",
    "Lovely and slimy again! A slug has no shell to hide in, so it needs damp, shady places."
  ),
];

const inTheWater = (bug: BugId, ask: string, thanks: string): Help => ({
  id: "raft",
  places: ["pond"],
  bug,
  ask: `Splash! ${ask} Hold your finger on it to send a leaf boat.`,
  thanks,
});

/** Everybody who falls in the water, each with something true to say. */
export const WATER_RESCUES: readonly Help[] = [
  inTheWater(
    "ladybug",
    "A ladybug fell in the water.",
    "Safe and dry! A leaf or a stick in a bucket of water helps bugs climb out."
  ),
  inTheWater(
    "bumblebee",
    "A bumblebee fell in the water.",
    "You saved the bumblebee! Its fuzzy coat is soaked. It has to dry off before it can fly."
  ),
  inTheWater(
    "grasshopper",
    "A grasshopper jumped too far.",
    "You saved the grasshopper! It can swim a little by kicking its legs, but a boat is better."
  ),
  inTheWater(
    "monarch",
    "A butterfly fell in the water.",
    "You saved the butterfly! Its wings have tiny scales, so the water rolls right off."
  ),
  inTheWater(
    "cicada",
    "A cicada fell in the water.",
    "You saved the cicada! It flies back up to the trees, where it likes it best."
  ),
  inTheWater(
    "cricket",
    "A cricket fell in the water.",
    "You saved the cricket! Boy crickets sing by rubbing their wings together. Wet wings are no good for that."
  ),
  inTheWater(
    "jumpingspider",
    "A little spider jumped too far.",
    "You saved the jumping spider! Eight eyes, and it still missed the leaf."
  ),
  inTheWater(
    "gardenant",
    "An ant fell in the water.",
    "You saved the ant! It's so light that it can float, but the shore is a very long way for an ant."
  ),
  inTheWater(
    "cockchafer",
    "A May bug bumped into the pond.",
    "You saved the May bug! It keeps its soft wings folded up under two hard covers."
  ),
  inTheWater(
    "lacewing",
    "A lacewing fell in the water.",
    "You saved the lacewing! Wings as thin as that stick to the water, so it couldn't get out."
  ),
];

/** Where a call for help can come from. The pond is always the first. */
export const RESCUE_PLACES = ["pond", "meadow", "backyard", "log"] as const;
export type RescuePlace = (typeof RESCUE_PLACES)[number];

/** How many are in trouble at once. */
export const RESCUE_COUNT = 5;

/** Said on arriving, and when everybody is safe. */
export const RESCUE_WORDS: Readonly<
  Record<RescuePlace, { hello: string; done: string }>
> = {
  pond: {
    hello:
      "Oh no! Five bugs fell in the water. Hold your finger on one to send it a leaf boat.",
    done: "Hooray, you saved them all! At real water, always take a grown-up with you.",
  },
  meadow: {
    hello:
      "A call from the meadow! Five bugs need you. Hold your finger on one to help it.",
    done: "Hooray, you saved them all! The meadow is buzzing again.",
  },
  backyard: {
    hello:
      "A call from the backyard! It's too dry for some of them. Hold your finger on one to help it.",
    done: "Hooray, you saved them all! After rain, look for worms to carry back to the dirt.",
  },
  log: {
    hello:
      "A call from the old log! Five bugs need you. Hold your finger on one to help it.",
    done: "Hooray, you saved them all! Old logs are homes, so leave them where they lie.",
  },
};

export function helpsIn(place: PlaceId): Help[] {
  return [...LAND_RESCUES, ...WATER_RESCUES].filter((help) =>
    help.places.includes(place)
  );
}

function shuffled<T>(list: readonly T[], rand: () => number): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Five for this call, the ones who weren't in the last one first. */
export function callFor(
  place: RescuePlace,
  last: readonly BugId[] = [],
  rand: () => number = Math.random
): Help[] {
  const all = shuffled(helpsIn(place), rand);
  const fresh = all.filter((help) => !last.includes(help.bug));
  const again = all.filter((help) => last.includes(help.bug));
  return [...fresh, ...again].slice(0, RESCUE_COUNT);
}

export interface HelperTitle {
  at: number;
  name: string;
}

/** What a kind explorer is called, by how many they've helped. */
export const HELPER_TITLES: readonly HelperTitle[] = [
  { at: 1, name: "Kind Helper" },
  { at: 10, name: "Bug Medic" },
  { at: 25, name: "Rescue Ranger" },
  { at: 50, name: "Bug Hero" },
  { at: 100, name: "Guardian of Tiny Things" },
];

export function helperTitle(helps: number): HelperTitle | null {
  return [...HELPER_TITLES].reverse().find((one) => helps >= one.at) ?? null;
}

export function nextHelperTitle(helps: number): HelperTitle | null {
  return HELPER_TITLES.find((one) => one.at > helps) ?? null;
}
