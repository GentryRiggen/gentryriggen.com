import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { Blow } from "@/lib/hardpoint/commander/rivals";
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
  const all = FALLS.filter((id) => !isBoss || !NOT_FOR_A_BOSS.includes(id));
  const last = seen[seen.length - 1];
  const fresh = all.filter((id) => !seen.includes(id));
  const left = fresh.length > 0 ? fresh : all.filter((id) => id !== last);
  const fits = winner ? BY_SIDE[winner].filter((id) => left.includes(id)) : [];
  // Every other ending is one that fits; the rest are a surprise.
  if (fits.length > 0 && seed % 2 === 0) return fits[0];
  return left[Math.floor(Math.abs(seed) / 2) % left.length];
}

/** Test hooks: the next one, whatever happened. */
let forced: FallId | null = null;
export const forceFall = (id: FallId | null): void => {
  forced = id;
};

export function nextSeen(
  seen: readonly FallId[],
  id: FallId
): readonly FallId[] {
  const now = [...seen.filter((s) => s !== id), id];
  // All seen: start again, remembering only this one.
  return now.length >= FALLS.length ? [id] : now;
}

const KEY = "hardpoint:falls";

export function loadSeen(): readonly FallId[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((id): id is FallId => FALLS.includes(id as FallId));
  } catch {
    return [];
  }
}

export function saveSeen(seen: readonly FallId[]): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(seen));
  } catch {
    // Not remembered: it may come round sooner.
  }
}
