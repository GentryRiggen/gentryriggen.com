import type { KindId } from "../types";

/**
 * A game's four pictures: four of the twenty-four things in Gran's house, in
 * order, no thing twice. 255,024 ways, which is few enough to guess, so
 * nothing worth having may hang on them alone (docs/games/tattletale-together.md).
 */

/** In the order they stand on the shelf. Never reordered: a letter each. */
export const PICTURES = [
  "teapot",
  "boots",
  "duck",
  "lamp",
  "globe",
  "pumpkin",
  "teddy",
  "broom",
  "clock",
  "plant",
  "horse",
  "books",
  "hatstand",
  "cushion",
  "cello",
  "can",
  "chair",
  "gramophone",
  "vase",
  "umbrellas",
  "wool",
  "dummy",
  "bin",
  "stool",
] as const satisfies readonly KindId[];

export type Picture = (typeof PICTURES)[number];
export const HOW_MANY = 4;

const A = "a".charCodeAt(0);

/** Where that game waits. */
export const idOf = (pictures: readonly Picture[]): string =>
  pictures.map((p) => String.fromCharCode(A + PICTURES.indexOf(p))).join("");

/** A number from 0 up to `below`, each as likely. */
function fair(below: number, random: (into: Uint8Array) => Uint8Array): number {
  const top = 256 - (256 % below);
  for (;;) {
    const [v] = random(new Uint8Array(1));
    if (v < top) return v % below;
  }
}

/** Four nobody could have known. */
export function newPictures(
  random: (into: Uint8Array) => Uint8Array = (into) =>
    crypto.getRandomValues(into)
): Picture[] {
  const left: Picture[] = [...PICTURES];
  return Array.from(
    { length: HOW_MANY },
    () => left.splice(fair(left.length, random), 1)[0]
  );
}

export const hex = (bytes: Uint8Array): string =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");

/** A way back in after a drop: nobody could guess it. */
export const newWayBack = (): string =>
  hex(crypto.getRandomValues(new Uint8Array(32)));

export const isWayBack = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{64}$/.test(v);
