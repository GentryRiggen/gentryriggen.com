/**
 * The save, `localStorage["tides-out:v1"]`. Read with care and never thrown
 * away: anything unknown is dropped, an unreadable save is set aside under
 * its own key, and two tabs' saves are joined, so a flag won stays won. A
 * change to its shape needs a migration here.
 */
import { CAR_IDS, type CarId, type ColorId, type WhoId } from "./cars";
import { cleanPieces } from "./far/pieces";
import { hasCar } from "./lands/prizes";
import { LEVEL_IDS } from "./lands/types";
import { JOB_IDS, SEA_IDS, SECRET_IDS } from "./ids";
import {
  cleanLook,
  lookOf,
  TUNE_IDS,
  TUNE_START,
  TUNE_TOP,
  type CarLook,
  type Tune,
} from "./looks";
import {
  BUILD_SLOTS,
  joinProgress,
  newProgress,
  type Builds,
  type Progress,
} from "./progress";
import { cleanMending } from "./titanic/mending";

export const SAVE_KEY = "tides-out:v1";
export const DAMAGED_KEY = "tides-out:v1:damaged";
/**
 * 2 (game 2.0): any car, each with its own look, and three dials for free,
 * where 1 had one buggy with parts to buy. 3 (2.3): how much of the Titanic is
 * mended; without it, none of her is. 4 (2.4): what has been got in the lands;
 * left out, nothing yet. 5 (3.0): the pieces of the cars to find; left out,
 * none yet. 6 (4.0): the best time for each level in the lands, and four more
 * lands; left out, no time yet.
 */
export const SAVE_SCHEMA = 6;

export type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);

const whole = (x: unknown, most: number): number =>
  typeof x === "number" && Number.isFinite(x) && x > 0
    ? Math.min(most, Math.floor(x))
    : 0;

function counts<K extends string>(
  raw: unknown,
  ids: readonly K[],
  most: number
): Partial<Record<K, number>> {
  const out: Partial<Record<K, number>> = {};
  if (!isObject(raw)) return out;
  for (const id of ids) {
    const n = whole(raw[id], most);
    if (n) out[id] = n;
  }
  return out;
}

function bests(raw: unknown): Progress["best"] {
  const out: Progress["best"] = {};
  if (!isObject(raw)) return out;
  for (const id of JOB_IDS) {
    const n = raw[id];
    if (typeof n === "number" && Number.isFinite(n) && n >= 0 && n < 1e7)
      out[id] = Math.round(n * 100) / 100;
  }
  return out;
}

const some = <T extends string>(raw: unknown, ids: readonly T[]): T[] =>
  Array.isArray(raw) ? ids.filter((id) => raw.includes(id)) : [];

/** A save's text as progress, or null when it can't be read at all. */
export function parseSave(text: string): Progress | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (!isObject(raw)) return null;
  const fresh = newProgress();
  const secrets = some(raw.secrets, SECRET_IDS);
  const builds = buildsIn(raw.builds);
  const pieces = cleanPieces(raw.pieces);
  const lands = landsIn(raw.lands);
  return {
    earned: whole(raw.earned, 1e7),
    stars: counts(raw.stars, JOB_IDS, 3),
    best: bests(raw.best),
    secrets,
    seen: some(raw.seen, SEA_IDS),
    flips: whole(raw.flips, 1e7),
    car:
      CAR_IDS.find((id) => id === raw.car && hasCar({ pieces, lands }, id)) ??
      fresh.car,
    looks: looksIn(raw),
    tune: tuneIn(raw),
    titanic: cleanMending(raw.titanic),
    lands,
    pieces,
    ...(builds && { builds }),
  };
}

function landsIn(raw: unknown): Progress["lands"] {
  const out: Progress["lands"] = {};
  if (!isObject(raw)) return out;
  for (const id of LEVEL_IDS) {
    const got = raw[id];
    if (!isObject(got)) continue;
    const { best } = got;
    out[id] = {
      quick: got.quick === true,
      gnome: got.gnome === true,
      ...(typeof best === "number" &&
        best > 0 &&
        best < 1e5 && { best: Math.round(best * 10) / 10 }),
    };
  }
  return out;
}

function buildsIn(raw: unknown): Builds | undefined {
  if (!isObject(raw)) return undefined;
  const out: Builds = {};
  for (const id of CAR_IDS) {
    const list = raw[id];
    if (!Array.isArray(list)) continue;
    const clean = Array.from({ length: BUILD_SLOTS }, (_, i) =>
      isObject(list[i]) ? cleanLook(list[i], id) : null
    );
    if (clean.some(Boolean)) out[id] = clean;
  }
  return Object.keys(out).length ? out : undefined;
}

/** The first game's paints, as two of today's. */
const OLD_PAINTS: Readonly<Record<string, readonly [ColorId, ColorId]>> = {
  sunset: ["sunset", "vanilla"],
  teal: ["lagoon", "mango"],
  cream: ["vanilla", "sunset"],
  cherry: ["cherry", "snow"],
  lime: ["lime", "midnight"],
  midnight: ["midnight", "mango"],
  violet: ["grape", "bubblegum"],
  hotpink: ["flamingo", "midnight"],
};

function looksIn(raw: Record<string, unknown>): Progress["looks"] {
  const out: Partial<Record<CarId, CarLook>> = {};
  if (isObject(raw.looks))
    for (const id of CAR_IDS)
      if (isObject(raw.looks[id])) out[id] = cleanLook(raw.looks[id], id);
  // The buggy of a save from before there were any others.
  const { look } = raw;
  if (!isObject(look) || out.buggy) return out;
  const own = lookOf("buggy");
  const [a, b] = OLD_PAINTS[String(look.paint)] ?? [own.a, own.b];
  const clean = cleanLook(
    { ...own, a, b, who: look.driver as WhoId, roof: look.topper },
    "buggy"
  );
  if (JSON.stringify(clean) !== JSON.stringify(own)) out.buggy = clean;
  return out;
}

function tuneIn(raw: Record<string, unknown>): Tune {
  const dial = (x: unknown, or: number) =>
    typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= TUNE_TOP
      ? x
      : or;
  if (isObject(raw.tune)) {
    const t = raw.tune;
    return Object.fromEntries(
      TUNE_IDS.map((id) => [id, dial(t[id], TUNE_START[id])])
    ) as Tune;
  }
  if (!isObject(raw.parts)) return TUNE_START;
  // Parts paid for stay as good as they were.
  const { engine, tyres, springs } = raw.parts;
  const had = (x: unknown, or: number) => Math.max(or, dial(x, 0));
  return {
    speed: had(engine, TUNE_START.speed),
    grip: had(tyres, TUNE_START.grip),
    bounce: had(springs, TUNE_START.bounce),
  };
}

/** Written by a newer game than this one can keep whole. */
export function isNewerSave(text: string): boolean {
  try {
    const raw: unknown = JSON.parse(text);
    return (
      isObject(raw) &&
      typeof raw.schema === "number" &&
      raw.schema > SAVE_SCHEMA
    );
  } catch {
    return false;
  }
}

export const saveText = (progress: Progress): string =>
  JSON.stringify({ schema: SAVE_SCHEMA, ...progress });

export function loadProgress(store: Store): Progress {
  try {
    const text = store.getItem(SAVE_KEY);
    if (text !== null) {
      const progress = parseSave(text);
      if (!progress) store.setItem(DAMAGED_KEY, text);
      return progress ?? newProgress();
    }
  } catch {
    // Storage is off or full: play on without a save.
  }
  return newProgress();
}

/** Writes progress, joined with whatever another tab saved meanwhile. */
export function saveProgress(store: Store, progress: Progress): Progress {
  let joined = progress;
  try {
    const text = store.getItem(SAVE_KEY);
    // A newer game's save: this old page plays on, and leaves it be.
    if (text !== null && isNewerSave(text)) return joined;
    const there = text === null ? null : parseSave(text);
    if (there) joined = joinProgress(progress, there);
    store.setItem(SAVE_KEY, saveText(joined));
  } catch {
    // Storage is off or full: play on without a save.
  }
  return joined;
}

/** Start over: the one thing that makes a save smaller. */
export function clearProgress(store: Store): Progress {
  try {
    store.setItem(SAVE_KEY, saveText(newProgress()));
  } catch {
    // Storage is off: there was nothing to clear.
  }
  return newProgress();
}
