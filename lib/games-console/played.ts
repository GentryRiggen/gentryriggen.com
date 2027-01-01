/**
 * Which games this device has played, when, and at which version: what puts
 * "Continue" first on the console and marks a game that has changed since.
 * Every game writes it through `useGameUpdate`, however it was opened. It
 * never leaves the device.
 */
export const PLAYED_KEY = "gr:played:v1";

export interface Played {
  /** When it was last opened, ms; 0 if only its save says so. */
  at: number;
  /** The version then, or null if it isn't known. */
  version: string | null;
}

export type PlayedMap = Readonly<Record<string, Played>>;

type Store = Pick<Storage, "getItem" | "setItem">;

const browserStore = (): Store | null => {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
};

export function parsePlayed(text: string | null): PlayedMap {
  if (!text) return {};
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return {};
  }
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return {};
  const out: Record<string, Played> = {};
  for (const [id, entry] of Object.entries(raw)) {
    if (typeof entry !== "object" || entry === null) continue;
    const { at, version } = entry as Record<string, unknown>;
    if (typeof at !== "number" || !Number.isFinite(at)) continue;
    out[id] = { at, version: typeof version === "string" ? version : null };
  }
  return out;
}

/** Called as a game opens. Never throws: a full storage loses only this. */
export function notePlayed(
  id: string,
  version: string,
  now: number = Date.now(),
  store: Store | null = browserStore()
): void {
  try {
    if (!store) return;
    const played = parsePlayed(store.getItem(PLAYED_KEY));
    store.setItem(
      PLAYED_KEY,
      JSON.stringify({ ...played, [id]: { at: now, version } })
    );
  } catch {
    // Private mode or full: the console just won't say Continue.
  }
}
