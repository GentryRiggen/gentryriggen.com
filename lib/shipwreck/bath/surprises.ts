/**
 * The bathroom's surprises (1.71): the things that do something when they
 * are tapped. Find them all and the duck gets a captain's hat, for good.
 * The ids are saved (`ShipwreckSave.surprises`): never rename one.
 */
export interface Surprise {
  id: string;
  /** On the list once found. */
  name: string;
  picture: string;
  /** Said when she is tapped. */
  words: string;
}

export const SURPRISES = [
  { id: "duck", name: "The duck", picture: "🦆", words: "Squeak!" },
  { id: "cat", name: "The ship's cat", picture: "🐱", words: "Meow!" },
  { id: "shark", name: "The shark", picture: "🦈", words: "CHOMP!" },
  {
    id: "chest",
    name: "Treasure",
    picture: "💰",
    words: "Treasure! Shiny!",
  },
  {
    id: "diver",
    name: "The diver",
    picture: "🤿",
    words: "Blub blub! Hello down there!",
  },
  {
    id: "printer",
    name: "The 3D printer",
    picture: "🚢",
    words: "Zzzip! One more ship, coming up!",
  },
  {
    id: "window",
    name: "The porthole",
    picture: "🌊",
    words: "Toot toot! A ship at sea!",
  },
  { id: "shower", name: "The shower", picture: "🚿", words: "It's raining!" },
  { id: "taps", name: "The taps", picture: "🚰", words: "Whoosh!" },
  {
    id: "bottles",
    name: "Bubble bath",
    picture: "🧴",
    words: "Bubbles! Pop them!",
  },
  {
    id: "toilet",
    name: "The toilet",
    picture: "🚽",
    words: "FLUSH! Who's in there?",
  },
  { id: "lights", name: "The lights", picture: "🌙", words: "Click!" },
] as const satisfies readonly Surprise[];

export type SurpriseId = (typeof SURPRISES)[number]["id"];

export function isSurprise(id: unknown): id is SurpriseId {
  return SURPRISES.some((s) => s.id === id);
}

/** How many of this build's surprises `found` has. */
export function surprisesFound(found: readonly string[] | undefined): number {
  return found ? SURPRISES.filter((s) => found.includes(s.id)).length : 0;
}

export function hasAllSurprises(found: readonly string[] | undefined): boolean {
  return surprisesFound(found) === SURPRISES.length;
}

/** The new find's words: which one it is, or the prize. */
export function foundWords(id: SurpriseId, count: number): string {
  if (count >= SURPRISES.length)
    return "You found them all! A hat for Captain Duck!";
  const s = SURPRISES.find((v) => v.id === id);
  return `${s?.words ?? ""} Surprise ${count} of ${SURPRISES.length}!`;
}
