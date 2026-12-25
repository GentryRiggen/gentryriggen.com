/**
 * Battle telemetry (0.81.0): one anonymous record per finished battle, so
 * balance work can use real games. A record is everything needed to play
 * the battle again (seed, options, both decks, every move: ./replay.ts)
 * plus a few facts for quick counting. Nothing typed and nothing about the
 * player: no uid, account, deck or Walker name, callsign, or time finer
 * than the UTC day. firestore.rules (`hpBattles`) mirrors this shape;
 * __tests__/rulesSync.test.ts keeps them equal. Pure.
 */

import { CARD_IDS } from "../battle/cards";
import { FACTION_IDS, isFactionId } from "../battle/factions";
import type { BattleState, CardId, FactionId } from "../battle/types";
import { COMMANDER_IDS, type CommanderId } from "../commander/commanders";
import type { Match } from "../match";
import { ACTIONS_PATTERN, MAX_ACTIONS_CHARS } from "./codec";

/** The record's format: raise it when a field changes meaning. */
export const RECORD_VERSION = 1;

/**
 * Training is the save's "drill" mode; a duel is a Practice match; "draft"
 * is the Scrapyard (0.96.0).
 */
export const RECORD_MODES = [
  "ranked",
  "duel",
  "practice",
  "training",
  "draft",
] as const;
export type RecordMode = (typeof RECORD_MODES)[number];

/** A side that fights with no trait (some training fights). */
export const NO_FACTION = "none";
export type RecordFaction = FactionId | typeof NO_FACTION;

/** Who you fought in a duel: another player's deck, or a house deck. */
export const DUEL_FOES = ["duel", "house"] as const;
export type RecordCommander = CommanderId | (typeof DUEL_FOES)[number];

export const RECORD_COMMANDERS: readonly RecordCommander[] = [
  ...COMMANDER_IDS,
  ...DUEL_FOES,
];

export const MAX_DECK_CARDS = 40;
export const MAX_HULL = 99;
export const MAX_ROUNDS = 999;
export const MAX_RANK = 9;
export const MAX_SEED = 0xffffffff;

/** How long a record is kept: Firestore's TTL deletes it after this. */
export const RETENTION_DAYS = 365;

/** HARDPOINT_VERSION's shape; the rules check `build` against it. */
export const BUILD_PATTERN = "^[0-9]{1,3}[.][0-9]{1,3}[.][0-9]{1,3}$";

export const DAY_PATTERN = "^[0-9]{4}-[0-9]{2}-[0-9]{2}$";

export interface BattleRecord {
  v: typeof RECORD_VERSION;
  /** HARDPOINT_VERSION when it was played. */
  build: string;
  /**
   * The UTC day it was received (the rules require the server's). Usually
   * the day it was played, later for a battle that waited offline (0.95.0).
   */
  day: string;
  mode: RecordMode;
  /**
   * The rank index (0 Recruit to 9 Warlord) the opponent played at: your
   * ladder's rank in ranked, the deck's owner's rank in a duel, the fight's
   * in the Scrapyard; -1 when no rank set it (Practice, training).
   */
  rank: number;
  /** The faction you flew (the switched lesson's is The Quiet). */
  you: FactionId;
  foe: RecordFaction;
  commander: RecordCommander;
  /** Both decks as the battle began; training deals yours in this order. */
  youDeck: CardId[];
  foeDeck: CardId[];
  /** Each Walker's starting hull. */
  youHull: number;
  foeHull: number;
  seed: number;
  /** newBattle's options for your side: a steady opening hand, a dealt order. */
  steady: boolean;
  ordered: boolean;
  evenStart: boolean;
  noOverdrive: boolean;
  /** A battle given up is the foe's. */
  winner: "you" | "foe";
  givenUp: boolean;
  /** The round it ended in. */
  rounds: number;
  /** Each Walker's hull at the end. */
  youLeft: number;
  foeLeft: number;
  /** Every move of both sides (./codec.ts). */
  actions: string;
  /** The device played `actions` again and reached the same end. */
  ok: boolean;
  /** Played in a browser that signed in to /admin (Gentry's own games). */
  owner: boolean;
}

/** Every key a stored record has, `createdAt` and `expireAt` included. */
export const RECORD_KEYS = [
  "v",
  "build",
  "day",
  "createdAt",
  "expireAt",
  "mode",
  "rank",
  "you",
  "foe",
  "commander",
  "youDeck",
  "foeDeck",
  "youHull",
  "foeHull",
  "seed",
  "steady",
  "ordered",
  "evenStart",
  "noOverdrive",
  "winner",
  "givenUp",
  "rounds",
  "youLeft",
  "foeLeft",
  "actions",
  "ok",
  "owner",
] as const;

/** Who and where: what the save says about the battle beyond the match. */
export interface RecordContext {
  mode: RecordMode;
  rank: number;
  commander: RecordCommander;
  build: string;
  day: string;
  owner: boolean;
}

const clamp = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, Math.round(n)));

/**
 * The record of `match`, which has ended (won, lost or given up), or null
 * when it can't be played again: its moves weren't all kept (a battle
 * begun before 0.81.0), or a field is out of range. `ok` comes from
 * `check`, which plays it again (./replay.ts; injected to keep this
 * module light).
 */
export function buildRecord(
  match: Match,
  context: RecordContext,
  check: (record: BattleRecord, end: BattleState) => boolean
): BattleRecord | null {
  const { battle, decks } = match;
  const actions = match.log?.acts;
  if (actions === undefined || actions.length > MAX_ACTIONS_CHARS) return null;
  const you = battle.sides.player.faction;
  if (you === null) return null;
  if (
    decks.player.length > MAX_DECK_CARDS ||
    decks.enemy.length > MAX_DECK_CARDS
  ) {
    return null;
  }
  const isTraining = match.mode === "drill";
  const record: BattleRecord = {
    v: RECORD_VERSION,
    build: context.build,
    day: context.day,
    mode: context.mode,
    rank: clamp(context.rank, -1, MAX_RANK),
    you,
    foe: battle.sides.enemy.faction ?? NO_FACTION,
    commander: context.commander,
    youDeck: [...decks.player],
    foeDeck: [...decks.enemy],
    youHull: clamp(battle.sides.player.walkerMax, 1, MAX_HULL),
    foeHull: clamp(battle.sides.enemy.walkerMax, 1, MAX_HULL),
    seed: battle.seed >>> 0,
    // As drillMatch, startMatch and duelMatch build them.
    steady: !isTraining,
    ordered: isTraining,
    evenStart: battle.sides.enemy.evenStart === true,
    noOverdrive: battle.sides.player.overdriveOff === true,
    winner: battle.winner === "player" ? "you" : "foe",
    givenUp: battle.winner === null,
    rounds: clamp(battle.round, 1, MAX_ROUNDS),
    youLeft: clamp(battle.sides.player.walker, 0, MAX_HULL),
    foeLeft: clamp(battle.sides.enemy.walker, 0, MAX_HULL),
    actions,
    ok: false,
    owner: context.owner,
  };
  if (!isValidRecord(record)) return null;
  let ok = false;
  try {
    ok = check(record, battle);
  } catch {
    ok = false;
  }
  return { ...record, ok };
}

const ACTIONS_RE = new RegExp(ACTIONS_PATTERN);
const BUILD_RE = new RegExp(BUILD_PATTERN);
const DAY_RE = new RegExp(DAY_PATTERN);

const isInt = (v: unknown, min: number, max: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;

const isOneOf = <T extends string>(v: unknown, list: readonly T[]): v is T =>
  typeof v === "string" && (list as readonly string[]).includes(v);

const isDeck = (v: unknown): v is CardId[] =>
  Array.isArray(v) &&
  v.length <= MAX_DECK_CARDS &&
  v.every((id) => isOneOf(id, CARD_IDS));

const isBool = (v: unknown): v is boolean => typeof v === "boolean";

/**
 * What every real battle satisfies, across fields (firestore.rules checks
 * the same): a battle given up is the foe's; a duel's opponent is a shared
 * or house deck (`DUEL_FOES`) and no other mode's is; only training fights
 * a side with no trait (`NO_FACTION`: a lesson whose foe has no trait); a
 * Scrapyard opponent always plays at a rank.
 */
function isConsistent(
  mode: RecordMode,
  rank: number,
  commander: RecordCommander,
  foe: RecordFaction,
  givenUp: boolean,
  winner: "you" | "foe"
): boolean {
  const isDuelFoe = (DUEL_FOES as readonly string[]).includes(commander);
  return (
    (!givenUp || winner === "foe") &&
    (mode === "duel") === isDuelFoe &&
    (foe !== NO_FACTION || mode === "training") &&
    (mode !== "draft" || rank >= 0)
  );
}

/** The same checks as firestore.rules, for what is about to be sent. */
export function isValidRecord(v: BattleRecord): boolean {
  return parseRecord(v) !== null;
}

/**
 * A stored record, or null when anything is off. Untrusted input (a
 * downloaded or fetched doc): every field is checked and copied; anything
 * else on it (createdAt, expireAt, stray keys) is dropped.
 */
export function parseRecord(v: unknown): BattleRecord | null {
  if (typeof v !== "object" || v === null || Array.isArray(v)) return null;
  const d = v as Record<string, unknown>;
  if (
    d.v !== RECORD_VERSION ||
    typeof d.build !== "string" ||
    !BUILD_RE.test(d.build) ||
    typeof d.day !== "string" ||
    !DAY_RE.test(d.day) ||
    !isOneOf(d.mode, RECORD_MODES) ||
    !isInt(d.rank, -1, MAX_RANK) ||
    !isFactionId(d.you) ||
    !(d.foe === NO_FACTION || isFactionId(d.foe)) ||
    !isOneOf(d.commander, RECORD_COMMANDERS) ||
    !isDeck(d.youDeck) ||
    !isDeck(d.foeDeck) ||
    !isInt(d.youHull, 1, MAX_HULL) ||
    !isInt(d.foeHull, 1, MAX_HULL) ||
    !isInt(d.seed, 0, MAX_SEED) ||
    !isBool(d.steady) ||
    !isBool(d.ordered) ||
    !isBool(d.evenStart) ||
    !isBool(d.noOverdrive) ||
    !(d.winner === "you" || d.winner === "foe") ||
    !isBool(d.givenUp) ||
    !isInt(d.rounds, 1, MAX_ROUNDS) ||
    !isInt(d.youLeft, 0, MAX_HULL) ||
    !isInt(d.foeLeft, 0, MAX_HULL) ||
    typeof d.actions !== "string" ||
    d.actions.length > MAX_ACTIONS_CHARS ||
    !ACTIONS_RE.test(d.actions) ||
    !isBool(d.ok) ||
    !isBool(d.owner) ||
    !isConsistent(
      d.mode,
      d.rank,
      d.commander,
      d.foe as RecordFaction,
      d.givenUp,
      d.winner
    )
  ) {
    return null;
  }
  return {
    v: RECORD_VERSION,
    build: d.build,
    day: d.day,
    mode: d.mode,
    rank: d.rank,
    you: d.you,
    foe: d.foe as RecordFaction,
    commander: d.commander,
    youDeck: [...d.youDeck],
    foeDeck: [...d.foeDeck],
    youHull: d.youHull,
    foeHull: d.foeHull,
    seed: d.seed,
    steady: d.steady,
    ordered: d.ordered,
    evenStart: d.evenStart,
    noOverdrive: d.noOverdrive,
    winner: d.winner,
    givenUp: d.givenUp,
    rounds: d.rounds,
    youLeft: d.youLeft,
    foeLeft: d.foeLeft,
    actions: d.actions,
    ok: d.ok,
    owner: d.owner,
  };
}

/** The factions a record's `you` may be, and its `foe`. */
export const RECORD_FACTIONS: readonly RecordFaction[] = [
  ...FACTION_IDS,
  NO_FACTION,
];
