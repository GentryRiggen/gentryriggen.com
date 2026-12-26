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

export function helpsIn(place: PlaceId): Help[] {
  return HELP_IDS.map((id) => HELPS[id]).filter((help) =>
    help.places.includes(place)
  );
}
