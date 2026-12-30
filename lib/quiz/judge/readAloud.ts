import { normalize } from "./normalize";
import { digitize } from "./numbers";
import {
  CLOSE_PERCENT,
  NOISE_WORDS,
  RIGHT_PERCENT,
  SHORT_LINE,
} from "./passMarks";

/** Words a transcriber can't tell apart. Each becomes the first of its line. */
const SAME_SOUND = `
  two to too|four for|eight ate|one won|see sea|their there theyre|son sun
  hear here|be bee|by buy bye|no know|new knew|right write|red read|blue blew
  i eye|flower flour|hair hare|dear deer|bear bare|tail tale|sail sale
  pair pear|meat meet|week weak|wood would|hole whole|night knight|not knot
  our hour|road rode|some sum|plane plain|rain reign|which witch|wear where
  your youre|whose whos|ant aunt|sent cent scent|made maid|mail male
  nose knows|paws pause|piece peace|so sew sow|stair stare|steel steal
  through threw|toe tow|wait weight|waist waste|way weigh|whale wail|creek creak
  creeked creaked|sell cell|berry bury|break brake|great grate|past passed
  straight strait|main mane|missed mist|or oar ore|pour poor|roll role
  seem seam|sees seas|bean been|beat beet|board bored|ball bawl|dew due|die dye
  hi high|hay hey|him hymn|feet feat|heel heal|tide tied|horse hoarse
  fish phish|shed sheqd|wish whish|shop shoppe
  okay ok|mister mr|missus mrs|miss ms|doctor dr|company co|0 oh o
`
  .trim()
  .split(/[|\n]/)
  .map((line) => line.trim().split(" "));

const ORDINALS =
  "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth".split(
    " "
  );
const TENTHS =
  "twentieth thirtieth fortieth fiftieth sixtieth seventieth eightieth ninetieth".split(
    " "
  );

const ONE_FORM = new Map<string, string>([
  ...SAME_SOUND.flatMap(([form, ...others]) =>
    others.map((other): [string, string] => [other, form])
  ),
  ...ORDINALS.map((word, i): [string, string] => [word, `${i + 1}th`]),
  ...TENTHS.map((word, i): [string, string] => [word, `${(i + 2) * 10}th`]),
]);

/** Signs written as they are said, and "7:05" as seven oh five. */
const spelledOut = (text: string) =>
  text
    .replace(/\$(\d[\d,.]*\d|\d)/g, "$1 dollars")
    .replace(/%/g, " percent")
    .replace(/&/g, " and ")
    .replace(/:00\b/g, " oclock")
    .replace(/:0(\d)\b/g, " 0 $1");

/** One form for each sound, and digits for numbers: "twenty-first" is 20 1th. */
function sounds(words: string[]): string[] {
  const forms = words.flatMap((word) => {
    const ordinal = /^(\d*?)([2-9]?)(\d)(st|nd|rd|th)$/.exec(word);
    if (!ordinal) return ONE_FORM.get(word) ?? word;
    const [, more, tens, ones] = ordinal;
    return tens && ones !== "0" && !more
      ? [`${tens}0`, `${ones}th`]
      : `${more}${tens}${ones}th`;
  });
  return digitize(forms);
}

/**
 * Joins up to three words in a row that the other side has as one: "jelly
 * fish" for jellyfish, or 19 99 for 1999.
 */
function joinedLike(words: string[], other: string[]): string[] {
  // "to, to" is a repeat, not 22.
  const whole = new Set(other.filter((word) => !/^(\d)\1+$/.test(word)));
  const out: string[] = [];
  let at = 0;
  while (at < words.length) {
    const size =
      [3, 2].find(
        (n) =>
          at + n <= words.length && whole.has(words.slice(at, at + n).join(""))
      ) ?? 1;
    out.push(words.slice(at, at + size).join(""));
    at += size;
  }
  return out;
}

/**
 * Keeps "we're" from becoming "were", and "she'll" from becoming "shell".
 * "she'd" is let through as "shed", which is all a transcriber may make of it.
 */
const markContractions = (text: string) =>
  text.replace(/\b(i|we|he|she)['’`´‘ʼ](re|ll|d)\b/gi, "$1q$2");

const wordsOf = (text: string) =>
  normalize(markContractions(spelledOut(text)))
    .split(" ")
    .filter(Boolean);

/**
 * "shell's" is "shell is" when the other side has it so, and the same without
 * the apostrophe: they sound alike.
 */
function withoutShortIs(words: string[], other: string[]): string[] {
  const text = ` ${other.join(" ")} `;
  return words.flatMap((word, i) => {
    const start = word.slice(0, -1);
    const isShort =
      /..s$/.test(word) &&
      words[i + 1] !== "is" &&
      !other.includes(word) &&
      text.includes(` ${start} is `);
    return isShort ? [start, "is"] : word;
  });
}

/** The words of both, each written the same way wherever it sounds the same. */
export function comparable(
  passage: string,
  said: string
): [passage: string[], said: string[]] {
  let [a, b] = [wordsOf(passage), wordsOf(said)];
  [a, b] = [withoutShortIs(a, b), withoutShortIs(b, a)];
  [a, b] = [joinedLike(a, b), joinedLike(b, a)].map(sounds);
  // Again, for numbers that were words until now.
  return [joinedLike(a, b), joinedLike(b, a)];
}

/** More than any passage has words, so a target only ever settles a tie. */
const ONE_WORD = 1000;

/**
 * How many of the passage's words were said in order: the longest common
 * subsequence, so repeats and second goes cost nothing. `missed` counts the
 * places in the passage where a target wasn't read.
 */
export function scoreReading(
  passage: string,
  said: string,
  targets: readonly string[] = []
): { matched: number; total: number; missed: number } {
  const [a, b] = comparable(passage, said);
  const practised = new Set(targets.flatMap((t) => sounds(wordsOf(t))));
  const rows = [new Array<number>(b.length + 1).fill(0)];
  for (let i = 1; i <= a.length; i += 1) {
    const row = [0];
    const worth = ONE_WORD + Number(practised.has(a[i - 1]));
    for (let j = 1; j <= b.length; j += 1) {
      row.push(
        a[i - 1] === b[j - 1]
          ? rows[i - 1][j - 1] + worth
          : Math.max(rows[i - 1][j], row[j - 1])
      );
    }
    rows.push(row);
  }
  const best = rows[a.length][b.length];
  const places = a.filter((word) => practised.has(word)).length;
  return {
    matched: Math.floor(best / ONE_WORD),
    total: a.length,
    missed: places - (best % ONE_WORD),
  };
}

/**
 * What is wrong with the words a line is meant to practise. Each must be in
 * the passage as itself ("she'll" is no "shell"), and reading anything else in
 * its place, another word of the passage included, must count as missing it.
 */
export function targetProblems(
  passage: string,
  targets: readonly string[]
): string[] {
  const words = passage.split(/\s+/).filter(Boolean);
  const form = (word: string) => wordsOf(word).join(" ");
  return targets.flatMap((target) => {
    const isTarget = (word: string) => form(word) === form(target);
    const places = words.flatMap((word, i) => (isTarget(word) ? [i] : []));
    if (places.length === 0) return [`${target} is not in the passage`];
    const isMissed = (instead: string) =>
      places.every((place) => {
        const said = words.map((word, i) => (i === place ? instead : word));
        return scoreReading(passage, said.join(" "), [target]).missed > 0;
      });
    if (!isMissed("mumble")) return [`${target} can never be missed`];
    return words
      .filter((word) => form(word) !== "" && !isTarget(word))
      .filter((word) => !isMissed(word))
      .map((word) => `${word} passes for ${target}`);
  });
}

export function judgeReading(
  passage: string,
  said: string,
  targets: readonly string[] = []
): "right" | "close" | "wrong" | "unclear" {
  const heard = normalize(said).split(" ").filter(Boolean);
  const { matched, total, missed } = scoreReading(passage, said, targets);
  if (total === 0 || heard.length === 0) return "unclear";
  if (matched === 0 && heard.length <= NOISE_WORDS) return "unclear";
  const isShort = total >= SHORT_LINE.min && total <= SHORT_LINE.max;
  const isRead =
    (isShort && matched >= total - 1) || matched * 100 >= total * RIGHT_PERCENT;
  if (isRead) return missed === 0 ? "right" : "close";
  return matched * 100 >= total * CLOSE_PERCENT ? "close" : "wrong";
}
