/**
 * What the 2D tub is full of (1.95): water, or something sillier. Only the
 * colours, the bubbles and how thick it is change: she sinks the same.
 */
export interface Goo {
  id: string;
  name: string;
  picture: string;
  /** Said when the tub fills with it. */
  words: string;
  /** Behind things in it: by depth, the top band first. */
  back: readonly [string, string, string, string];
  /** Laid over things in it, and how much (0..1). */
  front: string;
  frontAlpha: number;
  /** Its bright top line, and the drops it throws. */
  line: string;
  drop: string;
  /** How fast ripples die (1/s) and run (cm/s). */
  damp: number;
  speed: number;
  /** Bubbles a second rising all by themselves. */
  fizz: number;
}

export const GOOS = [
  {
    id: "water",
    name: "Water",
    picture: "💧",
    words: "Nice clean water!",
    back: ["#7fe3ee", "#5fd0e4", "#43b8d6", "#2f9dc4"],
    front: "#2bb6dd",
    frontAlpha: 0.26,
    line: "#f2ffff",
    drop: "#c9f8ff",
    damp: 1.5,
    speed: 46,
    fizz: 1.5,
  },
  {
    id: "slime",
    name: "Slime",
    picture: "🟢",
    words: "Ewww! Slime!",
    back: ["#a5ec4a", "#83d534", "#61b826", "#45971d"],
    front: "#5fcb1f",
    frontAlpha: 0.4,
    line: "#e6ff9d",
    drop: "#b9f558",
    damp: 3.4,
    speed: 24,
    fizz: 4,
  },
  {
    id: "lava",
    name: "Lava",
    picture: "🌋",
    words: "Hot hot hot! Lava!",
    back: ["#ffb52e", "#ff8a1f", "#f2601a", "#cf3a17"],
    front: "#ff5a12",
    frontAlpha: 0.42,
    line: "#fff3a0",
    drop: "#ffd24a",
    damp: 3,
    speed: 22,
    fizz: 6,
  },
  {
    id: "choco",
    name: "Chocolate milk",
    picture: "🍫",
    words: "Mmm! Chocolate milk!",
    back: ["#b98056", "#a16c45", "#895836", "#70462a"],
    front: "#8a5530",
    frontAlpha: 0.38,
    line: "#f3ddc2",
    drop: "#d9b08a",
    damp: 1.9,
    speed: 38,
    fizz: 2.5,
  },
] as const satisfies readonly Goo[];

export type GooId = (typeof GOOS)[number]["id"];

export function gooOf(id: string | undefined): Goo & { id: GooId } {
  return GOOS.find((g) => g.id === id) ?? GOOS[0];
}

export function nextGoo(id: GooId): GooId {
  return GOOS[(GOOS.findIndex((g) => g.id === id) + 1) % GOOS.length].id;
}
