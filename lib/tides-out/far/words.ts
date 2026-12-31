import { FAR, FAR_IDS, type EarnedId, type FarId } from "./places";

/**
 * What the narrator says about the far places and the cars that lie about
 * them in pieces. All of it is recorded (voice/said.ts).
 */
interface FarWords {
  /** Driving in for the first time. */
  first: string;
  /** Back again. */
  again: readonly string[];
  /** The first piece of its car, and the last. */
  start: string;
  whole: string;
}

const WORDS: Readonly<Record<FarId, FarWords>> = {
  airport: {
    first:
      "The Lost Airfield! Something very fast fell apart here. Can you find all five pieces?",
    again: [
      "The Lost Airfield! All flights are delayed. By about a hundred years.",
      "Welcome back to the airfield. Somebody lost a suitcase. Everybody did.",
    ],
    start: "It's a piece of a jet! A jet with wheels! Four more to find.",
    whole: "That's all five! The Jump Jet is yours!",
  },
  city: {
    first:
      "The Sunken City! A king lived here, and he left his ride behind. In five pieces.",
    again: [
      "The Sunken City! Nobody's home. They all went for a swim.",
      "Back in the city! Wipe your wheels, please.",
    ],
    start: "It's a piece of a royal chariot! Four more to find.",
    whole: "That's all five! The Sea King's Chariot is yours!",
  },
  bones: {
    first:
      "Dinosaur Valley! Something with big teeth is hidden here, in five pieces.",
    again: [
      "Dinosaur Valley! They're only bones. Very, very big bones.",
      "Back with the dinosaurs! Nobody wake the egg.",
    ],
    start: "It's a bone! No, it's a car! It's both! Four more to find.",
    whole: "That's all five! Bonecrusher is yours!",
  },
  castle: {
    first:
      "Sandcastle Shore! The king of the castle has claws. And he's in five pieces.",
    again: [
      "Sandcastle Shore! Who built this? And how big was their bucket?",
      "Back on the shore! Please don't step on the castle. Drive through it.",
    ],
    start: "It's a piece of a giant crab! Four more to find.",
    whole: "That's all five! King Crab is yours! Bow down!",
  },
  canyon: {
    first:
      "Red Canyon! There's gold out here. Five pieces of it, and it's got wheels!",
    again: [
      "Red Canyon! Yee-haw! Is that right? Yee-haw?",
      "Back in the canyon! Mind the big gap in the middle.",
    ],
    start: "Gold! It's a piece of a golden truck! Four more to find.",
    whole: "That's all five! The Golden Nugget is yours!",
  },
};

/** Two, three and four of them. */
const MORE: readonly (readonly string[])[] = [
  ["Two pieces! Three to go!", "That's two! It still won't start."],
  [
    "Three pieces! Now it looks like something!",
    "That's three! More than half a car!",
  ],
  ["Four pieces! Just one more!", "That's four! One left. Where is it?"],
];

export const farWords = (id: FarId): FarWords => WORDS[id];
/** For the `n`th piece of a car; `turn` picks one of two. */
export function pieceWords(id: FarId, n: number, turn = 0): string {
  if (n <= 1) return WORDS[id].start;
  const some = MORE[n - 2];
  return some ? some[turn % some.length] : WORDS[id].whole;
}
/** In the garage, while it isn't hers. */
export const lockedWords = (id: FarId): string =>
  `This one's in five pieces! They're hidden in ${withThe(FAR[id].name)}.`;
const withThe = (name: string) => name.replace(/^The /, "the ");

export const wordsFor = (car: EarnedId): FarWords =>
  WORDS[FAR_IDS.find((id) => FAR[id].car === car)!];

export const FAR_LINES: readonly string[] = [
  ...FAR_IDS.flatMap((id) => {
    const w = WORDS[id];
    return [w.first, ...w.again, w.start, w.whole, lockedWords(id)];
  }),
  ...MORE.flat(),
];
