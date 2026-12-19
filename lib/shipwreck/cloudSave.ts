/**
 * Shipwreck in the site's account (lib/account): the one save key, read
 * through the game's own load (`loadSaveResult`: older shapes, back-filled
 * stickers), so what loading does by itself is never a change. Two devices
 * that both played are joined: finds, stars, stickers and ships sunk the way
 * two tabs are joined (`persistSave`), and the endings seen, paints, styles
 * and What ifs of either kept (this device's where both chose). Pure.
 *
 * Left out: `shipwreck:walk-seen` (1.15's flag, folded into the save on
 * load) and the corrupt-save backups (`shipwreck:v1:corrupt:*`, this
 * device's own). The photo album is in IndexedDB and stays on the device.
 */

import type { Bundle, CloudGame } from "@/lib/account/cloudGame";
import { buildOf } from "@/lib/account/cloudSave";
import {
  SAVE_KEY,
  SAVE_SHIP_IDS,
  SAVE_VERSION,
  type ShipwreckSave,
  type StorageLike,
  foundOf,
  loadSaveResult,
  parseSaveSalvaging,
  persistSave,
  stickersOf,
  withProvenStickers,
} from "./save";
import { SHIPWRECK_VERSION } from "./version";

/** A storage that holds only `text` as the save (nothing else is read). */
function storageOf(text: string | undefined): StorageLike {
  let value = text;
  return {
    getItem: (key) => (key === SAVE_KEY ? (value ?? null) : null),
    setItem: (key, next) => {
      if (key === SAVE_KEY) value = next;
    },
    removeItem: () => undefined,
  };
}

interface Loaded {
  save: ShipwreckSave;
  newer: boolean;
}

/** The save as the game would load it; null when it can't be read at all. */
function loadedOf(bundle: Bundle): Loaded | null {
  const text = bundle[SAVE_KEY];
  if (text !== undefined) {
    // The game would back an unreadable save up and start fresh: that
    // fresh game is not this save.
    try {
      if (!parseSaveSalvaging(JSON.parse(text))) return null;
    } catch {
      return null;
    }
  }
  const { save, newer } = loadSaveResult(0, storageOf(text));
  return { save, newer };
}

/** The save less the device's own settings (sound, speed, camera). */
function normalize(bundle: Bundle): unknown {
  const loaded = loadedOf(bundle);
  if (!loaded) return null;
  const rest: Partial<ShipwreckSave> = { ...loaded.save };
  delete rest.settings;
  return rest;
}

const count = (save: ShipwreckSave) => ({
  sunk: save.sunk?.length ?? 0,
  finds: SAVE_SHIP_IDS.reduce((n, ship) => n + foundOf(save, ship).length, 0),
  stars: Object.values(save.stars ?? {}).reduce((n, s) => n + s, 0),
  stickers: stickersOf(save).length,
  endings: save.seen.endings.length,
});

/** Ships sunk, finds, stars, stickers and endings seen: each only grows. */
function progressOf(bundle: Bundle): number {
  const loaded = loadedOf(bundle);
  if (!loaded) return 0;
  const { sunk, finds, stars, stickers, endings } = count(loaded.save);
  return sunk + finds + stars + stickers + endings;
}

/** Nothing played and nothing made: no progress, paint, style or What if. */
function isUntouched(bundle: Bundle): boolean {
  if (bundle[SAVE_KEY] === undefined) return true;
  const loaded = loadedOf(bundle);
  if (!loaded) return false;
  const { save } = loaded;
  return (
    progressOf(bundle) === 0 &&
    !save.seen.realNight &&
    save.lastWhatIf.length === 0 &&
    !save.whatIfByShip &&
    !save.liveryByShip &&
    !save.styleByShip
  );
}

function isNewer(bundle: Bundle): boolean {
  const text = bundle[SAVE_KEY];
  if (text === undefined) return false;
  try {
    const raw: unknown = JSON.parse(text);
    return (
      typeof raw === "object" &&
      raw !== null &&
      typeof (raw as { v?: unknown }).v === "number" &&
      (raw as { v: number }).v > SAVE_VERSION
    );
  } catch {
    return false;
  }
}

/**
 * Both games joined: this device's save, with the other's finds, stars,
 * stickers and ships sunk merged in exactly as another tab's are
 * (`persistSave`), then the endings seen and the "seen" marks of either,
 * and the other's paints, styles and What ifs for the ships this device
 * never set. Null when either can't be read or is a newer build's.
 */
function merge(mine: Bundle, theirs: Bundle): Bundle | null {
  if (mine[SAVE_KEY] === undefined || theirs[SAVE_KEY] === undefined)
    return null;
  const here = loadedOf(mine);
  const there = loadedOf(theirs);
  if (!here || !there || here.newer || there.newer) return null;
  const storage = storageOf(JSON.stringify(there.save));
  const persisted = persistSave(here.save, storage, 0);
  if (!persisted.ok) return null;
  const a = persisted.save;
  const b = there.save;
  const endings = [...a.seen.endings];
  for (const e of b.seen.endings) if (!endings.includes(e)) endings.push(e);
  const joined: ShipwreckSave = {
    ...a,
    seen: {
      realNight: a.seen.realNight || b.seen.realNight,
      endings,
      ...(a.seen.walked || b.seen.walked ? { walked: true } : {}),
      ...(a.seen.rammed || b.seen.rammed ? { rammed: true } : {}),
      ...(a.seen.styled || b.seen.styled ? { styled: true } : {}),
    },
  };
  if (a.whatIfByShip || b.whatIfByShip)
    joined.whatIfByShip = { ...b.whatIfByShip, ...a.whatIfByShip };
  if (a.liveryByShip || b.liveryByShip)
    joined.liveryByShip = { ...b.liveryByShip, ...a.liveryByShip };
  if (a.styleByShip || b.styleByShip)
    joined.styleByShip = { ...b.styleByShip, ...a.styleByShip };
  return { [SAVE_KEY]: JSON.stringify(withProvenStickers(joined)) };
}

export const SHIPWRECK_CLOUD: CloudGame = {
  slug: "shipwreck",
  build: buildOf(SHIPWRECK_VERSION),
  keys: [SAVE_KEY],
  normalize,
  isUntouched,
  progressOf,
  merge,
  isNewer,
};
