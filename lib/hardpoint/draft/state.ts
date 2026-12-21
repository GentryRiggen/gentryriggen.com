/**
 * The Scrapyard (0.89.0, docs/superpowers/specs/2026-12-20-hardpoint-draft-design.md):
 * what the save keeps of it, and its numbers. Pure, with no import of the
 * save (which reads this), so ./run.ts holds the steps that change a save.
 */

import { DECK_RULES, isInPool } from "../battle/cards";
import { isFactionId } from "../battle/factions";
import type { CardId, FactionId } from "../battle/types";
import { isCardId } from "../deck/rules";

/** The Scrapyard's numbers. */
export const DRAFT = {
  /** Picks in a draft: a whole deck. */
  picks: DECK_RULES.size,
  /** Cards offered at each pick. */
  offerSize: 3,
  /** A run ends at this many wins... */
  wins: 7,
  /** ...or this many losses. */
  losses: 3,
  /** Every drafted deck holds at least this many mechs. */
  minMechs: 10,
  /** Every offer holds a card this cheap until the deck has `minCheap`. */
  cheapCost: 2,
  minCheap: 6,
  /** A special card's weight in an offer, against 1 for any other. */
  specialWeight: 0.25,
  /** Scrap for each win, paid when the run ends. */
  scrapPerWin: 1,
  /** And this much more for a full run (`wins` wins). */
  fullRunBonus: 5,
} as const;

/** A run in progress: the draft, then the fights. */
export interface DraftRun {
  /** Deals the offers, the opponents and the battles. */
  seed: number;
  faction: FactionId;
  /** The cards taken so far, in the order taken (`DRAFT.picks` once drafted). */
  picks: CardId[];
  wins: number;
  losses: number;
}

/** A run that has ended, for its result screen. */
export interface DraftResult {
  faction: FactionId;
  cards: CardId[];
  wins: number;
  losses: number;
  /** The Scrap it paid (already in the save's `scrap`). */
  scrap: number;
  /** Ended by Retire run, not by its last battle. */
  isRetired: boolean;
  /** More wins than any run before it. */
  isBest: boolean;
}

export interface DraftState {
  run: DraftRun | null;
  /** Most wins in a run that ended. */
  best: number;
  /** Runs ended. */
  runs: number;
  /** The run that just ended, until its result has been seen. */
  last: DraftResult | null;
}

export const NO_DRAFT: DraftState = {
  run: null,
  best: 0,
  runs: 0,
  last: null,
};

/** Has the run drafted its whole deck? */
export function isDrafted(run: Pick<DraftRun, "picks">): boolean {
  return run.picks.length >= DRAFT.picks;
}

/** The Scrap a run that ended with `wins` wins pays. */
export function draftScrap(wins: number): number {
  return (
    wins * DRAFT.scrapPerWin + (wins >= DRAFT.wins ? DRAFT.fullRunBonus : 0)
  );
}

// --- Reading a stored one, salvaged field by field ---

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isInt = (v: unknown, lo: number, hi: number): v is number =>
  Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
const int = (v: unknown, lo: number, hi: number, fallback: number) =>
  isInt(v, lo, hi) ? v : fallback;
/** A whole number held to `lo`..`hi` (a stored 9 wins is 6, not 0). */
const held = (v: unknown, lo: number, hi: number) =>
  Number.isInteger(v) ? Math.min(hi, Math.max(lo, v as number)) : lo;
const BIG = 1e6;
const SEED_MAX = 0xffffffff;

/**
 * Stored cards of `faction`: known ones in its pool, at most 2 of each
 * and `DRAFT.picks` in all, in the order stored. A card this build doesn't
 * know is dropped (its pick comes round again).
 */
function parseCards(v: unknown, faction: FactionId): CardId[] {
  if (!Array.isArray(v)) return [];
  const cards: CardId[] = [];
  for (const id of v) {
    if (cards.length >= DRAFT.picks) break;
    if (!isCardId(id) || !isInPool(id, faction)) continue;
    if (cards.filter((c) => c === id).length >= DECK_RULES.maxCopies) {
      continue;
    }
    cards.push(id);
  }
  return cards;
}

function parseRun(v: unknown): DraftRun | null {
  if (!isObj(v) || !isFactionId(v.faction) || !isInt(v.seed, 0, SEED_MAX)) {
    return null;
  }
  return {
    seed: v.seed,
    faction: v.faction,
    picks: parseCards(v.picks, v.faction),
    // A run at 7 wins or 3 losses has ended: one stored so is damaged,
    // and keeps as much as it can.
    wins: held(v.wins, 0, DRAFT.wins - 1),
    losses: held(v.losses, 0, DRAFT.losses - 1),
  };
}

function parseResult(v: unknown): DraftResult | null {
  if (!isObj(v) || !isFactionId(v.faction)) return null;
  return {
    faction: v.faction,
    cards: parseCards(v.cards, v.faction),
    wins: int(v.wins, 0, DRAFT.wins, 0),
    losses: int(v.losses, 0, DRAFT.losses, 0),
    scrap: int(v.scrap, 0, BIG, 0),
    isRetired: v.isRetired === true,
    isBest: v.isBest === true,
  };
}

/**
 * Was a stored Scrapyard damaged (so the save counts it skipped: the
 * original is backed up and the title says so)? Missing is not damage.
 */
export function isDraftDamaged(v: unknown): boolean {
  if (v === undefined) return false;
  if (!isObj(v)) return true;
  if (!isInt(v.best, 0, DRAFT.wins) || !isInt(v.runs, 0, BIG)) return true;
  if (v.last != null && !parseResult(v.last)) return true;
  if (v.run == null) return false;
  const run = parseRun(v.run);
  if (!run || !isObj(v.run)) return true;
  const { wins, losses, picks } = v.run;
  return (
    wins !== run.wins ||
    losses !== run.losses ||
    !Array.isArray(picks) ||
    picks.length !== run.picks.length
  );
}

/** The stored Scrapyard (schema 26); missing (any older save) is none yet. */
export function parseDraft(v: unknown): DraftState {
  if (!isObj(v)) return NO_DRAFT;
  return {
    run: parseRun(v.run),
    best: int(v.best, 0, DRAFT.wins, 0),
    runs: int(v.runs, 0, BIG, 0),
    last: parseResult(v.last),
  };
}
