/**
 * Room for the game's own saves (0.95.0). Battle records waiting to be sent
 * (./queue.ts) share the browser's storage with them and matter less, so
 * when a save doesn't fit, the queue goes and the save is tried once more.
 * On its own, so lib/hardpoint/save.ts needs nothing else from telemetry.
 */

export const QUEUE_KEY = "hardpoint:records:v1";

interface RoomStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

/** Drops every waiting record; false when there were none (or can't). */
export function dropWaitingRecords(storage: RoomStorage): boolean {
  try {
    if (!storage.removeItem || storage.getItem(QUEUE_KEY) === null) {
      return false;
    }
    storage.removeItem(QUEUE_KEY);
    return true;
  } catch {
    return false;
  }
}

/** `setItem` that the queue gives way to. Throws as `setItem` does. */
export function setItemFirst(
  storage: RoomStorage,
  key: string,
  value: string
): void {
  try {
    storage.setItem(key, value);
  } catch (error) {
    if (!dropWaitingRecords(storage)) throw error;
    storage.setItem(key, value);
  }
}
