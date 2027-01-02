"use client";

import { useSyncExternalStore } from "react";
import { noteCloudStartedOver } from "@/components/account/cloudSync";
import { applyAdopted } from "@/lib/account/deviceSave";
import { TATTLETALE_CLOUD } from "@/lib/tattletale/cloudSave";
import { ALBUM_KEY } from "@/lib/tattletale/inside/album";
import {
  keepSave,
  loadSave,
  newSave,
  type Save,
  SAVE_KEY,
  startOver as clear,
} from "@/lib/tattletale/save";

/** The save as one shared store, read once the page is awake. */

let current: Save | null = null;
/** What storage held when `current` was last read or written. */
let known: string | null = null;
const listeners = new Set<() => void>();
const tellAll = () => listeners.forEach((listener) => listener());

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function stored(store: Storage | null): string | null {
  try {
    return store?.getItem(SAVE_KEY) ?? null;
  } catch {
    return null;
  }
}

/**
 * Storage has the last word, looked at every time. On a shared iPad it can
 * change unseen (a copy got back on /account, another tab, the account's game
 * arriving), and an old memory joined into it would put one child's marks in
 * another's game.
 */
export function readSave(): Save {
  const store = storage();
  if (!current) applyAdopted(TATTLETALE_CLOUD);
  const now = stored(store);
  if (!current || (now !== null && now !== known)) {
    current = store ? loadSave(store) : newSave();
    known = stored(store);
  }
  return current;
}

/** Give it what `readSave` just said, plus the news. */
export function writeSave(next: Save): void {
  const store = storage();
  current = store ? keepSave(store, next) : next;
  known = stored(store);
  tellAll();
}

/** Stars for one of the album's pages, if it is more than it had. */
export function earn(page: string, stars: number): void {
  const save = readSave();
  if ((save.stars[page] ?? 0) < stars)
    writeSave({ ...save, stars: { ...save.stars, [page]: stars } });
}

/** Everything back to the start, in the account too. */
export function startOver(): void {
  const store = storage();
  current = store ? clear(store) : newSave();
  known = stored(store);
  try {
    store?.removeItem(ALBUM_KEY);
  } catch {
    // Then the photos stay, with no stars to show them by.
  }
  noteCloudStartedOver("tattletale");
  tellAll();
}

/**
 * The account's game was put in storage: play on with it, right where the
 * player is, instead of loading the page again in the middle of a round.
 */
export function reloadSave(): void {
  applyAdopted(TATTLETALE_CLOUD);
  current = null;
  tellAll();
}

function subscribe(listener: () => void): () => void {
  // Back from another page of the site: a copy got back there is in storage
  // already, and must not be written again over what is played from now on.
  if (listeners.size === 0) applyAdopted(TATTLETALE_CLOUD);
  listeners.add(listener);
  // Another tab won something, or this page was asleep: look again.
  window.addEventListener("storage", listener);
  window.addEventListener("pageshow", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
    window.removeEventListener("pageshow", listener);
  };
}

/** Null until the page has woken up, so the server's page matches. */
export const useSave = (): Save | null =>
  useSyncExternalStore(subscribe, readSave, () => null);
