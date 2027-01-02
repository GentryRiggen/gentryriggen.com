import { hasOwn } from "@/lib/game-kit/compat";

/**
 * How finely whoever lives there looks for you, in each place: 0 the first
 * time, a little more each time you get away and a little less each time you
 * are found. Kept on this device, and never shown.
 */
export const HIDING_KEY = "tattletale:inside:hiding:v1";
export const MOST_LEVEL = 3;

export type Hidings = Partial<Record<string, number>>;

const within = (n: number) => Math.max(0, Math.min(MOST_LEVEL, Math.round(n)));

/** Whatever can be read of it. */
export function parseHidings(raw: string | null): Hidings {
  const out: Hidings = {};
  try {
    const all: unknown = raw ? JSON.parse(raw) : null;
    if (typeof all !== "object" || all === null || Array.isArray(all))
      return out;
    for (const [id, v] of Object.entries(all))
      if (typeof v === "number" && Number.isFinite(v)) out[id] = within(v);
  } catch {
    // Spoilt: as at first.
  }
  return out;
}

export const hidingIn = (all: Hidings, place: string): number =>
  (hasOwn(all, place) && all[place]) || 0;

/** You got away, or you were found. */
export const hid = (
  all: Hidings,
  place: string,
  isFound: boolean
): Hidings => ({
  ...all,
  [place]: within(hidingIn(all, place) + (isFound ? -1 : 1)),
});
