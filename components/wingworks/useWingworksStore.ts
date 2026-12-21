"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "zustand";
import { createStore, type StoreApi } from "zustand/vanilla";
import useVisibilityPause from "@/components/game-kit/useVisibilityPause";
import {
  newDesign,
  placePart,
  swapCockpit,
  removePart,
  rotatePart,
  type PlaneDesign,
} from "@/lib/wingworks/build/design";
import {
  commit,
  historyOf,
  redo as redoHistory,
  undo as undoHistory,
  type History,
} from "@/lib/wingworks/build/history";
import type { JobId } from "@/lib/wingworks/jobs/jobs";
import {
  totalStars as sumStars,
  type DiscoveryId,
} from "@/lib/wingworks/progress/discovery";
import { newlyUnlocked, unlockedParts } from "@/lib/wingworks/progress/unlocks";
import type { CockpitId, PartId } from "@/lib/wingworks/parts/types";
import {
  MAX_NAME_LENGTH,
  emptySave,
  loadSaveChecked,
  writeSave,
  type SaveData,
} from "@/lib/wingworks/save";
import { starterPlane } from "@/lib/wingworks/starter";
import {
  HEARTBEAT_MS,
  LOCK_KEY,
  acquire,
  heldByOther,
  readLock,
  release,
} from "@/lib/wingworks/tabLock";

export interface WingworksStore {
  /** The delivery picked on the board; not saved, so a reload clears it. */
  job: JobId | null;
  setJob(id: JobId | null): void;
  /** Job stars plus discoveries. */
  totalStars: number;
  /** Parts open now: the kit, the stars' tiers and the grandfathered ones. */
  unlocked: ReadonlySet<PartId>;
  /** Parts that opened since the unlock card last showed. */
  pendingUnlocks: PartId[];
  /** Keeps the best stars for a job (0 earns nothing, never lowers). */
  recordJob(id: JobId, stars: 0 | 1 | 2 | 3): void;
  /** Adds discoveries not found before. */
  recordFound(ids: DiscoveryId[]): void;
  /** The unlock card was shown: nothing is pending until more stars. */
  markUnlocksShown(): void;
  /** False until the save has been read on the device (never on the server). */
  ready: boolean;
  /** Another tab is playing: nothing here writes until `takeOver`. */
  locked: boolean;
  /**
   * Nothing here reaches the device: the last write failed (storage full),
   * storage is switched off, or the stored save could not be read or backed
   * up so the game plays on in memory. Another tab holding the save is not
   * a failure (that is `locked`).
   */
  saveFailed: boolean;
  save: SaveData;
  design: PlaneDesign;
  history: History;
  /** Places a part (and its twin with mirror on); false if it doesn't fit. */
  place(part: PartId, owner: string, socket: string): boolean;
  /** Swaps the cockpit (one undo step); false if parts would cross. */
  swapCockpit(to: CockpitId): boolean;
  remove(uid: string): void;
  rotate(uid: string): void;
  undo(): void;
  redo(): void;
  setMirror(on: boolean): void;
  setSound(on: boolean): void;
  selectPlane(id: string): void;
  newPlane(): void;
  copyPlane(id: string): void;
  renamePlane(id: string, name: string): void;
  deletePlane(id: string): void;
  /** The "Play here" button: takes the lock and reads the latest save. */
  takeOver(): void;
  saveNow(): void;
}

interface Internal extends Omit<
  WingworksStore,
  "design" | "totalStars" | "unlocked" | "pendingUnlocks"
> {
  /** Reads the save and takes the lock; returns the cleanup. */
  init(): () => void;
  /** Renews the lock; locks this tab if another has taken over. */
  heartbeat(): void;
}

let counter = 0;
/** Unique enough for ids inside one device's save; no Math.random needed. */
function freshId(prefix: string): string {
  counter += 1;
  return `${prefix}${Date.now().toString(36)}${counter.toString(36)}`;
}

/** One id per tab for the single-writer lock. */
const TAB_ID = freshId("tab");

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function currentOf(save: SaveData): PlaneDesign {
  return save.planes.find((p) => p.id === save.current) ?? save.planes[0];
}

/** The plane's numbered default name: "Plane 2", "Plane 3"... */
function nextName(save: SaveData): string {
  let n = save.planes.length + 1;
  while (save.planes.some((p) => p.name === `Plane ${n}`)) n += 1;
  return `Plane ${n}`;
}

function read(): { save: SaveData; history: History; intact: boolean } {
  const store = storage();
  const got = store
    ? loadSaveChecked(store, Date.now())
    : { data: emptySave(Date.now()), writable: true };
  return {
    save: got.data,
    history: historyOf(currentOf(got.data)),
    intact: got.writable,
  };
}

function createWingworks(): StoreApi<Internal> {
  return createStore<Internal>()((set, get) => {
    const writable = () => get().ready && !get().locked;
    // False when the stored save could not be read or backed up: play on in
    // memory, but never overwrite what is stored.
    let intact = true;

    /** Writes only as the one playing tab: the lock is re-read every time. */
    const mayWrite = (store: Storage | null): store is Storage => {
      if (!store || !writable() || !intact) return false;
      if (heldByOther(store, TAB_ID, Date.now())) {
        set({ locked: true });
        return false;
      }
      return true;
    };

    /** Writes the save and notes whether the device took it. */
    const write = (store: Storage, save: SaveData) => {
      const ok = writeSave(store, save);
      if (get().saveFailed === ok) set({ saveFailed: !ok });
    };

    /** Replaces the save and writes it at once. */
    const setSave = (save: SaveData, extra: Partial<Internal> = {}) => {
      set({ save, ...extra });
      const store = storage();
      if (mayWrite(store)) write(store, save);
    };

    /** A new present for the current plane: into the history and the save. */
    const changeDesign = (history: History) => {
      const { save } = get();
      const d = history.present;
      setSave(
        { ...save, planes: save.planes.map((p) => (p.id === d.id ? d : p)) },
        { history }
      );
    };

    /** Makes `d` current with a fresh history; `planes` is the new shelf. */
    const switchTo = (planes: PlaneDesign[], d: PlaneDesign) => {
      setSave(
        { ...get().save, planes, current: d.id },
        { history: historyOf(d) }
      );
    };

    const setSettings = (patch: Partial<SaveData["settings"]>) => {
      if (!writable()) return;
      const { save } = get();
      setSave({ ...save, settings: { ...save.settings, ...patch } });
    };

    const placeholder = emptySave(0);
    return {
      ready: false,
      locked: false,
      saveFailed: false,
      save: placeholder,
      history: historyOf(currentOf(placeholder)),
      job: null,

      setJob: (id: JobId | null) => set({ job: id }),

      recordJob(id: JobId, stars: 0 | 1 | 2 | 3) {
        if (!writable() || stars === 0) return;
        const { save } = get();
        if ((save.stars[id] ?? 0) >= stars) return;
        setSave({ ...save, stars: { ...save.stars, [id]: stars } });
      },

      recordFound(ids: DiscoveryId[]) {
        if (!writable()) return;
        const { save } = get();
        const fresh = ids.filter((d, i) => {
          return !save.found.includes(d) && ids.indexOf(d) === i;
        });
        if (fresh.length === 0) return;
        setSave({ ...save, found: [...save.found, ...fresh] });
      },

      markUnlocksShown() {
        if (!writable()) return;
        const { save } = get();
        const now = sumStars(save.stars, save.found);
        if (save.shownStars === now) return;
        setSave({ ...save, shownStars: now });
      },

      init() {
        const store = storage();
        const got = store ? acquire(store, TAB_ID, Date.now()) : true;
        const { intact: ok, ...loaded } = read();
        intact = ok;
        set({
          ...loaded,
          ready: true,
          locked: !got,
          saveFailed: !store || !ok,
        });
        if (got) get().saveNow();
        const beat = window.setInterval(get().heartbeat, HEARTBEAT_MS);
        const onStorage = (event: StorageEvent) => {
          if (event.key !== LOCK_KEY || get().locked) return;
          const s = storage();
          const lock = s ? readLock(s) : null;
          if (lock && lock.id !== TAB_ID) set({ locked: true });
        };
        const onPageHide = () => {
          const s = storage();
          if (s) release(s, TAB_ID);
        };
        window.addEventListener("storage", onStorage);
        window.addEventListener("pagehide", onPageHide);
        return () => {
          window.clearInterval(beat);
          window.removeEventListener("storage", onStorage);
          window.removeEventListener("pagehide", onPageHide);
          onPageHide();
        };
      },

      heartbeat() {
        const s = storage();
        if (!s || !get().ready || get().locked) return;
        if (!acquire(s, TAB_ID, Date.now())) set({ locked: true });
      },

      saveNow() {
        const store = storage();
        if (mayWrite(store)) write(store, get().save);
      },

      takeOver() {
        const store = storage();
        if (store) acquire(store, TAB_ID, Date.now(), true);
        const { intact: ok, ...loaded } = read();
        intact = ok;
        set({
          ...loaded,
          ready: true,
          locked: false,
          saveFailed: !store || !ok,
        });
      },

      place(part: PartId, owner: string, socket: string) {
        if (!writable()) return false;
        const { history, save } = get();
        const r = placePart(history.present, part, owner, socket, {
          mirror: save.settings.mirror,
          uid: () => freshId("p"),
          now: Date.now(),
        });
        if (!r.ok) return false;
        changeDesign(commit(history, r.design));
        return true;
      },

      swapCockpit(to: CockpitId) {
        if (!writable()) return false;
        const { history } = get();
        const r = swapCockpit(history.present, to, Date.now());
        if (!r.ok || r.design === history.present) return false;
        changeDesign(commit(history, r.design));
        return true;
      },

      remove(uid: string) {
        if (!writable()) return;
        const { history } = get();
        changeDesign(
          commit(history, removePart(history.present, uid, Date.now()))
        );
      },

      rotate(uid: string) {
        if (!writable()) return;
        const { history } = get();
        changeDesign(
          commit(history, rotatePart(history.present, uid, Date.now()))
        );
      },

      undo() {
        const h = get().history;
        if (writable() && h.past.length > 0) changeDesign(undoHistory(h));
      },

      redo() {
        const h = get().history;
        if (writable() && h.future.length > 0) changeDesign(redoHistory(h));
      },

      setMirror: (on: boolean) => setSettings({ mirror: on }),
      setSound: (on: boolean) => setSettings({ sound: on }),

      selectPlane(id: string) {
        if (!writable()) return;
        const { save } = get();
        const d = save.planes.find((p) => p.id === id);
        if (d && d.id !== save.current) switchTo(save.planes, d);
      },

      newPlane() {
        if (!writable()) return;
        const { save } = get();
        const d = newDesign(freshId("plane-"), nextName(save), Date.now());
        switchTo([...save.planes, d], d);
      },

      copyPlane(id: string) {
        if (!writable()) return;
        const { save } = get();
        const from = save.planes.find((p) => p.id === id);
        if (!from) return;
        const d: PlaneDesign = {
          ...from,
          id: freshId("plane-"),
          name: `${from.name} 2`.slice(0, MAX_NAME_LENGTH),
          parts: from.parts.map((p) => ({ ...p })),
          updatedAt: Date.now(),
        };
        const at = save.planes.indexOf(from) + 1;
        switchTo([...save.planes.slice(0, at), d, ...save.planes.slice(at)], d);
      },

      renamePlane(id: string, name: string) {
        if (!writable()) return;
        const clean = name.trim().slice(0, MAX_NAME_LENGTH).trim();
        if (!clean) return;
        const { save, history } = get();
        // A name is not an undo step: every copy in the history takes it.
        const renamed = (d: PlaneDesign) =>
          d.id === id ? { ...d, name: clean } : d;
        setSave(
          { ...save, planes: save.planes.map(renamed) },
          {
            history: {
              past: history.past.map(renamed),
              present: renamed(history.present),
              future: history.future.map(renamed),
            },
          }
        );
      },

      deletePlane(id: string) {
        if (!writable()) return;
        const { save } = get();
        const at = save.planes.findIndex((p) => p.id === id);
        if (at < 0) return;
        const rest = save.planes.filter((p) => p.id !== id);
        if (rest.length === 0) {
          const d = starterPlane(freshId("plane-"), Date.now());
          switchTo([d], d);
        } else if (save.current === id) {
          switchTo(rest, rest[Math.min(at, rest.length - 1)]);
        } else {
          setSave({ ...save, planes: rest });
        }
      },
    };
  });
}

/**
 * The hangar's state: the save, the current plane's undo history and the
 * tab lock. Every change is written to localStorage at once (a reload or a
 * crash mid-build loses nothing), and again when the page hides.
 */
export default function useWingworksStore(): WingworksStore {
  const [store] = useState(createWingworks);
  const s = useStore(store);
  useEffect(() => store.getState().init(), [store]);
  useVisibilityPause({ onPersist: s.saveNow, onVisible: s.heartbeat });
  const { save } = s;
  const total = sumStars(save.stars, save.found);
  const unlocked = useMemo(
    () => unlockedParts(total, save.extraParts),
    [total, save.extraParts]
  );
  return {
    ...s,
    design: s.history.present,
    totalStars: total,
    unlocked,
    // A part already open for good (a 0.3 plane's jet) is never new.
    pendingUnlocks: newlyUnlocked(save.shownStars, total).filter(
      (p) => !save.extraParts.includes(p)
    ),
  };
}
