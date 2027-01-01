import { DARES } from "../dares";
import { TOWNS } from "../towns";
import type { DareId, ValleyId } from "../types";
import { type Line, type Said, SCRIPT } from "./script";

export type { Line } from "./script";

/** What can be asked for; `burst` has many lines, `find-pot` one. */
export type Cue =
  | keyof typeof SCRIPT
  | `${"wants" | "woke"}-${ValleyId}-${string}`
  | `dare-${DareId}`
  | `wish-${string}`;
/** One line of a cue: `burst-3`, `find-pot`, `dare-creek-1`, `wish-creek-duck`. */
export type LineId = string;

/** A dare is said in its own words: change its `ask` and it wants recording. */
const asks = Object.fromEntries(
  Object.values(DARES)
    .flat()
    .map((dare) => [`dare-${dare.id}`, [dare.ask]])
);
/** So is a wish: `towns/`. */
const wishes = Object.fromEntries(
  Object.values(TOWNS)
    .flatMap((town) => town.wishes)
    .map((wish) => [`wish-${wish.id}`, [wish.ask]])
);
const CUES: Readonly<Record<string, readonly Said[]>> = {
  ...SCRIPT,
  ...asks,
  ...wishes,
};

const idsOf = (cue: string): readonly LineId[] => {
  const said = Object.prototype.hasOwnProperty.call(CUES, cue) ? CUES[cue] : [];
  return said.length === 1 ? [cue] : said.map((_, i) => `${cue}-${i + 1}`);
};

export const LINES: Readonly<Record<LineId, Line>> = Object.fromEntries(
  Object.keys(CUES).flatMap((cue) =>
    idsOf(cue).map((id, i) => {
      const said = CUES[cue][i];
      return [
        id,
        typeof said === "string" ? { say: said, caption: said } : said,
      ];
    })
  )
);
export const LINE_IDS: readonly LineId[] = Object.keys(LINES);
export const CUE_IDS = Object.keys(CUES) as Cue[];

/** Nothing is said again within this long. */
export const AGAIN_MS = 4 * 60_000;

/**
 * Which line to say for a cue: the one not heard for longest. Null when all of
 * them were heard just now.
 */
export function lineToSay(
  cue: Cue,
  heardAt: ReadonlyMap<LineId, number>,
  now: number
): LineId | null {
  const heard = (id: LineId) => heardAt.get(id) ?? -Infinity;
  let pick: LineId | null = null;
  for (const id of idsOf(cue))
    if (pick === null || heard(id) < heard(pick)) pick = id;
  return pick === null || now - heard(pick) < AGAIN_MS ? null : pick;
}

/** What a cue's first line looks like written down, for the sheets. */
export const captionOf = (cue: Cue): string =>
  LINES[idsOf(cue)[0]]?.caption ?? "";
