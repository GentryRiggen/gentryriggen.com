/**
 * The land as the player left it, one text per valley in localStorage
 * (`floodgate:land:v1:<valley>`), on this device only: it is far too big for
 * the account's save. What is kept is how the ground differs from the valley
 * as it comes; the water isn't, it runs again soon enough.
 */
import { N } from "./grid";
import { underOf } from "./sim";
import { NEAT } from "./sim/state";
import {
  STUFF,
  VALLEY_IDS,
  type Field,
  type Stuff,
  type ValleyId,
} from "./types";

const KEY = "floodgate:land:v1:";
/** The flood years have their own two: see `years/keep.ts`. */
export type LandId = ValleyId | "years" | "dawn";
const LAND_IDS: readonly LandId[] = [...VALLEY_IDS, "dawn", "years"];
const keyOf = (land: LandId) => KEY + land;

const CELLS = N * N;
/** Heights are kept to this part of a unit: finer than a finger can tell. */
const FINE = 64;
/** Steps for how hard the ground is, 0 to 1. */
const HARDS = 15;
const STUFFS = Object.keys(STUFF).length;

interface Kept {
  /** Which ground it differs from: `stampOf`. */
  readonly stamp: number;
  /** When it was saved, so the oldest can make room. */
  readonly at: number;
  /** Three packed lists: heights, stuff, hard. */
  readonly rise: string;
  readonly stuff: string;
  readonly hard: string;
  /** Since 1.1: where it was cut finely, so those walls go on standing. */
  readonly neat?: string;
}

/** A cheap mark of a valley's own shape: a new shape gives another one. */
function stampOf(first: Float32Array): number {
  let h = 7;
  // Every eighth cell of every eighth row.
  for (let z = 4; z < N; z += 8)
    for (let x = 4; x < N; x += 8)
      h = (Math.imul(h, 31) + Math.round(first[z * N + x] * 8)) | 0;
  return h;
}

/**
 * Small whole numbers as text. Each is written as its step from the one
 * before, and a run of no steps as its length, so untouched land costs next
 * to nothing and dug land about a byte a cell.
 */
function pack(list: Int16Array): string {
  const bytes: number[] = [];
  const put = (n: number) => {
    let left = n;
    while (left > 127) {
      bytes.push((left & 127) | 128);
      left >>>= 7;
    }
    bytes.push(left);
  };
  let before = 0;
  let run = 0;
  for (let i = 0; i < list.length; i += 1) {
    const step = list[i] - before;
    before = list[i];
    if (step === 0) {
      run += 1;
      continue;
    }
    if (run) put(run * 2 + 1);
    run = 0;
    // Up is even, down is odd; then one more bit says it is no run.
    put((step > 0 ? step * 2 : -step * 2 - 1) * 2);
  }
  if (run) put(run * 2 + 1);
  let text = "";
  for (let i = 0; i < bytes.length; i += 4096)
    text += String.fromCharCode(...bytes.slice(i, i + 4096));
  return btoa(text);
}

/** Back again; null if it isn't a whole valley's worth. */
function unpack(packed: unknown): Int16Array | null {
  if (typeof packed !== "string") return null;
  const text = atob(packed);
  const list = new Int16Array(CELLS);
  let at = 0;
  let value = 0;
  let i = 0;
  while (i < text.length) {
    let n = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = text.charCodeAt(i);
      i += 1;
      n |= (byte & 127) << shift;
      shift += 7;
    } while (byte > 127 && i < text.length && shift < 28);
    let many = 1;
    if (n & 1) many = n >>> 1;
    else {
      const step = n >>> 1;
      value += step & 1 ? -(step + 1) / 2 : step / 2;
    }
    if (at + many > CELLS) return null;
    list.fill(value, at, at + many);
    at += many;
  }
  return at === CELLS ? list : null;
}

/** Made by the player (or by lava and water), even where the height is as it was. */
const isMade = (stuff: number) =>
  stuff === STUFF.heap || stuff === STUFF.stone || stuff === STUFF.basalt;

function keep(field: Field): Kept | null {
  const rise = new Int16Array(CELLS);
  const stuff = new Int16Array(CELLS);
  const hard = new Int16Array(CELLS);
  const neat = Int16Array.from(underOf(field).dug, (n) => (n > 1 ? n : 0));
  let isTouched = false;
  let lastHard = 0;
  for (let i = 0; i < CELLS; i += 1) {
    rise[i] = Math.round((field.ground[i] - field.first[i]) * FINE);
    if (rise[i] || isMade(field.stuff[i])) {
      stuff[i] = field.stuff[i] + 1;
      lastHard = Math.round(field.hard[i] * HARDS);
      if (rise[i]) isTouched = true;
    }
    // Not looked at where the land is as it was, so it needn't break a run.
    hard[i] = lastHard;
  }
  if (!isTouched) return null;
  return {
    stamp: stampOf(field.first),
    at: Date.now(),
    rise: pack(rise),
    stuff: pack(stuff),
    hard: pack(hard),
    ...(neat.some(Boolean) && { neat: pack(neat) }),
  };
}

function storage(): Storage | null {
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

function read(store: Storage, valley: LandId): Kept | null {
  try {
    const raw = JSON.parse(store.getItem(keyOf(valley)) ?? "null");
    return raw && typeof raw === "object" ? (raw as Kept) : null;
  } catch {
    return null;
  }
}

/** Forgets the land kept longest, but not `valley`'s. False: none left. */
function makeRoom(store: Storage, valley: LandId): boolean {
  let oldest: LandId | null = null;
  let since = Infinity;
  for (const id of LAND_IDS) {
    if (id === valley || store.getItem(keyOf(id)) === null) continue;
    const at = Number(read(store, id)?.at) || 0;
    if (at < since) [oldest, since] = [id, at];
  }
  if (!oldest) return false;
  store.removeItem(keyOf(oldest));
  return true;
}

/** Takes a few milliseconds: on leaving, and now and then, not every frame. */
export function saveLand(valley: LandId, field: Field): void {
  const store = storage();
  if (!store) return;
  const kept = keep(field);
  if (!kept) return forgetLand(valley);
  const text = JSON.stringify(kept);
  try {
    for (;;) {
      try {
        store.setItem(keyOf(valley), text);
        return;
      } catch (error) {
        // Full: another valley's land makes room, the oldest first.
        if (!makeRoom(store, valley)) throw error;
      }
    }
  } catch {
    // Still no room, or storage is off: this land lasts for this visit.
  }
}

/** Gives what puts the land back on a field just made; null if none is kept. */
export function loadLand(valley: LandId): ((field: Field) => void) | null {
  const store = storage();
  const kept = store && read(store, valley);
  if (!kept) return null;
  let lists: (Int16Array | null)[];
  let neat: Int16Array | null = null;
  try {
    neat = unpack(kept.neat);
    lists = [unpack(kept.rise), unpack(kept.stuff), unpack(kept.hard)];
  } catch {
    lists = [null];
  }
  const [rise, stuff, hard] = lists;
  if (!rise || !stuff || !hard) {
    forgetLand(valley);
    return null;
  }
  return (field) => {
    // Another shape since: the old digging would be nonsense on it.
    if (kept.stamp !== stampOf(field.first)) return forgetLand(valley);
    const { dug } = underOf(field);
    for (let i = 0; i < CELLS; i += 1) {
      if (neat && neat[i] > 1) dug[i] = Math.min(neat[i], 1 + NEAT);
      if (stuff[i] < 1 || stuff[i] > STUFFS) continue;
      // The sea is there already: its top stays where it was.
      const top = field.ground[i] + field.water[i];
      const ground = Math.max(field.bed[i], field.first[i] + rise[i] / FINE);
      field.ground[i] = ground;
      if (field.water[i] > 0) field.water[i] = Math.max(0, top - ground);
      field.stuff[i] = (stuff[i] - 1) as Stuff;
      field.hard[i] = Math.min(1, Math.max(0, hard[i] / HARDS));
    }
  };
}

export function forgetLand(valley: LandId): void {
  try {
    storage()?.removeItem(keyOf(valley));
  } catch {
    // Storage is off: there was nothing to forget.
  }
}

export const forgetAllLand = (): void => LAND_IDS.forEach(forgetLand);
