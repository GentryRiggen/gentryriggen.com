/** How far you have got with Bones, on this device. */
const KEY = "tattletale:museum:v1";
/** Past this he gets no quicker. */
const MOST = 9;

export function levelNow(): number {
  try {
    const at = JSON.parse(localStorage.getItem(KEY) ?? "{}") as unknown;
    const { level } = (at ?? {}) as { level?: unknown };
    return typeof level === "number" && level >= 0
      ? Math.min(MOST, Math.round(level))
      : 0;
  } catch {
    return 0;
  }
}

/** One quicker when you win, and one slower when you don't. */
export function levelAfter(isWon: boolean): void {
  try {
    const level = Math.max(0, Math.min(MOST, levelNow() + (isWon ? 1 : -1)));
    localStorage.setItem(KEY, JSON.stringify({ level }));
  } catch {
    // Full, or not allowed: then he is always as slow as at first.
  }
}
