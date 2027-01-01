"use client";

import { useSyncExternalStore } from "react";
import {
  keepSave,
  loadSave,
  newSave,
  type Save,
  startOver as clear,
} from "@/lib/tattletale/save";

/** The save as one shared store, read once the page is awake. */

let current: Save | null = null;
const listeners = new Set<() => void>();
const tellAll = () => listeners.forEach((listener) => listener());

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function readSave(): Save {
  const store = storage();
  current ??= store ? loadSave(store) : newSave();
  return current;
}

export function writeSave(next: Save): void {
  const store = storage();
  current = store ? keepSave(store, next) : next;
  tellAll();
}

export function startOver(): void {
  const store = storage();
  current = store ? clear(store) : newSave();
  tellAll();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab won something.
  const again = () => {
    current = null;
    listener();
  };
  window.addEventListener("storage", again);
  window.addEventListener("pageshow", again);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", again);
    window.removeEventListener("pageshow", again);
  };
}

/** Null until the page has woken up, so the server's page matches. */
export const useSave = (): Save | null =>
  useSyncExternalStore(subscribe, readSave, () => null);
