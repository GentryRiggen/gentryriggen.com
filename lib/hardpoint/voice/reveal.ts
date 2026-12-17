/**
 * How much of a line has been said (0.58.0), so its words can keep time with
 * the voice. Pure: the clock is the caller's.
 */

/** A word's letters run in at this pace, or faster if the next one is close. */
const LETTER_S = 0.045;

/**
 * Letters of `text` heard `at` seconds into its clip. `starts` is when each
 * word starts; a word's letters run in as it is said.
 */
export function lettersAt(
  text: string,
  starts: readonly number[],
  at: number
): number {
  let shown = 0;
  let i = 0;
  for (const { 0: word, index } of text.matchAll(/\S+/g)) {
    const start = starts[i];
    if (start === undefined || at < start) return shown;
    const next = starts[i + 1] ?? Infinity;
    const took = Math.min(word.length * LETTER_S, next - start);
    const share = took > 0 ? Math.min(1, (at - start) / took) : 1;
    shown = index + Math.ceil(word.length * share);
    i += 1;
  }
  return i > 0 && shown >= text.trimEnd().length ? text.length : shown;
}

/**
 * `text` cut off `at` seconds in: the words begun by then and a dash, or
 * nothing when too little was said to be worth reading (0.62.1).
 */
export function brokenOff(
  text: string,
  starts: readonly number[],
  at: number
): string {
  const begun = starts.filter((start) => start <= at).length;
  if (begun < 2) return "";
  const words = text.split(/\s+/).slice(0, begun).join(" ");
  return `${words.replace(/[^\p{L}\p{N}]+$/u, "")}\u2014`;
}
