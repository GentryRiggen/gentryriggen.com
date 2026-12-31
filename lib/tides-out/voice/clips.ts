import { clipKey, plain, sentencesOf } from "@/lib/quiz/voice/sentences";
import CLIPS from "./clips.json";

/** Kept for a year by browsers: a line said another way is another file. */
export const VOICE_FOLDER = "/tides-out-voice/v1";
const LIST: Readonly<Record<string, string>> = CLIPS;

export const keyOf = (text: string): string => clipKey(plain(text));
const fileOf = (text: string): string | null => {
  const take = LIST[keyOf(text)];
  return take ? `${VOICE_FOLDER}/${keyOf(text)}-${take}.m4a` : null;
};

/**
 * The recordings of a text, to be played one after the other: the whole of it
 * in one breath, or each of its sentences. Null if any is missing: then it is
 * only on the screen. (The device's own voice is never used: it is ugly.)
 */
export function clipsOf(text: string): string[] | null {
  const whole = fileOf(text);
  if (whole) return [whole];
  const parts = sentencesOf(text).map((s) => fileOf(s.text));
  return parts.length > 0 && parts.every((p) => p !== null)
    ? (parts as string[])
    : null;
}
export const ALL_CLIPS: readonly string[] = Object.entries(LIST).map(
  ([key, take]) => `${VOICE_FOLDER}/${key}-${take}.m4a`
);
