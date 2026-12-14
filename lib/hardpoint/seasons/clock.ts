/**
 * Hardpoint's clock (0.21.0): the device's, moved only by the test hooks
 * and tests, so the season rules read one injectable now. Real time keeps
 * flowing from wherever it was set.
 */
let offsetMs = 0;

export function hardpointNow(): number {
  return Date.now() + offsetMs;
}

/** Sets the clock to `ms`; it then keeps ticking in real time. */
export function setHardpointNow(ms: number): void {
  offsetMs = ms - Date.now();
}

export function resetHardpointClock(): void {
  offsetMs = 0;
}
