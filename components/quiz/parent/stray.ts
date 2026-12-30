// There is one finger. When something else has come under it, the next tap may
// be the second half of a double one, meant for what was there before.

const SETTLE_MS = 500;
/** Longer for a worry: marked by mistake, it would never be read. */
export const LOOK_MS = 700;

let movedAt = -Infinity;

/** Other things are, or may be, under the finger from now on. */
export const moved = () => {
  movedAt = Date.now();
};

export function isStray(within = SETTLE_MS): boolean {
  const ago = Date.now() - movedAt;
  // Below 0 the clock was set back, and that must not lock anything.
  return ago >= 0 && ago < within;
}

/** Does something that puts other buttons under the finger. */
export function swap(change: () => void) {
  if (isStray()) return;
  moved();
  change();
}
