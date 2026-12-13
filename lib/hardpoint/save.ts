/**
 * Hardpoint's save: settings, the best run and the run in progress, battle
 * state included, so an update reload or iOS killing the tab resumes exactly
 * where it was. Versioned, validated and salvaging (the shape of
 * lib/flamelings/save.ts): a damaged battle restarts rather than losing the
 * run, and anything that had to be dropped is backed up first.
 */

import {
  CARD_IDS,
  TRACK_MAX,
  UNIT_IDS,
  UPGRADE_TRACKS,
  isOrder,
} from "./battle/cards";
import type {
  BattleState,
  Card,
  CardId,
  Mech,
  Side,
  SideState,
  UnitId,
} from "./battle/types";
import { LANES } from "./battle/cards";
import { NO_PERKS, type Perks } from "./battle/perks";
import {
  foeAt,
  moduleCount,
  moduleOfferAt,
  moduleSource,
  RUN,
  offerCache,
  offerRewards,
  rewardSource,
  startBattle,
  upgradeTracks,
} from "./run/run";
import { type EventOutcome, isEventId } from "./run/events";
import {
  MAP,
  type MapNode,
  NODE_KINDS,
  type NodeKind,
  type RunMap,
  isPathOn,
  legacyMap,
} from "./run/map";
import { type ModuleId, isModuleId, perksOf } from "./run/modules";
import type {
  DeckCard,
  EventState,
  Reward,
  RunPhase,
  RunRecord,
  RunState,
  RunStats,
  Track,
} from "./run/types";

export const SAVE_KEY = "hardpoint:v1";
/**
 * Bump when the shape changes; older saves are migrated on load.
 * - 1: 0.4.0 to 0.6.0.
 * - 2: 0.7.0, Legs: cards and mechs carry `legs`, mechs `hasMoved`. A
 *   schema 1 save reads them as 0 and false.
 * - 3: 0.9.0, Orders: a card may be an order (decks, hands, recruit
 *   offers), mechs carry `jammed` and `boost`, each side a `discard` pile.
 *   An older save reads them as false, 0 and empty.
 * - 4: 0.10.0, Modules: the run carries `modules` and `moduleOffer` (and a
 *   `module` phase); each battle side `perks`, `shield`, `hasFired` and
 *   `watchLane`. An older run has no modules; a battle in progress from one
 *   gets the perks its commander's modules give (so what the chip shows is
 *   what plays).
 * - 5: 0.11.0, the map: the run carries `map`, `path` and `event`, the
 *   `ladder` phase is `map`, and new `event` and `depot` phases; the best
 *   run carries `rows`. An older run (mid-ladder) carries on along the
 *   0.10.0 ladder as a one-node-a-row map, at the same place: nothing about
 *   it changes. An older best run's rows are its battles won.
 */
export const SAVE_SCHEMA = 5;
export const CORRUPT_PREFIX = "hardpoint:v1:corrupt";
const BACKUP_INDEX_KEY = `${CORRUPT_PREFIX}:index`;
export const BACKUPS_KEPT = 3;
/** More cards than any run can reach: a bigger deck is junk. */
const MAX_DECK = 60;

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

export interface SaveData {
  v: 1;
  schema: number;
  settings: Settings;
  best: RunRecord | null;
  runsStarted: number;
  runsWon: number;
  run: RunState | null;
}

export function emptySave(): SaveData {
  return {
    v: 1,
    schema: SAVE_SCHEMA,
    settings: { isQuickEnemy: false, seenHowTo: false, isChatterOn: true },
    best: null,
    runsStarted: 0,
    runsWon: 0,
    run: null,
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

/** A mech or an order. */
const isCardId = (v: unknown): v is CardId =>
  typeof v === "string" && (CARD_IDS as readonly string[]).includes(v);

const isSide = (v: unknown): v is Side => v === "player" || v === "enemy";

const PHASES: readonly RunPhase[] = [
  "map",
  "battle",
  "reward",
  "module",
  "event",
  "depot",
  "over",
];
const TRACKS: readonly Track[] = UPGRADE_TRACKS;

// --- Battle state: all or nothing (a half-read battle is no battle) ---

const isStep = (track: Track, v: unknown) => isInt(v, 0, TRACK_MAX[track]);
/** Legs came in schema 2: missing reads as none. */
const isLegs = (v: unknown) => v === undefined || isStep("legs", v);
const BIG = 1e6;

function isCard(v: unknown): v is Card {
  return (
    isObj(v) &&
    isInt(v.uid, 0, BIG) &&
    isCardId(v.unit) &&
    isStep("guns", v.guns) &&
    isStep("plating", v.plating) &&
    isLegs(v.legs) &&
    // An order never carries upgrades.
    (!isOrder(v.unit) || (v.guns === 0 && v.plating === 0 && !v.legs))
  );
}

function isMech(v: unknown): v is Mech {
  return (
    isObj(v) &&
    isInt(v.uid, 0, BIG) &&
    isUnit(v.unit) &&
    isStep("guns", v.guns) &&
    isStep("plating", v.plating) &&
    isLegs(v.legs) &&
    isInt(v.atk, 0, 99) &&
    isInt(v.maxHull, 1, 99) &&
    isInt(v.hull, 1, 99) &&
    typeof v.revealed === "boolean" &&
    typeof v.deployedThisTurn === "boolean" &&
    typeof v.hasAttacked === "boolean" &&
    (v.hasMoved === undefined || typeof v.hasMoved === "boolean") &&
    (v.jammed === undefined || typeof v.jammed === "boolean") &&
    (v.boost === undefined || isInt(v.boost, 0, 99))
  );
}

/** Schema 1 to 2: a card without Legs has none. */
function migrateCard(card: Card): Card {
  return { ...card, legs: card.legs ?? 0 };
}

/**
 * Schema 1 to 2: a mech without Legs has none, and hasn't moved. Schema 2
 * to 3: it isn't jammed or overcharged.
 */
function migrateMech(mech: Mech | null): Mech | null {
  if (!mech) return null;
  return {
    ...mech,
    legs: mech.legs ?? 0,
    hasMoved: mech.hasMoved ?? false,
    jammed: mech.jammed ?? false,
    boost: mech.boost ?? 0,
  };
}

/** Perks stored with a battle side, each field checked (missing: none). */
function parsePerks(v: unknown): Perks | null {
  if (!isObj(v)) return null;
  const out: Record<string, number | boolean> = { ...NO_PERKS };
  for (const [key, none] of Object.entries(NO_PERKS)) {
    const value = v[key];
    if (value === undefined) continue;
    if (typeof none === "boolean") {
      if (typeof value !== "boolean") return null;
      out[key] = value;
    } else {
      if (!isInt(value, 0, 99)) return null;
      out[key] = value;
    }
  }
  return out as unknown as Perks;
}

const isLane = (v: unknown) =>
  v === null || (LANES as readonly unknown[]).includes(v);

/**
 * Schema 2 to 3: no orders played yet, so the discard pile is empty.
 * Schema 3 to 4: no perks unless `fill` gives the ones its modules would.
 */
function migrateSide(
  side: SideState,
  seed: number,
  fill: Perks = NO_PERKS
): SideState {
  const stored = side.perks === undefined ? null : parsePerks(side.perks);
  const perks = stored ?? fill;
  // An Intel Feed filled in mid-battle watches a lane picked from the seed.
  const watchLane =
    side.watchLane !== undefined
      ? side.watchLane
      : perks.intel
        ? LANES[seed % LANES.length]
        : null;
  return {
    ...side,
    deck: side.deck.map(migrateCard),
    hand: side.hand.map(migrateCard),
    board: side.board.map(migrateMech),
    discard: (side.discard ?? []).map(migrateCard),
    perks,
    // A Walker already hit this battle has had its first hit: a Scrap Shield
    // filled in mid-battle is spent. (Only a commander's can be: an older
    // save has no player modules, and their Walker starts each fight full.)
    shield:
      side.shield ?? (side.walker < side.walkerMax ? 0 : perks.walkerShield),
    hasFired: side.hasFired ?? false,
    watchLane,
  };
}

function isSideState(v: unknown): v is SideState {
  return (
    isObj(v) &&
    isInt(v.walkerMax, 1, 999) &&
    isInt(v.walker, 0, v.walkerMax) &&
    isInt(v.power, 0, 99) &&
    isInt(v.maxPower, 0, 99) &&
    isInt(v.turnsTaken, 0, BIG) &&
    isInt(v.fatigue, 0, BIG) &&
    isInt(v.lost, 0, BIG) &&
    typeof v.gunUsed === "boolean" &&
    Array.isArray(v.deck) &&
    v.deck.every(isCard) &&
    Array.isArray(v.hand) &&
    v.hand.every(isCard) &&
    Array.isArray(v.board) &&
    v.board.length === 6 &&
    v.board.every((m) => m === null || isMech(m)) &&
    (v.discard === undefined ||
      (Array.isArray(v.discard) && v.discard.every(isCard))) &&
    (v.perks === undefined || parsePerks(v.perks) !== null) &&
    (v.shield === undefined || isInt(v.shield, 0, 99)) &&
    (v.hasFired === undefined || typeof v.hasFired === "boolean") &&
    (v.watchLane === undefined || isLane(v.watchLane))
  );
}

/**
 * A stored battle, or null if anything about it is off. `fill`: the perks
 * a side gets when the battle was saved before perks existed.
 */
export function parseBattle(
  v: unknown,
  fill: Partial<Record<Side, Perks>> = {}
): BattleState | null {
  if (
    !isObj(v) ||
    !isInt(v.seed, 0, 0xffffffff) ||
    !isInt(v.round, 1, BIG) ||
    !isSide(v.active) ||
    !(v.winner === null || isSide(v.winner)) ||
    !isObj(v.sides) ||
    !isSideState(v.sides.player) ||
    !isSideState(v.sides.enemy)
  ) {
    return null;
  }
  return {
    seed: v.seed,
    round: v.round,
    active: v.active,
    winner: v.winner,
    sides: {
      player: migrateSide(v.sides.player, v.seed, fill.player),
      enemy: migrateSide(v.sides.enemy, v.seed, fill.enemy),
    },
  };
}

// --- The run: salvaged field by field ---

function parseDeck(v: unknown): { deck: DeckCard[]; skipped: number } {
  const deck: DeckCard[] = [];
  let skipped = 0;
  const ids = new Set<number>();
  for (const entry of Array.isArray(v) ? v : []) {
    if (
      !isObj(entry) ||
      !isInt(entry.id, 1, BIG) ||
      ids.has(entry.id) ||
      !isCardId(entry.unit) ||
      deck.length >= MAX_DECK
    ) {
      skipped += 1;
      continue;
    }
    ids.add(entry.id);
    // An order takes no upgrades: any stored on one are dropped.
    const plain = isOrder(entry.unit);
    deck.push({
      id: entry.id,
      unit: entry.unit,
      guns: plain ? 0 : int(entry.guns, 0, TRACK_MAX.guns, 0),
      plating: plain ? 0 : int(entry.plating, 0, TRACK_MAX.plating, 0),
      legs: plain ? 0 : int(entry.legs, 0, TRACK_MAX.legs, 0),
    });
  }
  return { deck, skipped };
}

function parseReward(v: unknown, deck: DeckCard[]): Reward | null {
  if (!isObj(v)) return null;
  if (v.kind === "repair") {
    return { kind: "repair", amount: int(v.amount, 1, 99, RUN.repair) };
  }
  if (v.kind === "recruit") {
    const units = Array.isArray(v.units) ? v.units.filter(isCardId) : [];
    return units.length > 0 ? { kind: "recruit", units } : null;
  }
  // An upgrade must still be takeable: a Decoy or a maxed track would leave
  // "Take it" doing nothing, so such an offer is rolled again.
  const card = deck.find((c) => c.id === v.cardId);
  if (
    v.kind === "upgrade" &&
    card &&
    TRACKS.includes(v.track as Track) &&
    upgradeTracks(card).includes(v.track as Track)
  ) {
    return {
      kind: "upgrade",
      cardId: v.cardId as number,
      track: v.track as Track,
    };
  }
  return null;
}

function parseStats(v: unknown): RunStats {
  const o = isObj(v) ? v : {};
  return {
    battlesWon: int(o.battlesWon, 0, RUN.rows, 0),
    mechsDestroyed: int(o.mechsDestroyed, 0, BIG, 0),
    mechsLost: int(o.mechsLost, 0, BIG, 0),
  };
}

// --- The map: all or nothing (a half-read map is the ladder instead) ---

const isKind = (v: unknown): v is NodeKind =>
  typeof v === "string" && (NODE_KINDS as readonly string[]).includes(v);

/** A stored map, or null if anything about its shape is off. */
export function parseMap(v: unknown): RunMap | null {
  if (!isObj(v) || !Array.isArray(v.rows) || v.rows.length !== MAP.rows) {
    return null;
  }
  const stored = v.rows as unknown[];
  const rows: MapNode[][] = [];
  for (let r = 0; r < stored.length; r += 1) {
    const row = stored[r];
    const last = r === stored.length - 1;
    const below = last ? 0 : (stored[r + 1] as unknown[] | undefined)?.length;
    if (!Array.isArray(row) || row.length < 1 || row.length > MAP.maxNodes) {
      return null;
    }
    if (typeof below !== "number") return null;
    const nodes: MapNode[] = [];
    for (const n of row) {
      if (!isObj(n) || !isKind(n.kind) || !Array.isArray(n.next)) return null;
      const next = n.next as unknown[];
      const isOrdered = next.every(
        (j, k) =>
          isInt(j, 0, below - 1) && (k === 0 || j > (next[k - 1] as number))
      );
      if (!isOrdered) return null;
      if (last ? next.length !== 0 : next.length < 1) return null;
      if ((n.kind === "boss") !== last) return null;
      if (n.kind === "event" && !isEventId(n.event)) return null;
      const node: MapNode = { kind: n.kind, next: next as number[] };
      if (n.kind === "event") node.event = n.event as MapNode["event"];
      nodes.push(node);
    }
    rows.push(nodes);
  }
  return v.isLegacy === true ? { rows, isLegacy: true } : { rows };
}

/** How long the path is in each phase: the nodes taken so far. */
function pathLengthFor(
  phase: RunPhase,
  stage: number,
  result: RunState["result"]
): number {
  switch (phase) {
    case "battle":
    case "event":
    case "depot":
      return stage + 1;
    case "over":
      return result === "won" ? RUN.rows : stage + 1;
    default:
      return stage;
  }
}

const isTrack = (v: unknown): v is Track => TRACKS.includes(v as Track);

/** A stored event outcome, or null if anything about it is off. */
function parseOutcome(v: unknown): EventOutcome | null {
  if (
    !isObj(v) ||
    !isInt(v.choice, -1, 1) ||
    !isInt(v.hullFrom, 0, 999) ||
    !isInt(v.hullTo, 0, 999) ||
    !isInt(v.maxHull, 0, 99) ||
    !Array.isArray(v.added) ||
    !v.added.every(isCardId) ||
    !Array.isArray(v.removed) ||
    !v.removed.every(isCardId) ||
    !(v.then === "map" || v.then === "module" || v.then === "battle")
  ) {
    return null;
  }
  const up = v.upgraded;
  if (
    up !== null &&
    !(isObj(up) && isInt(up.cardId, 1, BIG) && isTrack(up.track))
  ) {
    return null;
  }
  return {
    choice: v.choice,
    hullFrom: v.hullFrom,
    hullTo: v.hullTo,
    maxHull: v.maxHull,
    added: v.added,
    removed: v.removed,
    upgraded:
      up === null
        ? null
        : { cardId: up.cardId as number, track: up.track as Track },
    then: v.then,
  };
}

/** A stored event in progress, or null if anything about it is off. */
function parseEvent(v: unknown): EventState | null {
  if (!isObj(v) || !isEventId(v.id)) return null;
  if (v.outcome === null) return { id: v.id, outcome: null };
  const outcome = parseOutcome(v.outcome);
  return outcome ? { id: v.id, outcome } : null;
}

interface ParsedRun {
  run: RunState | null;
  skipped: number;
}

/**
 * A stored run, salvaged: a bad card is dropped, a damaged battle restarts,
 * damaged rewards are offered again, a damaged map or path becomes the
 * ladder. Null only when there is no usable seed or deck.
 */
export function parseRun(v: unknown): ParsedRun {
  if (!isObj(v) || !isInt(v.seed, 0, 0xffffffff)) {
    return { run: null, skipped: v === null || v === undefined ? 0 : 1 };
  }
  const { deck, skipped: badCards } = parseDeck(v.deck);
  if (deck.length === 0) return { run: null, skipped: 1 };
  let skipped = badCards;
  const walkerMax = int(v.walkerMax, 1, 999, RUN.walkerMax);
  const maxId = Math.max(...deck.map((c) => c.id));
  const stage = int(v.stage, 0, RUN.rows, 0);
  // The ladder (before 0.11.0) is the map.
  const storedPhase = v.phase === "ladder" ? "map" : v.phase;
  let phase: RunPhase = PHASES.includes(storedPhase as RunPhase)
    ? (storedPhase as RunPhase)
    : "map";
  const result = v.result === "won" || v.result === "lost" ? v.result : null;
  if (phase === "over" && !result) phase = "map";
  if (phase !== "over" && stage >= RUN.rows) phase = "over";
  // Modules came in schema 4: an older run has none. Unknown or repeated
  // ids are dropped.
  const storedModules = Array.isArray(v.modules) ? v.modules : [];
  const modules = storedModules.filter(
    (id, i): id is ModuleId => isModuleId(id) && storedModules.indexOf(id) === i
  );
  if (modules.length !== storedModules.length) skipped += 1;
  const finalResult = phase === "over" ? (result ?? "won") : null;
  // The map came in schema 5: an older run carries on along the 0.10.0
  // ladder, at the same place. A damaged map or path does the same.
  const length = pathLengthFor(phase, stage, finalResult);
  const storedMap = v.map === undefined ? null : parseMap(v.map);
  const storedPath = Array.isArray(v.path) ? v.path : null;
  const isPathOk =
    storedMap !== null &&
    storedPath !== null &&
    storedPath.length === length &&
    storedPath.every((i) => isInt(i, 0, MAP.maxNodes - 1)) &&
    isPathOn(storedMap, storedPath as number[]);
  if (v.map !== undefined && !isPathOk) skipped += 1;
  const map = isPathOk && storedMap ? storedMap : legacyMap();
  const path = isPathOk
    ? (storedPath as number[])
    : Array.from({ length }, () => 0);
  const run: RunState = {
    seed: v.seed,
    stage,
    phase,
    walker: int(v.walker, phase === "over" ? 0 : 1, walkerMax, walkerMax),
    walkerMax,
    deck,
    nextCardId: Math.max(int(v.nextCardId, 1, BIG, 1), maxId + 1),
    stats: parseStats(v.stats),
    battle: null,
    rewards: null,
    result: finalResult,
    modules,
    moduleOffer: null,
    map,
    path,
    event: null,
  };
  if (phase === "battle") {
    // A battle saved before modules plays on with the perks its sides'
    // modules give (the player's from the run, the commander's innate).
    const battle = parseBattle(v.battle, {
      player: perksOf(modules),
      enemy: perksOf(foeAt(run).modules),
    });
    if (battle) run.battle = battle;
    else {
      // The fight starts again, at the same node.
      run.battle = startBattle(run).battle;
      skipped += 1;
    }
  }
  if (phase === "event") {
    const event = parseEvent(v.event);
    if (event) run.event = event;
    else {
      skipped += 1;
      // An unreadable choice may have been made (and paid for): move on.
      // No choice yet: the event opens again.
      const node = map.rows[stage]?.[path[stage]];
      const wasChosen = isObj(v.event) && v.event.outcome != null;
      if (!wasChosen && node?.kind === "event" && node.event) {
        run.event = { id: node.event, outcome: null };
      } else {
        run.stage = stage + 1;
        run.phase = "map";
      }
    }
  }
  if (run.phase === "reward") {
    const stored = Array.isArray(v.rewards) ? v.rewards : [];
    const rewards = stored
      .map((r) => parseReward(r, deck))
      .filter((r): r is Reward => r !== null);
    if (rewards.length === stored.length && rewards.length > 0) {
      run.rewards = rewards;
    } else {
      run.rewards =
        rewardSource(run) === "cache" ? offerCache(run) : offerRewards(run);
      skipped += 1;
    }
  }
  if (run.phase === "module") {
    const stored = Array.isArray(v.moduleOffer) ? v.moduleOffer : [];
    const offer = stored.filter(
      (id): id is ModuleId => isModuleId(id) && !modules.includes(id)
    );
    if (offer.length > 0 && offer.length === stored.length) {
      run.moduleOffer = offer;
    } else {
      const again = moduleOfferAt(
        run.seed,
        run.stage,
        modules,
        moduleCount(moduleSource(run))
      );
      if (again.length > 0) run.moduleOffer = again;
      else run.phase = "map";
      skipped += 1;
    }
  }
  return { run, skipped };
}

function parseRecord(v: unknown): RunRecord | null {
  if (!isObj(v)) return null;
  const battlesWon = int(v.battlesWon, 0, RUN.rows, 0);
  return {
    won: v.won === true,
    battlesWon,
    mechsDestroyed: int(v.mechsDestroyed, 0, BIG, 0),
    // Before the map, one battle a row.
    rows: int(v.rows, 0, RUN.rows, v.won === true ? RUN.rows : battlesWon),
  };
}

export interface ParsedSave {
  save: SaveData;
  /** Parts that could not be read as stored (so back the original up). */
  skipped: number;
  /** Written by a newer build: play it, never write over it. */
  newer: boolean;
}

/** Reads a save, salvaging what it can. Null when it is unreadable. */
export function parseSaveSalvaging(raw: unknown): ParsedSave | null {
  if (!isObj(raw) || raw.v !== 1) return null;
  const schema = int(raw.schema, 1, BIG, 1);
  const settings = isObj(raw.settings) ? raw.settings : {};
  const { run, skipped } = parseRun(raw.run);
  return {
    save: {
      v: 1,
      schema: Math.max(schema, SAVE_SCHEMA),
      settings: {
        isQuickEnemy: settings.isQuickEnemy === true,
        seenHowTo: settings.seenHowTo === true,
        isChatterOn: settings.isChatterOn !== false,
      },
      best: parseRecord(raw.best),
      runsStarted: int(raw.runsStarted, 0, BIG, 0),
      runsWon: int(raw.runsWon, 0, BIG, 0),
      run,
    },
    skipped,
    newer: schema > SAVE_SCHEMA,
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
 *   (the best run and totals are kept when they can be picked out).
 * - "repaired": parts couldn't be read and were dropped or rebuilt.
 * - "unsaved": progress can't be written (storage full or blocked).
 * - "newer": written by a newer build; played but never written over.
 */
export type SaveNotice = "reset" | "repaired" | "unsaved" | "newer";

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
 * What can still be kept from a save that won't parse as one: the best run,
 * the run counts and the settings. Reads a JSON object's fields, or picks
 * them out of the raw text when it isn't JSON at all.
 */
export function salvageScraps(raw: unknown, text: string): SaveData {
  const save = emptySave();
  let fields: Json = isObj(raw) ? raw : {};
  if (!isObj(raw)) {
    const best = /"best"\s*:\s*(\{[^{}]*\})/.exec(text);
    let parsedBest: unknown = null;
    try {
      parsedBest = best ? JSON.parse(best[1]) : null;
    } catch {
      parsedBest = null;
    }
    fields = {
      best: parsedBest,
      runsStarted: scrapeInt(text, "runsStarted"),
      runsWon: scrapeInt(text, "runsWon"),
      settings: {
        isQuickEnemy: /"isQuickEnemy"\s*:\s*true/.test(text),
        seenHowTo: /"seenHowTo"\s*:\s*true/.test(text),
        isChatterOn: !/"isChatterOn"\s*:\s*false/.test(text),
      },
    };
  }
  const settings = isObj(fields.settings) ? fields.settings : {};
  return {
    ...save,
    settings: {
      isQuickEnemy: settings.isQuickEnemy === true,
      seenHowTo: settings.seenHowTo === true,
      isChatterOn: settings.isChatterOn !== false,
    },
    best: parseRecord(fields.best),
    runsStarted: int(fields.runsStarted, 0, BIG, 0),
    runsWon: int(fields.runsWon, 0, BIG, 0),
  };
}

/**
 * Reads the save. Missing: a fresh one. Damaged: salvaged (the best run and
 * totals even from text that won't parse), the original backed up first (if
 * that fails the main key is left alone). Never throws.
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
  return {
    save: parsed?.save ?? salvageScraps(raw, text),
    writable,
    newer,
    notice: newer
      ? "newer"
      : !writable
        ? "unsaved"
        : parsed
          ? "repaired"
          : "reset",
  };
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
