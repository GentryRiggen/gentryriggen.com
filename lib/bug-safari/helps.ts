/** Little rescues: a bug in trouble, and what a kind explorer does. */
import type { BugId, PlaceId } from "./bugs";

export const HELP_IDS = ["flip", "sip", "raft"] as const;
export type HelpId = (typeof HELP_IDS)[number];

export interface Help {
  id: HelpId;
  places: readonly PlaceId[];
  bug: BugId;
  /** Said when it is spotted. */
  ask: string;
  /** Said when it is done. */
  thanks: string;
}

export const HELPS: Readonly<Record<HelpId, Help>> = {
  flip: {
    id: "flip",
    places: ["log", "jungle", "night"],
    bug: "stagbeetle",
    ask: "Oh no! This beetle is stuck on its back. Hold your finger on it to help.",
    thanks:
      "You did it! If you see a beetle on its back, let it hold a leaf or a stick, and it can turn over.",
  },
  sip: {
    id: "sip",
    places: ["meadow"],
    bug: "bumblebee",
    ask: "This bee is too tired to fly. Hold your finger on it to give it a drink.",
    thanks:
      "Yum! A tired bee needs a rest and some flowers. You can gently move it onto a flower with a leaf.",
  },
  raft: {
    id: "raft",
    places: ["pond"],
    bug: "ladybug",
    ask: "Splash! A ladybug fell in the water. Hold your finger on it to send a leaf boat.",
    thanks:
      "Safe and dry! A leaf or a stick in a bucket of water helps bugs climb out.",
  },
};

const inTheWater = (bug: BugId, ask: string, thanks: string): Help => ({
  id: "raft",
  places: ["pond"],
  bug,
  ask,
  thanks,
});

/** Everybody who falls in the water, each with something true to say. */
export const WATER_RESCUES: readonly Help[] = [
  HELPS.raft,
  inTheWater(
    "bumblebee",
    "Splash! A bumblebee fell in the water. Hold your finger on it to send a leaf boat.",
    "You saved the bumblebee! Its fuzzy coat is soaked. It has to dry off before it can fly."
  ),
  inTheWater(
    "grasshopper",
    "Splash! A grasshopper jumped too far. Hold your finger on it to send a leaf boat.",
    "You saved the grasshopper! It can swim a little by kicking its legs, but a boat is better."
  ),
  inTheWater(
    "monarch",
    "Splash! A butterfly fell in the water. Hold your finger on it to send a leaf boat.",
    "You saved the butterfly! Its wings have tiny scales, so the water rolls right off."
  ),
  inTheWater(
    "cicada",
    "Splash! A cicada fell in the water. Hold your finger on it to send a leaf boat.",
    "You saved the cicada! It flies back up to the trees, where it likes it best."
  ),
];

/** The Water Rescue on the map. */
export const RESCUE_WORDS = {
  hello:
    "Oh no! Five bugs fell in the water. Hold your finger on one to send it a leaf boat.",
  done: "Hooray, you saved them all! At real water, always take a grown-up with you.",
} as const;

export function helpsIn(place: PlaceId): Help[] {
  return HELP_IDS.flatMap((id) =>
    id === "raft" ? WATER_RESCUES : [HELPS[id]]
  ).filter((help) => help.places.includes(place));
}
