import { hasOwn } from "@/lib/game-kit/compat";
import { joinStars, type Stars, starsFrom } from "./book";
import { HOUSE_IDS } from "./house";
import { KINDS } from "./kinds";
import { CLUE_KINDS, newMemory } from "./memory";
import { NIGHTS } from "./nights";
import { NO_MARKS, type Marks } from "./story";
import type { HouseId, KindId, Memory } from "./types";

/** What is kept on the device. Nothing here is ever taken away. */

export const SAVE_KEY = "tattletale:v1";
const BACKUP_KEY = "tattletale:v1:backup";

/** One house: its nights, and what Gran has learned about you in it. */
export interface Stay {
  /** The furthest night you have got to, from 1. */
  reached: number;
  /** By night. */
  marks: Record<number, Marks>;
  memory: Memory;
  /** Rounds played here. */
  rounds: number;
}

/**
 * v1 (to 0.9) was Gran's house alone, with its nights at the top. v2 (0.10) has
 * a stay in each house. A house that this build doesn't know is from a later
 * one, and that has a later `v`.
 */
export interface Save {
  v: 2;
  houses: Record<HouseId, Stay>;
  /** Where you were last. */
  house: HouseId;
  /** Rounds played, anywhere: the first few get a little help. */
  rounds: number;
  /** The album: what you have been, and how well (book.ts). Since 0.18. */
  stars: Stars;
}

const newStay = (): Stay => ({
  reached: 1,
  marks: {},
  memory: newMemory(),
  rounds: 0,
});

const everywhere = (stay: (id: HouseId) => Stay): Save["houses"] =>
  Object.fromEntries(HOUSE_IDS.map((id) => [id, stay(id)])) as Save["houses"];

export const newSave = (): Save => ({
  v: 2,
  houses: everywhere(newStay),
  house: "gran",
  rounds: 0,
  stars: {},
});

const isRecord = (o: unknown): o is Record<string, unknown> =>
  typeof o === "object" && o !== null && !Array.isArray(o);

const num = (o: unknown, a: number, b: number, or: number): number =>
  typeof o === "number" && Number.isFinite(o)
    ? Math.max(a, Math.min(b, o))
    : or;

function memoryFrom(o: unknown): Memory {
  const out = newMemory();
  if (!isRecord(o)) return out;
  if (isRecord(o.trust))
    for (const k of CLUE_KINDS) out.trust[k] = num(o.trust[k], 0.2, 1.2, 1);
  if (isRecord(o.been))
    for (const [k, n] of Object.entries(o.been))
      if (hasOwn(KINDS, k)) out.been[k as KindId] = num(n, 0, 3, 0);
  if (isRecord(o.hid))
    for (const [k, n] of Object.entries(o.hid).slice(0, 40))
      if (/^\d:\d\d?$/.test(k)) out.hid[k] = num(n, 0, 3, 0);
  if (Array.isArray(o.pocket))
    out.pocket = o.pocket.filter(
      (k): k is KindId => typeof k === "string" && hasOwn(KINDS, k)
    );
  out.knowsSecret = o.knowsSecret === true;
  return out;
}

/** Makes the best of whatever is there; null when nothing can be made of it. */
export function parseSave(raw: string | null): Save | null {
  if (raw === null) return newSave();
  let o: unknown;
  try {
    o = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(o)) return null;
  // v1 is a stay at Gran's, and nothing else.
  const { houses } = o;
  const gran = isRecord(houses) ? null : stayFrom(o);
  const rounds = Math.round(num(o.rounds, 0, 1e6, 0));
  return {
    v: 2,
    houses: everywhere((id) =>
      gran && id === "gran"
        ? gran
        : stayFrom(isRecord(houses) ? houses[id] : null)
    ),
    house: HOUSE_IDS.find((id) => id === o.house) ?? "gran",
    rounds,
    stars: starsFrom(o.stars),
  };
}

function stayFrom(o: unknown): Stay {
  if (!isRecord(o)) return newStay();
  const marks: Stay["marks"] = {};
  if (isRecord(o.marks))
    for (const n of NIGHTS) {
      const m = o.marks[n];
      if (isRecord(m))
        marks[n] = {
          never: m.never === true,
          fooled: m.fooled === true,
          home: m.home === true,
        };
    }
  return {
    reached: Math.round(num(o.reached, 1, NIGHTS.length, 1)),
    marks,
    memory: memoryFrom(o.memory),
    rounds: Math.round(num(o.rounds, 0, 1e6, 0)),
  };
}

/** Written by a later version of the game than this one. */
export function isNewerSave(raw: string | null): boolean {
  try {
    const o: unknown = JSON.parse(raw ?? "null");
    return isRecord(o) && Number(o.v) > newSave().v;
  } catch {
    return false;
  }
}

/** Two tabs, or a save and a round: nothing won is lost. */
export function join(mine: Save, theirs: Save): Save {
  return {
    v: 2,
    houses: everywhere((id) => joinStay(mine.houses[id], theirs.houses[id])),
    house: mine.house,
    rounds: Math.max(mine.rounds, theirs.rounds),
    stars: joinStars(mine.stars, theirs.stars),
  };
}

function joinStay(mine: Stay, theirs: Stay): Stay {
  const marks: Stay["marks"] = {};
  for (const n of NIGHTS) {
    const a = mine.marks[n] ?? NO_MARKS;
    const b = theirs.marks[n] ?? NO_MARKS;
    if (mine.marks[n] || theirs.marks[n])
      marks[n] = {
        never: a.never || b.never,
        fooled: a.fooled || b.fooled,
        home: a.home || b.home,
      };
  }
  return {
    reached: Math.max(mine.reached, theirs.reached),
    marks,
    memory: mine.memory,
    rounds: Math.max(mine.rounds, theirs.rounds),
  };
}

export function loadSave(store: Storage): Save {
  let raw: string | null = null;
  try {
    raw = store.getItem(SAVE_KEY);
  } catch {
    return newSave();
  }
  const save = parseSave(raw);
  if (save) return save;
  try {
    store.setItem(BACKUP_KEY, raw!);
  } catch {
    // No room for a copy: the game still opens.
  }
  return newSave();
}

/**
 * Writes, keeping whatever another tab has won meanwhile. An old page left
 * open never writes over a later version's save: it would lose what it can't
 * read.
 */
export function keepSave(store: Storage, save: Save): Save {
  const all = join(save, loadSave(store));
  try {
    if (isNewerSave(store.getItem(SAVE_KEY))) return all;
    store.setItem(SAVE_KEY, JSON.stringify(all));
  } catch {
    // Full or private: it lasts as long as the page.
  }
  return all;
}

export function startOver(store: Storage): Save {
  const save = newSave();
  try {
    store.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // As above.
  }
  return save;
}

/** A round is over: what it won, and what she takes from it. */
export function afterRound(
  save: Save,
  house: HouseId,
  night: number,
  won: Marks,
  isWin: boolean,
  memory: Memory
): { save: Save; fresh: Marks } {
  const stay = save.houses[house];
  const had = stay.marks[night] ?? NO_MARKS;
  const fresh: Marks = {
    never: won.never && !had.never,
    fooled: won.fooled && !had.fooled,
    home: won.home && !had.home,
  };
  const now: Stay = {
    reached: isWin
      ? Math.max(stay.reached, Math.min(NIGHTS.length, night + 1))
      : stay.reached,
    marks: {
      ...stay.marks,
      [night]: {
        never: had.never || won.never,
        fooled: had.fooled || won.fooled,
        home: had.home || won.home,
      },
    },
    memory,
    rounds: stay.rounds + 1,
  };
  return {
    fresh,
    save: {
      ...save,
      house,
      houses: { ...save.houses, [house]: now },
      rounds: save.rounds + 1,
    },
  };
}
