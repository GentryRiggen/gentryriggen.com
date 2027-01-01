import {
  type Cue,
  MOST_COUNTED,
  numberWord,
  SCRIPT,
  type Speaker,
  speakerOf,
} from "./script";

/** Every line there is, by its id: the cue and which version of it. */
export type LineId = string;

interface Line {
  who: Speaker;
  say: string;
}

export const LINES: Readonly<Record<LineId, Line>> = Object.fromEntries([
  ...(Object.entries(SCRIPT) as [Cue, readonly string[]][]).flatMap(
    ([cue, says]) =>
      says.map((say, i) => [`${cue}-${i + 1}`, { who: speakerOf(cue), say }])
  ),
  ...Array.from({ length: MOST_COUNTED }, (_, i) => {
    const word = numberWord(i + 1);
    const say = `${word[0].toUpperCase()}${word.slice(1)}.`;
    return [countId(i + 1), { who: "gran", say }];
  }),
]) as Record<LineId, Line>;

export function countId(n: number): LineId {
  return `count-${n}`;
}

/** The version heard longest ago; those never heard come first, in order. */
export function lineFor(cue: Cue, heard: ReadonlyMap<LineId, number>): LineId {
  let best = `${cue}-1`;
  let least = Infinity;
  SCRIPT[cue].forEach((_, i) => {
    const id = `${cue}-${i + 1}`;
    const at = heard.get(id) ?? 0;
    if (at < least) {
      least = at;
      best = id;
    }
  });
  return best;
}
