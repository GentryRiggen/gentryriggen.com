import CLIPS from "./clips.json";
import type { LineId } from "./lines";

/** Kept for a year by browsers: a line said another way is another file. */
export const VOICE_FOLDER = "/tattletale-voice/v1";
const LIST: Readonly<Record<string, string>> = CLIPS;

const fileOf = (id: string, take: string) =>
  `${VOICE_FOLDER}/${id}-${take}.m4a`;

/** A line's recording; null and it is only on the screen. */
export const clipOf = (id: LineId): string | null =>
  Object.prototype.hasOwnProperty.call(LIST, id) ? fileOf(id, LIST[id]) : null;

export const ALL_CLIPS: readonly string[] = Object.entries(LIST).map(
  ([id, take]) => fileOf(id, take)
);
