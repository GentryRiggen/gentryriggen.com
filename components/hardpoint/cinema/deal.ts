/**
 * Dealing out scenes (0.54.0), like cards: something that fits the moment
 * when there is one, otherwise whichever you haven't seen, and none twice
 * until you have seen them all. Remembered on the device.
 */

interface Deal<T extends string> {
  /** Every scene there is, whether or not it may come up now. */
  all: readonly T[];
  /** The ones that may come up now. */
  from?: readonly T[];
  /** The ones that suit the moment, best first. */
  fits?: readonly T[];
  seed: number;
}

/** `seen`: the ones shown since they were last all shown, oldest first. */
export function deal<T extends string>(
  { all, from = all, fits = [], seed }: Deal<T>,
  seen: readonly T[]
): T {
  const last = seen[seen.length - 1];
  const fresh = from.filter((id) => !seen.includes(id));
  const others = from.filter((id) => id !== last);
  const left = fresh.length > 0 ? fresh : others.length > 0 ? others : from;
  const fit = fits.find((id) => left.includes(id));
  // Every other one is one that fits; the rest are a surprise.
  if (fit && seed % 2 === 0) return fit;
  return left[Math.floor(Math.abs(seed) / 2) % left.length];
}

export function nextSeen<T extends string>(
  all: readonly T[],
  seen: readonly T[],
  id: T
): readonly T[] {
  const now = [...seen.filter((s) => s !== id), id];
  // All seen: start again, remembering only this one.
  return now.length >= all.length ? [id] : now;
}

export function loadSeen<T extends string>(
  key: string,
  all: readonly T[]
): readonly T[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    if (!Array.isArray(raw)) return [];
    return raw.filter((id): id is T => all.includes(id as T));
  } catch {
    return [];
  }
}

export function saveSeen(key: string, seen: readonly string[]): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(seen));
  } catch {
    // Not remembered: it may come round sooner.
  }
}
