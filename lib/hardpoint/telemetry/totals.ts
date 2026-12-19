/**
 * Battle totals (0.83.0): every stat about real Hardpoint battles is a
 * count here, so totals from different days, builds and players add up
 * (`mergeTotals`) and the rates are worked out only at the end
 * (`summaryOf`). The nightly roll-up (./rollup.ts) stores a day's totals;
 * /admin adds up the days it shows; the raw view and
 * scripts/hardpoint-battles.mjs make them from records directly. A new
 * stat is a new count in `Totals`, filled in `totalsOf`, added in
 * `mergeTotals`, checked in `parseTotals` and shown from `summaryOf`;
 * re-running the roll-up over old days fills it in back to the first.
 *
 * Only battles played again to the end they claim are counted, by the
 * replay's own outcome (./summary.ts `verifyBattles`). Pure.
 */

import { CARD_IDS } from "../battle/cards";
import type { CardId } from "../battle/types";
import { RANKS } from "../ranked/ranks";
import type { BattleRecord } from "./record";
import type { ReplayedEnd } from "./replay";
import type { BattleTally } from "../service/tally";

/** "Sergeant", or "no rank". */
export function rankName(rank: number): string {
  return RANKS[rank]?.name ?? "no rank";
}

/** Battles, and how many of them you won. */
export interface WinCount {
  games: number;
  wins: number;
}

export interface CardCount {
  /** Verified battles with it in your deck, and how many you won. */
  decks: number;
  deckWins: number;
  /** Battles you played it at least once, and how many you won. */
  played: number;
  playedWins: number;
  /** Times you played it, and enemy mechs it destroyed. */
  plays: number;
  kills: number;
}

/** Counts by key ("brass v quiet", a commander id, a rank's name...). */
export type WinCounts = Record<string, WinCount>;

export const WIN_TABLES = [
  "byMode",
  "byPairing",
  "byFaction",
  "byCommander",
  "byRank",
  "byBuild",
  "bySecond",
] as const;
export type WinTable = (typeof WIN_TABLES)[number];

export interface Totals extends Record<WinTable, WinCounts> {
  /** Every record, whatever it says. */
  games: number;
  /** Played again to the end they claim: the only ones counted below. */
  verified: number;
  /** Played again and didn't reach the end they claim. */
  failed: number;
  /** Not played again: the budget ran out first, or more moves than any real battle. */
  budget: number;
  tooLong: number;
  /** Records whose device says they replayed (`ok`, a claim). */
  claimedOk: number;
  /** Records from the owner's browser (a claim too). */
  owner: number;
  /** Verified only, from the replay's own end. */
  wins: number;
  givenUp: number;
  /** Rounds over every verified battle (for the average). */
  rounds: number;
  /** Verified battles where that side used its Overdrive; wins are yours. */
  youOverdrive: WinCount;
  foeOverdrive: WinCount;
  cards: Partial<Record<CardId, CardCount>>;
}

/** The foe's going-second bonus (`evenStart` turns it off). */
export const SECOND_KEYS = { bonus: "foe gets it", even: "even start" };

export function emptyTotals(): Totals {
  return {
    games: 0,
    verified: 0,
    failed: 0,
    budget: 0,
    tooLong: 0,
    claimedOk: 0,
    owner: 0,
    wins: 0,
    givenUp: 0,
    rounds: 0,
    youOverdrive: { games: 0, wins: 0 },
    foeOverdrive: { games: 0, wins: 0 },
    byMode: {},
    byPairing: {},
    byFaction: {},
    byCommander: {},
    byRank: {},
    byBuild: {},
    bySecond: {},
    cards: {},
  };
}

/** How playing a record again went (./summary.ts `verifyBattles`). */
export type VerifyStatus = "verified" | "failed" | "budget" | "tooLong";

export interface VerifiedBattle {
  record: BattleRecord;
  status: VerifyStatus;
  /** The replay's own end and tally: only for a verified record. */
  end: ReplayedEnd | null;
  tally: BattleTally | null;
}

function bump(counts: WinCounts, key: string | null, won: boolean): void {
  if (key === null) return;
  const row = Object.prototype.hasOwnProperty.call(counts, key)
    ? counts[key]
    : (counts[key] = { games: 0, wins: 0 });
  row.games += 1;
  if (won) row.wins += 1;
}

const emptyCard = (): CardCount => ({
  decks: 0,
  deckWins: 0,
  played: 0,
  playedWins: 0,
  plays: 0,
  kills: 0,
});

function cardOf(totals: Totals, card: CardId): CardCount {
  const found = totals.cards[card];
  if (found) return found;
  const fresh = emptyCard();
  totals.cards[card] = fresh;
  return fresh;
}

/** The totals of `battles`, verified or not. */
export function totalsOf(battles: readonly VerifiedBattle[]): Totals {
  const t = emptyTotals();
  for (const { record, status, end, tally } of battles) {
    t.games += 1;
    if (record.ok) t.claimedOk += 1;
    if (record.owner) t.owner += 1;
    if (status === "failed") t.failed += 1;
    if (status === "budget") t.budget += 1;
    if (status === "tooLong") t.tooLong += 1;
    if (status !== "verified" || !end || !tally) continue;
    const won = end.winner === "you";
    t.verified += 1;
    if (won) t.wins += 1;
    if (end.givenUp) t.givenUp += 1;
    t.rounds += end.rounds;
    for (const side of ["youOverdrive", "foeOverdrive"] as const) {
      if (!end[side]) continue;
      t[side].games += 1;
      if (won) t[side].wins += 1;
    }
    bump(t.byMode, record.mode, won);
    bump(t.byPairing, `${record.you} v ${record.foe}`, won);
    bump(t.byFaction, record.you, won);
    bump(t.byCommander, record.commander, won);
    bump(t.byRank, record.rank < 0 ? null : rankName(record.rank), won);
    bump(t.byBuild, record.build, won);
    bump(
      t.bySecond,
      record.evenStart ? SECOND_KEYS.even : SECOND_KEYS.bonus,
      won
    );
    for (const card of new Set(record.youDeck)) {
      const c = cardOf(t, card);
      c.decks += 1;
      if (won) c.deckWins += 1;
    }
    for (const [card, service] of Object.entries(tally.cards)) {
      if (!service) continue;
      const c = cardOf(t, card as CardId);
      c.plays += service.p;
      c.kills += service.k;
      if (service.p > 0) {
        c.played += 1;
        if (won) c.playedWins += 1;
      }
    }
  }
  return t;
}

const NUMBERS = [
  "games",
  "verified",
  "failed",
  "budget",
  "tooLong",
  "claimedOk",
  "owner",
  "wins",
  "givenUp",
  "rounds",
] as const;
const CARD_NUMBERS = [
  "decks",
  "deckWins",
  "played",
  "playedWins",
  "plays",
  "kills",
] as const;

function addCounts(into: WinCounts, from: WinCounts): void {
  for (const [key, row] of Object.entries(from)) {
    const target = Object.prototype.hasOwnProperty.call(into, key)
      ? into[key]
      : (into[key] = { games: 0, wins: 0 });
    target.games += row.games;
    target.wins += row.wins;
  }
}

/** `a` plus `b`, as new totals. */
export function mergeTotals(a: Totals, b: Totals): Totals {
  const t = emptyTotals();
  for (const from of [a, b]) {
    for (const key of NUMBERS) t[key] += from[key];
    for (const side of ["youOverdrive", "foeOverdrive"] as const) {
      t[side].games += from[side].games;
      t[side].wins += from[side].wins;
    }
    for (const table of WIN_TABLES) addCounts(t[table], from[table]);
    for (const [card, count] of Object.entries(from.cards)) {
      if (!count) continue;
      const c = cardOf(t, card as CardId);
      for (const key of CARD_NUMBERS) c[key] += count[key];
    }
  }
  return t;
}

/** Totals added up: none is `emptyTotals()`. */
export function sumTotals(list: readonly Totals[]): Totals {
  return list.reduce(mergeTotals, emptyTotals());
}

export interface WinRow extends WinCount {
  key: string;
}

export interface CardRow extends CardCount {
  card: CardId;
}

export interface BattleSummary {
  games: number;
  verified: number;
  failed: number;
  /** Not played again (too long, or past the budget). */
  unverified: number;
  /** Of those, left out because the budget ran out. */
  budgetCut: number;
  claimedOk: number;
  owner: number;
  wins: number;
  givenUp: number;
  averageRounds: number | null;
  youOverdrive: WinCount;
  foeOverdrive: WinCount;
  byMode: WinRow[];
  /** "brass v quiet": your faction first. */
  byPairing: WinRow[];
  byFaction: WinRow[];
  byCommander: WinRow[];
  byRank: WinRow[];
  byBuild: WinRow[];
  /** Your win rate with and without the foe's going-second bonus. */
  bySecond: WinRow[];
  cards: CardRow[];
}

function rows(counts: WinCounts): WinRow[] {
  return Object.entries(counts)
    .map(([key, { games, wins }]) => ({ key, games, wins }))
    .sort((a, b) => b.games - a.games || a.key.localeCompare(b.key));
}

/** What `totals` say, as rows for tables. */
export function summaryOf(t: Totals): BattleSummary {
  return {
    games: t.games,
    verified: t.verified,
    failed: t.failed,
    unverified: t.budget + t.tooLong,
    budgetCut: t.budget,
    claimedOk: t.claimedOk,
    owner: t.owner,
    wins: t.wins,
    givenUp: t.givenUp,
    averageRounds: t.verified > 0 ? t.rounds / t.verified : null,
    youOverdrive: { ...t.youOverdrive },
    foeOverdrive: { ...t.foeOverdrive },
    byMode: rows(t.byMode),
    byPairing: rows(t.byPairing),
    byFaction: rows(t.byFaction),
    byCommander: rows(t.byCommander),
    byRank: rows(t.byRank),
    byBuild: rows(t.byBuild),
    bySecond: rows(t.bySecond),
    cards: Object.entries(t.cards)
      .filter((entry): entry is [string, CardCount] => entry[1] !== undefined)
      .map(([card, count]) => ({ card: card as CardId, ...count }))
      .sort((a, b) => b.decks - a.decks || a.card.localeCompare(b.card)),
  };
}

/** The most any count may be: far past any real total, below 2^53. */
const MAX_COUNT = 1e12;
/** What a table's key may look like: ids, "brass v quiet", "0.81.0". */
const KEY_RE = /^[A-Za-z0-9 .-]{1,40}$/;
/** More keys than any table has (cards included). */
const MAX_KEYS = 500;

const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= MAX_COUNT;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

function parseWinCount(v: unknown): WinCount | null {
  if (!isObject(v) || !isCount(v.games) || !isCount(v.wins)) return null;
  return v.wins <= v.games ? { games: v.games, wins: v.wins } : null;
}

function parseWinCounts(v: unknown): WinCounts | null {
  if (!isObject(v)) return null;
  const entries = Object.entries(v);
  if (entries.length > MAX_KEYS) return null;
  const out: WinCounts = {};
  for (const [key, row] of entries) {
    const count = parseWinCount(row);
    if (!KEY_RE.test(key) || count === null) return null;
    out[key] = count;
  }
  return out;
}

const CARDS = new Set<string>(CARD_IDS);

/**
 * Stored totals (a roll-up doc's), or null when anything is off. Each
 * count is checked and copied; a card no longer in the game is dropped.
 */
export function parseTotals(v: unknown): Totals | null {
  if (!isObject(v)) return null;
  const t = emptyTotals();
  for (const key of NUMBERS) {
    const n = v[key];
    if (!isCount(n)) return null;
    t[key] = n;
  }
  for (const side of ["youOverdrive", "foeOverdrive"] as const) {
    const count = parseWinCount(v[side]);
    if (count === null) return null;
    t[side] = count;
  }
  for (const table of WIN_TABLES) {
    const counts = parseWinCounts(v[table]);
    if (counts === null) return null;
    t[table] = counts;
  }
  if (!isObject(v.cards) || Object.keys(v.cards).length > MAX_KEYS) {
    return null;
  }
  for (const [card, raw] of Object.entries(v.cards)) {
    if (!isObject(raw)) return null;
    const count = emptyCard();
    for (const key of CARD_NUMBERS) {
      const n = raw[key];
      if (!isCount(n)) return null;
      count[key] = n;
    }
    if (CARDS.has(card)) t.cards[card as CardId] = count;
  }
  return t;
}
