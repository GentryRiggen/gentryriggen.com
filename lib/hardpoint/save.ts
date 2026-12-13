/**
 * Hardpoint's save: settings, your three deck slots, your records, your
 * place on the ranked ladder and any battle in progress (both decks included), so an update reload or iOS
 * killing the tab resumes exactly where it was. Versioned, validated and
 * salvaging (the shape of lib/flamelings/save.ts): a damaged part is
 * rebuilt rather than losing the rest, and anything that had to be dropped
 * is backed up first.
 */

import { UNIT_IDS } from "./battle/cards";
import type {
  BattleState,
  Card,
  Doctrine,
  Mech,
  Side,
  SideState,
  UnitId,
} from "./battle/types";
import {
  COMMANDER_IDS,
  type CommanderId,
  isCommanderId,
} from "./commander/commanders";
import { STARTER_DECKS } from "./deck/presets";
import { type DeckList, isCardId } from "./deck/rules";
import { type Match, type MatchMode, NO_RECORD, type WinLoss } from "./match";
import {
  RANKED_RULES,
  type RankHistory,
  type RankedState,
  TOP_RANK,
  doctrinesAt,
  startingRanked,
} from "./ranked/ranks";

export const SAVE_KEY = "hardpoint:v1";
/**
 * Bump when the shape changes; older saves are migrated on load.
 * - 1: 0.4.0 to 0.6.0.
 * - 2: 0.7.0, Legs on cards and mechs.
 * - 3: 0.9.0, orders.
 * - 4: 0.10.0, modules.
 * - 5: 0.11.0, the run map.
 * - 6: 0.12.0, your own deck: three deck slots, the selected one, records
 *   per commander and per deck, and a battle in progress (`match`) with
 *   both decks. Runs are retired: a schema 5 or older save keeps its
 *   settings, its run counts and its best run (as `legacyBestRow`), gets
 *   the three preset decks, and ends any run in progress (a battle in one
 *   too) with a notice on the title.
 * - 7: 0.13.0, ranked: your rank, stars, streak, Warlord victories, best
 *   rank, ranked record and unlocked doctrines (`ranked`), and a battle in
 *   progress says whether it is ranked or practice (`match.mode`). A
 *   schema 6 or older save starts on the ladder from its history
 *   (`startingRanked`); its battle in progress is practice.
 */
export const SAVE_SCHEMA = 7;
export const CORRUPT_PREFIX = "hardpoint:v1:corrupt";
const BACKUP_INDEX_KEY = `${CORRUPT_PREFIX}:index`;
export const BACKUPS_KEPT = 3;
/** Deck slots a player has. */
export const DECK_SLOTS = 3;
/** The longest deck name. */
export const DECK_NAME_MAX = 16;
/** More cards than a deck ever needs: a longer stored list is junk. */
const MAX_DECK = 40;

export interface Settings {
  /** Enemy turns play at speed. */
  isQuickEnemy: boolean;
  /**
   * The How to play guide has been shown (it opens by itself once, before
   * the first battle). Added in 0.5.0: older saves read it as false.
   */
  seenHowTo: boolean;
  /**
   * Commanders talk in battle (speech bubbles). Added in 0.8.0: missing
   * reads as on, so older saves need no migration.
   */
  isChatterOn: boolean;
}

/** One of your three decks: a short name (never leaves the device). */
export interface DeckSlot {
  name: string;
  cards: DeckList;
  /** Battles fought with this slot. */
  record: WinLoss;
}

export interface Stats {
  /** Single battles won and lost (0.12.0). */
  wins: number;
  losses: number;
  /** Runs played before 0.12.0, kept from the old save. */
  runsStarted: number;
  runsWon: number;
}

/**
 * The best run from before 0.12.0 (runs are retired). It placed the player
 * on the ranked ladder when 0.13.0 came in (`startingRanked`).
 */
export interface LegacyBestRow {
  won: boolean;
  /** Map rows cleared, of six. */
  rows: number;
  battlesWon: number;
  mechsDestroyed: number;
}

export interface SaveData {
  v: 1;
  schema: number;
  settings: Settings;
  stats: Stats;
  /** Always `DECK_SLOTS` long. */
  decks: DeckSlot[];
  /** The slot the Battle screen picks by default. */
  selectedDeck: number;
  /** Your record against each commander. */
  vs: Record<CommanderId, WinLoss>;
  legacyBestRow: LegacyBestRow | null;
  /** Your place on the ranked ladder (0.13.0). */
  ranked: RankedState;
  /** The battle in progress, if any. */
  match: Match | null;
}

/** The preset deck for slot `i`. */
export function presetSlot(i: number): DeckSlot {
  const preset = STARTER_DECKS[i % STARTER_DECKS.length];
  return { name: preset.name, cards: [...preset.cards], record: NO_RECORD };
}

function noRecords(): Record<CommanderId, WinLoss> {
  return Object.fromEntries(
    COMMANDER_IDS.map((id) => [id, { ...NO_RECORD }])
  ) as Record<CommanderId, WinLoss>;
}

export function emptySave(): SaveData {
  return {
    v: 1,
    schema: SAVE_SCHEMA,
    settings: { isQuickEnemy: false, seenHowTo: false, isChatterOn: true },
    stats: { wins: 0, losses: 0, runsStarted: 0, runsWon: 0 },
    decks: Array.from({ length: DECK_SLOTS }, (_, i) => presetSlot(i)),
    selectedDeck: 0,
    vs: noRecords(),
    legacyBestRow: null,
    ranked: startingRanked(historyOf(null, null, null)),
    match: null,
  };
}

/** What a save from before ranked says about its player. */
function historyOf(
  stats: Stats | null,
  vs: Record<CommanderId, WinLoss> | null,
  legacyBestRow: LegacyBestRow | null
): RankHistory {
  return {
    wins: stats?.wins ?? 0,
    losses: stats?.losses ?? 0,
    runsStarted: stats?.runsStarted ?? 0,
    runsWon: stats?.runsWon ?? 0,
    hasBeatenKessra: (vs?.kessra.won ?? 0) > 0,
    legacyBestRow,
  };
}

type Json = Record<string, unknown>;

const isObj = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const isInt = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;

function int(v: unknown, lo: number, hi: number, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v)
    ? Math.min(hi, Math.max(lo, Math.round(v)))
    : fallback;
}

const isUnit = (v: unknown): v is UnitId =>
  typeof v === "string" && (UNIT_IDS as readonly string[]).includes(v);

const isSide = (v: unknown): v is Side => v === "player" || v === "enemy";

const BIG = 1e6;

// --- Battle state: all or nothing (a half-read battle is no battle) ---

function parseCard(v: unknown): Card | null {
  return isObj(v) && isInt(v.uid, 0, BIG) && isCardId(v.unit)
    ? { uid: v.uid, unit: v.unit }
    : null;
}

function parseCards(v: unknown): Card[] | null {
  if (!Array.isArray(v)) return null;
  const cards = v.map(parseCard);
  return cards.every((c): c is Card => c !== null) ? cards : null;
}

function parseMech(v: unknown): Mech | null {
  if (
    !isObj(v) ||
    !isInt(v.uid, 0, BIG) ||
    !isUnit(v.unit) ||
    !isInt(v.atk, 0, 99) ||
    !isInt(v.maxHull, 1, 99) ||
    !isInt(v.hull, 1, v.maxHull) ||
    typeof v.revealed !== "boolean" ||
    typeof v.deployedThisTurn !== "boolean" ||
    typeof v.hasAttacked !== "boolean" ||
    typeof v.hasMoved !== "boolean" ||
    typeof v.jammed !== "boolean" ||
    !isInt(v.boost, 0, 99)
  ) {
    return null;
  }
  return {
    uid: v.uid,
    unit: v.unit,
    atk: v.atk,
    maxHull: v.maxHull,
    hull: v.hull,
    revealed: v.revealed,
    deployedThisTurn: v.deployedThisTurn,
    hasAttacked: v.hasAttacked,
    hasMoved: v.hasMoved,
    jammed: v.jammed,
    boost: v.boost,
  };
}

function parseSide(v: unknown): SideState | null {
  if (
    !isObj(v) ||
    !isInt(v.walkerMax, 1, 999) ||
    !isInt(v.walker, 0, v.walkerMax) ||
    !isInt(v.power, 0, 99) ||
    !isInt(v.maxPower, 0, 99) ||
    !isInt(v.turnsTaken, 0, BIG) ||
    !isInt(v.fatigue, 0, BIG) ||
    !isInt(v.lost, 0, BIG) ||
    typeof v.gunUsed !== "boolean" ||
    !Array.isArray(v.board) ||
    v.board.length !== 6
  ) {
    return null;
  }
  const deck = parseCards(v.deck);
  const hand = parseCards(v.hand);
  const discard = parseCards(v.discard);
  const stored: unknown[] = v.board;
  const board = stored.map((m) => (m === null ? null : parseMech(m)));
  if (
    !deck ||
    !hand ||
    !discard ||
    board.some((m, i) => m === null && stored[i] !== null)
  ) {
    return null;
  }
  return {
    walker: v.walker,
    walkerMax: v.walkerMax,
    power: v.power,
    maxPower: v.maxPower,
    turnsTaken: v.turnsTaken,
    deck,
    hand,
    board,
    fatigue: v.fatigue,
    gunUsed: v.gunUsed,
    lost: v.lost,
    discard,
  };
}

/** A stored battle, or null if anything about it is off. */
export function parseBattle(v: unknown): BattleState | null {
  if (
    !isObj(v) ||
    !isInt(v.seed, 0, 0xffffffff) ||
    !isInt(v.round, 1, BIG) ||
    !isSide(v.active) ||
    !(v.winner === null || isSide(v.winner)) ||
    !isObj(v.sides)
  ) {
    return null;
  }
  const player = parseSide(v.sides.player);
  const enemy = parseSide(v.sides.enemy);
  if (!player || !enemy) return null;
  return {
    seed: v.seed,
    round: v.round,
    active: v.active,
    winner: v.winner,
    sides: { player, enemy },
  };
}

/** A stored deck list (cards the game knows), or null. */
function parseDeckList(v: unknown): DeckList | null {
  if (!Array.isArray(v) || v.length > MAX_DECK || !v.every(isCardId)) {
    return null;
  }
  return [...v];
}

/** A stored battle in progress, or null if anything about it is off. */
export function parseMatch(v: unknown): Match | null {
  if (!isObj(v) || !isCommanderId(v.commander)) return null;
  if (!isInt(v.slot, 0, DECK_SLOTS - 1) || !isObj(v.decks)) return null;
  const player = parseDeckList(v.decks.player);
  const enemy = parseDeckList(v.decks.enemy);
  const battle = parseBattle(v.battle);
  if (!player || !enemy || !battle) return null;
  // Before 0.13.0 every battle was picked on the battle picker: practice.
  const mode: MatchMode = v.mode === "ranked" ? "ranked" : "practice";
  return {
    commander: v.commander,
    slot: v.slot,
    mode,
    decks: { player: [...player], enemy: [...enemy] },
    battle,
  };
}

// --- Decks and records: salvaged field by field ---

function parseRecord(v: unknown): WinLoss {
  const o = isObj(v) ? v : {};
  return { won: int(o.won, 0, BIG, 0), lost: int(o.lost, 0, BIG, 0) };
}

/**
 * A deck name: trimmed, single spaced, at most `DECK_NAME_MAX` characters
 * (counted in code points, so an emoji is never cut in half).
 */
export function cleanDeckName(name: string, fallback: string): string {
  const spaced = name.replace(/\s+/g, " ").trim();
  const clean = Array.from(spaced).slice(0, DECK_NAME_MAX).join("").trim();
  return clean || fallback;
}

/** One stored deck slot, or null if it can't be read. */
function parseDeckSlot(v: unknown, i: number): DeckSlot | null {
  const cards = isObj(v) ? parseDeckList(v.cards) : null;
  if (!isObj(v) || !cards || typeof v.name !== "string") return null;
  return {
    name: cleanDeckName(v.name, presetSlot(i).name),
    cards,
    record: parseRecord(v.record),
  };
}

interface ParsedDecks {
  decks: DeckSlot[];
  skipped: number;
  /** At least one slot went back to its preset. */
  isReset: boolean;
}

/**
 * The stored deck slots. A damaged or missing slot becomes its preset
 * again (and counts as skipped); a deck that breaks the rules is kept as it
 * is (the builder shows what to fix).
 */
function parseDecks(v: unknown): ParsedDecks {
  const stored = Array.isArray(v) ? v : [];
  let skipped = stored.length === DECK_SLOTS ? 0 : 1;
  let isReset = false;
  const decks = Array.from({ length: DECK_SLOTS }, (_, i): DeckSlot => {
    const slot = parseDeckSlot(stored[i], i);
    if (slot) return slot;
    if (i < stored.length) skipped += 1;
    isReset = true;
    return presetSlot(i);
  });
  return { decks, skipped, isReset };
}

function parseVs(v: unknown): Record<CommanderId, WinLoss> {
  const o = isObj(v) ? v : {};
  return Object.fromEntries(
    COMMANDER_IDS.map((id) => [id, parseRecord(o[id])])
  ) as Record<CommanderId, WinLoss>;
}

/** A best run from before 0.12.0 (schema 5 `best`, or a kept one). */
function parseBestRow(v: unknown): LegacyBestRow | null {
  if (!isObj(v)) return null;
  const won = v.won === true;
  const battlesWon = int(v.battlesWon, 0, 99, 0);
  return {
    won,
    // Before the map (0.11.0), one battle a row.
    rows: int(v.rows, 0, 6, won ? 6 : Math.min(6, battlesWon)),
    battlesWon,
    mechsDestroyed: int(v.mechsDestroyed, 0, BIG, 0),
  };
}

const isDoctrine = (v: unknown): v is Doctrine =>
  v === "assault" || v === "shadow" || v === "siege";

/**
 * A stored place on the ladder, salvaged field by field, or null when
 * there is none to read (the caller starts one from the history).
 */
function parseRanked(v: unknown): RankedState | null {
  if (!isObj(v) || !isInt(v.rank, 0, TOP_RANK)) return null;
  const rank = v.rank;
  const stored = Array.isArray(v.doctrines) ? v.doctrines : [];
  const open = new Set([...stored.filter(isDoctrine), ...doctrinesAt(rank)]);
  return {
    rank,
    stars: int(v.stars, 0, RANKED_RULES.starsPerRank, 0),
    streak: int(v.streak, 0, BIG, 0),
    warlordWins: int(v.warlordWins, 0, BIG, 0),
    bestRank: int(v.bestRank, rank, TOP_RANK, rank),
    record: parseRecord(v.record),
    doctrines: (["assault", "shadow", "siege"] as const).filter((d) =>
      open.has(d)
    ),
  };
}

function parseSettings(v: unknown): Settings {
  const settings = isObj(v) ? v : {};
  return {
    isQuickEnemy: settings.isQuickEnemy === true,
    seenHowTo: settings.seenHowTo === true,
    isChatterOn: settings.isChatterOn !== false,
  };
}

export interface ParsedSave {
  save: SaveData;
  /** Parts that could not be read as stored (so back the original up). */
  skipped: number;
  /** Written by a newer build: play it, never write over it. */
  newer: boolean;
  /**
   * A save from before 0.12.0 that played runs: it is told runs are
   * retired (any run in progress ended). Back the original up.
   */
  retired: boolean;
  /** A deck slot couldn't be read and went back to its preset. */
  decksReset: boolean;
}

/** A schema 5 or older save: runs retired, presets in, stats kept. */
function fromRuns(raw: Json): ParsedSave {
  const save = emptySave();
  const runsStarted = int(raw.runsStarted, 0, BIG, 0);
  const legacyBestRow = parseBestRow(raw.best);
  const stats: Stats = {
    ...save.stats,
    runsStarted,
    runsWon: int(raw.runsWon, 0, BIG, 0),
  };
  return {
    save: {
      ...save,
      settings: parseSettings(raw.settings),
      stats,
      legacyBestRow,
      ranked: startingRanked(historyOf(stats, null, legacyBestRow)),
    },
    skipped: 0,
    newer: false,
    retired: raw.run != null || runsStarted > 0 || legacyBestRow !== null,
    // Runs had no decks of their own: the presets are new, not a reset.
    decksReset: false,
  };
}

/** Reads a save, salvaging what it can. Null when it is unreadable. */
export function parseSaveSalvaging(raw: unknown): ParsedSave | null {
  if (!isObj(raw) || raw.v !== 1) return null;
  const schema = int(raw.schema, 1, BIG, 1);
  // Before decks (0.12.0, schema 6) a save played runs.
  if (schema < 6) return fromRuns(raw);
  const {
    decks,
    skipped: badDecks,
    isReset: decksReset,
  } = parseDecks(raw.decks);
  let skipped = badDecks;
  const match = raw.match == null ? null : parseMatch(raw.match);
  if (raw.match != null && !match) skipped += 1;
  const rawStats = isObj(raw.stats) ? raw.stats : {};
  const stats: Stats = {
    wins: int(rawStats.wins, 0, BIG, 0),
    losses: int(rawStats.losses, 0, BIG, 0),
    runsStarted: int(rawStats.runsStarted, 0, BIG, 0),
    runsWon: int(rawStats.runsWon, 0, BIG, 0),
  };
  const vs = parseVs(raw.vs);
  const legacyBestRow = parseBestRow(raw.legacyBestRow);
  // Schema 6 had no ladder: start one from the history. A schema 7 save
  // whose ladder can't be read is repaired the same way.
  let ranked = schema >= 7 ? parseRanked(raw.ranked) : null;
  if (!ranked) {
    if (schema >= 7) skipped += 1;
    ranked = startingRanked(historyOf(stats, vs, legacyBestRow));
  }
  return {
    save: {
      v: 1,
      // A schema 6 save is a schema 7 one now (a newer one keeps its own).
      schema: Math.max(schema, SAVE_SCHEMA),
      settings: parseSettings(raw.settings),
      stats,
      decks,
      selectedDeck: int(raw.selectedDeck, 0, DECK_SLOTS - 1, 0),
      vs,
      legacyBestRow,
      ranked,
      match,
    },
    skipped,
    newer: schema > SAVE_SCHEMA,
    retired: false,
    decksReset,
  };
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem?(key: string): void;
}

function browserStorage(): StorageLike | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

/** Saves `text` in a new timestamped slot and keeps only the last three. */
function backUp(text: string, storage: StorageLike, nowMs: number): boolean {
  try {
    let index: string[] = [];
    try {
      const stored = JSON.parse(storage.getItem(BACKUP_INDEX_KEY) ?? "[]");
      if (Array.isArray(stored)) {
        index = stored.filter((k): k is string => typeof k === "string");
      }
    } catch {
      index = [];
    }
    if (index.some((k) => storage.getItem(k) === text)) return true;
    let key = `${CORRUPT_PREFIX}:${nowMs}`;
    for (let n = 1; index.includes(key); n++) {
      key = `${CORRUPT_PREFIX}:${nowMs}-${n}`;
    }
    storage.setItem(key, text);
    index.push(key);
    while (index.length > BACKUPS_KEPT) {
      const old = index.shift();
      if (old) storage.removeItem?.(old);
    }
    storage.setItem(BACKUP_INDEX_KEY, JSON.stringify(index));
    return true;
  } catch {
    return false;
  }
}

/**
 * Something the player should hear about the save, in one calm line on the
 * title screen:
 * - "reset": the stored save couldn't be read at all; a fresh one started
 *   with the preset decks (the stats, settings and rank are kept when they
 *   can be picked out).
 * - "repaired": parts couldn't be read and were dropped or rebuilt; every
 *   deck was kept.
 * - "decksReset": parts couldn't be read, and a deck among them went back
 *   to its preset.
 * - "retired": a save from the runs era (before 0.12.0); runs are gone, the
 *   stats are kept and the preset decks are in.
 * - "unsaved": progress can't be written (storage full or blocked).
 * - "newer": written by a newer build; played but never written over.
 */
export type SaveNotice =
  "reset" | "repaired" | "decksReset" | "retired" | "unsaved" | "newer";

export interface LoadResult {
  save: SaveData;
  /**
   * False when the stored save could not be read or backed up before being
   * replaced, or is from a newer build: play on, but never overwrite it.
   */
  writable: boolean;
  newer: boolean;
  notice: SaveNotice | null;
}

/** A whole number stored under `key` in damaged JSON text, if any. */
function scrapeInt(text: string, key: string): number | undefined {
  const match = new RegExp(`"${key}"\\s*:\\s*(\\d{1,9})`).exec(text);
  return match ? Number(match[1]) : undefined;
}

/**
 * The deck slots picked out of damaged text, in order: each `{"name": ...,
 * "cards": [...]}` after `"decks"` (the shape `writeSave` stores).
 */
function scrapeDecks(text: string): unknown[] {
  const at = text.search(/"decks"\s*:\s*\[/);
  if (at < 0) return [];
  const slot =
    /\{\s*"name"\s*:\s*("(?:[^"\\]|\\.)*")\s*,\s*"cards"\s*:\s*(\[[^\]]*\])/g;
  slot.lastIndex = at;
  const found: unknown[] = [];
  for (let m = slot.exec(text); m && found.length < DECK_SLOTS;) {
    try {
      found.push({ name: JSON.parse(m[1]), cards: JSON.parse(m[2]) });
    } catch {
      break;
    }
    m = slot.exec(text);
  }
  return found;
}

export interface Scraps {
  save: SaveData;
  /** A deck slot couldn't be picked out and went back to its preset. */
  decksReset: boolean;
}

/**
 * What can still be kept from a save that won't parse as one: the deck
 * slots, the stats, the rank, the old best run and the settings. Reads a
 * JSON object's fields, or picks them out of the raw text when it isn't
 * JSON at all. A deck slot that can't be found goes back to its preset.
 */
export function salvageScraps(raw: unknown, text: string): Scraps {
  const save = emptySave();
  let fields: Json = isObj(raw) ? raw : {};
  if (!isObj(raw)) {
    const best = /"(?:legacyBestRow|best)"\s*:\s*(\{[^{}]*\})/.exec(text);
    let parsedBest: unknown = null;
    try {
      parsedBest = best ? JSON.parse(best[1]) : null;
    } catch {
      parsedBest = null;
    }
    fields = {
      legacyBestRow: parsedBest,
      stats: {
        wins: scrapeInt(text, "wins"),
        losses: scrapeInt(text, "losses"),
        runsStarted: scrapeInt(text, "runsStarted"),
        runsWon: scrapeInt(text, "runsWon"),
      },
      ranked: scrapeRanked(text),
      decks: scrapeDecks(text),
      settings: {
        isQuickEnemy: /"isQuickEnemy"\s*:\s*true/.test(text),
        seenHowTo: /"seenHowTo"\s*:\s*true/.test(text),
        isChatterOn: !/"isChatterOn"\s*:\s*false/.test(text),
      },
    };
  }
  // A runs-era object keeps its counts at the top.
  const counts = isObj(fields.stats) ? fields.stats : fields;
  const stats: Stats = {
    wins: int(counts.wins, 0, BIG, 0),
    losses: int(counts.losses, 0, BIG, 0),
    runsStarted: int(counts.runsStarted, 0, BIG, 0),
    runsWon: int(counts.runsWon, 0, BIG, 0),
  };
  const legacyBestRow = parseBestRow(fields.legacyBestRow ?? fields.best);
  const { decks, isReset } = parseDecks(fields.decks);
  return {
    save: {
      ...save,
      settings: parseSettings(fields.settings),
      stats,
      decks,
      legacyBestRow,
      ranked:
        parseRanked(fields.ranked) ??
        startingRanked(historyOf(stats, null, legacyBestRow)),
    },
    decksReset: isReset,
  };
}

/** The ladder picked out of damaged text: rank, stars and doctrines. */
function scrapeRanked(text: string): Json | null {
  const rank = scrapeInt(text, "rank");
  if (rank === undefined) return null;
  const doctrines = /"doctrines"\s*:\s*\[([^\]]*)\]/.exec(text)?.[1] ?? "";
  return {
    rank,
    stars: scrapeInt(text, "stars"),
    warlordWins: scrapeInt(text, "warlordWins"),
    bestRank: scrapeInt(text, "bestRank"),
    doctrines: [...doctrines.matchAll(/"(\w+)"/g)].map((m) => m[1]),
  };
}

/**
 * Reads the save. Missing: a fresh one. Damaged: salvaged (the stats and
 * the old best run even from text that won't parse), the original backed
 * up first (if that fails the main key is left alone). A runs-era save is
 * backed up too, then carried into decks with a notice. Never throws.
 */
export function loadSave(
  nowMs: number,
  storage: StorageLike | null = browserStorage()
): LoadResult {
  const fresh = (notice: SaveNotice | null): LoadResult => ({
    save: emptySave(),
    writable: false,
    newer: false,
    notice,
  });
  if (!storage) return fresh("unsaved");
  let text: string | null;
  try {
    text = storage.getItem(SAVE_KEY);
  } catch {
    return fresh("unsaved");
  }
  if (text === null) {
    return { save: emptySave(), writable: true, newer: false, notice: null };
  }
  let raw: unknown = undefined;
  let parsed: ParsedSave | null = null;
  try {
    raw = JSON.parse(text);
    parsed = parseSaveSalvaging(raw);
  } catch {
    parsed = null;
  }
  const newer = parsed?.newer ?? false;
  if (parsed?.retired) {
    // An announced change, not damage: the backup is a courtesy, so a full
    // storage doesn't stop the new save from being written.
    backUp(text, storage, nowMs);
    return { save: parsed.save, writable: true, newer, notice: "retired" };
  }
  if (parsed && parsed.skipped === 0) {
    return {
      save: parsed.save,
      writable: !newer,
      newer,
      notice: newer ? "newer" : null,
    };
  }
  const saved = newer || backUp(text, storage, nowMs);
  const writable = saved && !newer;
  const kept = parsed
    ? { save: parsed.save, decksReset: parsed.decksReset }
    : salvageScraps(raw, text);
  return {
    save: kept.save,
    writable,
    newer,
    notice: newer
      ? "newer"
      : !writable
        ? "unsaved"
        : damageNotice(parsed !== null, kept.decksReset),
  };
}

/** What a damaged save says: was it read at all, and did its decks last? */
function damageNotice(isParsed: boolean, decksReset: boolean): SaveNotice {
  if (!decksReset) return "repaired";
  return isParsed ? "decksReset" : "reset";
}

/** Writes the save; false (never throws) if storage refuses. */
export function writeSave(
  save: SaveData,
  storage: StorageLike | null = browserStorage()
): boolean {
  if (!storage) return false;
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
