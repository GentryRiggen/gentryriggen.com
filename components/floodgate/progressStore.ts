"use client";

/** The saved progress as one shared store, read after the page wakes up. */
import { useSyncExternalStore } from "react";
import { noteCloudStartedOver } from "@/components/account/cloudSync";
import { applyAdopted } from "@/lib/account/deviceSave";
import { FLOODGATE_CLOUD } from "@/lib/floodgate/cloudSave";
import { forgetAllLand } from "@/lib/floodgate/land";
import type { Progress } from "@/lib/floodgate/progress";
import {
  clearProgress,
  loadProgress,
  SAVE_KEY,
  saveProgress,
  type Store,
} from "@/lib/floodgate/save";

/** Where storage is switched off, the game still plays, for this visit. */
const NOWHERE: Store = {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
};

function storage(): Store {
  try {
    return window.localStorage ?? NOWHERE;
  } catch {
    return NOWHERE;
  }
}

let current: Progress | null = null;
/** What storage held when `current` was last read or written. */
let known: string | null = null;
const listeners = new Set<() => void>();
const tellAll = () => listeners.forEach((listener) => listener());

function stored(store: Store): string | null {
  try {
    return store.getItem(SAVE_KEY);
  } catch {
    return null;
  }
}

/**
 * Storage has the last word, looked at every time. On a shared iPad it can
 * change unseen (a copy got back on /account, a page kept in the back-forward
 * cache while a sibling signed in elsewhere), and an old memory joined into
 * it would put one child's finds in another's valley.
 */
export function readProgress(): Progress {
  const store = storage();
  if (!current) applyAdopted(FLOODGATE_CLOUD);
  const now = stored(store);
  if (!current || (now !== null && now !== known)) {
    current = loadProgress(store);
    known = stored(store);
  }
  return current;
}

/** Give it what `readProgress` just said, plus the news. */
export function writeProgress(next: Progress): void {
  const store = storage();
  current = saveProgress(store, next);
  known = stored(store);
  tellAll();
}

/** Everything back to the start, on the account and in the ground too. */
export function startOver(): void {
  const store = storage();
  current = clearProgress(store);
  known = stored(store);
  forgetAllLand();
  noteCloudStartedOver("floodgate");
  tellAll();
}

/**
 * The account's game was put in storage: play on with it, right where the
 * player is, instead of loading the page again under their finger.
 */
export function reloadProgress(): void {
  applyAdopted(FLOODGATE_CLOUD);
  tellAll();
}

function subscribe(listener: () => void): () => void {
  // Back from another page of the site: a copy got back there is in storage
  // already, and must not be written again over what is played from now on.
  if (listeners.size === 0) applyAdopted(FLOODGATE_CLOUD);
  listeners.add(listener);
  // Another tab did something, or this page was asleep: look again.
  window.addEventListener("storage", listener);
  window.addEventListener("pageshow", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
    window.removeEventListener("pageshow", listener);
  };
}

/** Null until the page has woken up, so the server's page matches. */
export function useProgress(): Progress | null {
  return useSyncExternalStore(subscribe, readProgress, () => null);
}
