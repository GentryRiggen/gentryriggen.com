import { normalize } from "./normalize";

const UNITS =
  "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(
    " "
  );
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");

const WORD_VALUES = new Map<string, number>([
  ...UNITS.map((word, i): [string, number] => [word, i]),
  ...TENS.map((word, i): [string, number] => [word, (i + 2) * 10]),
]);

/** What a transcriber writes for a number said on its own. */
export const SOUND_ALIKES = new Map([
  ["won", 1],
  ["to", 2],
  ["too", 2],
  ["tree", 3],
  ["free", 3],
  ["for", 4],
  ["ate", 8],
]);

/** A number and the index of the word after it. */
type Read = [value: number, next: number];

function single(word: string | undefined): number | undefined {
  if (word === undefined) return undefined;
  return /^\d+$/.test(word) ? Number(word) : WORD_VALUES.get(word);
}

/** "twenty four", and "20 4" as a transcriber may write it. */
function belowHundred(words: string[], at: number): Read | null {
  const value = single(words[at]);
  if (value === undefined) return null;
  const unit = single(words[at + 1]);
  const isTens = value >= 20 && value < 100 && value % 10 === 0;
  if (isTens && unit !== undefined && unit >= 1 && unit <= 9) {
    return [value + unit, at + 2];
  }
  return [value, at + 1];
}

/** Adds what follows "hundred" or "thousand", with or without "and". */
function withRest(
  words: string[],
  [value, next]: Read,
  under: number,
  read: (words: string[], at: number) => Read | null
): Read {
  const rest = read(words, words[next] === "and" ? next + 1 : next);
  return rest && rest[0] < under ? [value + rest[0], rest[1]] : [value, next];
}

/** The count in front of "hundred" or "thousand": "a" or nothing is one. */
function countBefore(words: string[], at: number, unit: string): Read | null {
  if (words[at] === unit) return [1, at];
  return words[at] === "a" && words[at + 1] === unit ? [1, at + 1] : null;
}

function belowThousand(words: string[], at: number): Read | null {
  const count = countBefore(words, at, "hundred") ?? belowHundred(words, at);
  if (!count || words[count[1]] !== "hundred") return count;
  const hundreds: Read = [count[0] * 100, count[1] + 1];
  return withRest(words, hundreds, 100, belowHundred);
}

function readNumber(words: string[], at: number): Read | null {
  const count = countBefore(words, at, "thousand") ?? belowThousand(words, at);
  if (!count || words[count[1]] !== "thousand") return count;
  const thousands: Read = [count[0] * 1000, count[1] + 1];
  return withRest(words, thousands, 1000, belowThousand);
}

/** The words with every spoken number written as digits, as one word each. */
export function digitize(words: string[]): string[] {
  const out: string[] = [];
  let at = 0;
  while (at < words.length) {
    const read = readNumber(words, at);
    out.push(read ? String(read[0]) : words[at]);
    at = read ? read[1] : at + 1;
  }
  return out;
}

/** `normalize`, with "seven thirty", "7 thirty" and "7:30" made the same. */
export function canonical(text: string): string {
  return digitize(normalize(text).split(" ")).join(" ");
}

/**
 * The one number that was said, however many times. null when there is none,
 * more than one, a fraction or decimal, or a guess such as "to hundred".
 */
export function spokenNumber(said: string): number | null {
  const words = normalize(said).split(" ");
  if (words.some((word) => /\d[./]\d/.test(word))) return null;
  const isGuess = words.some(
    (word, i) =>
      SOUND_ALIKES.has(word) && /^(hundred|thousand)$/.test(words[i + 1])
  );
  if (isGuess) return null;
  const alike = words.length === 1 ? SOUND_ALIKES.get(words[0]) : undefined;
  if (alike !== undefined) return alike;
  const numbers = new Set(
    digitize(words)
      .filter((word) => /^\d+$/.test(word))
      .map(Number)
  );
  return numbers.size === 1 ? Array.from(numbers)[0] : null;
}
