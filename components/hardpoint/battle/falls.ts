import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { Blow } from "@/lib/hardpoint/commander/rivals";
import {
  deal,
  loadSeen as load,
  nextSeen as next,
  saveSeen as save,
} from "../cinema/deal";
import type { SceneId } from "../cinema/falls/scenes";

/**
 * Which way a Walker goes down (0.53.0). How the battle ended picks it when
 * something fits; otherwise it is whichever you haven't seen. None comes
 * round again until you have seen them all.
 */

export type FallId = SceneId | "eject";

export const FALLS: readonly FallId[] = [
  "timber",
  "headless",
  "cut",
  "pieces",
  "knees",
  "meltdown",
  "walkaway",
  "flag",
  "claw",
  "dust",
  "flat",
  "sniped",
  "rocket",
  "eject",
];

/** What each side does to a Walker, first choice first. */
const BY_SIDE: Readonly<Record<FactionId, readonly FallId[]>> = {
  brass: ["flat", "timber"],
  rattlers: ["meltdown", "walkaway"],
  quiet: ["cut", "dust"],
  overwatch: ["sniped", "headless"],
};

/** A Warlord never waves a flag or flies off like a firework. */
const NOT_FOR_A_BOSS: readonly FallId[] = ["flag", "rocket", "eject"];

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
  { winner, blow, isBoss, seed }: Ending,
  seen: readonly FallId[]
): FallId {
  if (forced) return forced;
  if (blow === "overdrive" && winner === "brass") return "flat";
  return deal(
    {
      all: FALLS,
      from: FALLS.filter((id) => !isBoss || !NOT_FOR_A_BOSS.includes(id)),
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

const KEY = "hardpoint:falls";

export const nextSeen = (
  seen: readonly FallId[],
  id: FallId
): readonly FallId[] => next(FALLS, seen, id);
export const loadSeen = (): readonly FallId[] => load(KEY, FALLS);
export const saveSeen = (seen: readonly FallId[]): void => save(KEY, seen);
