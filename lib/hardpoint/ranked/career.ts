/**
 * Your career across the factions (0.15.0): the faction you picked first,
 * the ones you have unlocked since, a ladder for each, whose decks you may
 * edit, and who comes next on the ladder. Pure: the save keeps a `Career`,
 * a finished ranked battle goes through `applyRanked`, and the screens
 * only read.
 *
 * - A new player picks one faction; the others are locked.
 * - Reaching Sergeant, Captain or General with any faction, for the first
 *   time, unlocks the next faction. The first to come is your nemesis
 *   (the faction whose commanders beat you most, its counter breaking a
 *   tie), then the even pairing, then the faction you beat.
 * - From Corporal with any faction you can build and edit decks of every
 *   faction you have (0.61.0); before that you play a starter.
 * - Ranked opponents' factions come from a shuffle bag of all four,
 *   mirrors included.
 */

import { FACTION_IDS } from "../battle/factions";
import type { FactionId } from "../battle/types";
import { type CommanderId, OPPONENTS } from "../commander/commanders";
import { NO_RECORD, type WinLoss } from "../match";
import {
  RANK,
  RANKED_RULES,
  type RankOutcome,
  type RankedState,
  applyResult,
  newRanked,
  opponentFor,
} from "./ranks";

export interface Career {
  /** The faction you picked first; null until you pick (the pick shows). */
  first: FactionId | null;
  /** The factions you can play, in the order they joined. */
  unlocked: FactionId[];
  /**
   * Decks opened before Corporal: a Workshop was bought early, back when
   * Scrap bought them (until 0.61.0), or decks came before ranks did.
   */
  hasEarlyDecks: boolean;
  /** Each faction's ladder (a locked one waits at Recruit). */
  ladders: Record<FactionId, RankedState>;
  /** The factions of the next ranked opponents, next first. */
  bag: FactionId[];
  /** Factions unlocked whose recruiting scene hasn't shown yet. */
  recruits: FactionId[];
  /** Battles fought with each faction's starter deck. */
  starters: Record<FactionId, WinLoss>;
}

/** Who beats whom (design section 2): the faction that counters yours. */
export const COUNTERED_BY: Readonly<Record<FactionId, FactionId>> = {
  rattlers: "brass",
  quiet: "rattlers",
  overwatch: "quiet",
  brass: "overwatch",
};

/** The faction yours beats. */
export const BEATS: Readonly<Record<FactionId, FactionId>> = {
  brass: "rattlers",
  rattlers: "quiet",
  quiet: "overwatch",
  overwatch: "brass",
};

/** The even pairing. */
export const EVEN_WITH: Readonly<Record<FactionId, FactionId>> = {
  brass: "quiet",
  quiet: "brass",
  rattlers: "overwatch",
  overwatch: "rattlers",
};

/** The order the others join after `first`: counter, even, beaten. */
export function unlockOrder(first: FactionId): FactionId[] {
  return [COUNTERED_BY[first], EVEN_WITH[first], BEATS[first]];
}

function perFaction<T>(make: (f: FactionId) => T): Record<FactionId, T> {
  return Object.fromEntries(FACTION_IDS.map((f) => [f, make(f)])) as Record<
    FactionId,
    T
  >;
}

/** A player who hasn't picked a faction yet. */
export function newCareer(): Career {
  return {
    first: null,
    unlocked: [],
    hasEarlyDecks: false,
    ladders: perFaction(() => newRanked()),
    bag: [],
    recruits: [],
    starters: perFaction(() => ({ ...NO_RECORD })),
  };
}

/** The four factions in a random order. */
export function shuffledFactions(random: () => number): FactionId[] {
  const out = [...FACTION_IDS];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** You picked `faction`: it is yours, the others are locked. */
export function pickFaction(
  career: Career,
  faction: FactionId,
  random: () => number
): Career {
  return {
    ...career,
    first: faction,
    unlocked: [faction],
    bag: career.bag.length > 0 ? career.bag : shuffledFactions(random),
  };
}

export function isUnlocked(career: Career, faction: FactionId): boolean {
  return career.unlocked.includes(faction);
}

/** Has deck building opened (the Decks unlock)? */
export function hasDecks(career: Career): boolean {
  return career.hasEarlyDecks || bestRankOverall(career) >= RANK.corporal;
}

/** May decks of `faction` be built and edited? */
export function canEditDecks(career: Career, faction: FactionId): boolean {
  return hasDecks(career) && isUnlocked(career, faction);
}

/** Losses against each faction's commanders and leader. */
export function lossesByFaction(
  vs: Readonly<Record<CommanderId, WinLoss>>
): Record<FactionId, number> {
  const out = perFaction(() => 0);
  for (const c of OPPONENTS) out[c.faction] += vs[c.id]?.lost ?? 0;
  return out;
}

/**
 * The faction that joins next, or null when all four are yours. The
 * first to join is your nemesis: of the locked factions, the one whose
 * commanders beat you most, a tie going to the earlier in `unlockOrder`
 * (your counter first). After that they come in `unlockOrder`.
 */
export function nextUnlock(
  career: Career,
  vs: Readonly<Record<CommanderId, WinLoss>>
): FactionId | null {
  if (!career.first) return null;
  const locked = unlockOrder(career.first).filter(
    (f) => !isUnlocked(career, f)
  );
  if (locked.length === 0) return null;
  if (career.unlocked.length > 1) return locked[0];
  const losses = lossesByFaction(vs);
  return locked.reduce((best, f) => (losses[f] > losses[best] ? f : best));
}

/** Your best rank with any faction. */
export function bestRankOverall(career: Career): number {
  return Math.max(...FACTION_IDS.map((f) => career.ladders[f].bestRank));
}

/** The next ranked opponent's faction (the head of the bag). */
export function nextFoeFaction(career: Career): FactionId {
  return career.bag[0] ?? career.first ?? FACTION_IDS[0];
}

/**
 * Who you fight next playing `faction`, at that ladder's rank; `vs`, your
 * wins over each commander, decides which of the faction's two comes.
 */
export function nextFoe(
  career: Career,
  faction: FactionId,
  vs: Readonly<Partial<Record<CommanderId, WinLoss>>>
): CommanderId {
  return opponentFor(nextFoeFaction(career), career.ladders[faction].rank, vs);
}

/**
 * The bag after a ranked battle: the head drawn, refilled when empty. A
 * loss draws nothing (0.77.0): the faction that beat you comes again, so
 * the next fight is a rematch.
 */
export function drawFromBag(
  bag: readonly FactionId[],
  random: () => number
): FactionId[] {
  const rest = bag.slice(1);
  return rest.length > 0 ? rest : shuffledFactions(random);
}

/** What a ranked battle did to your career. */
export interface CareerOutcome extends RankOutcome {
  /** The ladder it was on. */
  faction: FactionId;
  /** A faction that joined you (its recruiting scene is queued). */
  unlocked: FactionId | null;
}

/**
 * A ranked battle played as `faction` is over: its ladder moves, a new
 * milestone rank unlocks the next faction, and after a win the next
 * opponent's faction is drawn (after a loss they come again). `vs` is your record against each commander, this
 * battle included.
 */
export function applyRanked(
  career: Career,
  faction: FactionId,
  isWin: boolean,
  vs: Readonly<Record<CommanderId, WinLoss>>,
  random: () => number
): { career: Career; outcome: CareerOutcome } {
  const result = applyResult(career.ladders[faction], isWin);
  const bestBefore = bestRankOverall(career);
  let next: Career = {
    ...career,
    ladders: { ...career.ladders, [faction]: result.after },
    bag: isWin ? drawFromBag(career.bag, random) : [...career.bag],
  };
  const bestAfter = bestRankOverall(next);
  let unlocked: FactionId | null = null;
  for (const at of RANKED_RULES.unlockAt) {
    if (bestBefore >= at || bestAfter < at) continue;
    const joining = nextUnlock(next, vs);
    if (!joining) break;
    unlocked = joining;
    next = {
      ...next,
      unlocked: [...next.unlocked, joining],
      recruits: [...next.recruits, joining],
    };
  }
  return {
    career: next,
    outcome: { ...result, faction, unlocked },
  };
}

/** What 0.14.0 and older knew about a player, for their career. */
export interface LegacyCareer {
  ranked: RankedState;
  /** Each deck slot's faction and how many battles it has fought. */
  decks: readonly { faction: FactionId; battles: number }[];
  /** The slot that was selected. */
  selectedDeck: number;
}

/**
 * A player from before 0.15.0: their most-used deck's faction is their
 * first (the selected deck, then the first slot, breaks a tie), and every
 * faction they have a deck of is unlocked, with its decks still editable.
 * Their one ladder becomes the first faction's; the others start at
 * Recruit.
 */
export function careerFromLegacy(
  legacy: LegacyCareer,
  random: () => number
): Career {
  const { decks, selectedDeck } = legacy;
  let most = decks[selectedDeck] ?? decks[0];
  for (const deck of decks) {
    if (most && deck.battles > most.battles) most = deck;
  }
  const first = most?.faction ?? FACTION_IDS[0];
  const has = (f: FactionId) => decks.some((d) => d.faction === f);
  const unlocked = [first, ...unlockOrder(first).filter(has)];
  const fresh = newCareer();
  return {
    ...fresh,
    first,
    unlocked,
    hasEarlyDecks: true,
    ladders: { ...fresh.ladders, [first]: legacy.ranked },
    bag: shuffledFactions(random),
  };
}
