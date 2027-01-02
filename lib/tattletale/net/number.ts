/**
 * A game's number: six digits in two threes, said across a room or down a
 * phone. Made for a six-year-old: no nought to call "oh", and never the same
 * digit twice running, so nobody has to say "double four" and a key tapped
 * twice by mistake is tapped once. 294,912 of them, which is few enough to
 * guess, so nothing worth having may hang on one alone (the threat notes are in
 * docs/games/tattletale-together.md).
 */

export const DIGITS = 6;
export const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"] as const;

/** One of `from`, each as likely. */
function oneOf(
  from: readonly string[],
  random: (into: Uint8Array) => Uint8Array
): string {
  const top = 256 - (256 % from.length);
  for (;;) {
    const [v] = random(new Uint8Array(1));
    if (v < top) return from[v % from.length];
  }
}

/** One nobody could have known. */
export function newNumber(
  random: (into: Uint8Array) => Uint8Array = (into) =>
    crypto.getRandomValues(into)
): string {
  let out = "";
  while (out.length < DIGITS)
    out += oneOf(
      KEYS.filter((k) => !out.endsWith(k)),
      random
    );
  return out;
}

/** What is there after `key`: as it was, if it can't be that. */
export const typed = (so: string, key: string): string =>
  so.length >= DIGITS || so.endsWith(key) ? so : so + key;

/** A way back in after a drop: nobody could guess it. */
export const newWayBack = (): string =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
    b.toString(16).padStart(2, "0")
  ).join("");

export const isWayBack = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{64}$/.test(v);
