/**
 * What this device remembers about duels: whether you share your deck, the
 * callsign it flies under, who you are fighting now, and how both sides have
 * done. Kept in a key of its own (`hardpoint:duels:v1`) beside the save, so
 * the save's schema is left alone. Pure, and `parseDuels` takes anything.
 */

import { hasOwn } from "../../game-kit/compat";
import { NO_RECORD, type WinLoss, withResult } from "../match";
import { isCallsign, pickCallsign } from "./callsigns";
import { SPOTS, STALE_DAYS, type Tally } from "./client";
import { type DuelFoe, fieldsOf, parseSharedDeck } from "./deck";

export const DUELS_KEY = "hardpoint:duels:v1";

/** Scrap for a duel won, and how many a day pay it. */
export const DUEL_SCRAP = 1;
export const PAID_PER_DAY = 3;
/** A shared deck is put up again this often, so it never goes stale. */
export const RENEW_DAYS = 7;
/** Decks fought lately, so the same one doesn't come straight back. */
const REMEMBERED = 20;

export interface Duels {
  /** The question about sharing has been answered. */
  isAsked: boolean;
  /** You share your deck. Off until you say so. */
  isSharing: boolean;
  /**
   * A deck of yours may be online. Set before the first write goes out and
   * cleared only once a deletion is confirmed, so nothing is left behind.
   */
  isUp: boolean;
  /** The shared deck's id, kept before it is first sent. */
  deckId: string | null;
  /**
   * The last day a deck this device can't delete any more (its account is
   * lost) may still be offered to others; 0 when there is none.
   */
  strandedUntil: number;
  /** Started over: forget the anonymous account too, once its deck is gone. */
  isLeaving: boolean;
  callsign: number | null;
  /** Where your deck sits within its rank (see `SPOTS`). */
  roll: number;
  /** The deck as last put up, as text, so only a change is written. */
  pushed: string | null;
  /** The day it was put up. */
  pushedDay: number;
  /** The duel in the save, known by its battle's seed. */
  foe: { seed: number; foe: DuelFoe } | null;
  /** Your duels. */
  record: WinLoss;
  /** Your shared deck's fights, all of them and since you last looked. */
  defended: Tally;
  news: Tally;
  /** The last day a duel paid, and how many times. */
  paid: { day: number; count: number };
  fought: string[];
}

const NO_TALLY: Tally = { held: 0, lost: 0 };

export const NO_DUELS: Duels = {
  isAsked: false,
  isSharing: false,
  isUp: false,
  deckId: null,
  strandedUntil: 0,
  isLeaving: false,
  callsign: null,
  roll: 0,
  pushed: null,
  pushedDay: 0,
  foe: null,
  record: NO_RECORD,
  defended: NO_TALLY,
  news: NO_TALLY,
  paid: { day: 0, count: 0 },
  fought: [],
};

const count = (v: unknown): number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1e9 ? v : 0;

const fieldsIn = (v: unknown) => {
  const o = typeof v === "object" && v !== null ? v : {};
  return (key: string): unknown =>
    hasOwn(o, key) ? (o as Record<string, unknown>)[key] : undefined;
};

const isId = (v: unknown): v is string =>
  typeof v === "string" && /^[0-9a-f]{64}$/.test(v);

/** Whatever was stored, with anything wrong in it left out. */
export function parseDuels(raw: string | null): Duels {
  let stored: unknown = null;
  try {
    stored = raw ? JSON.parse(raw) : null;
  } catch {
    // Damaged: as if there were none.
  }
  const of = fieldsIn(stored);
  const tally = (key: string): Tally => {
    const t = fieldsIn(of(key));
    return { held: count(t("held")), lost: count(t("lost")) };
  };
  const foe = fieldsIn(of("foe"));
  const deck = parseSharedDeck(foe("deck"));
  const id = foe("id");
  const seed = foe("seed");
  const record = fieldsIn(of("record"));
  const paid = fieldsIn(of("paid"));
  const callsign = of("callsign");
  const pushed = of("pushed");
  const deckId = of("deckId");
  const fought = of("fought");
  const isSharing = of("isSharing") === true && isCallsign(callsign);
  return {
    isAsked: of("isAsked") === true,
    isSharing,
    isUp: of("isUp") === true,
    deckId: isId(deckId) ? deckId : null,
    strandedUntil: count(of("strandedUntil")),
    isLeaving: of("isLeaving") === true,
    callsign: isCallsign(callsign) ? callsign : null,
    roll: Math.min(count(of("roll")), SPOTS - 1),
    pushed: typeof pushed === "string" ? pushed : null,
    pushedDay: count(of("pushedDay")),
    foe:
      deck && typeof seed === "number" && (id === null || isId(id))
        ? { seed, foe: { ...deck, id } }
        : null,
    record: { won: count(record("won")), lost: count(record("lost")) },
    defended: tally("defended"),
    news: tally("news"),
    paid: { day: count(paid("day")), count: count(paid("count")) },
    fought: Array.isArray(fought) ? fought.filter(isId).slice(-REMEMBERED) : [],
  };
}

/** How it is stored: the opponent's deck in the same fields as online. */
export function duelsText(duels: Duels): string {
  const { foe, ...rest } = duels;
  return JSON.stringify({
    ...rest,
    foe: foe && {
      seed: foe.seed,
      id: foe.foe.id,
      deck: fieldsOf(foe.foe),
    },
  });
}

/** Said yes (or switched it on): a callsign and a spot, once. */
export function startSharing(duels: Duels, random: () => number): Duels {
  return {
    ...duels,
    isAsked: true,
    isSharing: true,
    callsign: duels.callsign ?? pickCallsign(random),
    roll: duels.callsign === null ? Math.floor(random() * SPOTS) : duels.roll,
  };
}

/** Said no (or switched it off). What is online goes with the next sync. */
export function stopSharing(duels: Duels): Duels {
  return { ...duels, isAsked: true, isSharing: false, news: NO_TALLY };
}

/** What was online is gone, as far as this device can tell. */
const notUp = { isUp: false, deckId: null, pushed: null, pushedDay: 0 };

/** The shared deck was deleted. */
export function takenDown(duels: Duels): Duels {
  return { ...duels, ...notUp, isLeaving: false };
}

/**
 * The account that owned the shared deck is lost, and the deck with it: it
 * stays up until it goes stale.
 */
export function stranded(duels: Duels, day: number): Duels {
  return {
    ...takenDown(duels),
    strandedUntil: (duels.pushedDay || day) + STALE_DAYS,
  };
}

/** Another callsign at random. */
export function renamed(duels: Duels, random: () => number): Duels {
  return { ...duels, callsign: pickCallsign(random, duels.callsign) };
}

/**
 * Start over: as a first launch would have it, but for the deck that may
 * still be online, which is remembered until it is deleted.
 */
export function startedOver(duels: Duels): Duels {
  const { isUp, deckId, pushedDay, strandedUntil } = duels;
  return {
    ...NO_DUELS,
    isUp,
    deckId,
    pushedDay,
    strandedUntil,
    isLeaving: isUp,
  };
}

/** More results for your shared deck. */
export function withNews(duels: Duels, more: Tally): Duels {
  const add = (t: Tally): Tally => ({
    held: t.held + more.held,
    lost: t.lost + more.lost,
  });
  return { ...duels, defended: add(duels.defended), news: add(duels.news) };
}

/**
 * A duel is over: your record, who it was, and whether it pays. A day
 * counts up to `PAID_PER_DAY`, and a clock turned back pays nothing until
 * it catches up.
 */
export function withDuel(
  duels: Duels,
  isWin: boolean,
  day: number
): { duels: Duels; scrap: number } {
  const id = duels.foe?.foe.id ?? null;
  const today = day > duels.paid.day ? 0 : duels.paid.count;
  const isPaid = isWin && day >= duels.paid.day && today < PAID_PER_DAY;
  return {
    scrap: isPaid ? DUEL_SCRAP : 0,
    duels: {
      ...duels,
      foe: null,
      record: withResult(duels.record, isWin),
      paid: isPaid ? { day, count: today + 1 } : duels.paid,
      fought: id
        ? [...duels.fought.filter((f) => f !== id), id].slice(-REMEMBERED)
        : duels.fought,
    },
  };
}
