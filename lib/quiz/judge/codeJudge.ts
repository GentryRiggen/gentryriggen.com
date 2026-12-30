import type { Ask } from "../types";
import { normalize } from "./normalize";
import { canonical, SOUND_ALIKES, spokenNumber } from "./numbers";
import { judgeReading } from "./readAloud";
import { hasLostWords, withoutSoundTags } from "./soundTags";

export type Verdict = "right" | "close" | "wrong" | "unclear" | "dont_know";

/** What a transcriber makes of silence. */
const ONLY_THANKS =
  /^(thank you|thanks)( (so|very) much)?( for (watching|listening))?$/;

/** Whether that is only what a transcriber writes when it hears nothing. */
export function isNothingHeard(transcript: string): boolean {
  const heard = normalize(withoutSoundTags(transcript));
  return heard === "" || /^you( you)*$/.test(heard) || ONLY_THANKS.test(heard);
}

const DONT_KNOW = [
  "i (really )?(dont|do not) (really )?know( (this|that|it|the)( one| word| answer)?)?",
  "(really )?(dont|do not) know",
  "(i )?dunno",
  "idunno",
  "idk",
  "(i have |i got )?no (idea|clue)",
  "(im |i am )?(really )?not (really )?sure",
  "i (forget|forgot)",
  "i (cant|can ?not|dont|do not) remember",
  "i give up",
  "i (cant|can ?not)( (read|say|do) (this|that|it)( one| word)?)?",
  "beats me",
].join("|");

/** The whole answer, give or take an "oh" before it or a "sorry" after. */
const ONLY_DONT_KNOW = new RegExp(
  `^((well|oh|okay|ok|so|sorry) )*(${DONT_KNOW})( (${DONT_KNOW}|sorry|yet))*$`
);

/** When an accepted answer says one of these too, it may be the answer. */
const DONT_KNOW_CUES = [
  /\bnot (really )?sure\b/,
  /\bforg[eo]t\b/,
  /\b(dont|doesnt|didnt|not) (really )?know\b|dunno|idk/,
  /\bno (idea|clue)\b/,
  /\bremember\b/,
  /\bg[ia]ve up\b/,
  /\b(cant|can ?not)\b/,
];

/** Signs `normalize` would lose that change a number: %, 3:00, 3-3, -3, .5. */
const CHANGING_SIGNS =
  /[^\sa-z0-9.,!?;:$'"`´‘’“”ʼ…—–-]|\d\s*[:–-]\s*\d|(^|\s)[-–]|(^|\D)\.\d/i;

/** All that may be said around a number for it to be the answer. */
const BEFORE_NUMBER =
  "its|it is|is|thats|that is|theres|there is|there are|theyre|they are|" +
  "they|(?:i|we|they) have|i think|the answer is|maybe|just|only|so|oh|well|" +
  "ok|okay|now";
const AFTER_NUMBER = "left|more|empty|altogether|in all|now|total|are|is";

/** Follow "how many" without being what is counted. */
const NOT_COUNTED = new Set(
  (
    "more fewer less of the those these equal and are is was has plus minus " +
    "times hundreds thousands millions"
  ).split(" ")
);

const LEAD_INS = [
  ["its"],
  ["it", "is"],
  ["i", "think"],
  ["the"],
  ["a"],
  ["an"],
  ["because"],
];

function withoutLeadIns(words: string[]): string[] {
  const lead = LEAD_INS.find(
    (l) => words.length > l.length && l.every((word, i) => words[i] === word)
  );
  return lead ? withoutLeadIns(words.slice(lead.length)) : words;
}

const bare = (text: string) =>
  withoutLeadIns(canonical(text).split(" ")).join(" ");

/** What a question counts: seats, in "How many of the 10 seats are empty?" */
function countedIn(say: string): string[] {
  const text = canonical(say);
  return Array.from(text.matchAll(/\bhow many (?:more |of the \d+ )?([a-z]+)/g))
    .map((match) => match[1])
    .filter((word) => !NOT_COUNTED.has(word))
    .flatMap((word) => [word, word.replace(/s$/, "")]);
}

/** Whether a number is all that was said, give or take harmless words. */
function isNumberAlone(heard: number, ask: Ask, said: string): boolean {
  if (CHANGING_SIGNS.test(said)) return false;
  const words = canonical(said);
  if (SOUND_ALIKES.has(words)) return true;
  const after = [AFTER_NUMBER, ...countedIn(ask.say)].join("|");
  return new RegExp(
    `^(?:(?:${BEFORE_NUMBER}) )*${heard}(?: ${heard})*(?: (?:${after}))*$`
  ).test(words);
}

/** thirteen and thirty, up to nineteen and ninety, hundreds in front or not. */
function isTeenAndTy(one: number, other: number): boolean {
  const [low, high] = [one % 100, other % 100].sort((a, b) => a - b);
  const isPair = low >= 13 && low <= 19 && high === (low - 10) * 10;
  return isPair && Math.floor(one / 100) === Math.floor(other / 100);
}

/** 42 heard as 40, or 105 as 100: the end of the number got lost. */
function isCutShort(expected: number, heard: number): boolean {
  if (heard < 20 || heard >= expected) return false;
  for (let place = 10; place <= expected; place *= 10) {
    if (heard === expected - (expected % place)) return true;
  }
  return false;
}

/** Only ever "right" or "unclear": code never says a number is wrong. */
function judgeNumber(expected: number, ask: Ask, said: string): Verdict | null {
  const heard = spokenNumber(said);
  if (heard === null || !isNumberAlone(heard, ask, said)) return null;
  if (heard === expected) return "right";
  return isTeenAndTy(expected, heard) || isCutShort(expected, heard)
    ? "unclear"
    : null;
}

/** "a hundred and thirty" isn't 1:30, though both can be written 130. */
function isBigNumberForClock(ask: Ask, accept: string[], heard: string) {
  const isClock =
    ask.picture?.kind === "clock" || accept.some((a) => /\d:\d\d/.test(a));
  return isClock && /\b(hundred|thousand)\b/.test(heard);
}

/** null when it is neither an accepted answer nor "I don't know". */
function judgeWords(
  ask: Ask,
  accept: string[],
  said: string
): "right" | "dont_know" | null {
  const heard = normalize(said);
  if (isBigNumberForClock(ask, accept, heard)) return null;
  const answer = bare(said);
  if (accept.some((a) => bare(a) === answer)) return "right";
  const mayBeTheAnswer = DONT_KNOW_CUES.some(
    (cue) => cue.test(heard) && accept.some((a) => cue.test(normalize(a)))
  );
  return ONLY_DONT_KNOW.test(heard) && !mayBeTheAnswer ? "dont_know" : null;
}

/** What code can decide for certain. null: ask Claude. */
export function codeJudge(ask: Ask, transcript: string): Verdict | null {
  const { expected } = ask;
  if (expected.kind === "tap") throw new Error("That ask is tapped, not said");
  const said = withoutSoundTags(transcript);
  const heard = normalize(said);
  if (heard === "") return "unclear";
  // "three [inaudible]" may have been "three hundred".
  if (expected.kind !== "readAloud" && hasLostWords(transcript)) return null;
  const isThanks = ONLY_THANKS.test(heard);

  if (expected.kind === "phrase" || expected.kind === "open") {
    const verdict = judgeWords(ask, expected.accept, said);
    return isThanks && verdict !== "right" ? "unclear" : verdict;
  }
  if (expected.kind === "readAloud") {
    const reading = judgeReading(ask.passage ?? "", said, expected.targets);
    if (reading === "right") return "right";
    if (isThanks) return "unclear";
    return ONLY_DONT_KNOW.test(heard) ? "dont_know" : reading;
  }
  if (isThanks) return "unclear";
  if (ONLY_DONT_KNOW.test(heard)) return "dont_know";
  return judgeNumber(expected.value, ask, said);
}

/** A tap is one of the choices shown, so there is nothing to be unsure of. */
export function judgeTap(ask: Ask, label: string): "right" | "wrong" {
  if (ask.expected.kind !== "tap") throw new Error("That ask isn't tapped");
  if (!ask.choices?.some((choice) => choice.label === label)) {
    throw new Error("That isn't one of the choices");
  }
  return label === ask.expected.answer ? "right" : "wrong";
}
