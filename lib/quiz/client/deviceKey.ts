/** What this iPad was given when it was paired: all it ever keeps. */
export const DEVICE_KEY = "quiz:device:v1";

/** For a browser that keeps nothing: it lasts until the page is closed. */
let kept: string | null = null;

export function readDeviceKey(): string | null {
  try {
    return window.localStorage.getItem(DEVICE_KEY) ?? kept;
  } catch {
    return kept;
  }
}

export function saveDeviceKey(key: string | null): void {
  kept = key;
  try {
    if (key === null) window.localStorage.removeItem(DEVICE_KEY);
    else window.localStorage.setItem(DEVICE_KEY, key);
  } catch {
    // `kept` has it.
  }
}
