import CLIPS from "./clips.json";
import type { LineId } from "./lines";

/** Kept for a year by browsers: a line said another way is another file. */
export const VOICE_FOLDER = "/floodgate-voice/v1";
const LIST: Readonly<Record<string, string>> = CLIPS;

/** A line's recording; null and it is only on the screen. */
export const clipOf = (id: LineId): string | null =>
  Object.prototype.hasOwnProperty.call(LIST, id)
    ? `${VOICE_FOLDER}/${id}-${LIST[id]}.m4a`
    : null;

export const ALL_CLIPS: readonly string[] = Object.entries(LIST).map(
  ([id, take]) => `${VOICE_FOLDER}/${id}-${take}.m4a`
);
