"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import {
  emptySave,
  loadSave,
  writeSave,
  type SaveData,
} from "@/lib/hardpoint/save";

/**
 * The save as a tiny external store, read once after mount (never during
 * render, so the static page hydrates with the empty save) and written on
 * every change. The battle writes without re-rendering the page (`quiet`).
 */
const SERVER_SNAPSHOT = emptySave();
let current: SaveData = SERVER_SNAPSHOT;
let writable = false;
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function load() {
  if (loaded) return;
  const result = loadSave(Date.now());
  current = result.save;
  writable = result.writable;
  loaded = true;
  emit();
}

/** Test seam: forget what was loaded so the next mount reads storage again. */
export function resetHardpointSaveStore(): void {
  current = SERVER_SNAPSHOT;
  writable = false;
  loaded = false;
  emit();
}

export function currentHardpointSave(): SaveData {
  return current;
}

export function useHardpointSave() {
  const save = useSyncExternalStore(
    subscribe,
    () => current,
    () => SERVER_SNAPSHOT
  );
  const isLoaded = useSyncExternalStore(
    subscribe,
    () => loaded,
    () => false
  );

  useEffect(load, []);

  /** Replaces the save and writes it. `quiet`: no re-render (battle moves). */
  const commit = useCallback((next: SaveData, quiet = false) => {
    current = next;
    if (loaded && writable) writeSave(next);
    if (!quiet) emit();
  }, []);

  /** Writes what is held now (on hide, pagehide and before an update). */
  const persist = useCallback(() => {
    if (loaded && writable) writeSave(current);
  }, []);

  return { save, isLoaded, commit, persist };
}
