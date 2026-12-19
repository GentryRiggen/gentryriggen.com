/**
 * Your contracts as the save keeps them (0.80.0, `SaveData.contracts`), the
 * UTC days and weeks they run on, and reading them back. Pure.
 */

import { isFactionId } from "../battle/factions";
import {
  type Contract,
  type ContractKind,
  DAILY_SLOTS,
  isTemplateId,
  termsOf,
} from "./catalog";

export interface ContractsState {
  /** Up to `DAILY_SLOTS` dailies, oldest first. */
  daily: Contract[];
  /** This week's, or null once it is finished (or before the first). */
  weekly: Contract | null;
  /** The UTC day and week last dealt for (-1: never, first sight). */
  lastDay: number;
  lastWeek: number;
  /** The UTC day of the last swap (-1: never). */
  swapDay: number;
  /** Contracts finished, ever. */
  done: number;
}

export const NO_CONTRACTS: ContractsState = {
  daily: [],
  weekly: null,
  lastDay: -1,
  lastWeek: -1,
  swapDay: -1,
  done: 0,
};

export const DAY_MS = 86_400_000;
const WEEK_DAYS = 7;
/** 1 January 1970 was a Thursday: three days on from a Monday. */
const EPOCH_WEEKDAY = 3;

/** The UTC day `nowMs` falls on, counted from 1 January 1970. */
export function dayOf(nowMs: number): number {
  return Math.floor(nowMs / DAY_MS);
}

/** The UTC week (from Monday 00:00) `nowMs` falls in. */
export function weekOf(nowMs: number): number {
  return Math.floor((dayOf(nowMs) + EPOCH_WEEKDAY) / WEEK_DAYS);
}

/** When the next UTC day starts: the next daily, if a slot is free. */
export function nextDayAt(nowMs: number): number {
  return (dayOf(nowMs) + 1) * DAY_MS;
}

/** When this UTC week ends (next Monday 00:00): a new weekly. */
export function weekEndsAt(nowMs: number): number {
  return ((weekOf(nowMs) + 1) * WEEK_DAYS - EPOCH_WEEKDAY) * DAY_MS;
}

/** Contracts held: the weekly (if any) then the dailies. */
export function heldContracts(state: ContractsState): Contract[] {
  return state.weekly ? [state.weekly, ...state.daily] : [...state.daily];
}

const BIG = 1e9;
const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const intIn = (v: unknown, lo: number, hi: number, fallback: number) =>
  typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi
    ? v
    : fallback;

/**
 * A stored contract, or null. Its target and pay are the catalog's (an old
 * or edited one can't pay more than the build says).
 */
function parseContract(v: unknown, kind: ContractKind): Contract | null {
  if (!isObj(v) || !isTemplateId(v.template)) return null;
  if (typeof v.id !== "string" || v.id.length === 0 || v.id.length > 40) {
    return null;
  }
  const terms = termsOf(v.template, kind);
  if (!terms) return null;
  const faction = isFactionId(v.faction) ? v.faction : null;
  const needsFaction = v.template === "winAs" || v.template === "winVs";
  if (needsFaction !== (faction !== null)) return null;
  return {
    id: v.id,
    kind,
    template: v.template,
    faction,
    poster: isFactionId(v.poster) ? v.poster : null,
    target: terms.target,
    scrap: terms.scrap,
    progress: intIn(v.progress, 0, terms.target - 1, 0),
  };
}

/** Stored contracts, salvaged field by field; unreadable reads as none. */
export function parseContracts(v: unknown): ContractsState {
  if (!isObj(v)) return NO_CONTRACTS;
  const daily: Contract[] = [];
  for (const raw of Array.isArray(v.daily) ? v.daily : []) {
    const contract = parseContract(raw, "daily");
    if (!contract || daily.length >= DAILY_SLOTS) continue;
    const isDuplicate = daily.some(
      (c) => c.template === contract.template || c.id === contract.id
    );
    if (!isDuplicate) daily.push(contract);
  }
  const weekly = parseContract(v.weekly, "weekly");
  const isWeeklyKept =
    weekly !== null && !daily.some((c) => c.template === weekly.template);
  return {
    daily,
    weekly: isWeeklyKept ? weekly : null,
    lastDay: intIn(v.lastDay, -1, BIG, -1),
    lastWeek: intIn(v.lastWeek, -1, BIG, -1),
    swapDay: intIn(v.swapDay, -1, BIG, -1),
    done: intIn(v.done, 0, BIG, 0),
  };
}
