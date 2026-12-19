/**
 * What real Hardpoint battles say (0.81.0): win rates by pairing, by
 * commander and by rank, and how each card does in your decks, from
 * battle records (./record.ts). Shared by /admin's Hardpoint tab and
 * scripts/hardpoint-battles.mjs. Plays and kills come from playing each
 * record again (./replay.ts), so only records that replay count for them,
 * within a budget (MAX_REPLAY_CHARS, REPLAY_BUDGET_CHARS). Pure.
 */

import { RANKS } from "../ranked/ranks";
import type { CardId } from "../battle/types";
import type { BattleRecord } from "./record";
import { replayTally } from "./replay";

export type Who = "all" | "owner" | "others";

export interface BattleFilter {
  /** A build, or "all". */
  build: string;
  who: Who;
}

export function filterRecords(
  records: readonly BattleRecord[],
  { build, who }: BattleFilter
): BattleRecord[] {
  return records.filter(
    (r) =>
      (build === "all" || r.build === build) &&
      (who === "all" || r.owner === (who === "owner"))
  );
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

export interface WinRow {
  key: string;
  games: number;
  /** Your wins. */
  wins: number;
}

export interface CardRow {
  card: CardId;
  /** Battles with it in your deck, and how many of them you won. */
  decks: number;
  deckWins: number;
  /** Times you played it, and enemy mechs it destroyed (replayed only). */
  plays: number;
  kills: number;
}

export interface BattleSummary {
  games: number;
  wins: number;
  givenUp: number;
  /** Records the device played again to the same end. */
  ok: number;
  /** Of those, the ones replayed here too (plays and kills come from them). */
  replayed: number;
  owner: number;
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

function tally(
  records: readonly BattleRecord[],
  keyOf: (r: BattleRecord) => string | null
): WinRow[] {
  const rows = new Map<string, WinRow>();
  for (const r of records) {
    const key = keyOf(r);
    if (key === null) continue;
    const row = rows.get(key) ?? { key, games: 0, wins: 0 };
    row.games += 1;
    if (r.winner === "you") row.wins += 1;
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

/**
 * Replaying costs time on the admin's main thread, and anyone can write a
 * record: one with more moves than this isn't replayed (a real battle has
 * a few hundred characters of them)...
 */
export const MAX_REPLAY_CHARS = 6000;
/** ...and replaying stops after this many characters of moves in all. */
export const REPLAY_BUDGET_CHARS = 1_000_000;

export function summarizeBattles(
  records: readonly BattleRecord[],
  {
    isReplayed = true,
    budget = REPLAY_BUDGET_CHARS,
  }: { isReplayed?: boolean; budget?: number } = {}
): BattleSummary {
  const cards = new Map<CardId, CardRow>();
  const row = (card: CardId) => {
    const found = cards.get(card);
    if (found) return found;
    const fresh = { card, decks: 0, deckWins: 0, plays: 0, kills: 0 };
    cards.set(card, fresh);
    return fresh;
  };
  let replayed = 0;
  for (const r of records) {
    for (const card of new Set(r.youDeck)) {
      const c = row(card);
      c.decks += 1;
      if (r.winner === "you") c.deckWins += 1;
    }
    if (!isReplayed || !r.ok) continue;
    const cost = r.actions.length;
    if (cost > MAX_REPLAY_CHARS || cost > budget) continue;
    budget -= cost;
    const { tally: t, replayed: result } = replayTally(r);
    if (result.error !== null) continue;
    replayed += 1;
    for (const [card, service] of Object.entries(t.cards)) {
      if (!service) continue;
      const c = row(card as CardId);
      c.plays += service.p;
      c.kills += service.k;
    }
  }
  const games = records.length;
  return {
    games,
    wins: records.filter((r) => r.winner === "you").length,
    givenUp: records.filter((r) => r.givenUp).length,
    ok: records.filter((r) => r.ok).length,
    replayed,
    owner: records.filter((r) => r.owner).length,
    averageRounds: games
      ? records.reduce((sum, r) => sum + r.rounds, 0) / games
      : null,
    byMode: tally(records, (r) => r.mode),
    byPairing: tally(records, (r) => `${r.you} v ${r.foe}`),
    byFaction: tally(records, (r) => r.you),
    byCommander: tally(records, (r) => r.commander),
    byRank: tally(records, (r) => (r.rank < 0 ? null : rankName(r.rank))),
    byBuild: tally(records, (r) => r.build),
    cards: [...cards.values()].sort(
      (a, b) => b.decks - a.decks || a.card.localeCompare(b.card)
    ),
  };
}

/** "54%", or "–" with nothing to divide. */
export function rate(wins: number, games: number): string {
  return games > 0 ? `${Math.round((wins / games) * 100)}%` : "–";
}
