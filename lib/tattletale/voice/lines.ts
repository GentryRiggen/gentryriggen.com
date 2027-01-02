import { ALOUD } from "../round";
import {
  type Cue,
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
  ...Array.from({ length: ALOUD }, (_, i) => {
    const word = numberWord(i + 1);
    const say = `${word[0].toUpperCase()}${word.slice(1)}.`;
    return [countId(i + 1), { who: "gran", say }];
  }),
]) as Record<LineId, Line>;

export function countId(n: number): LineId {
  return `count-${n}`;
}

/** The version heard longest ago; any of those never heard comes first. */
export function lineFor(
  cue: Cue,
  heard: ReadonlyMap<LineId, number>,
  random: () => number = Math.random
): LineId {
  const ids = SCRIPT[cue].map((_, i) => `${cue}-${i + 1}`);
  const at = (id: LineId) => heard.get(id) ?? 0;
  const least = Math.min(...ids.map(at));
  const old = ids.filter((id) => at(id) === least);
  return old[Math.floor(random() * old.length)];
}
