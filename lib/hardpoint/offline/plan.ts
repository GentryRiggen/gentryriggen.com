/**
 * Offline play (0.85.0): what the settings say about the files saved for
 * it, and which saved files a newer build no longer uses. Pure.
 */

export type OfflineState =
  /** No offline play here (a dev build, or a browser without workers). */
  | { kind: "off" }
  | { kind: "checking" }
  | { kind: "saving"; done: number; total: number }
  /** The connection went mid-way: it carries on when it is back. */
  | { kind: "waiting"; done: number; total: number }
  | { kind: "failed"; done: number; total: number }
  | { kind: "ready"; total: number };

/** The folders of saved files a build owns, so an old one's can go. */
export const SAVED_PREFIXES: readonly string[] = [
  "/hardpoint/art/",
  "/hardpoint/grounds/",
  "/hardpoint/voice/",
  "/hardpoint/film/",
];

/**
 * Saved paths under `SAVED_PREFIXES` that this build's list doesn't have:
 * pictures from an older art folder, clips of lines that changed.
 */
export function stalePaths(
  saved: readonly string[],
  wanted: readonly string[]
): string[] {
  const keep = new Set(wanted);
  return saved.filter(
    (path) =>
      SAVED_PREFIXES.some((prefix) => path.startsWith(prefix)) &&
      !keep.has(path)
  );
}

/** A count as people write it: 2,196. */
const count = (n: number) => n.toLocaleString("en-US");

/** What the settings say, or null when there is nothing to say. */
export function offlineWords(state: OfflineState): string | null {
  switch (state.kind) {
    case "off":
      return null;
    case "checking":
      return "Checking what's saved for offline play.";
    case "saving":
      return `Saving for offline play: ${count(state.done)} of ${count(state.total)}. Keep the game open.`;
    case "waiting":
      if (state.total === 0) {
        return "Offline play saves the game once you're online.";
      }
      return `No connection. ${count(state.done)} of ${count(state.total)} saved; the rest saves when you're back online.`;
    case "failed":
      return `${count(state.done)} of ${count(state.total)} saved for offline play. Some didn't save.`;
    case "ready":
      return "Ready to play offline. Every picture and voice is saved on this device.";
  }
}
