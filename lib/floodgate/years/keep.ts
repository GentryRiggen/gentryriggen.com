/**
 * The town being looked after now, `localStorage["floodgate:years:v1"]`, on
 * this device only, like the land it stands on (`land.ts`: as it is, under
 * "years", and as the year began, under "dawn"). A finished town goes into the
 * save (`progress.ts`).
 */
import { HALF } from "../grid";
import { forgetLand, loadLand, saveLand } from "../land";
import { BOON_IDS, THING_IDS, WANT_IDS, type Field } from "../types";
import type { Put } from "./bridge";
import { YEARS } from "./floods";
import { newHad, type Newcomer, type YearsHad } from "./run";
import { SEEDS } from "./seeds";

const KEY = "floodgate:years:v1";

const isObject = (x: unknown): x is Record<string, unknown> =>
  typeof x === "object" && x !== null && !Array.isArray(x);
const isCount = (x: unknown, most: number): x is number =>
  typeof x === "number" && Number.isInteger(x) && x >= 0 && x <= most;
const isSome = (x: unknown, most: number): x is number =>
  typeof x === "number" && Number.isFinite(x) && x >= 0 && x <= most;

const isOn = (x: unknown): x is number =>
  typeof x === "number" && Math.abs(x) < HALF;
const isPut = (x: unknown): x is Put =>
  isObject(x) && isOn(x.x) && isOn(x.z) && isOn(x.yaw);

/** Null for anything that isn't a game of this version's valleys. */
export function parseHad(text: string | null): YearsHad | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text ?? "null");
  } catch {
    return null;
  }
  if (!isObject(raw)) return null;
  const { seed, year, past, boons, grown, now, thanks, bridge } = raw;
  if (!SEEDS.some((one) => one.seed === seed)) return null;
  if (!isCount(year, YEARS) || year < 1) return null;
  const gone = year - 1;
  const lists = [past, boons, grown];
  if (!lists.every((list) => Array.isArray(list) && list.length === gone))
    return null;
  const drops = (past as unknown[]).filter((n) => isCount(n, 3));
  const helps = BOON_IDS.filter((id) => (boons as unknown[]).includes(id));
  const places = (grown as unknown[]).flatMap((one): Newcomer[] => {
    if (!isObject(one)) return [];
    if (one.want === "bridge") return [{ plot: -1, want: "bridge" }];
    if (!isCount(one.plot, 40)) return [];
    const thing = THING_IDS.find((id) => id === one.thing);
    if (thing) return [{ plot: one.plot, thing }];
    const want = WANT_IDS.find((id) => id === one.want);
    return want ? [{ plot: one.plot, want }] : [];
  });
  if (drops.length !== gone || places.length !== gone) return null;
  if (gone > 0 && helps.length === 0) return null;
  const had: YearsHad = {
    ...newHad(seed as number),
    year,
    past: drops as YearsHad["past"],
    boons: (boons as unknown[]).filter((id): id is (typeof helps)[number] =>
      (helps as readonly unknown[]).includes(id)
    ),
    grown: places,
    // Neither was there before 2.1.
    ...(isCount(thanks, 999) && { thanks }),
    ...(isPut(bridge) && { bridge }),
  };
  if (!isObject(now)) return had;
  const { earthLeft, landLeft, tries, wet } = now;
  const isWhole =
    isSome(earthLeft, 9999) &&
    isSome(landLeft, 9999) &&
    isCount(tries, 9999) &&
    isCount(wet, 9999);
  return isWhole ? { ...had, now: { earthLeft, landLeft, tries, wet } } : had;
}

function storage(): Storage | null {
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

/**
 * What this tab last read or wrote. Anything else there is another tab's: that
 * one keeps the town from then on, or one tab's year would lie on the other's
 * land.
 */
let mine: string | null = null;

export function readYears(): YearsHad | null {
  try {
    mine = storage()?.getItem(KEY) ?? null;
    return parseHad(mine);
  } catch {
    return null;
  }
}

/** `isDawn`: a year begins, and this is the land to go back to all year. */
export function keepYears(had: YearsHad, field: Field, isDawn: boolean): void {
  try {
    const store = storage();
    if (!store || store.getItem(KEY) !== mine) return;
    const text = JSON.stringify(had);
    store.setItem(KEY, text);
    mine = text;
  } catch {
    // Storage is off or full: it lasts for this visit, land and all.
    return;
  }
  saveLand("years", field);
  if (isDawn) saveLand("dawn", field);
}

export function forgetYears(): void {
  mine = null;
  try {
    storage()?.removeItem(KEY);
  } catch {
    // There was nothing to forget.
  }
  forgetLand("years");
  forgetLand("dawn");
}

export const yearsLand = () => ({
  now: loadLand("years"),
  dawn: loadLand("dawn"),
});
