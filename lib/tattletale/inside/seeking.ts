import { hasOwn } from "@/lib/game-kit/compat";
import type { KindId } from "./types";

/**
 * How well the game hides from you, in each place: a little better every time
 * you find it, and a little worse when you don't. Kept on this device.
 */
export const SEEKING_KEY = "tattletale:inside:seeking:v1";

export const LEVELS = 9;
/** Good from the first time: whoever plays wants something to look for. */
const FIRST = 3;

export interface Hid {
  be: KindId;
  on: string;
}
export interface Seeking {
  level: number;
  /** What it was last time, and what it stood on: never that twice running. */
  last: Hid | null;
}
export type Seekings = Partial<Record<string, Seeking>>;

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const within = (n: number) => Math.max(1, Math.min(LEVELS, Math.round(n)));

/** Whatever can be read of it. */
export function parseSeekings(raw: string | null): Seekings {
  const out: Seekings = {};
  try {
    const all: unknown = raw ? JSON.parse(raw) : null;
    if (!isRecord(all)) return out;
    for (const [id, v] of Object.entries(all)) {
      if (!isRecord(v) || typeof v.level !== "number" || !(v.level > 0))
        continue;
      const l = v.last;
      const isHid =
        isRecord(l) && typeof l.be === "string" && typeof l.on === "string";
      out[id] = {
        level: within(v.level),
        last: isHid ? { be: l.be as string, on: l.on as string } : null,
      };
    }
  } catch {
    // Spoilt: as at first.
  }
  return out;
}

export const seekingIn = (all: Seekings, place: string): Seeking =>
  (hasOwn(all, place) && all[place]) || { level: FIRST, last: null };

/** It has hidden there, whatever comes of it. */
export const hidden = (all: Seekings, place: string, hid: Hid): Seekings => ({
  ...all,
  [place]: { ...seekingIn(all, place), last: hid },
});
/** You found it, or you didn't. */
export const sought = (
  all: Seekings,
  place: string,
  isFound: boolean
): Seekings => {
  const was = seekingIn(all, place);
  return {
    ...all,
    [place]: { ...was, level: within(was.level + (isFound ? 1 : -1)) },
  };
};
