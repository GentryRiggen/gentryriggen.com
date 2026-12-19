"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { applyAdopted } from "@/lib/account/deviceSave";
import { SHIPWRECK_CLOUD } from "./cloudSave";
import {
  emptySave,
  loadSaveResult,
  persistSave,
  type ShipwreckSave,
} from "./save";

/**
 * The save as a tiny external store. It is read once after mount (never
 * during render, so the static page matches on hydration: the server
 * snapshot is the empty save) and written by `persist`, which the root
 * passes to useVisibilityPause({ onPersist }). `persist` merges each
 * ship's finds with the stored save's (another tab's) and adopts them.
 */
const SERVER_SNAPSHOT = emptySave();
let current: ShipwreckSave = SERVER_SNAPSHOT;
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
  // A game just taken from the account goes in before the save is read
  // (the page it replaced may have saved its own as it went).
  applyAdopted(SHIPWRECK_CLOUD);
  const result = loadSaveResult(Date.now());
  current = result.save;
  writable = result.writable;
  loaded = true;
  emit();
}

/**
 * The save as it stands right now (after the first load, the stored one),
 * for effects that run in the same commit as the load, before React has
 * re-rendered with it.
 */
export function currentShipwreckSave(): ShipwreckSave {
  return current;
}

/** Test seam: forget what was loaded so the next mount reads storage again. */
export function resetSaveStore(): void {
  current = SERVER_SNAPSHOT;
  writable = false;
  loaded = false;
  emit();
}

export function useShipwreckSave() {
  const save = useSyncExternalStore(
    subscribe,
    () => current,
    () => SERVER_SNAPSHOT
  );

  useEffect(load, []);

  const persist = useCallback(() => {
    if (!loaded || !writable) return;
    // Another tab's finds are merged in (and kept here too); a newer
    // build's save that appeared since loading is never written over.
    const r = persistSave(current);
    if (r.newer) writable = false;
    if (r.save !== current) {
      current = r.save;
      emit();
    }
  }, []);

  const update = useCallback((next: (s: ShipwreckSave) => ShipwreckSave) => {
    current = next(current);
    emit();
  }, []);

  return { save, update, persist };
}
