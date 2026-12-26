"use client";

/** The saved progress as one shared store, read after the page wakes up. */
import { useSyncExternalStore } from "react";
import { applyAdopted } from "@/lib/account/deviceSave";
import { BUG_SAFARI_CLOUD } from "@/lib/bug-safari/cloudSave";
import { type Progress } from "@/lib/bug-safari/progress";
import {
  loadProgress,
  NAME_KEY,
  SAVE_KEY,
  saveProgress,
  type Store,
} from "@/lib/bug-safari/save";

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
    const save = store.getItem(SAVE_KEY);
    return save === null ? null : `${store.getItem(NAME_KEY) ?? ""}\n${save}`;
  } catch {
    return null;
  }
}

/**
 * Storage has the last word, looked at every time. On a shared iPad it can
 * change unseen (a copy got back on /account, a page kept in the back-forward
 * cache while a sibling signed in elsewhere), and an old memory joined into
 * it would put one child's bugs in another's book.
 */
export function readProgress(): Progress {
  const store = storage();
  if (!current) applyAdopted(BUG_SAFARI_CLOUD);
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

/**
 * The account's game was put in storage: play on with it, right where the
 * child is, instead of loading the page again under their finger.
 */
export function reloadProgress(): void {
  applyAdopted(BUG_SAFARI_CLOUD);
  tellAll();
}

function subscribe(listener: () => void): () => void {
  // Back from another page of the site: a copy got back there is in storage
  // already, and must not be written again over what is played from now on.
  if (listeners.size === 0) applyAdopted(BUG_SAFARI_CLOUD);
  listeners.add(listener);
  // Another tab found something, or this page was asleep: look again.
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
