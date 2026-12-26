"use client";

/** The saved progress as one shared store, read after the page wakes up. */
import { useSyncExternalStore } from "react";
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
const listeners = new Set<() => void>();
const tellAll = () => listeners.forEach((listener) => listener());

export function readProgress(): Progress {
  current ??= loadProgress(storage());
  return current;
}

export function writeProgress(next: Progress): void {
  current = saveProgress(storage(), next);
  tellAll();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab found something: join it in, and write nothing back.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== SAVE_KEY && e.key !== NAME_KEY) return;
    if (e.newValue === null) return;
    current = loadProgress(storage());
    tellAll();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Null until the page has woken up, so the server's page matches. */
export function useProgress(): Progress | null {
  return useSyncExternalStore(subscribe, readProgress, () => null);
}
