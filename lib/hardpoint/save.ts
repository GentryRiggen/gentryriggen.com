/**
 * Hardpoint's save: settings, your three deck slots, your records, your
 * place on the ranked ladder and any battle in progress (both decks included), so an update reload or iOS
 * killing the tab resumes exactly where it was. Versioned, validated and
 * salvaging (the shape of lib/flamelings/save.ts): a damaged part is
 * rebuilt rather than losing the rest, and anything that had to be dropped
 * is backed up first.
 */

import {
  DECK_RULES,
  FIELD_KIT,
  LANES,
  UNIT_IDS,
  factionOf,
  isInPool,
} from "./battle/cards";
import { hasOwn } from "@/lib/game-kit/compat";
import { type BattleLog, MAX_HITS } from "./battle/battleLog";
import { LINK_NAMES, type LinkId } from "./battle/chain";
import { FACTION_IDS, isFactionId, majorityFaction } from "./battle/factions";
import type { Hit, HitSource } from "./battle/hitLog";
import { mixSeed, mulberry32 } from "./battle/rng";
import type {
  BattleState,
  Card,
  CardId,
  FactionId,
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
import {
  type Blow,
  OTHER_BLOWS,
  type Rival,
  type Rivals,
} from "./commander/rivals";
import { type DeckRef, choiceOf, deckChoices } from "./deck/choices";
import { DRILL_COUNT, LESSON_COUNT } from "./drills/drills";
import {
  type DrillProgress,
  NO_DRILLS,
  SKIPPED_DRILLS,
  fromOldDrills,
  isLessonStage,
  stagesOf,
  isTrainingOver,
  legacyDrills,
} from "./drills/progress";
import { STARTER_BY_FACTION, STARTER_DECKS } from "./deck/presets";
import { withCover } from "./deck/cover";
import { type DeckList, copiesOf, filledDeck, isCardId } from "./deck/rules";
import { type Match, type MatchMode, NO_RECORD, type WinLoss } from "./match";
import {
  type Career,
  careerFromLegacy,
  canEditDecks,
  newCareer,
  pickFaction,
  shuffledFactions,
} from "./ranked/career";
import {
  type RankHistory,
  type RankedState,
  TOP_RANK,
  isVeteran,
  newRanked,
  starsFor,
  startingRanked,
} from "./ranked/ranks";
import { catchUpContracts } from "./contracts/contracts";
import {
  type ContractsState,
  NO_CONTRACTS,
  parseContracts,
} from "./contracts/state";
import { catchUpSeason } from "./seasons/catchUp";
import { type ServiceRecords, parseService } from "./service/records";
import {
  type DraftState,
  NO_DRAFT,
  isDraftDamaged,
  parseDraft,
} from "./draft/state";
import { NO_TALLY, type BattleTally } from "./service/tally";
import { type Deeds, NO_DEEDS, parseDeeds } from "./file/deeds";
import {
  PRESTIGE,
  PRESTIGE_KINDS,
  type Prestige,
  type PrestigeId,
  type PrestigeKind,
  isPrestigeId,
  newPrestige,
} from "./seasons/prestige";
import {
  type SeasonRecord,
  type SeasonRow,
  type SeasonState,
  newSeasons,
} from "./seasons/seasons";
import {
  COLOURS,
  type ColourId,
  arsenalFaction,
  isArsenalId,
  isColourId,
} from "./tree/catalog";
import { OLD_WORKSHOP_COST, clearanceRefund } from "./tree/retired";
import {
  type Equipped,
  type FactionTree,
  type OwnedId,
  type Trees,
  newTree,
  newTrees,
  ownedArsenal,
  ownedArsenals,
} from "./tree/tree";
import type { TurnMemory } from "./retry";
import { type UnlockId, earnedUnlocks, isUnlockId } from "./unlocks";
import { isPuzzleId } from "./puzzles/puzzles";
import { EARLY_GAME_REV } from "./version";
import { decodeActions } from "./telemetry/codec";
import { setItemFirst } from "./telemetry/room";
import { cleanWalkerName } from "./walker/names";
import type { PilotBody } from "./pilot";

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
 * - 8: 0.14.0, factions replace doctrines: each deck slot has a `faction`,
 *   the ladder forgets its doctrines, and a battle's sides carry their
 *   faction (`faction`, `hotStartUsed`; a mech's `hitThisTurn`). A schema
 *   7 or older deck joins its majority faction (`joinFaction`) with a
 *   title notice; a battle in progress plays on without traits.
 * - 9: 0.15.0, a ladder per faction: `career` (your first faction, the
 *   unlocked ones, whose decks you may edit, a ladder each, the next
 *   opponents' factions, unlock scenes to show, starter records) takes
 *   the place of `ranked`; `selectedDeck` and `match.slot` may name a
 *   faction's starter; a ranked battle says its `ladder` and `noise`. A
 *   schema 8 or older save gets its most-used deck's faction first, with
 *   its rank, and every faction it has a deck of unlocked
 *   (`careerFromLegacy`), with one "ladders" title notice.
 * - 10: skipped (0.17.0 shipped before the Proving Grounds).
 * - 11: 0.17.0, Scrap and the faction trees: `trees` holds each
 *   faction's Scrap, the Colours bought and the ones worn. The Workshop
 *   is bought with Scrap now (it stays in `career.workshop`); an older
 *   save keeps every Workshop it had and gets one free for each faction
 *   already at Corporal or above (`grandfatherWorkshops`), and starts
 *   with no Scrap. No notice: nothing is lost.
 * - 12: 0.18.0, the Proving Grounds: `drills` (drills won, training
 *   skipped), and a battle in progress may be a drill (`match.mode`
 *   "drill", `match.drill`). An older save with any ranked history has
 *   skipped training (`legacyDrills`); anyone else starts it.
 * - 13: 0.21.0, seasons and prestige: `seasons` (the season the ladders
 *   are in, the last end scene seen, this season's peaks, the Hall of
 *   Service, marks per faction) and `prestige` (each faction's prestige
 *   Colours, owned and worn). An older save starts in season 1 with no
 *   marks, its ladders as they are, and each faction's peak where it
 *   stands (`newSeasons`); the clock then ends season 1 on time like
 *   anyone's. No notice: nothing is lost.
 * - 14: 0.24.0, a simpler start: `startedRev` (the early-game revision the
 *   save was started under), `declinedRev` (the last one whose fresh start
 *   it said no to) and `unlocksSeen` (unlock cards shown). An older save
 *   counts as started under revision 0 and has seen every unlock it has
 *   already earned, so it gets the fresh-start offer and no pile of cards.
 * - 15: 0.27.0, rivals: `rivals` (what each commander remembers of your
 *   last battle), and a battle that is over says what ended it
 *   (`match.blow`). An older save's commanders remember nothing yet. No
 *   notice: nothing is lost.
 * - 16: 0.34.0, the puzzles: `puzzles` (the ids solved). An older save has
 *   solved none. No notice: nothing is lost.
 * - 17: 0.42.0, the Hangar: `walkerName` (what you call your Walker; ""
 *   until you name it, which is how an older save reads). No notice.
 * - 18: 0.43.0, trophies: `trophy` (the commander whose part your Walker
 *   wears, or null). An older save wears none; the ones it has won come
 *   from `vs`. No notice.
 * - 19: 0.47.0, full hands: decks grew from 15 cards to 20. A whole deck
 *   of an older save is filled up from its faction's starter
 *   (`filledDeck`), with one "biggerDecks" title notice if it was one you
 *   could edit; a half-built one is left as it is. A battle in progress
 *   plays on with the decks and Walkers it has.
 * - 20: 0.49.0, training by salvage: `drills` is lessons, the fight of the
 *   lesson you are on, what you pulled out of each wreckage and the losses
 *   in a row. Old drills won carry over by `fromOldDrills` (a graduate
 *   stays one); an old drill in progress is dropped, as it counted
 *   nowhere. Anyone moved back to the first lesson gets one "training"
 *   title notice. A battle may carry the turns it can go back to
 *   (`match.turns`).
 * - 21: 0.50.0, switch sides: the last lesson has a fourth fight ("switch"
 *   in `drills.stage` and `match.stage`). Nothing to carry over: whoever is
 *   on Graduation stays there.
 * - 22: 0.61.0, one Scrap wallet: `scrap` holds every faction's Scrap
 *   (`trees` keeps what each owns and wears), and Clearance and the
 *   Workshop are gone (`readWallet`). An older save's Scrap is added
 *   together with everything paid for both, with one "refund" title notice
 *   if there was any. The refund is a pure function of the older save and
 *   is only ever worked out below this schema, so it can't be paid twice:
 *   loading the same older text again gives the same total, and a save that
 *   has had it says 22. Whoever could build decks still can
 *   (`career.hasEarlyDecks` in place of `career.workshop`). A selected deck
 *   that can't play becomes the one the old game played in its place.
 * - 23: 0.63.0, people: `pilot` (who you are, "her" or "him"; null until
 *   you pick, which is how an older save reads) and `costar` (a co-star's
 *   visits; dropped in 25). No notice: nothing is lost.
 * - 24: 0.69.0, the salt: `origin` (the opening story's revision this save
 *   has seen, ./walker/origin.ts). An older save reads 0, so one that
 *   already found its Walker in the old field is told the new story once.
 *   No notice: nothing is lost.
 * - 25: 0.80.0, service: `contracts` (dailies, the weekly and when they
 *   were dealt, ./contracts/state.ts) and `service` (each card's plays and
 *   kills, ./service/records.ts). An older save reads both empty. It drops
 *   `costar` (the co-star is gone) and `trophy` (nothing is worn: trophies
 *   go on the Hangar's kill board, read from `vs`). No notice: nothing is
 *   lost.
 * - 26: 0.90.0, the Scrapyard: `draft` (the run in progress, the best run,
 *   runs ended and the last result, ./draft/state.ts), and a battle may be
 *   a draft one (`match.mode` "draft"). An older save reads none. No
 *   notice: nothing is lost.
 * - 27: 0.102.0, medals: `deeds` (wins on one hull, wins at full hull and
 *   the longest chain, ./file/deeds.ts). An older save reads none; every
 *   other medal comes from what the save already had. No notice: nothing
 *   is lost.
 */
export const SAVE_SCHEMA = 27;
/** The first schema with one `scrap` for every faction. */
const WALLET_SCHEMA = 22;
/** The first schema with lessons in `drills`. */
const LESSONS_SCHEMA = 20;
/** The first schema with 20-card decks, and the size they had before. */
const BIG_DECK_SCHEMA = 19;
const OLD_DECK_SIZE = 15;
/** The first schema with `trees`. */
const TREES_SCHEMA = 11;
/** The first schema with `drills`. */
const DRILLS_SCHEMA = 12;
/** The first schema with `seasons` and `prestige`. */
const SEASONS_SCHEMA = 13;
/** The first schema with `startedRev`, `declinedRev` and `unlocksSeen`. */
const START_SCHEMA = 14;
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

/** One of your three decks: a short name. It leaves the device only in the
 * player's own online save (`account/cloud.ts`), never where others can read. */
export interface DeckSlot {
  name: string;
  /** Its faction (0.14.0): the cards must come from its pool or Neutral. */
  faction: FactionId;
  cards: DeckList;
  /** Battles fought with this slot. */
  record: WinLoss;
  /**
   * The card whose art is the deck's picture (0.82.0; ./deck/cover.ts),
   * always one in `cards`. Missing (any older save): its most expensive
   * card. Optional, so no schema bump: an older build drops it, and a deck
   * read without it shows the default.
   */
  cover?: CardId;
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
  /**
   * The deck the battle screens pick by default: a slot, or a faction's
   * starter (0.15.0).
   */
  selectedDeck: DeckRef;
  /** Your record against each commander. */
  vs: Record<CommanderId, WinLoss>;
  /** What each commander remembers of your last battle (0.27.0). */
  rivals: Rivals;
  /** Puzzles solved (0.34.0; ./puzzles/puzzles.ts), by id. */
  puzzles: string[];
  /**
   * Your Walker's name (0.42.0; ./walker/names.ts), "" until you pick one.
   * Typed by the player: it leaves the device only in their own online save
   * (`account/cloud.ts`), never in a duel deck or analytics.
   */
  walkerName: string;
  /** Who you are (0.63.0): picked once, changed in the Hangar. */
  pilot: PilotBody | null;
  /**
   * The opening story's revision this save has been told (0.69.0;
   * `ORIGIN_REV` in ./walker/origin.ts): 0 for any save from before.
   */
  origin: number;
  legacyBestRow: LegacyBestRow | null;
  /**
   * Your factions and their ladders (0.15.0; one ladder, `ranked`, from
   * 0.13.0).
   */
  career: Career;
  /** Scrap to spend, for every faction (0.61.0; one each from 0.17.0). */
  scrap: number;
  /** What each faction owns and wears (0.17.0). */
  trees: Trees;
  /** Training (0.18.0; lessons since 0.49.0): how far, or skipped. */
  drills: DrillProgress;
  /** Seasons (0.21.0): the season, its peaks, the Hall and the marks. */
  seasons: SeasonState;
  /** Prestige Colours (0.21.0), bought with marks and Scrap. */
  prestige: Prestige;
  /**
   * The early-game revision (`EARLY_GAME_REV`) this save was started under
   * (0.24.0; 0 for any save from before).
   */
  startedRev: number;
  /** The latest early-game revision whose fresh start was turned down. */
  declinedRev: number;
  /** Unlocks whose card has shown (0.24.0; ./unlocks.ts). */
  unlocksSeen: UnlockId[];
  /** Contracts held and when they were dealt (0.80.0). */
  contracts: ContractsState;
  /** Each card's plays and kills in ranked battles and duels (0.80.0). */
  service: ServiceRecords;
  /** The Scrapyard (0.90.0): the run in progress, the best and the last. */
  draft: DraftState;
  /** What happened in single battles, for medals (0.102.0). */
  deeds: Deeds;
  /** The battle in progress, if any. */
  match: Match | null;
}

/** The preset deck for slot `i`. */
export function presetSlot(i: number): DeckSlot {
  const preset = STARTER_DECKS[i % STARTER_DECKS.length];
  return {
    name: preset.name,
    faction: preset.faction,
    cards: [...preset.cards],
    record: NO_RECORD,
  };
}

function noRecords(): Record<CommanderId, WinLoss> {
  return Object.fromEntries(
    COMMANDER_IDS.map((id) => [id, { ...NO_RECORD }])
  ) as Record<CommanderId, WinLoss>;
}

export function emptySave(): SaveData {
  const career = newCareer();
  return {
    v: 1,
    schema: SAVE_SCHEMA,
    settings: { isQuickEnemy: false, seenHowTo: false, isChatterOn: true },
    stats: { wins: 0, losses: 0, runsStarted: 0, runsWon: 0 },
    decks: Array.from({ length: DECK_SLOTS }, (_, i) => presetSlot(i)),
    selectedDeck: 0,
    vs: noRecords(),
    rivals: {},
    puzzles: [],
    walkerName: "",
    pilot: null,
    origin: 0,
    legacyBestRow: null,
    career,
    scrap: 0,
    trees: newTrees(),
    drills: NO_DRILLS,
    seasons: newSeasons(career.ladders),
    prestige: newPrestige(),
    startedRev: EARLY_GAME_REV,
    declinedRev: 0,
    unlocksSeen: [],
    contracts: NO_CONTRACTS,
    service: {},
    draft: NO_DRAFT,
    deeds: NO_DEEDS,
    match: null,
  };
}

/**
 * A save from before the simple start (0.24.0): started under revision 0,
 * and every unlock it has already earned counts as shown.
 */
function fromBeforeStart(save: SaveData): SaveData {
  return {
    ...save,
    startedRev: 0,
    declinedRev: 0,
    unlocksSeen: earnedUnlocks(save),
  };
}

/** Stored unlock ids: known ones, each once, in the order stored. */
function parseUnlocks(v: unknown): UnlockId[] {
  return Array.isArray(v) ? [...new Set(v.filter(isUnlockId))] : [];
}

/**
 * The schema 14 fields of a stored save (or of salvaged fields), read onto
 * `save`. An older save reads as one from before 0.24.0. In a schema 14
 * one, a revision that can't be read counts as the current one (never a
 * reason to offer a fresh start again), and a missing list of unlocks
 * seen counts every earned one as seen.
 */
/** Who you picked to be, or null (nothing picked, or unreadable). */
export function parsePilot(v: unknown): PilotBody | null {
  return v === "her" || v === "him" ? v : null;
}

function withStartFields(save: SaveData, raw: Json, schema: number): SaveData {
  if (schema < START_SCHEMA) return fromBeforeStart(save);
  const rev = (v: unknown) => (isInt(v, 0, BIG) ? v : EARLY_GAME_REV);
  return {
    ...save,
    startedRev: rev(raw.startedRev),
    declinedRev: rev(raw.declinedRev),
    unlocksSeen: Array.isArray(raw.unlocksSeen)
      ? parseUnlocks(raw.unlocksSeen)
      : earnedUnlocks(save),
  };
}

/**
 * A new player picked `faction`: it's theirs, with its starter selected,
 * and their three deck slots wait empty, in that faction, for when its
 * decks can be built.
 */
export function withFirstFaction(
  save: SaveData,
  faction: FactionId,
  random: () => number
): SaveData {
  return {
    ...save,
    career: pickFaction(save.career, faction, random),
    decks: Array.from({ length: DECK_SLOTS }, (_, i) => ({
      name: `Deck ${i + 1}`,
      faction,
      cards: [],
      record: { ...NO_RECORD },
    })),
    selectedDeck: faction,
    drills: NO_DRILLS,
  };
}

/** A seeded random from a save's numbers: a migration replays the same. */
function saveRandom(stats: Stats): () => number {
  return mulberry32(
    mixSeed(stats.wins, stats.losses, stats.runsStarted, stats.runsWon, 15)
  );
}

/**
 * The career of a save from before 0.15.0 (its one ladder and its decks):
 * see `careerFromLegacy`.
 */
function legacyCareer(
  ranked: RankedState,
  decks: readonly DeckSlot[],
  selectedDeck: number,
  stats: Stats
): Career {
  return careerFromLegacy(
    {
      ranked,
      decks: decks.map((d) => ({
        faction: d.faction,
        battles: d.record.won + d.record.lost,
      })),
      selectedDeck,
    },
    saveRandom(stats)
  );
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
    !isInt(v.boost, 0, 99) ||
    !(v.hitThisTurn === undefined || typeof v.hitThisTurn === "boolean") ||
    !(v.shielded === undefined || typeof v.shielded === "boolean") ||
    !(v.dark === undefined || typeof v.dark === "boolean") ||
    !(v.rigged === undefined || typeof v.rigged === "boolean") ||
    !(v.lit === undefined || typeof v.lit === "boolean")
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
    // Before 0.14.0 nothing read it.
    hitThisTurn: v.hitThisTurn === true,
    // Hold the Line (0.22.0); only kept while it is up.
    ...(v.shielded === true ? { shielded: true } : {}),
    // Lights Out (0.30.0), the same.
    ...(v.dark === true ? { dark: true } : {}),
    // The combo cards (0.39.0), the same.
    ...(isInt(v.charge, 1, 99) ? { charge: v.charge } : {}),
    ...(v.rigged === true ? { rigged: true } : {}),
    ...(isInt(v.marked, 1, 2) ? { marked: v.marked } : {}),
    ...(v.lit === true ? { lit: true } : {}),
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
    !isInt(v.lost, 0, BIG) ||
    typeof v.gunUsed !== "boolean" ||
    !Array.isArray(v.board) ||
    v.board.length !== 6 ||
    !(v.faction == null || isFactionId(v.faction)) ||
    !(v.hotStartUsed === undefined || typeof v.hotStartUsed === "boolean")
  ) {
    return null;
  }
  const deck = parseCards(v.deck);
  const hand = parseCards(v.hand);
  const discard = parseCards(v.discard);
  const stored: unknown[] = v.board;
  const seen: unknown[] = Array.isArray(v.shown) ? v.shown : [];
  const shown = FIELD_KIT.filter((id) => seen.includes(id));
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
    // A battle begun before 0.14.0 has no factions: it plays without traits.
    faction: isFactionId(v.faction) ? v.faction : null,
    hotStartUsed: v.hotStartUsed === true,
    walker: v.walker,
    walkerMax: v.walkerMax,
    power: v.power,
    maxPower: v.maxPower,
    turnsTaken: v.turnsTaken,
    deck,
    hand,
    board,
    gunUsed: v.gunUsed,
    lost: v.lost,
    discard,
    // Overdrive (0.30.0): a battle from before has none of these yet.
    ...(v.overdriveOff === true ? { overdriveOff: true } : {}),
    ...(v.evenStart === true ? { evenStart: true } : {}),
    ...(v.overdriveUsed === true ? { overdriveUsed: true } : {}),
    ...(v.overdriveSeen === true ? { overdriveSeen: true } : {}),
    ...(v.allEyes === true ? { allEyes: true } : {}),
    // This turn's shots and wrecks (0.38.0), for the combo cards.
    ...(isInt(v.shots, 1, 99) ? { shots: v.shots } : {}),
    ...(isInt(v.kills, 1, 99) ? { kills: v.kills } : {}),
    // And its Tripwires (0.39.0).
    ...(Array.isArray(v.wires) && v.wires.length > 0
      ? { wires: LANES.filter((l) => (v.wires as unknown[]).includes(l)) }
      : {}),
    // The field kit cards it has shown (0.97.0).
    ...(shown.length > 0 ? { shown } : {}),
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

const isBlow = (v: unknown): v is Blow =>
  isCardId(v) || (OTHER_BLOWS as readonly unknown[]).includes(v);

/** The turns a battle can go back to, or null (it simply can't, then). */
function parseTurns(v: unknown): TurnMemory | null {
  if (!isObj(v)) return null;
  const start = parseBattle(v.start);
  if (!start) return null;
  const worst = v.worst == null ? null : parseBattle(v.worst);
  return { start, worst, cost: worst ? int(v.cost, 0, 999, 0) : 0 };
}

const isUnitId = (v: unknown): v is UnitId =>
  (UNIT_IDS as readonly unknown[]).includes(v);

function parseHitSource(v: unknown): HitSource | null {
  if (!isObj(v)) return null;
  switch (v.kind) {
    case "mech":
      return isUnitId(v.unit)
        ? { kind: "mech", unit: v.unit, isReturnFire: v.isReturnFire === true }
        : null;
    case "gun":
      return { kind: "gun" };
    case "order":
      return isCardId(v.card) ? { kind: "order", card: v.card } : null;
    case "overdrive":
      return isFactionId(v.faction)
        ? { kind: "overdrive", faction: v.faction }
        : null;
    default:
      return null;
  }
}

function parseHit(v: unknown): Hit | null {
  if (!isObj(v)) return null;
  const source = parseHitSource(v.source);
  const { victim, damage, round } = v;
  if (!source || !(victim === "walker" || isUnitId(victim))) return null;
  if (!isInt(damage, 1, BIG) || !isInt(round, 1, BIG)) return null;
  const lane = LANES.find((l) => l === v.lane) ?? null;
  return { source, victim, damage, round, lane };
}

/** What the battle remembers of itself: what can't be read is left out. */
function parseLog(v: unknown): BattleLog | null {
  if (!isObj(v)) return null;
  const { chain } = v;
  const hits = Array.isArray(v.hits) ? v.hits.slice(-MAX_HITS) : [];
  return {
    chain:
      isObj(chain) &&
      typeof chain.id === "string" &&
      hasOwn(LINK_NAMES, chain.id) &&
      isInt(chain.count, 1, BIG) &&
      isInt(chain.round, 1, BIG)
        ? {
            count: chain.count,
            id: chain.id as LinkId,
            round: chain.round,
          }
        : null,
    hits: hits.map(parseHit).filter((hit) => hit !== null),
    tally: parseTally(v.tally),
    // Every move (0.81.0): kept only whole and in the codec's grammar.
    ...(decodeActions(v.acts) !== null ? { acts: v.acts as string } : {}),
  };
}

/** A battle's tally (0.80.0): known cards, counts clamped; else none. */
function parseTally(v: unknown): BattleTally {
  if (!isObj(v)) return NO_TALLY;
  return {
    cards: parseService(v.cards),
    kills: int(v.kills, 0, BIG, 0),
    walker: int(v.walker, 0, BIG, 0),
  };
}

/** A stored battle in progress, or null if anything about it is off. */
export function parseMatch(v: unknown): Match | null {
  if (!isObj(v) || !isCommanderId(v.commander)) return null;
  const slot = parseDeckRef(v.slot);
  if (slot === null || !isObj(v.decks)) return null;
  const player = parseDeckList(v.decks.player);
  const enemy = parseDeckList(v.decks.enemy);
  const battle = parseBattle(v.battle);
  if (!player || !enemy || !battle) return null;
  // Before 0.13.0 every battle was picked on the battle picker: practice.
  // A drill (0.16.0) names its drill; without one it plays as practice.
  const drill = isInt(v.drill, 0, DRILL_COUNT - 1) ? v.drill : null;
  const mode: MatchMode =
    v.mode === "ranked" || v.mode === "draft"
      ? v.mode
      : v.mode === "drill" && drill !== null
        ? "drill"
        : "practice";
  // Drills have no Overdrive, one begun before 0.30.0 included.
  if (mode === "drill") {
    battle.sides.player.overdriveOff = true;
    battle.sides.enemy.overdriveOff = true;
  }
  // Ranked and the Scrapyard never go back a turn.
  const turns =
    mode === "ranked" || mode === "draft" ? null : parseTurns(v.turns);
  const log = parseLog(v.log);
  if (mode === "drill" && turns) {
    for (const turn of [turns.start, turns.worst]) {
      if (!turn) continue;
      turn.sides.player.overdriveOff = true;
      turn.sides.enemy.overdriveOff = true;
    }
  }
  const noise =
    typeof v.noise === "number" && Number.isFinite(v.noise) && v.noise >= 0
      ? Math.min(v.noise, 99)
      : undefined;
  return {
    commander: v.commander,
    slot,
    mode,
    ...(mode === "ranked" && isFactionId(v.ladder) ? { ladder: v.ladder } : {}),
    ...(mode === "drill" && drill !== null ? { drill } : {}),
    ...(mode === "drill" && isLessonStage(v.stage) ? { stage: v.stage } : {}),
    ...(noise !== undefined ? { noise } : {}),
    ...(v.isSharp === true ? { isSharp: true } : {}),
    ...(isBlow(v.blow) ? { blow: v.blow } : {}),
    ...(turns ? { turns } : {}),
    ...(log ? { log } : {}),
    decks: { player: [...player], enemy: [...enemy] },
    battle,
  };
}

/** A deck slot's index or a faction's id (its starter), or null. */
function parseDeckRef(v: unknown): DeckRef | null {
  if (isFactionId(v)) return v;
  return isInt(v, 0, DECK_SLOTS - 1) ? v : null;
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

/**
 * A tie for a deck's faction goes to the deck's more particular side:
 * Shadow and Siege cards say more about a deck than Assault ones.
 */
const JOIN_TIE_ORDER: readonly FactionId[] = [
  "quiet",
  "overwatch",
  "brass",
  "rattlers",
];

/**
 * A deck from before factions (0.14.0) joins one: the faction most of its
 * cards now belong to (Assault cards are the Red Rattlers', Shadow ones
 * the Quiet's, Siege ones Overwatch's or Brass's), or `fallback` when it
 * has none. Each card outside that faction's pool is swapped for the next
 * card of the faction's starter that still fits (copy limit), so the deck
 * keeps its size.
 */
export function joinFaction(
  cards: DeckList,
  fallback: FactionId
): { faction: FactionId; cards: CardId[] } {
  const faction =
    majorityFaction(cards.map(factionOf), JOIN_TIE_ORDER) ?? fallback;
  const kept = cards.filter((id) => isInPool(id, faction));
  const missing = cards.length - kept.length;
  const out = [...kept];
  const starter = STARTER_BY_FACTION[faction].cards;
  for (let added = 0; added < missing; added += 1) {
    const next =
      starter.find(
        (id) =>
          copiesOf(out, id) <
          Math.min(DECK_RULES.maxCopies, copiesOf(starter, id))
      ) ?? starter.find((id) => copiesOf(out, id) < DECK_RULES.maxCopies);
    if (!next) break;
    out.push(next);
  }
  return { faction, cards: out };
}

/**
 * One stored deck slot, or null if it can't be read. A deck from before
 * factions, or with a faction this build doesn't know, joins one.
 */
function parseDeckSlot(v: unknown, i: number): ParsedSlot | null {
  const cards = isObj(v) ? parseDeckList(v.cards) : null;
  if (!isObj(v) || !cards || typeof v.name !== "string") return null;
  const name = cleanDeckName(v.name, presetSlot(i).name);
  const record = parseRecord(v.record);
  // A cover that isn't a card, or has left the deck, is dropped.
  const cover = isCardId(v.cover) ? v.cover : null;
  if (isFactionId(v.faction)) {
    return {
      slot: withCover({ name, faction: v.faction, cards, record }, cover),
      joined: false,
    };
  }
  const joined = joinFaction(cards, presetSlot(i).faction);
  return { slot: withCover({ name, ...joined, record }, cover), joined: true };
}

interface ParsedSlot {
  slot: DeckSlot;
  /** It had no faction and joined one. */
  joined: boolean;
}

interface ParsedDecks {
  decks: DeckSlot[];
  skipped: number;
  /** At least one slot went back to its preset. */
  isReset: boolean;
  /** At least one deck from before factions joined one. */
  joined: boolean;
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
  let joined = false;
  const decks = Array.from({ length: DECK_SLOTS }, (_, i): DeckSlot => {
    const parsed = parseDeckSlot(stored[i], i);
    if (parsed) {
      joined ||= parsed.joined;
      return parsed.slot;
    }
    if (i < stored.length) skipped += 1;
    isReset = true;
    return presetSlot(i);
  });
  return { decks, skipped, isReset, joined };
}

function parseVs(v: unknown): Record<CommanderId, WinLoss> {
  const o = isObj(v) ? v : {};
  return Object.fromEntries(
    COMMANDER_IDS.map((id) => [id, parseRecord(o[id])])
  ) as Record<CommanderId, WinLoss>;
}

/** One commander's memory, or null when who won can't be read. */
function parseRival(v: unknown): Rival | null {
  if (!isObj(v) || !isSide(v.lastWinner)) return null;
  return {
    lastWinner: v.lastWinner,
    streak: int(v.streak, 1, BIG, 1),
    blow: isBlow(v.blow) ? v.blow : null,
    rounds: int(v.rounds, 1, BIG, 1),
    ...(isInt(v.bestChain, 1, BIG) ? { bestChain: v.bestChain } : {}),
  };
}

/** What the commanders remember: one that can't be read has forgotten. */
function parseRivals(v: unknown): Rivals {
  const out: Rivals = {};
  if (!isObj(v)) return out;
  for (const id of COMMANDER_IDS) {
    const rival = parseRival(v[id]);
    if (rival) out[id] = rival;
  }
  return out;
}

/** The puzzles solved: ids this build knows, once each. */
function parsePuzzles(v: unknown): string[] {
  return Array.isArray(v) ? [...new Set(v.filter(isPuzzleId))] : [];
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

/**
 * A stored place on a ladder, salvaged field by field, or null when
 * there is none to read (the caller starts one from the history). A
 * schema 7 ladder's doctrines are left behind.
 */
function parseRanked(v: unknown, recordedPeak = 0): RankedState | null {
  if (!isObj(v) || !isInt(v.rank, 0, TOP_RANK)) return null;
  const rank = v.rank;
  // Unreadable: the highest this ladder is known to have stood (0.24.0:
  // the unlocks are gated on it, so never below a recorded season peak).
  const knownBest = Math.max(rank, recordedPeak);
  return {
    rank,
    stars: int(v.stars, 0, starsFor(rank), 0),
    streak: int(v.streak, 0, BIG, 0),
    warlordWins: int(v.warlordWins, 0, BIG, 0),
    bestRank: int(v.bestRank, rank, TOP_RANK, knownBest),
    record: parseRecord(v.record),
  };
}

/** Stored faction ids, known and each once. */
function parseFactionList(v: unknown): FactionId[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter(isFactionId))];
}

/**
 * A stored career (schema 9), salvaged field by field, or null when there
 * is none to read. A ladder that can't be read starts at Recruit.
 */
/**
 * The highest rank each faction is recorded at in stored seasons (this
 * season's peaks and every Hall of Service row), read loosely: a fallback
 * for a ladder whose best rank can't be read.
 */
function recordedPeaks(v: unknown): Record<FactionId, number> {
  const out = Object.fromEntries(FACTION_IDS.map((f) => [f, 0])) as Record<
    FactionId,
    number
  >;
  if (!isObj(v)) return out;
  const note = (faction: unknown, rank: unknown) => {
    if (isFactionId(faction) && isInt(rank, 0, TOP_RANK)) {
      out[faction] = Math.max(out[faction], rank);
    }
  };
  if (isObj(v.peaks)) {
    for (const f of FACTION_IDS) note(f, v.peaks[f]);
  }
  if (Array.isArray(v.history)) {
    for (const entry of v.history) {
      if (!isObj(entry) || !Array.isArray(entry.rows)) continue;
      for (const row of entry.rows) {
        if (!isObj(row)) continue;
        note(row.faction, row.peak);
        note(row.faction, row.final);
      }
    }
  }
  return out;
}

function parseCareer(
  v: unknown,
  stats: Stats,
  peaks: Record<FactionId, number> = recordedPeaks(null)
): Career | null {
  if (!isObj(v)) return null;
  let unlocked = parseFactionList(v.unlocked);
  const first = isFactionId(v.first) ? v.first : (unlocked[0] ?? null);
  if (first && !unlocked.includes(first)) unlocked = [first, ...unlocked];
  if (!first) unlocked = [];
  const ladders = isObj(v.ladders) ? v.ladders : {};
  const starters = isObj(v.starters) ? v.starters : {};
  const bag = parseFactionList(v.bag);
  return {
    first,
    unlocked,
    // Before 0.61.0: the factions whose decks could be edited.
    hasEarlyDecks:
      v.hasEarlyDecks === true || parseFactionList(v.workshop).length > 0,
    ladders: Object.fromEntries(
      FACTION_IDS.map((f) => [
        f,
        parseRanked(ladders[f], peaks[f]) ?? newRanked(),
      ])
    ) as Record<FactionId, RankedState>,
    bag: bag.length > 0 || !first ? bag : shuffledFactions(saveRandom(stats)),
    recruits: parseFactionList(v.recruits).filter((f) => unlocked.includes(f)),
    starters: Object.fromEntries(
      FACTION_IDS.map((f) => [f, parseRecord(starters[f])])
    ) as Record<FactionId, WinLoss>,
  };
}

/**
 * One faction's stored tree: the looks and special cards (0.22.0) of that
 * faction it owns, each once. A Clearance (0.19.0 to 0.59) in the list is
 * left behind: `readWallet` pays it back.
 */
function parseTree(v: unknown, faction: FactionId): FactionTree {
  if (!isObj(v)) return newTree();
  const owned: OwnedId[] = Array.isArray(v.owned)
    ? [
        ...new Set(
          v.owned.filter(
            (id): id is OwnedId =>
              (isColourId(id) && COLOURS[id].faction === faction) ||
              (isArsenalId(id) && arsenalFaction(id) === faction)
          )
        ),
      ]
    : [];
  const worn = isObj(v.equipped) ? v.equipped : {};
  const wearing = (kind: keyof Equipped): ColourId | null => {
    const id = worn[kind];
    return isColourId(id) && owned.includes(id) && COLOURS[id].kind === kind
      ? id
      : null;
  };
  return {
    owned,
    equipped: {
      paint: wearing("paint"),
      trim: wearing("trim"),
      banner: wearing("banner"),
    },
  };
}

interface StoredWallet {
  scrap: number;
  /** How much of it was paid back for Clearance and Workshops. */
  refund: number;
}

/**
 * The Scrap in a stored save. Before schema 22: every faction's own, added
 * together, and everything spent on Clearance and Workshops back at the
 * price paid. (A Workshop kept from before 0.17.0 was free, but the save
 * never said which, so it is paid back too.)
 */
function readWallet(raw: Json, schema: number): StoredWallet {
  if (schema >= WALLET_SCHEMA) {
    return { scrap: int(raw.scrap, 0, BIG, 0), refund: 0 };
  }
  if (schema < TREES_SCHEMA) return { scrap: 0, refund: 0 };
  const trees = isObj(raw.trees) ? raw.trees : {};
  const career = isObj(raw.career) ? raw.career : {};
  let scrap = 0;
  let refund = parseFactionList(career.workshop).length * OLD_WORKSHOP_COST;
  for (const faction of FACTION_IDS) {
    const tree = trees[faction];
    if (!isObj(tree)) continue;
    scrap += int(tree.scrap, 0, BIG, 0);
    refund += clearanceRefund(tree.owned);
  }
  return { scrap: Math.min(BIG, scrap + refund), refund };
}

/** The stored trees, each salvaged on its own (a junk one starts empty). */
function parseTrees(v: unknown): Trees {
  const trees = isObj(v) ? v : {};
  return Object.fromEntries(
    FACTION_IDS.map((f) => [f, parseTree(trees[f], f)])
  ) as Trees;
}

/** More losses in a row than this change nothing. */
const MAX_LOSSES = 99;
/** A lesson's wreckage holds three cards. */
const WRECKAGE_SIZE = 3;

/**
 * Stored training progress, salvaged field by field: lessons since schema
 * 20, the scripted drills (schema 12 to 19) carried into them before.
 */
function parseDrills(v: unknown, schema: number): DrillProgress | null {
  if (!isObj(v)) return null;
  const skipped = v.skipped === true;
  if (schema < LESSONS_SCHEMA) {
    return fromOldDrills(int(v.cleared, 0, BIG, 0), skipped);
  }
  const cleared = int(v.cleared, 0, DRILL_COUNT, 0);
  const isLesson = cleared < LESSON_COUNT;
  const salvage = (Array.isArray(v.salvage) ? v.salvage : [])
    .slice(0, isLesson ? cleared + 1 : LESSON_COUNT)
    .map((picks: unknown) =>
      Array.isArray(picks)
        ? [...new Set(picks.filter(isCardId))].slice(0, WRECKAGE_SIZE)
        : []
    );
  return {
    cleared,
    skipped,
    stage:
      stagesOf(cleared).find((stage) => isLesson && stage === v.stage) ??
      "problem",
    isPicking: isLesson && v.isPicking === true,
    salvage,
    losses: int(v.losses, 0, MAX_LOSSES, 0),
  };
}

/** One stored Hall of Service row, or null if anything is off. */
function parseSeasonRow(v: unknown): SeasonRow | null {
  if (
    !isObj(v) ||
    !isFactionId(v.faction) ||
    !isInt(v.peak, 0, TOP_RANK) ||
    !isInt(v.final, 0, TOP_RANK) ||
    !isInt(v.next, 0, TOP_RANK)
  ) {
    return null;
  }
  return {
    faction: v.faction,
    peak: Math.max(v.peak, v.final),
    final: v.final,
    next: v.next,
    warlordWins: int(v.warlordWins, 0, BIG, 0),
    isMarked: v.isMarked === true,
    marks: int(v.marks, 0, BIG, 0),
  };
}

/** The stored Hall of Service: readable seasons, each once, oldest first. */
function parseHistory(v: unknown, current: number): SeasonRecord[] {
  if (!Array.isArray(v)) return [];
  const bySeason = new Map<number, SeasonRecord>();
  for (const entry of v) {
    if (!isObj(entry) || !isInt(entry.season, 1, current - 1)) continue;
    const rows = Array.isArray(entry.rows)
      ? entry.rows.map(parseSeasonRow).filter((r): r is SeasonRow => r !== null)
      : [];
    const seen = new Set<FactionId>();
    bySeason.set(entry.season, {
      season: entry.season,
      // Each faction once.
      rows: rows.filter((r) => !seen.has(r.faction) && seen.add(r.faction)),
    });
  }
  return [...bySeason.values()].sort((a, b) => a.season - b.season);
}

/**
 * Stored seasons (schema 13), salvaged field by field, or null when there
 * are none to read. A peak is never below where the ladder stands.
 */
function parseSeasons(v: unknown, career: Career): SeasonState | null {
  if (!isObj(v) || !isInt(v.current, 1, BIG)) return null;
  const current = v.current;
  const peaks = isObj(v.peaks) ? v.peaks : {};
  const marks = isObj(v.marks) ? v.marks : {};
  return {
    current,
    seen: int(v.seen, 0, current - 1, 0),
    peaks: Object.fromEntries(
      FACTION_IDS.map((f) => {
        const rank = career.ladders[f].rank;
        return [f, Math.max(rank, int(peaks[f], 0, TOP_RANK, rank))];
      })
    ) as Record<FactionId, number>,
    history: parseHistory(v.history, current),
    marks: Object.fromEntries(
      FACTION_IDS.map((f) => [f, int(marks[f], 0, BIG, 0)])
    ) as Record<FactionId, number>,
  };
}

/** Stored prestige Colours: each faction's own, each once; worn if owned. */
function parsePrestige(v: unknown): Prestige {
  const stored = isObj(v) ? v : {};
  const out = newPrestige();
  for (const faction of FACTION_IDS) {
    const locker = stored[faction];
    if (!isObj(locker) || !Array.isArray(locker.owned)) continue;
    const owned: PrestigeId[] = [
      ...new Set(
        locker.owned.filter(
          (id): id is PrestigeId =>
            isPrestigeId(id) && PRESTIGE[id].faction === faction
        )
      ),
    ];
    const worn = isObj(locker.worn) ? locker.worn : {};
    const wearing = (kind: PrestigeKind): PrestigeId | null => {
      const id = worn[kind];
      return isPrestigeId(id) &&
        owned.includes(id) &&
        PRESTIGE[id].kind === kind
        ? id
        : null;
    };
    out[faction] = {
      owned,
      worn: Object.fromEntries(
        PRESTIGE_KINDS.map((kind) => [kind, wearing(kind)])
      ) as Record<PrestigeKind, PrestigeId | null>,
    };
  }
  return out;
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
  /** Decks from before factions joined one (0.14.0): tell the player. */
  joined: boolean;
  /** A save from before a ladder per faction (0.15.0): tell the player. */
  laddered: boolean;
  /** A deck of yours grew to 20 cards (0.47.0): tell the player. */
  grown: boolean;
  /** In the middle of the old drills (before 0.49.0): tell the player. */
  retrained: boolean;
  /** Scrap paid back for Clearance and Workshops (0.61.0): tell the player. */
  refund: number;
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
  const ranked = startingRanked(historyOf(stats, null, legacyBestRow));
  const retired = raw.run != null || runsStarted > 0 || legacyBestRow !== null;
  // A player who never played picks a faction like a new one.
  const career = retired
    ? legacyCareer(ranked, save.decks, 0, stats)
    : save.career;
  return {
    save: fromBeforeStart({
      ...save,
      settings: parseSettings(raw.settings),
      stats,
      legacyBestRow,
      career,
      // A runs veteran has played enough to skip training.
      drills: retired ? SKIPPED_DRILLS : NO_DRILLS,
      seasons: newSeasons(career.ladders),
    }),
    skipped: 0,
    newer: false,
    retired,
    // Runs had no decks of their own: the presets are new, not a reset.
    decksReset: false,
    joined: false,
    laddered: false,
    grown: false,
    retrained: false,
    refund: 0,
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
    joined,
  } = parseDecks(raw.decks);
  let skipped = badDecks;
  const stored = raw.match == null ? null : parseMatch(raw.match);
  if (raw.match != null && !stored) skipped += 1;
  // A damaged Scrapyard run is said, never dropped quietly (0.90.0).
  if (isDraftDamaged(raw.draft)) skipped += 1;
  // The scripted drills are gone, and one counted nowhere.
  const isOldDrill = schema < LESSONS_SCHEMA && stored?.mode === "drill";
  const match = isOldDrill ? null : stored;
  const rawStats = isObj(raw.stats) ? raw.stats : {};
  const stats: Stats = {
    wins: int(rawStats.wins, 0, BIG, 0),
    losses: int(rawStats.losses, 0, BIG, 0),
    runsStarted: int(rawStats.runsStarted, 0, BIG, 0),
    runsWon: int(rawStats.runsWon, 0, BIG, 0),
  };
  const vs = parseVs(raw.vs);
  const legacyBestRow = parseBestRow(raw.legacyBestRow);
  const trees = schema < TREES_SCHEMA ? newTrees() : parseTrees(raw.trees);
  const { scrap, refund } = readWallet(raw, schema);
  if (schema >= WALLET_SCHEMA && typeof raw.scrap !== "number") skipped += 1;
  const storedSelected: DeckRef = isFactionId(raw.selectedDeck)
    ? raw.selectedDeck
    : int(raw.selectedDeck, 0, DECK_SLOTS - 1, 0);
  let career =
    schema >= 9
      ? parseCareer(
          raw.career,
          stats,
          recordedPeaks(schema >= SEASONS_SCHEMA ? raw.seasons : null)
        )
      : null;
  if (schema >= 9 && !career) skipped += 1;
  let selectedDeck: DeckRef = storedSelected;
  if (!career) {
    // Schema 6 had no ladder: start one from the history. A schema 7 or 8
    // save whose ladder can't be read is repaired the same way. Then the
    // one ladder becomes the first faction's (0.15.0).
    let ranked = schema >= 7 ? parseRanked(raw.ranked) : null;
    if (!ranked) {
      if (schema >= 7) skipped += 1;
      ranked = startingRanked(historyOf(stats, vs, legacyBestRow));
    }
    const slot = typeof selectedDeck === "number" ? selectedDeck : 0;
    career = legacyCareer(ranked, decks, slot, stats);
    selectedDeck = slot;
  }
  // Training came in with schema 12: a ranked veteran skips it.
  let drills = schema >= DRILLS_SCHEMA ? parseDrills(raw.drills, schema) : null;
  if (schema >= DRILLS_SCHEMA && !drills) skipped += 1;
  drills ??= legacyDrills(career);
  // Seasons came in with schema 13: an older save starts season 1 as it is.
  let seasons =
    schema >= SEASONS_SCHEMA ? parseSeasons(raw.seasons, career) : null;
  if (schema >= SEASONS_SCHEMA && !seasons) skipped += 1;
  seasons ??= newSeasons(career.ladders);
  // A ranked battle from before a ladder per faction counts on the first.
  const ladderedMatch =
    match && match.mode === "ranked" && !match.ladder && career.first
      ? { ...match, ladder: career.first }
      : match;
  let grown = false;
  if (schema < BIG_DECK_SCHEMA) {
    for (const deck of decks) {
      if (deck.cards.length !== OLD_DECK_SIZE) continue;
      const { faction } = deck;
      deck.cards = filledDeck(
        deck.cards,
        faction,
        ownedArsenal(trees[faction]),
        STARTER_BY_FACTION[faction].cards
      );
      grown ||= canEditDecks(career, faction);
    }
  }
  // Until 0.61.0 the game played another deck when the selected one couldn't,
  // and never said so. Now it says why instead, so an older save moves once
  // to the deck it was really playing: its first starter, else a ready slot.
  if (schema < WALLET_SCHEMA) {
    const arsenals = ownedArsenals(trees);
    if (!choiceOf(decks, career, selectedDeck, arsenals)?.isReady) {
      const ready = deckChoices(decks, career, arsenals).filter(
        (choice) => choice.isReady
      );
      const played = ready.find((choice) => choice.isStarter) ?? ready[0];
      selectedDeck = played?.ref ?? selectedDeck;
    }
  }
  const save: SaveData = {
    v: 1,
    // An older save is a current one now (a newer one keeps its own).
    schema: Math.max(schema, SAVE_SCHEMA),
    settings: parseSettings(raw.settings),
    stats,
    decks,
    selectedDeck,
    vs,
    // Missing before schema 15: nobody remembers anything yet.
    rivals: parseRivals(raw.rivals),
    puzzles: parsePuzzles(raw.puzzles),
    walkerName: cleanWalkerName(raw.walkerName),
    pilot: parsePilot(raw.pilot),
    // Missing before schema 24: the salt hasn't been told yet.
    origin: int(raw.origin, 0, BIG, 0),
    legacyBestRow,
    career,
    scrap,
    trees,
    drills,
    seasons,
    prestige: parsePrestige(raw.prestige),
    startedRev: EARLY_GAME_REV,
    declinedRev: 0,
    unlocksSeen: [],
    // Missing before schema 25: nothing dealt, nothing served yet.
    contracts: parseContracts(raw.contracts),
    service: parseService(raw.service),
    // Missing before schema 26: no run yet.
    draft: parseDraft(raw.draft),
    deeds: parseDeeds(raw.deeds),
    match: ladderedMatch,
  };
  return {
    save: withStartFields(save, raw, schema),
    skipped,
    newer: schema > SAVE_SCHEMA,
    retired: false,
    decksReset,
    // Only an older save's decks join factions: a newer one's are its own.
    joined: joined && schema < 8,
    laddered: schema < 9,
    grown,
    retrained:
      schema >= DRILLS_SCHEMA &&
      schema < LESSONS_SCHEMA &&
      !isTrainingOver(drills) &&
      drills.cleared === 0 &&
      (isOldDrill ||
        (isObj(raw.drills) && int(raw.drills.cleared, 0, BIG, 0) > 0)),
    refund,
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
    setItemFirst(storage, key, text);
    index.push(key);
    while (index.length > BACKUPS_KEPT) {
      const old = index.shift();
      if (old) storage.removeItem?.(old);
    }
    setItemFirst(storage, BACKUP_INDEX_KEY, JSON.stringify(index));
    return true;
  } catch {
    return false;
  }
}

/** Keeps a save that is about to be replaced, as a damaged one is kept. */
export function keepCopy(text: string, nowMs: number): boolean {
  const storage = browserStorage();
  return storage !== null && backUp(text, storage, nowMs);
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
 * - "factions": a save from before factions (0.14.0); each deck joined
 *   its majority faction, and cards from other factions were swapped out.
 * - "ladders": a save from before a ladder per faction (0.15.0); its rank
 *   went to its first faction, and its decks' factions are unlocked.
 * - "biggerDecks": a save from before 20-card decks (0.47.0); your own
 *   decks were filled up from their factions' starters.
 * - "training": a save from the middle of the old drills (before 0.49.0);
 *   training is lessons now, and starts at the first.
 * - "refund": a save from before one Scrap wallet (0.61.0); what Clearance
 *   and the Workshop cost came back (`LoadResult.refund`, which the notices
 *   of other planned changes add too).
 * - "unsaved": progress can't be written (storage full or blocked).
 * - "newer": written by a newer build; played but never written over.
 */
export type SaveNotice =
  | "reset"
  | "repaired"
  | "decksReset"
  | "retired"
  | "factions"
  | "ladders"
  | "biggerDecks"
  | "training"
  | "refund"
  | "unsaved"
  | "newer";

export interface LoadResult {
  save: SaveData;
  /**
   * False when the stored save could not be read or backed up before being
   * replaced, or is from a newer build: play on, but never overwrite it.
   */
  writable: boolean;
  newer: boolean;
  notice: SaveNotice | null;
  /** Scrap this load paid back (0.61.0), for the notice; 0 if none. */
  refund: number;
}

/** A whole number stored under `key` in damaged JSON text, if any. */
function scrapeInt(text: string, key: string): number | undefined {
  const match = new RegExp(`"${key}"\\s*:\\s*(\\d{1,9})`).exec(text);
  return match ? Number(match[1]) : undefined;
}

/**
 * The deck slots picked out of damaged text, in order: each `{"name": ...,
 * "faction": ..., "cards": [...]}` after `"decks"` (the shape `writeSave`
 * stores; no faction before 0.14.0).
 */
function scrapeDecks(text: string): unknown[] {
  const at = text.search(/"decks"\s*:\s*\[/);
  if (at < 0) return [];
  const slot =
    /\{\s*"name"\s*:\s*("(?:[^"\\]|\\.)*")\s*,\s*(?:"faction"\s*:\s*"(\w+)"\s*,\s*)?"cards"\s*:\s*(\[[^\]]*\])/g;
  slot.lastIndex = at;
  const found: unknown[] = [];
  for (let m = slot.exec(text); m && found.length < DECK_SLOTS;) {
    try {
      found.push({
        name: JSON.parse(m[1]),
        faction: m[2],
        cards: JSON.parse(m[3]),
      });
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
  /** Scrap paid back for Clearance and Workshops (0.61.0). */
  refund: number;
}

/**
 * What can still be kept from a save that won't parse as one: the deck
 * slots, the stats, the rank, the Scrap and what it bought, the old best run
 * and the settings. Reads a
 * JSON object's fields, or picks them out of the raw text when it isn't
 * JSON at all. A deck slot that can't be found goes back to its preset.
 */
export function salvageScraps(raw: unknown, text: string): Scraps {
  const save = emptySave();
  let fields: Json = isObj(raw) ? raw : {};
  if (!isObj(raw)) {
    const career = scrapeCareer(text);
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
      // From schema 9 each faction has its own ladder: read the career, so
      // a rank lands on its own faction (the first "rank" in the text is
      // Brass's). Older text has one ladder at the top.
      ...(career ? { career } : { ranked: scrapeRanked(text) }),
      decks: scrapeDecks(text),
      settings: {
        isQuickEnemy: /"isQuickEnemy"\s*:\s*true/.test(text),
        seenHowTo: /"seenHowTo"\s*:\s*true/.test(text),
        isChatterOn: !/"isChatterOn"\s*:\s*false/.test(text),
      },
      // The simple start's fields (schema 14): a save that declined the
      // fresh start, or started over, isn't offered it again.
      schema: scrapeInt(text, "schema"),
      startedRev: scrapeInt(text, "startedRev"),
      declinedRev: scrapeInt(text, "declinedRev"),
      unlocksSeen: scrapeList(text, "unlocksSeen"),
      ...scrapeTrees(text),
      puzzles: scrapeList(text, "puzzles"),
      walkerName: scrapeText(text, "walkerName"),
      pilot: scrapeText(text, "pilot"),
      origin: scrapeInt(text, "origin"),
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
  const history = historyOf(stats, null, legacyBestRow);
  const ranked = parseRanked(fields.ranked);
  // Nothing says they ever played: they pick a faction like a new player.
  const career =
    parseCareer(fields.career, stats, recordedPeaks(fields.seasons)) ??
    (ranked || isVeteran(history)
      ? legacyCareer(ranked ?? startingRanked(history), decks, 0, stats)
      : newCareer());
  // A schema that can't be read: one wallet says it is a new save.
  const { scrap, refund } = readWallet(
    fields,
    isInt(fields.schema, 1, BIG)
      ? fields.schema
      : isInt(fields.scrap, 0, BIG)
        ? WALLET_SCHEMA
        : WALLET_SCHEMA - 1
  );
  const kept: SaveData = {
    ...save,
    settings: parseSettings(fields.settings),
    stats,
    decks,
    selectedDeck: career.first ?? 0,
    rivals: parseRivals(fields.rivals),
    puzzles: parsePuzzles(fields.puzzles),
    walkerName: cleanWalkerName(fields.walkerName),
    pilot: parsePilot(fields.pilot),
    origin: int(fields.origin, 0, BIG, 0),
    legacyBestRow,
    career,
    scrap,
    trees: parseTrees(fields.trees),
    drills:
      parseDrills(fields.drills, int(fields.schema, 1, BIG, 1)) ??
      legacyDrills(career),
    seasons: parseSeasons(fields.seasons, career) ?? newSeasons(career.ladders),
    prestige: parsePrestige(fields.prestige),
    contracts: parseContracts(fields.contracts),
    service: parseService(fields.service),
    draft: parseDraft(fields.draft),
    deeds: parseDeeds(fields.deeds),
  };
  // Text whose schema can't be picked out reads as a save from before
  // 0.24.0 (a fresh start is offered only if it has played).
  const schema = isInt(fields.schema, 1, BIG) ? fields.schema : 1;
  return {
    save: withStartFields(kept, fields, schema),
    decksReset: isReset,
    refund,
  };
}

/**
 * The Scrap and the trees picked out of damaged text: the wallet (schema 22
 * on), and each faction's entry under `"trees"` (with its own Scrap before).
 */
function scrapeTrees(text: string): Json {
  const at = text.search(/"trees"\s*:\s*\{/);
  const wallet = scrapeInt(at < 0 ? text : text.slice(0, at), "scrap");
  if (at < 0) return { scrap: wallet };
  const end = text.indexOf('"drills"', at);
  const block = text.slice(at, end > at ? end : undefined);
  const trees: Json = {};
  for (const faction of FACTION_IDS) {
    const entry = new RegExp(
      `"${faction}"\\s*:\\s*\\{([^{}]*)(\\{[^{}]*\\})?`
    ).exec(block);
    if (!entry) continue;
    let equipped: unknown;
    try {
      equipped = JSON.parse(entry[2] ?? "null");
    } catch {
      equipped = null;
    }
    trees[faction] = {
      scrap: scrapeInt(entry[1], "scrap"),
      owned: scrapeList(entry[1], "owned"),
      equipped,
    };
  }
  return { scrap: wallet, trees };
}

/** A short string picked out of damaged text. */
function scrapeText(text: string, key: string): unknown {
  const match = new RegExp(`"${key}"\\s*:\\s*("(?:[^"\\\\]|\\\\.)*")`).exec(
    text
  );
  if (!match) return undefined;
  try {
    return JSON.parse(match[1]);
  } catch {
    return undefined;
  }
}

/** A list of ids stored under `key` in damaged text, if it parses. */
function scrapeList(text: string, key: string): unknown {
  const match = new RegExp(`"${key}"\\s*:\\s*(\\[[^\\]]*\\])`).exec(text);
  if (!match) return undefined;
  try {
    return JSON.parse(match[1]);
  } catch {
    return undefined;
  }
}

/**
 * The career picked out of damaged schema 9+ text, or null when the text
 * has no ladders (an older save). Each faction's ladder is read from its
 * own entry under `"ladders"`; one that can't be found starts at Recruit.
 */
function scrapeCareer(text: string): Json | null {
  const at = text.search(/"ladders"\s*:\s*\{/);
  if (at < 0) return null;
  const end = text.indexOf('"bag"', at);
  const block = text.slice(at, end > at ? end : undefined);
  const ladders: Json = {};
  for (const faction of FACTION_IDS) {
    const entry = new RegExp(`"${faction}"\\s*:\\s*\\{([^{}]*)`).exec(block);
    if (entry) ladders[faction] = scrapeRanked(entry[1]);
  }
  const first = /"first"\s*:\s*"(\w+)"/.exec(text);
  return {
    first: first?.[1],
    unlocked: scrapeList(text, "unlocked"),
    workshop: scrapeList(text, "workshop"),
    hasEarlyDecks: /"hasEarlyDecks"\s*:\s*true/.test(text),
    ladders,
  };
}

/** The ladder picked out of damaged text: rank and stars. */
function scrapeRanked(text: string): Json | null {
  const rank = scrapeInt(text, "rank");
  if (rank === undefined) return null;
  return {
    rank,
    stars: scrapeInt(text, "stars"),
    warlordWins: scrapeInt(text, "warlordWins"),
    bestRank: scrapeInt(text, "bestRank"),
  };
}

/**
 * Reads the save. Missing: a fresh one. Damaged: salvaged (the stats and
 * the old best run even from text that won't parse), the original backed
 * up first (if that fails the main key is left alone). A runs-era save is
 * backed up too, then carried into decks with a notice. Then the season
 * clock catches up (`catchUpSeason`): a season that ended at `nowMs`
 * drops the ladders. Never throws.
 */
export function loadSave(
  nowMs: number,
  storage: StorageLike | null = browserStorage()
): LoadResult {
  const result = readSave(nowMs, storage);
  const save = catchUpContracts(catchUpSeason(result.save, nowMs), nowMs);
  return { ...result, save };
}

function readSave(nowMs: number, storage: StorageLike | null): LoadResult {
  const fresh = (notice: SaveNotice | null): LoadResult => ({
    save: emptySave(),
    writable: false,
    newer: false,
    notice,
    refund: 0,
  });
  if (!storage) return fresh("unsaved");
  let text: string | null;
  try {
    text = storage.getItem(SAVE_KEY);
  } catch {
    return fresh("unsaved");
  }
  if (text === null) {
    return { ...fresh(null), writable: true };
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
    return {
      save: parsed.save,
      writable: true,
      newer,
      notice: "retired",
      refund: 0,
    };
  }
  if (parsed && parsed.skipped === 0) {
    const { refund } = parsed;
    // Joining factions is announced, not damage: the backup is a courtesy.
    if (
      parsed.joined ||
      parsed.laddered ||
      parsed.grown ||
      parsed.retrained ||
      refund > 0
    )
      backUp(text, storage, nowMs);
    return {
      save: parsed.save,
      writable: !newer,
      newer,
      notice: newer
        ? "newer"
        : parsed.joined
          ? "factions"
          : parsed.laddered
            ? "ladders"
            : parsed.grown
              ? "biggerDecks"
              : parsed.retrained
                ? "training"
                : refund > 0
                  ? "refund"
                  : null,
      refund,
    };
  }
  const saved = newer || backUp(text, storage, nowMs);
  const writable = saved && !newer;
  const kept = parsed ? parsed : salvageScraps(raw, text);
  return {
    save: kept.save,
    writable,
    newer,
    notice: newer
      ? "newer"
      : !writable
        ? "unsaved"
        : damageNotice(parsed !== null, kept.decksReset),
    refund: kept.refund,
  };
}

/** What a damaged save says: was it read at all, and did its decks last? */
function damageNotice(isParsed: boolean, decksReset: boolean): SaveNotice {
  if (!decksReset) return "repaired";
  return isParsed ? "decksReset" : "reset";
}

/**
 * Writes the save; false (never throws) if storage refuses. When it is
 * full, battle records waiting to be sent make room (0.95.0).
 */
export function writeSave(
  save: SaveData,
  storage: StorageLike | null = browserStorage()
): boolean {
  if (!storage) return false;
  try {
    setItemFirst(storage, SAVE_KEY, JSON.stringify(save));
    return true;
  } catch {
    return false;
  }
}
