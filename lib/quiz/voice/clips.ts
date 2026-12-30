import { folderOf, type VoiceId } from "./cast";
import { clipKey, sentencesOf } from "./sentences";

/**
 * What there is: a sentence's key, and which take of it, how long that is and
 * when each of its words starts, packed into a few letters. Never the words
 * themselves: the answers are among them, and any child may look.
 */
export interface ClipList {
  clips: Readonly<Record<string, string>>;
  /** What is said in every round, to have ready. */
  often: readonly string[];
}

export interface Clip {
  file: string;
  seconds: number;
  /** When each word starts, in seconds. */
  starts: readonly number[];
  /** Which word of the whole text it begins with. */
  at: number;
}

const STEP = 0.02;

/** The quiet that is left before the first word of a clip, in seconds. */
export const LEAD_S = 0.03;

/** The times are in steps of 0.02 s, each word's from the one before it. */
export function pack(
  take: string,
  seconds: number,
  starts: readonly number[]
): string {
  let last = 0;
  const steps = starts.map((start) => {
    const step = Math.max(0, Math.round(start / STEP) - last);
    last += step;
    return step;
  });
  const times = [Math.ceil(seconds / STEP), ...steps];
  return [take, ...times.map((step) => step.toString(36))].join(".");
}

export function unpack(packed: string): {
  take: string;
  seconds: number;
  starts: number[];
} {
  const [take, ...times] = packed.split(".");
  const [length, ...steps] = times.map((time) => parseInt(time, 36));
  let last = 0;
  return {
    take,
    seconds: length * STEP,
    starts: steps.map((step) => {
      last += step;
      return last * STEP;
    }),
  };
}

/** Said another way it is another file, so no iPad keeps the old one. */
export const fileName = (key: string, take: string) => `${key}-${take}.m4a`;

/** Where the clip with this key is, if there is one. */
export const fileFor = (
  voice: VoiceId,
  key: string,
  clips: ClipList["clips"]
): string | null =>
  clips[key]
    ? `${folderOf(voice)}/${fileName(key, unpack(clips[key]).take)}`
    : null;

/** A clip for every sentence of `text`, or null if a single one is missing. */
export function clipsFor(
  text: string,
  { clips }: ClipList,
  voice: VoiceId
): Clip[] | null {
  const found: Clip[] = [];
  for (const { text: sentence, at } of sentencesOf(text)) {
    const key = clipKey(sentence);
    const file = fileFor(voice, key, clips);
    if (!file) return null;
    const { seconds, starts } = unpack(clips[key]);
    found.push({ file, at, seconds, starts });
  }
  return found.length > 0 ? found : null;
}
