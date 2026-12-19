/**
 * What real Hardpoint battles say (0.81.0): win rates by pairing, by
 * commander and by rank, and how each card does in your decks, from
 * battle records (./record.ts). Shared by /admin's Hardpoint tab and
 * scripts/hardpoint-battles.mjs.
 *
 * Anyone can write a record, so nothing a record claims is counted until
 * it has been played again here (./replay.ts `verifyRecord`) and reached
 * the end it claims; the tables then use the replay's own outcome. Records
 * left unplayed (past MAX_REPLAY_CHARS or REPLAY_BUDGET_CHARS) or that
 * fail are only counted as such. `ok` is the sender's claim. Pure.
 */

import { RANKS } from "../ranked/ranks";
import type { CardId } from "../battle/types";
import type { BattleTally } from "../service/tally";
import type { BattleRecord } from "./record";
import { type ReplayedEnd, verifyRecord } from "./replay";

export type Who = "all" | "owner" | "others";

export interface BattleFilter {
  /** A build, or "all". */
  build: string;
  who: Who;
}

export function matchesFilter(
  r: BattleRecord,
  { build, who }: BattleFilter
): boolean {
  return (
    (build === "all" || r.build === build) &&
    (who === "all" || r.owner === (who === "owner"))
  );
}

export function filterRecords(
  records: readonly BattleRecord[],
  filter: BattleFilter
): BattleRecord[] {
  return records.filter((r) => matchesFilter(r, filter));
}

/** The builds in `records`, newest first. */
export function buildsOf(records: readonly BattleRecord[]): string[] {
  const parts = (b: string) => b.split(".").map(Number);
  return [...new Set(records.map((r) => r.build))].sort((a, b) => {
    const [x, y] = [parts(a), parts(b)];
    for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return y[i] - x[i];
    return 0;
  });
}

/**
 * Replaying costs time on the admin's main thread, and anyone can write a
 * record: one with more moves than this isn't replayed (a real battle has
 * a few hundred characters of them)...
 */
export const MAX_REPLAY_CHARS = 6000;
/**
 * ...and replaying stops after this many characters of moves in all
 * (about 360 ordinary battles, around a second; done once per load, not
 * per filter).
 */
export const REPLAY_BUDGET_CHARS = 200_000;

/**
 * What playing a record again here found: it reached the end it claims,
 * it didn't, or it wasn't tried (`budget`: the budget ran out first;
 * `tooLong`: more moves than any real battle).
 */
export type VerifyStatus = "verified" | "failed" | "budget" | "tooLong";

export interface VerifiedBattle {
  record: BattleRecord;
  status: VerifyStatus;
  /** The replay's own end and tally: only for a verified record. */
  end: ReplayedEnd | null;
  tally: BattleTally | null;
}

/**
 * Plays every record again, in order, within the budget. Call it once
 * for what was loaded; filtering and summarising afterwards replay nothing.
 */
export function verifyBattles(
  records: readonly BattleRecord[],
  {
    budget = REPLAY_BUDGET_CHARS,
    maxChars = MAX_REPLAY_CHARS,
  }: { budget?: number; maxChars?: number } = {}
): VerifiedBattle[] {
  let left = budget;
  return records.map((record) => {
    const cost = record.actions.length;
    if (cost > maxChars) {
      return { record, status: "tooLong", end: null, tally: null };
    }
    if (cost > left) {
      return { record, status: "budget", end: null, tally: null };
    }
    left -= cost;
    const { problem, end, tally } = verifyRecord(record);
    return problem === null
      ? { record, status: "verified", end, tally }
      : { record, status: "failed", end: null, tally: null };
  });
}

export interface WinRow {
  key: string;
  games: number;
  /** Your wins. */
  wins: number;
}

export interface CardRow {
  card: CardId;
  /** Verified battles with it in your deck, and how many you won. */
  decks: number;
  deckWins: number;
  /** Times you played it, and enemy mechs it destroyed. */
  plays: number;
  kills: number;
}

export interface BattleSummary {
  /** Every record, whatever it says. */
  games: number;
  /** Played again here to the end they claim: the only ones counted below. */
  verified: number;
  /** Played again here and didn't reach the end they claim. */
  failed: number;
  /** Not played again (too long, or past the budget). */
  unverified: number;
  /** Of those, left out because the budget ran out. */
  budgetCut: number;
  /** Records whose device says they replayed (`ok`, a claim). */
  claimedOk: number;
  /** Records from the owner's browser (a claim too). */
  owner: number;
  /** Verified only, from the replay's own end. */
  wins: number;
  givenUp: number;
  averageRounds: number | null;
  byMode: WinRow[];
  /** "brass v quiet": your faction first. */
  byPairing: WinRow[];
  byFaction: WinRow[];
  byCommander: WinRow[];
  byRank: WinRow[];
  byBuild: WinRow[];
  cards: CardRow[];
}

interface Counted {
  record: BattleRecord;
  end: ReplayedEnd;
  tally: BattleTally;
}

function tally(
  battles: readonly Counted[],
  keyOf: (r: BattleRecord) => string | null
): WinRow[] {
  const rows = new Map<string, WinRow>();
  for (const { record, end } of battles) {
    const key = keyOf(record);
    if (key === null) continue;
    const row = rows.get(key) ?? { key, games: 0, wins: 0 };
    row.games += 1;
    if (end.winner === "you") row.wins += 1;
    rows.set(key, row);
  }
  return [...rows.values()].sort(
    (a, b) => b.games - a.games || a.key.localeCompare(b.key)
  );
}

/** "Sergeant", or "no rank". */
export function rankName(rank: number): string {
  return RANKS[rank]?.name ?? "no rank";
}

export function summarizeBattles(
  battles: readonly VerifiedBattle[]
): BattleSummary {
  const counted: Counted[] = [];
  for (const { record, end, tally: t } of battles) {
    if (end && t) counted.push({ record, end, tally: t });
  }
  const cards = new Map<CardId, CardRow>();
  const row = (card: CardId) => {
    const found = cards.get(card);
    if (found) return found;
    const fresh = { card, decks: 0, deckWins: 0, plays: 0, kills: 0 };
    cards.set(card, fresh);
    return fresh;
  };
  for (const { record, end, tally: t } of counted) {
    for (const card of new Set(record.youDeck)) {
      const c = row(card);
      c.decks += 1;
      if (end.winner === "you") c.deckWins += 1;
    }
    for (const [card, service] of Object.entries(t.cards)) {
      if (!service) continue;
      const c = row(card as CardId);
      c.plays += service.p;
      c.kills += service.k;
    }
  }
  const count = (status: VerifyStatus) =>
    battles.filter((b) => b.status === status).length;
  return {
    games: battles.length,
    verified: counted.length,
    failed: count("failed"),
    unverified: count("budget") + count("tooLong"),
    budgetCut: count("budget"),
    claimedOk: battles.filter((b) => b.record.ok).length,
    owner: battles.filter((b) => b.record.owner).length,
    wins: counted.filter((b) => b.end.winner === "you").length,
    givenUp: counted.filter((b) => b.end.givenUp).length,
    averageRounds: counted.length
      ? counted.reduce((sum, b) => sum + b.end.rounds, 0) / counted.length
      : null,
    byMode: tally(counted, (r) => r.mode),
    byPairing: tally(counted, (r) => `${r.you} v ${r.foe}`),
    byFaction: tally(counted, (r) => r.you),
    byCommander: tally(counted, (r) => r.commander),
    byRank: tally(counted, (r) => (r.rank < 0 ? null : rankName(r.rank))),
    byBuild: tally(counted, (r) => r.build),
    cards: [...cards.values()].sort(
      (a, b) => b.decks - a.decks || a.card.localeCompare(b.card)
    ),
  };
}

/** "54%", or "–" with nothing to divide. */
export function rate(wins: number, games: number): string {
  return games > 0 ? `${Math.round((wins / games) * 100)}%` : "–";
}
