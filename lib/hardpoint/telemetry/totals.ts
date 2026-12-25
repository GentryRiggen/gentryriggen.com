/**
 * Battle totals (0.83.0): every stat about real Hardpoint battles is a
 * count here, so totals from different days, builds and players add up
 * (`mergeTotals`) and rates are worked out only at the end
 * (`summarizeCells`). The nightly roll-up (./rollup.ts) stores a day's
 * cells; /admin adds up the cells its filters keep; the raw view and
 * scripts/hardpoint-battles.mjs make cells from records directly.
 *
 * The grain is chosen so most new questions need no new count: a cell is
 * one build, browser (owner or not), mode and faction you flew; inside it,
 * battles are counted per opponent faction, commander, rank and deck kind
 * (`BattleRow`), so any win rate those split is a sum. A cell never mixes
 * drafted decks with built ones, and "all" modes leaves the Scrapyard out
 * (`matchesCell`): what a draft offers would skew every card's win rate.
 * Cards keep 17lands-style counts (in the deck, in the opening hand, ever
 * held, played) so a card's effect is "held" against "never seen". A
 * genuinely new count goes in `Totals`, filled in `totalsOf`, added in
 * `mergeTotals`, checked in `parseTotals`; re-running the roll-up over old
 * days fills it in back to the first (records are kept a year).
 *
 * Only battles played again to the end they claim are counted, by the
 * replay's own outcome (./summary.ts `verifyBattles`). Pure.
 */

import { CARD_IDS } from "../battle/cards";
import { FACTION_IDS } from "../battle/factions";
import type { CardId, FactionId } from "../battle/types";
import { STARTER_BY_FACTION } from "../deck/presets";
import { RANKS } from "../ranked/ranks";
import type { BattleTally } from "../service/tally";
import {
  type BattleRecord,
  MAX_RANK,
  RECORD_COMMANDERS,
  RECORD_FACTIONS,
  RECORD_MODES,
  type RecordCommander,
  type RecordFaction,
  type RecordMode,
} from "./record";
import type { BattleFacts, ReplayedEnd } from "./replay";

/** "Sergeant", or "no rank". */
export function rankName(rank: number): string {
  return RANKS[rank]?.name ?? "no rank";
}

/** How playing a record again went (./summary.ts `verifyBattles`). */
export type VerifyStatus = "verified" | "failed" | "budget" | "tooLong";

export interface VerifiedBattle {
  record: BattleRecord;
  status: VerifyStatus;
  /** The replay's own end, tally and facts: only for a verified record. */
  end: ReplayedEnd | null;
  tally: BattleTally | null;
  facts: BattleFacts | null;
}

/** Your deck: a faction's starter as dealt, any other, or a Scrapyard draft. */
export const DECK_KINDS = ["starter", "own", "drafted"] as const;
export type DeckKind = (typeof DECK_KINDS)[number];

export const BATTLE_COUNTS = [
  "games",
  "wins",
  "givenUp",
  /** Summed over the battles: divide by games for the average. */
  "rounds",
  "youLeft",
  "foeLeft",
  /** The winner's hull left (the foe's when you gave up). */
  "margin",
  /** Battles where a side's Overdrive woke (it reached half hull)... */
  "youOverdriveReady",
  "foeOverdriveReady",
  /** ...and where it used it, with your wins. */
  "youOverdrive",
  "youOverdriveWins",
  "foeOverdrive",
  "foeOverdriveWins",
] as const;
export type BattleCounts = Record<(typeof BATTLE_COUNTS)[number], number>;

/**
 * A busy day's rarest rows, added up into one (`foldRows`) so its doc
 * fits: commander and deck "other", no foe or rank.
 */
export const FOLDED = "other";

/** Verified battles of one kind within a cell. Wins are always yours. */
export interface BattleRow extends BattleCounts {
  foe: RecordFaction;
  commander: RecordCommander | typeof FOLDED;
  /** -1: no rank set it (Practice, training). */
  rank: number;
  deck: DeckKind | typeof FOLDED;
}

export const LENGTH_COUNTS = ["games", "wins", "givenUp"] as const;

/**
 * Battles by length stop here: `LONGEST` rounds means that many or more,
 * so a cell's length table stays small whatever a forger sends.
 */
export const LONGEST = 40;
export const lengthKey = (rounds: number) => Math.min(rounds, LONGEST);
export type LengthCount = Record<(typeof LENGTH_COUNTS)[number], number>;

export const CARD_COUNTS = [
  /** Battles with it in your deck, and your wins. */
  "decks",
  "deckWins",
  /** In your opening hand. */
  "opening",
  "openingWins",
  /** In your hand at any point (opening or drawn). */
  "seen",
  "seenWins",
  /** Played at least once. */
  "played",
  "playedWins",
  /** Times played, and enemy mechs it destroyed. */
  "plays",
  "kills",
  /** The round it was first played, summed over `played`. */
  "firstRound",
] as const;
export type CardCount = Record<(typeof CARD_COUNTS)[number], number>;

/** The foe's cards: in their deck, and played; wins are yours. */
export const FOE_CARD_COUNTS = [
  "decks",
  "deckWins",
  "played",
  "playedWins",
] as const;
export type FoeCardCount = Record<(typeof FOE_CARD_COUNTS)[number], number>;

export const RECORD_COUNTS = [
  /** Every record, whatever it says. */
  "games",
  /** Played again to the end they claim: the only ones counted below. */
  "verified",
  /** Played again and didn't reach the end they claim. */
  "failed",
  /** Not played again: the budget ran out, or more moves than any battle. */
  "budget",
  "tooLong",
  /** The device says it replays (`ok`), and from the owner's browser: claims. */
  "claimedOk",
  "owner",
] as const;

export interface Totals extends Record<(typeof RECORD_COUNTS)[number], number> {
  battles: BattleRow[];
  /** By the round it ended in. */
  lengths: Record<string, LengthCount>;
  cards: Partial<Record<CardId, CardCount>>;
  foeCards: Partial<Record<CardId, FoeCardCount>>;
}

/** One build's battles from one kind of browser, mode and faction. */
export interface StatsCell {
  /** A build, or `OTHER_BUILD` for the rest of a busy day. */
  build: string;
  /** From the owner's browser (a claim, like the record's `owner`). */
  owner: boolean;
  mode: RecordMode;
  you: FactionId;
  totals: Totals;
}

export const OTHER_BUILD = "other";

export function emptyTotals(): Totals {
  return {
    games: 0,
    verified: 0,
    failed: 0,
    budget: 0,
    tooLong: 0,
    claimedOk: 0,
    owner: 0,
    battles: [],
    lengths: {},
    cards: {},
    foeCards: {},
  };
}

const zero = <K extends string>(keys: readonly K[]): Record<K, number> =>
  Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;

const rowKey = (r: Omit<BattleRow, keyof BattleCounts>) =>
  `${r.foe}|${r.commander}|${r.rank}|${r.deck}`;

const has = (o: object, key: string) =>
  Object.prototype.hasOwnProperty.call(o, key);

/** The entry for `key` in `table`, made if missing. */
function entry<K extends string, V>(
  table: Partial<Record<K, V>>,
  key: K,
  make: () => V
): V {
  if (!has(table, key)) table[key] = make();
  return table[key] as V;
}

const sorted = (cards: readonly CardId[]) => [...cards].sort().join(",");
const STARTERS = new Map(
  FACTION_IDS.map((f) => [f, sorted(STARTER_BY_FACTION[f].cards)])
);

export function deckKind(record: BattleRecord): DeckKind {
  if (record.mode === "draft") return "drafted";
  return STARTERS.get(record.you) === sorted(record.youDeck)
    ? "starter"
    : "own";
}

/** The totals of `battles`, verified or not. */
export function totalsOf(battles: readonly VerifiedBattle[]): Totals {
  const t = emptyTotals();
  const rows = new Map<string, BattleRow>();
  for (const { record, status, end, tally, facts } of battles) {
    t.games += 1;
    if (record.ok) t.claimedOk += 1;
    if (record.owner) t.owner += 1;
    if (status === "failed") t.failed += 1;
    if (status === "budget") t.budget += 1;
    if (status === "tooLong") t.tooLong += 1;
    if (status !== "verified" || !end || !tally || !facts) continue;
    t.verified += 1;
    const won = end.winner === "you";
    const win = won ? 1 : 0;

    const dims = {
      foe: record.foe,
      commander: record.commander,
      rank: record.rank,
      deck: deckKind(record),
    };
    const key = rowKey(dims);
    const row = rows.get(key) ?? { ...dims, ...zero(BATTLE_COUNTS) };
    rows.set(key, row);
    row.games += 1;
    row.wins += win;
    if (end.givenUp) row.givenUp += 1;
    row.rounds += end.rounds;
    // Verified: the record's hulls are the replay's.
    row.youLeft += record.youLeft;
    row.foeLeft += record.foeLeft;
    row.margin += won ? record.youLeft : record.foeLeft;
    if (facts.youReady) row.youOverdriveReady += 1;
    if (facts.foeReady) row.foeOverdriveReady += 1;
    if (end.youOverdrive) {
      row.youOverdrive += 1;
      row.youOverdriveWins += win;
    }
    if (end.foeOverdrive) {
      row.foeOverdrive += 1;
      row.foeOverdriveWins += win;
    }

    const length = entry(t.lengths, String(lengthKey(end.rounds)), () =>
      zero(LENGTH_COUNTS)
    );
    length.games += 1;
    length.wins += win;
    if (end.givenUp) length.givenUp += 1;

    const card = (id: CardId) => entry(t.cards, id, () => zero(CARD_COUNTS));
    for (const id of new Set(record.youDeck)) {
      const c = card(id);
      c.decks += 1;
      c.deckWins += win;
    }
    for (const id of facts.opening) {
      const c = card(id);
      c.opening += 1;
      c.openingWins += win;
    }
    for (const id of facts.seen) {
      const c = card(id);
      c.seen += 1;
      c.seenWins += win;
    }
    for (const [id, service] of Object.entries(tally.cards)) {
      if (!service) continue;
      const c = card(id as CardId);
      c.plays += service.p;
      c.kills += service.k;
    }
    for (const [id, round] of Object.entries(facts.firstPlayed)) {
      if (round === undefined) continue;
      const c = card(id as CardId);
      c.played += 1;
      c.playedWins += win;
      c.firstRound += round;
    }

    const foeCard = (id: CardId) =>
      entry(t.foeCards, id, () => zero(FOE_CARD_COUNTS));
    for (const id of new Set(record.foeDeck)) {
      const c = foeCard(id);
      c.decks += 1;
      c.deckWins += win;
    }
    for (const id of facts.foePlayed) {
      const c = foeCard(id);
      c.played += 1;
      c.playedWins += win;
    }
  }
  t.battles = [...rows.values()].sort((a, b) =>
    rowKey(a).localeCompare(rowKey(b))
  );
  return t;
}

function addAll<K extends string>(
  into: Record<K, number>,
  from: Record<K, number>,
  keys: readonly K[]
): void {
  for (const k of keys) into[k] += from[k];
}

function addTable<K extends string>(
  into: Partial<Record<string, Record<K, number>>>,
  from: Partial<Record<string, Record<K, number>>>,
  keys: readonly K[]
): void {
  for (const [id, count] of Object.entries(from)) {
    if (!count) continue;
    addAll(
      entry(into, id, () => zero(keys)),
      count,
      keys
    );
  }
}

/** `a` plus `b`, as new totals. */
export function mergeTotals(a: Totals, b: Totals): Totals {
  const t = emptyTotals();
  const rows = new Map<string, BattleRow>();
  for (const from of [a, b]) {
    addAll(t, from, RECORD_COUNTS);
    for (const row of from.battles) {
      const key = rowKey(row);
      const into = rows.get(key);
      if (into) addAll(into, row, BATTLE_COUNTS);
      else rows.set(key, { ...row });
    }
    addTable(t.lengths, from.lengths, LENGTH_COUNTS);
    addTable(t.cards, from.cards, CARD_COUNTS);
    addTable(t.foeCards, from.foeCards, FOE_CARD_COUNTS);
  }
  t.battles = [...rows.values()].sort((x, y) =>
    rowKey(x).localeCompare(rowKey(y))
  );
  return t;
}

/** Totals added up: none is `emptyTotals()`. */
export function sumTotals(list: readonly Totals[]): Totals {
  return list.reduce(mergeTotals, emptyTotals());
}

/**
 * The cells of `battles`: one per build, browser, mode and faction. Past
 * `maxBuilds` builds, the ones with fewest records are added up under
 * `OTHER_BUILD` (build labels are claims: forged ones can't make a day's
 * cells grow without end).
 */
export function cellsOf(
  battles: readonly VerifiedBattle[],
  maxBuilds: number = Infinity
): StatsCell[] {
  // Ranked by verified battles: forged labels on records that don't
  // replay can't push a real build into `other`.
  const perBuild = new Map<string, number>();
  for (const { record, status } of battles) {
    const weight = status === "verified" ? 1 : 0;
    perBuild.set(record.build, (perBuild.get(record.build) ?? 0) + weight);
  }
  const kept = new Set(
    [...perBuild.entries()]
      .filter(([, weight]) => weight > 0)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, maxBuilds)
      .map(([build]) => build)
  );
  const groups = new Map<
    string,
    { cell: Omit<StatsCell, "totals">; battles: VerifiedBattle[] }
  >();
  for (const battle of battles) {
    const { record } = battle;
    const cell = {
      build: kept.has(record.build) ? record.build : OTHER_BUILD,
      owner: record.owner,
      mode: record.mode,
      you: record.you,
    };
    const key = `${cell.build}|${cell.owner}|${cell.mode}|${cell.you}`;
    const group = groups.get(key) ?? { cell, battles: [] };
    group.battles.push(battle);
    groups.set(key, group);
  }
  return [...groups.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([, { cell, battles: list }]) => ({
      ...cell,
      totals: totalsOf(list),
    }));
}

/**
 * `cells` with at most `maxRows` battle rows each: the busiest kept, the
 * rest added up into one `FOLDED` row. Rank, commander and mode are the
 * sender's claims even on a verified battle, so forged ones could
 * otherwise spread a day over more rows than a doc holds.
 */
export function foldRows(
  cells: readonly StatsCell[],
  maxRows: number
): StatsCell[] {
  return cells.map((cell) => {
    const rows = cell.totals.battles;
    if (rows.length <= maxRows) return cell;
    const ranked = [...rows].sort(
      (a, b) => b.games - a.games || rowKey(a).localeCompare(rowKey(b))
    );
    const keep = Math.max(0, maxRows - 1);
    const folded: BattleRow = {
      foe: "none",
      commander: FOLDED,
      rank: -1,
      deck: FOLDED,
      ...zero(BATTLE_COUNTS),
    };
    for (const row of ranked.slice(keep)) addAll(folded, row, BATTLE_COUNTS);
    const battles = [...ranked.slice(0, keep), folded].sort((a, b) =>
      rowKey(a).localeCompare(rowKey(b))
    );
    return { ...cell, totals: { ...cell.totals, battles } };
  });
}

/**
 * Which cells to count: each a value, or "all". For `mode`, "all" is every
 * mode you bring a deck to: the Scrapyard counts only when asked for.
 */
export interface CellFilter {
  build: string;
  who: "all" | "owner" | "others";
  mode: RecordMode | "all";
  you: FactionId | "all";
}

export const ALL_CELLS: CellFilter = {
  build: "all",
  who: "all",
  mode: "all",
  you: "all",
};

export function matchesCell(
  c: Pick<StatsCell, "build" | "owner" | "mode" | "you">,
  f: CellFilter
): boolean {
  return (
    (f.build === "all" || c.build === f.build) &&
    (f.who === "all" || c.owner === (f.who === "owner")) &&
    (f.mode === "all" ? c.mode !== "draft" : c.mode === f.mode) &&
    (f.you === "all" || c.you === f.you)
  );
}

export interface WinRow {
  key: string;
  games: number;
  /** Your wins. */
  wins: number;
}

export interface CardRow extends CardCount {
  card: CardId;
}

export interface FoeCardRow extends FoeCardCount {
  card: CardId;
}

export interface LengthRow extends LengthCount {
  rounds: number;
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
  /** Verified only, from the replay's own end. */
  wins: number;
  givenUp: number;
  averageRounds: number | null;
  /** The winner's hull left, on average: how close battles are. */
  averageMargin: number | null;
  /** Battles a side's Overdrive woke in, used in, and your wins when used. */
  youOverdrive: { ready: number; games: number; wins: number };
  foeOverdrive: { ready: number; games: number; wins: number };
  byMode: WinRow[];
  /** "brass v quiet": your faction first. */
  byPairing: WinRow[];
  byFaction: WinRow[];
  byCommander: WinRow[];
  byRank: WinRow[];
  byBuild: WinRow[];
  /** Starter, your own deck, or drafted. */
  byDeck: WinRow[];
  lengths: LengthRow[];
  cards: CardRow[];
  foeCards: FoeCardRow[];
}

function winRows(
  pairs: readonly { key: string | null; games: number; wins: number }[]
): WinRow[] {
  const rows = new Map<string, WinRow>();
  for (const { key, games, wins } of pairs) {
    if (key === null || games === 0) continue;
    const row = rows.get(key) ?? { key, games: 0, wins: 0 };
    row.games += games;
    row.wins += wins;
    rows.set(key, row);
  }
  return [...rows.values()].sort(
    (a, b) => b.games - a.games || a.key.localeCompare(b.key)
  );
}

function tableRows<C extends object>(
  table: Partial<Record<CardId, C>>
): (C & { card: CardId })[] {
  return Object.entries(table)
    .filter((e): e is [string, C] => e[1] !== undefined)
    .map(([card, count]) => ({ card: card as CardId, ...count }));
}

/** What `cells` say, added up, as rows for tables. */
export function summarizeCells(cells: readonly StatsCell[]): BattleSummary {
  const t = sumTotals(cells.map((c) => c.totals));
  const flat = cells.flatMap((c) =>
    c.totals.battles.map((row) => ({ cell: c, row }))
  );
  const by = (keyOf: (x: (typeof flat)[number]) => string | null) =>
    winRows(
      flat.map((x) => ({ key: keyOf(x), games: x.row.games, wins: x.row.wins }))
    );
  const sum = (k: keyof BattleCounts) =>
    t.battles.reduce((s, r) => s + r[k], 0);
  const games = sum("games");
  return {
    games: t.games,
    verified: t.verified,
    failed: t.failed,
    unverified: t.budget + t.tooLong,
    budgetCut: t.budget,
    claimedOk: t.claimedOk,
    owner: t.owner,
    wins: sum("wins"),
    givenUp: sum("givenUp"),
    averageRounds: games > 0 ? sum("rounds") / games : null,
    averageMargin: games > 0 ? sum("margin") / games : null,
    youOverdrive: {
      ready: sum("youOverdriveReady"),
      games: sum("youOverdrive"),
      wins: sum("youOverdriveWins"),
    },
    foeOverdrive: {
      ready: sum("foeOverdriveReady"),
      games: sum("foeOverdrive"),
      wins: sum("foeOverdriveWins"),
    },
    byMode: by(({ cell }) => cell.mode),
    byPairing: by(({ cell, row }) =>
      row.commander === FOLDED ? FOLDED : `${cell.you} v ${row.foe}`
    ),
    byFaction: by(({ cell }) => cell.you),
    byCommander: by(({ row }) => row.commander),
    byRank: by(({ row }) => (row.rank < 0 ? null : rankName(row.rank))),
    byBuild: by(({ cell }) => cell.build),
    byDeck: by(({ row }) => row.deck),
    lengths: Object.entries(t.lengths)
      .map(([rounds, count]) => ({ rounds: Number(rounds), ...count }))
      .sort((a, b) => a.rounds - b.rounds),
    cards: tableRows(t.cards).sort(
      (a, b) => b.decks - a.decks || a.card.localeCompare(b.card)
    ),
    foeCards: tableRows(t.foeCards).sort(
      (a, b) => b.decks - a.decks || a.card.localeCompare(b.card)
    ),
  };
}

/** The most any count may be: far past any real total, below 2^53. */
const MAX_COUNT = 1e12;
/** More entries than any table has. */
const MAX_ENTRIES = 5000;

const isCount = (v: unknown): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= 0 && v <= MAX_COUNT;

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isOneOf = <T extends string | number>(
  v: unknown,
  list: readonly T[]
): v is T => (list as readonly unknown[]).includes(v);

function parseCounts<K extends string>(
  v: unknown,
  keys: readonly K[]
): Record<K, number> | null {
  if (!isObject(v)) return null;
  const out = zero(keys);
  for (const k of keys) {
    const n = v[k];
    if (!isCount(n)) return null;
    out[k] = n;
  }
  return out;
}

const RANKS_STORED = Array.from({ length: MAX_RANK + 2 }, (_, i) => i - 1);

const isFolded = (v: Record<string, unknown>) =>
  v.foe === "none" &&
  v.commander === FOLDED &&
  v.rank === -1 &&
  v.deck === FOLDED;

const isPlainRow = (v: Record<string, unknown>) =>
  isOneOf(v.foe, RECORD_FACTIONS) &&
  isOneOf(v.commander, RECORD_COMMANDERS) &&
  isOneOf(v.rank, RANKS_STORED) &&
  isOneOf(v.deck, DECK_KINDS);

function parseRow(v: unknown): BattleRow | null {
  if (!isObject(v)) return null;
  const counts = parseCounts(v, BATTLE_COUNTS);
  if (
    counts === null ||
    !(isFolded(v) || isPlainRow(v)) ||
    counts.wins > counts.games
  ) {
    return null;
  }
  return {
    foe: v.foe as RecordFaction,
    commander: v.commander as BattleRow["commander"],
    rank: v.rank as number,
    deck: v.deck as BattleRow["deck"],
    ...counts,
  };
}

const CARDS = new Set<string>(CARD_IDS);

/** A card table; a card no longer in the game is dropped. */
function parseCardTable<K extends string>(
  v: unknown,
  keys: readonly K[]
): Partial<Record<CardId, Record<K, number>>> | null {
  if (!isObject(v) || Object.keys(v).length > MAX_ENTRIES) return null;
  const out: Partial<Record<CardId, Record<K, number>>> = {};
  for (const [card, raw] of Object.entries(v)) {
    const counts = parseCounts(raw, keys);
    if (counts === null) return null;
    if (CARDS.has(card)) out[card as CardId] = counts;
  }
  return out;
}

/** Stored totals (a roll-up doc's), or null when anything is off. */
export function parseTotals(v: unknown): Totals | null {
  if (!isObject(v)) return null;
  const records = parseCounts(v, RECORD_COUNTS);
  if (records === null) return null;
  if (!Array.isArray(v.battles) || v.battles.length > MAX_ENTRIES) return null;
  const battles: BattleRow[] = [];
  for (const raw of v.battles) {
    const row = parseRow(raw);
    if (row === null) return null;
    battles.push(row);
  }
  if (!isObject(v.lengths) || Object.keys(v.lengths).length > MAX_ENTRIES) {
    return null;
  }
  const lengths: Record<string, LengthCount> = {};
  for (const [rounds, raw] of Object.entries(v.lengths)) {
    const counts = parseCounts(raw, LENGTH_COUNTS);
    if (
      !/^[1-9][0-9]?$/.test(rounds) ||
      Number(rounds) > LONGEST ||
      counts === null ||
      counts.wins > counts.games ||
      counts.givenUp > counts.games
    ) {
      return null;
    }
    lengths[rounds] = counts;
  }
  const cards = parseCardTable(v.cards, CARD_COUNTS);
  const foeCards = parseCardTable(v.foeCards, FOE_CARD_COUNTS);
  if (cards === null || foeCards === null) return null;
  return { ...records, battles, lengths, cards, foeCards };
}

/** A stored cell, or null. */
export function parseCell(v: unknown, isBuild: (b: string) => boolean) {
  if (!isObject(v)) return null;
  const { build, owner, mode, you } = v;
  if (
    typeof build !== "string" ||
    !(build === OTHER_BUILD || isBuild(build)) ||
    typeof owner !== "boolean" ||
    !isOneOf(mode, RECORD_MODES) ||
    !isOneOf(you, FACTION_IDS)
  ) {
    return null;
  }
  const totals = parseTotals(v.totals);
  return totals === null
    ? null
    : ({ build, owner, mode, you, totals } satisfies StatsCell);
}
