import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { Blow } from "@/lib/hardpoint/commander/rivals";
import {
  deal,
  loadSeen as load,
  nextSeen as next,
  saveSeen as save,
} from "../cinema/deal";
import { CORES, DOOMS, type DoomId } from "../cinema/doom/scenes";

/**
 * How a Walker goes (0.66.0, the Reset): how it is doomed and how its core
 * goes. The side that won leans the pick its way; otherwise it is whichever
 * you haven't seen. None comes round again until you have seen them all.
 */

export type FallId = DoomId;

export const FALLS: readonly FallId[] = DOOMS.flatMap((d) =>
  CORES.map((c): FallId => `${d}-${c}`)
);

/** What each side does to a Walker, first choice first. */
const BY_SIDE: Readonly<Record<FactionId, readonly FallId[]>> = {
  brass: ["kneel-flash", "sag-flash"],
  rattlers: ["stagger-flash", "stagger-implode"],
  quiet: ["sag-implode", "kneel-implode"],
  overwatch: ["stagger-pillar", "kneel-pillar"],
};

export interface Ending {
  /** Whose blow it was. */
  winner: FactionId | null;
  blow: Blow | null;
  /** The Warlord is the one who fell. */
  isBoss: boolean;
  seed: number;
}

/** `seen`: the ones shown since they were last all shown, oldest first. */
export function pickFall(
  { winner, isBoss, seed }: Ending,
  seen: readonly FallId[]
): FallId {
  if (forced) return forced;
  return deal(
    {
      all: FALLS,
      // A Warlord's core always goes up in a pillar of light.
      from: isBoss ? FALLS.filter((id) => id.endsWith("pillar")) : FALLS,
      fits: winner ? BY_SIDE[winner] : [],
      seed,
    },
    seen
  );
}

/** Test hooks: the next one, whatever happened. */
let forced: FallId | null = null;
export const forceFall = (id: FallId | null): void => {
  forced = id;
};

const KEY = "hardpoint:dooms";

export const nextSeen = (
  seen: readonly FallId[],
  id: FallId
): readonly FallId[] => next(FALLS, seen, id);
export const loadSeen = (): readonly FallId[] => load(KEY, FALLS);
export const saveSeen = (seen: readonly FallId[]): void => save(KEY, seen);
