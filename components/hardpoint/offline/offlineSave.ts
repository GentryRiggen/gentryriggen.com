"use client";

import { useSyncExternalStore } from "react";
import { isServiceWorkerAllowed } from "@/components/game-kit/useGameServiceWorker";
import { type OfflineState, stalePaths } from "@/lib/hardpoint/offline/plan";

/**
 * Offline play (0.85.0). The worker (public/hardpoint-sw.js) keeps whatever
 * the page loads; this saves everything else up front, so a battle played
 * with no signal never meets a blank card or a silent commander: every file
 * in /hardpoint/offline.json, fetched through the worker, a few at a time.
 * It runs once a load (production only), carries on when the connection
 * comes back, and drops files an older build saved. Best effort: the game
 * plays online whatever happens here.
 */

const LIST_URL = "/hardpoint/offline.json";
/** Fetches at once: quick on wifi, gentle on everything else. */
const AT_ONCE = 4;
/** How long to wait for the worker to take over the page. */
const CONTROL_MS = 20_000;

const OFF: OfflineState = { kind: "off" };
let state: OfflineState = OFF;
const listeners = new Set<() => void>();
let running: Promise<void> | null = null;

function set(next: OfflineState): void {
  state = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Where offline play stands, for the settings. */
export function useOfflineState(): OfflineState {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => OFF
  );
}

/** For e2e. */
export function offlineState(): OfflineState {
  return state;
}

/** Starts saving (once: a call while it runs does nothing). */
export function startOfflineSave(): void {
  if (running) return;
  running = save()
    .catch(() => set({ kind: "off" }))
    .finally(() => {
      running = null;
    });
}

const abs = (path: string) => new URL(path, window.location.origin).href;

/** Resolves true once the worker controls this page. */
async function whenControlled(): Promise<boolean> {
  const sw = navigator.serviceWorker;
  const timeout = new Promise<boolean>((resolve) =>
    window.setTimeout(() => resolve(false), CONTROL_MS)
  );
  const controlled = (async () => {
    await sw.ready;
    if (sw.controller) return true;
    return new Promise<boolean>((resolve) =>
      sw.addEventListener("controllerchange", () => resolve(true), {
        once: true,
      })
    );
  })();
  return Promise.race([controlled, timeout]);
}

async function loadList(): Promise<string[] | null> {
  try {
    const response = await fetch(LIST_URL);
    if (!response.ok) return null;
    const data: unknown = await response.json();
    if (typeof data !== "object" || data === null) return null;
    const files = (data as { files?: unknown }).files;
    if (!Array.isArray(files)) return null;
    return files.filter(
      (file): file is string =>
        typeof file === "string" && file.startsWith("/hardpoint")
    );
  } catch {
    return null;
  }
}

/** The files not saved yet. */
async function missingOf(files: readonly string[]): Promise<string[]> {
  const missing: string[] = [];
  for (let i = 0; i < files.length; i += 100) {
    const batch = files.slice(i, i + 100);
    const hits = await Promise.all(
      batch.map((file) => caches.match(abs(file)).then(Boolean))
    );
    batch.forEach((file, j) => {
      if (!hits[j]) missing.push(file);
    });
  }
  return missing;
}

/** Drops saved files this build no longer lists. */
async function prune(files: readonly string[]): Promise<void> {
  try {
    for (const name of await caches.keys()) {
      if (!name.startsWith("hardpoint-")) continue;
      const cache = await caches.open(name);
      const saved = (await cache.keys()).map(
        (request) => new URL(request.url).pathname
      );
      for (const path of stalePaths(saved, files)) {
        await cache.delete(abs(path));
      }
    }
  } catch {
    // Old files only cost space.
  }
}

/**
 * Code and fonts the first screens didn't load: the card gallery, the
 * Walker's end, every face of the fonts, and the What's new page. Loading
 * them through the worker is what saves them.
 */
function warmCode(): void {
  void import("../faction/CardGallery").catch(() => undefined);
  void import("../cinema/doom/film").catch(() => undefined);
  try {
    document.fonts.forEach((font) => {
      if (font.status === "unloaded") font.load().catch(() => undefined);
    });
  } catch {
    // The fonts fall back to the system's.
  }
  navigator.serviceWorker.controller?.postMessage({
    type: "CACHE_URLS",
    urls: [abs("/hardpoint/versions")],
  });
}

/** Fetches `files` through the worker, a few at a time. */
async function fetchAll(
  files: readonly string[],
  onSaved: () => void
): Promise<"done" | "offline"> {
  let next = 0;
  let isOffline = false;
  async function pull(): Promise<void> {
    while (!isOffline && next < files.length) {
      const file = files[next++];
      try {
        const response = await fetch(file);
        // Read it whole: the worker stores what the network sends.
        await response.arrayBuffer();
        if (response.ok) onSaved();
      } catch {
        if (!navigator.onLine) isOffline = true;
      }
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, pull));
  return isOffline ? "offline" : "done";
}

function resumeWhenOnline(): void {
  window.addEventListener("online", () => startOfflineSave(), { once: true });
}

async function save(): Promise<void> {
  if (
    !isServiceWorkerAllowed() ||
    !("serviceWorker" in navigator) ||
    typeof caches === "undefined"
  ) {
    set(OFF);
    return;
  }
  if (state.kind !== "saving") set({ kind: "checking" });
  if (!(await whenControlled())) {
    set(OFF);
    return;
  }
  // Ask the phone to keep it all.
  void navigator.storage?.persist?.().catch(() => false);
  warmCode();
  const files = await loadList();
  if (!files || files.length === 0) {
    set({ kind: "waiting", done: 0, total: 0 });
    resumeWhenOnline();
    return;
  }
  await prune(files);
  const total = files.length;
  const missing = await missingOf(files);
  if (missing.length === 0) {
    set({ kind: "ready", total });
    return;
  }
  let done = total - missing.length;
  set({ kind: "saving", done, total });
  let shownAt = 0;
  const outcome = await fetchAll(missing, () => {
    done += 1;
    // A few updates a second, not one a file.
    const now = Date.now();
    if (now - shownAt > 250) {
      shownAt = now;
      set({ kind: "saving", done, total });
    }
  });
  // The worker's writes land just after the answers: count again.
  await new Promise((resolve) => window.setTimeout(resolve, 1_000));
  const left = (await missingOf(files)).length;
  const saved = total - left;
  if (left === 0) {
    set({ kind: "ready", total });
  } else if (outcome === "offline" || !navigator.onLine) {
    set({ kind: "waiting", done: saved, total });
    resumeWhenOnline();
  } else {
    set({ kind: "failed", done: saved, total });
  }
}
