"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  SAVE_KEY,
  emptySave,
  loadSave,
  writeSave,
  type LoadResult,
  type SaveData,
  type SaveNotice,
} from "@/lib/hardpoint/save";
import { catchUpContracts } from "@/lib/hardpoint/contracts/contracts";
import { catchUpSeason } from "@/lib/hardpoint/seasons/catchUp";
import { hardpointNow } from "@/lib/hardpoint/seasons/clock";
import { setItemFirst } from "@/lib/hardpoint/telemetry/room";
import {
  HEARTBEAT_MS,
  LOCK_KEY,
  type Lock,
  acquire,
  heldByOther,
  readLock,
  release,
} from "@/lib/hardpoint/tabLock";

/**
 * The save as a tiny external store, read once after mount (never during
 * render, so the static page hydrates with the empty save) and written on
 * every change. The battle writes without re-rendering the page (`quiet`).
 *
 * One tab plays at a time (docs/games/foundation.md, "Saves and multiple
 * tabs"): this tab holds a heartbeat lock while it plays, and a tab that
 * finds a fresh lock shows "open in another tab" and never writes. Before
 * every write the stored text is re-read: if another tab wrote since we
 * last looked, its save is adopted instead of written over.
 */
const SERVER_SNAPSHOT = emptySave();

interface StoreState {
  save: SaveData;
  loaded: boolean;
  /** Another tab is playing: this one shows a screen and never saves. */
  locked: boolean;
  /**
   * Locked at load by a lock that may be a dead page's (0.65.2): nothing is
   * said until its holder proves alive by renewing it.
   */
  checking: boolean;
  notice: SaveNotice | null;
  /** Scrap paid back when the save was read (0.61.0), for the notice. */
  refund: number;
  /** Bumped when another tab's save is adopted (the battle remounts). */
  epoch: number;
  /**
   * Changes are written (0.24.0: Start over and the fresh-start offer
   * hide when they can't stick, e.g. a newer build's save).
   */
  writable: boolean;
}

const INITIAL: StoreState = {
  save: SERVER_SNAPSHOT,
  loaded: false,
  locked: false,
  checking: false,
  notice: null,
  refund: 0,
  epoch: 0,
  writable: false,
};

let state: StoreState = INITIAL;
/** Notices of a planned change, not damage: shown once, then gone. */
const ANNOUNCED: readonly SaveNotice[] = [
  "retired",
  "factions",
  "ladders",
  "biggerDecks",
  "training",
  "refund",
];
const DAMAGED: readonly SaveNotice[] = ["reset", "repaired", "decksReset"];
let writable = false;
/** The save was loaded damaged, and nobody has asked yet. */
let isDamageNews = false;
/** What storage held when this tab last read or wrote the save. */
let lastRaw: string | null = null;
const listeners = new Set<() => void>();

function newTabId(): string {
  try {
    return crypto.randomUUID();
  } catch {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  }
}

/** This tab's id for the single-writer lock. */
const TAB_ID = newTabId();

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function readRaw(): string | null {
  try {
    return storage()?.getItem(SAVE_KEY) ?? null;
  } catch {
    return null;
  }
}

function set(patch: Partial<StoreState>, quiet = false) {
  state = { ...state, ...patch };
  if (!quiet) listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Loads the latest stored save (another tab may have changed it). */
function adoptStored(bumpEpoch: boolean) {
  const result = loadSave(hardpointNow());
  writable = result.writable;
  lastRaw = readRaw();
  set({
    save: result.save,
    notice: result.notice ?? state.notice,
    refund: result.notice ? result.refund : state.refund,
    epoch: bumpEpoch ? state.epoch + 1 : state.epoch,
    writable,
  });
  storeMigrated(result);
}

/**
 * How long a lock found at load gets to show its holder is alive: a live tab
 * renews it every `HEARTBEAT_MS`.
 */
export const LOCK_CHECK_MS = HEARTBEAT_MS + 1000;

/**
 * A lock found at load, checked again (0.65.2). On a phone the page is often
 * reloaded under you (iOS drops a busy page and loads it again, or an update
 * does) with no `pagehide`, leaving its own last heartbeat behind: that lock
 * is never renewed, so this page simply carries on.
 */
function recheck(found: Lock | null) {
  const store = storage();
  if (!store || !state.locked || !state.checking) return;
  const lock = readLock(store);
  const isLeftBehind =
    !!lock && !!found && lock.id === found.id && lock.at === found.at;
  if (heldByOther(store, TAB_ID, Date.now()) && !isLeftBehind)
    set({ checking: false });
  else takeOver();
}

function load() {
  if (state.loaded) return;
  const store = storage();
  if (store && heldByOther(store, TAB_ID, Date.now())) {
    const found = readLock(store);
    set({ loaded: true, locked: true, checking: true });
    window.setTimeout(() => recheck(found), LOCK_CHECK_MS);
    return;
  }
  if (store) acquire(store, TAB_ID, Date.now());
  const result = loadSave(hardpointNow());
  writable = result.writable;
  isDamageNews = result.notice !== null && DAMAGED.includes(result.notice);
  lastRaw = readRaw();
  set({
    save: result.save,
    loaded: true,
    notice: result.notice,
    refund: result.refund,
    writable,
  });
  storeMigrated(result);
}

/**
 * A migrated save (runs retired, decks joined factions, Scrap paid back) is
 * stored now, so its notice shows once rather than on every load until the
 * first change.
 */
function storeMigrated({ notice, save }: LoadResult) {
  if (notice && ANNOUNCED.includes(notice)) write(save);
}

/**
 * Writes `save` unless this tab may not: false when another tab wrote since
 * we last looked (its save is adopted instead).
 */
function write(save: SaveData): boolean {
  if (!state.loaded || state.locked || !writable) return true;
  if (readRaw() !== lastRaw) {
    adoptStored(true);
    return false;
  }
  if (writeSave(save)) {
    lastRaw = readRaw();
    if (state.notice === "unsaved") set({ notice: null }, true);
  } else if (state.notice !== "unsaved") {
    set({ notice: "unsaved" }, true);
  }
  return true;
}

/** Hides the save notice (an announced one is already written). */
function dismissNotice() {
  if (state.notice !== "unsaved" && state.notice !== "newer") {
    set({ notice: null });
  }
}

/**
 * The season clock, while the game stays open (0.21.0): a season that has
 * just ended is applied and written (loading applies it too). So are the
 * day's and the week's contracts (0.80.0).
 */
export function catchUpHardpointSeason() {
  if (!state.loaded || state.locked) return;
  const now = hardpointNow();
  const next = catchUpContracts(catchUpSeason(state.save, now), now);
  if (next === state.save) return;
  set({ save: next });
  write(next);
}

/**
 * Renews the lock; locks this tab out if another has taken over. A locked
 * tab whose holder has gone (closed, or dropped by the phone) takes over by
 * itself (0.65.2), rather than asking.
 */
function heartbeat() {
  const store = storage();
  if (!store || !state.loaded) return;
  if (state.locked) {
    if (!state.checking && !heldByOther(store, TAB_ID, Date.now())) takeOver();
    return;
  }
  if (!acquire(store, TAB_ID, Date.now())) {
    set({ locked: true });
    return;
  }
  catchUpHardpointSeason();
}

/** A `storage` event from another tab. */
function handleStorage(key: string | null) {
  const store = storage();
  if (!store || !state.loaded) return;
  if (key === LOCK_KEY) {
    const lock = readLock(store);
    if (!state.locked && lock && lock.id !== TAB_ID) set({ locked: true });
    // Renewed while we waited to see: its tab is alive after all.
    else if (state.checking && lock && lock.id !== TAB_ID)
      set({ checking: false });
  } else if (key === SAVE_KEY && !state.locked) {
    adoptStored(true);
  }
}

/** "Play here": takes the lock and loads the latest save. */
function takeOver() {
  const store = storage();
  if (store) acquire(store, TAB_ID, Date.now(), true);
  set({ locked: false, checking: false, loaded: true }, true);
  adoptStored(true);
}

/** Gives the lock back (page hiding) so the next page load can take it. */
function releaseLock() {
  const store = storage();
  if (store) release(store, TAB_ID);
}

/** Test seam: forget what was loaded so the next mount reads storage again. */
export function resetHardpointSaveStore(): void {
  releaseLock();
  writable = false;
  isDamageNews = false;
  lastRaw = null;
  set(INITIAL);
}

/** Was the save damaged when it was loaded? Says so once. */
export function hearOfDamage(): boolean {
  const isNews = isDamageNews;
  isDamageNews = false;
  return isNews;
}

export function currentHardpointSave(): SaveData {
  return state.save;
}

/**
 * The save as text, for the player's account; null while this tab may not
 * speak for the device (not read yet, another tab plays, or it can't be
 * written).
 */
export function hardpointSaveText(): string | null {
  return state.loaded && !state.locked && writable
    ? JSON.stringify(state.save)
    : null;
}

/**
 * Puts the account's save in place of this device's, as if another tab had
 * written it. False when it couldn't be stored: nothing has changed then.
 */
export function adoptHardpointSave(text: string): boolean {
  const store = storage();
  if (!store || hardpointSaveText() === null || readRaw() !== lastRaw)
    return false;
  try {
    setItemFirst(store, SAVE_KEY, text);
  } catch {
    return false;
  }
  // The whole game is back: it is damaged no more.
  if (state.notice && DAMAGED.includes(state.notice))
    set({ notice: null }, true);
  adoptStored(true);
  return true;
}

export function useHardpointSave() {
  const store = useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL
  );

  useEffect(() => {
    load();
    const beat = window.setInterval(heartbeat, HEARTBEAT_MS);
    const onStorage = (event: StorageEvent) => handleStorage(event.key);
    const onVisible = () => {
      if (document.visibilityState === "visible") heartbeat();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("pagehide", releaseLock);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(beat);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("pagehide", releaseLock);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  /**
   * Replaces the save and writes it. `quiet`: no re-render (battle moves).
   * False when it didn't take: another tab plays, or wrote first (its save
   * is shown instead).
   */
  const commit = useCallback((next: SaveData, quiet = false): boolean => {
    if (state.locked) return false;
    set({ save: next }, true);
    // Another tab's newer save was adopted instead: show that one.
    if (!write(next)) return false;
    if (!quiet) set({});
    return true;
  }, []);

  /** Writes what is held now (on hide, pagehide and before an update). */
  const persist = useCallback(() => {
    write(state.save);
  }, []);

  return {
    save: store.save,
    isLoaded: store.loaded,
    isLocked: store.locked,
    /** Locked, but not yet sure the other tab is alive: say nothing yet. */
    isLockChecking: store.checking,
    notice: store.notice,
    refund: store.refund,
    epoch: store.epoch,
    isWritable: store.writable,
    commit,
    persist,
    takeOver,
    dismissNotice,
  };
}
