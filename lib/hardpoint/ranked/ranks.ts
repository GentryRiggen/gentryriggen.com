/**
 * The ranked ladder (0.13.0): ten ranks of three stars, climbed by beating
 * the commander your rank is matched with. Pure data and rules: the save
 * keeps a `RankedState`, a finished ranked battle goes through
 * `applyResult`, and the screens only read.
 *
 * - A win is +1 star. Win again on 3 stars and you are promoted (0 stars).
 * - A loss is -1 star. Lose on 0 stars and you drop a rank (2 stars),
 *   except at a floor rank: once reached, you never drop below it.
 * - The third win in a row, and every win after it while the streak
 *   lasts, is worth an extra star, below Colonel only.
 * - Warlord is the top: wins there count as Warlord victories (stars cap
 *   at 3 and still guard against a drop to General).
 * - Doctrines unlock as you climb; once unlocked they stay.
 */

import type { Doctrine } from "../battle/types";
import type { CommanderId } from "../commander/commanders";
import { NO_RECORD, type WinLoss, withResult } from "../match";

export interface RankDef {
  name: string;
  /** Once reached, a loss never takes you below this rank. */
  isFloor: boolean;
  /** Who you fight at this rank. */
  opponent: CommanderId;
}

/** The ranks, lowest first. A rank is its index here. */
export const RANKS: readonly RankDef[] = [
  { name: "Recruit", isFloor: true, opponent: "brix" },
  { name: "Private", isFloor: false, opponent: "brix" },
  { name: "Corporal", isFloor: false, opponent: "okoro" },
  { name: "Sergeant", isFloor: true, opponent: "rook" },
  { name: "Lieutenant", isFloor: false, opponent: "harrow" },
  { name: "Captain", isFloor: true, opponent: "harrow" },
  { name: "Major", isFloor: false, opponent: "varga" },
  { name: "Colonel", isFloor: false, opponent: "varga" },
  { name: "General", isFloor: true, opponent: "kessra" },
  { name: "Warlord", isFloor: false, opponent: "kessra" },
];

/** A rank by name, for readable rules and tests. */
export const RANK = {
  recruit: 0,
  private: 1,
  corporal: 2,
  sergeant: 3,
  lieutenant: 4,
  captain: 5,
  major: 6,
  colonel: 7,
  general: 8,
  warlord: 9,
} as const;

export const TOP_RANK = RANKS.length - 1;

export const RANKED_RULES = {
  starsPerRank: 3,
  /** The win in a row that starts earning the bonus star. */
  streakForBonus: 3,
  /** The bonus star is earned only below this rank. */
  bonusBelow: RANK.colonel,
  /** Stars you have after dropping a rank. */
  starsAfterDrop: 2,
} as const;

/**
 * The rank each doctrine unlocks at (Neutral is always open). A deck
 * needs two doctrines to reach 15 cards (one plus Neutral is 12 at most),
 * so a new player starts with two: Assault and Shadow. Siege waits for
 * Sergeant, the first floor above Recruit, so it never locks again.
 */
export const DOCTRINE_UNLOCKS: Readonly<Record<Doctrine, number>> = {
  assault: RANK.recruit,
  shadow: RANK.recruit,
  neutral: RANK.recruit,
  siege: RANK.sergeant,
};

/** Your place on the ladder, as the save keeps it. */
export interface RankedState {
  rank: number;
  /** 0 to 3, on this rank. */
  stars: number;
  /** Ranked wins in a row (a loss resets it). */
  streak: number;
  /** Wins as Warlord. */
  warlordWins: number;
  /** The highest rank you have reached. */
  bestRank: number;
  /** Ranked battles won and lost. */
  record: WinLoss;
  /** Doctrines open to your decks (Neutral always is). */
  doctrines: Doctrine[];
}

/** The doctrines open at `rank`, Neutral left out, in unlock order. */
export function doctrinesAt(rank: number): Doctrine[] {
  return (["assault", "shadow", "siege"] as const).filter(
    (d) => DOCTRINE_UNLOCKS[d] <= rank
  );
}

/** Doctrines you have, with any `rank` opens added. */
function withUnlocks(doctrines: readonly Doctrine[], rank: number): Doctrine[] {
  const open = new Set([...doctrines, ...doctrinesAt(rank)]);
  return (["assault", "shadow", "siege"] as const).filter((d) => open.has(d));
}

/** A ladder at `rank` with no stars, and the doctrines open there. */
export function rankedAt(
  rank: number,
  doctrines: Doctrine[] = []
): RankedState {
  const at = clampRank(rank);
  return {
    rank: at,
    stars: 0,
    streak: 0,
    warlordWins: 0,
    bestRank: at,
    record: { ...NO_RECORD },
    doctrines: withUnlocks(doctrines, at),
  };
}

/** A new player: Recruit, Assault and Shadow. */
export function newRanked(): RankedState {
  return rankedAt(RANK.recruit);
}

export function clampRank(rank: number): number {
  return Math.min(TOP_RANK, Math.max(0, Math.round(rank)));
}

/** The rank's name ("Sergeant"). */
export function rankName(rank: number): string {
  return RANKS[clampRank(rank)].name;
}

/** Who you fight at `rank`. */
export function opponentFor(rank: number): CommanderId {
  return RANKS[clampRank(rank)].opponent;
}

/** The lowest rank a loss can take you to from `rank`. */
export function floorOf(rank: number): number {
  for (let r = clampRank(rank); r > 0; r -= 1) {
    if (RANKS[r].isFloor) return r;
  }
  return 0;
}

/** May a deck use this doctrine yet? */
export function isDoctrineOpen(
  doctrines: readonly Doctrine[],
  doctrine: Doctrine
): boolean {
  return doctrine === "neutral" || doctrines.includes(doctrine);
}

/** "Unlocks at Sergeant", for a doctrine not yet open. */
export function unlockLine(doctrine: Doctrine): string {
  return `Unlocks at ${rankName(DOCTRINE_UNLOCKS[doctrine])}`;
}

/** What a finished ranked battle did, for the result card. */
export interface RankOutcome {
  isWin: boolean;
  before: RankedState;
  after: RankedState;
  /** Stars won (1, or 2 with the streak bonus); 0 on a loss. */
  starsWon: number;
  /** The streak bonus star came with this win. */
  isBonus: boolean;
  /** A star was lost. */
  isStarLost: boolean;
  isPromoted: boolean;
  isDemoted: boolean;
  /** Lost on 0 stars at a floor: nothing changed. */
  isHeldByFloor: boolean;
  /** Doctrines this result opened. */
  unlocked: Doctrine[];
}

/** One star up: promotes from a full rank (Warlord just caps). */
function gainStar(state: RankedState): RankedState {
  if (state.rank === TOP_RANK) {
    return {
      ...state,
      stars: Math.min(RANKED_RULES.starsPerRank, state.stars + 1),
    };
  }
  if (state.stars < RANKED_RULES.starsPerRank) {
    return { ...state, stars: state.stars + 1 };
  }
  return { ...state, rank: state.rank + 1, stars: 0 };
}

/** A ranked battle is over: the ladder after it, and what changed. */
export function applyResult(before: RankedState, isWin: boolean): RankOutcome {
  const record = withResult(before.record, isWin);
  let after: RankedState;
  let starsWon = 0;
  let isBonus = false;
  let isStarLost = false;
  let isHeldByFloor = false;
  if (isWin) {
    const streak = before.streak + 1;
    after = gainStar({ ...before, streak, record });
    // The streak bonus fills stars up to a full rank but never promotes on
    // its own: promotion always takes a win at three stars. It can still
    // land on a new rank when the win itself promoted.
    isBonus =
      streak >= RANKED_RULES.streakForBonus &&
      before.rank < RANKED_RULES.bonusBelow &&
      after.stars < RANKED_RULES.starsPerRank;
    if (isBonus) after = { ...after, stars: after.stars + 1 };
    starsWon = isBonus ? 2 : 1;
    if (before.rank === TOP_RANK) {
      after = { ...after, warlordWins: before.warlordWins + 1 };
    }
  } else if (before.stars > 0) {
    isStarLost = true;
    after = { ...before, stars: before.stars - 1, streak: 0, record };
  } else if (floorOf(before.rank) === before.rank) {
    isHeldByFloor = true;
    after = { ...before, streak: 0, record };
  } else {
    after = {
      ...before,
      rank: before.rank - 1,
      stars: RANKED_RULES.starsAfterDrop,
      streak: 0,
      record,
    };
  }
  const doctrines = withUnlocks(before.doctrines, after.rank);
  after = {
    ...after,
    bestRank: Math.max(before.bestRank, after.rank),
    doctrines,
  };
  return {
    isWin,
    before,
    after,
    starsWon,
    isBonus,
    isStarLost,
    isPromoted: after.rank > before.rank,
    isDemoted: after.rank < before.rank,
    isHeldByFloor,
    unlocked: doctrines.filter((d) => !before.doctrines.includes(d)),
  };
}

/** What a player brings from before ranked (schema 6 and older saves). */
export interface RankHistory {
  /** Battles won and lost in 0.12.0. */
  wins: number;
  losses: number;
  runsStarted: number;
  runsWon: number;
  /** Beat Warlord Kessra in a 0.12.0 battle. */
  hasBeatenKessra: boolean;
  /** The best run before 0.12.0. */
  legacyBestRow: { won: boolean; rows: number; battlesWon: number } | null;
}

/** Has this player played before ranked? */
export function isVeteran(history: RankHistory): boolean {
  return (
    history.wins + history.losses > 0 ||
    history.runsStarted > 0 ||
    history.legacyBestRow !== null
  );
}

/**
 * Where a player who played before ranked starts, with every doctrine
 * open (a new player gets `newRanked`):
 * - won a whole run: Captain (a floor);
 * - reached Kessra in a run, or beat her in a battle: Lieutenant;
 * - won anything at all: Private;
 * - else Recruit.
 */
export function startingRanked(history: RankHistory): RankedState {
  if (!isVeteran(history)) return newRanked();
  const best = history.legacyBestRow;
  const hasWon =
    history.wins > 0 || history.runsWon > 0 || (best?.battlesWon ?? 0) > 0;
  const rank = best?.won
    ? RANK.captain
    : (best?.rows ?? 0) >= 6 || history.hasBeatenKessra
      ? RANK.lieutenant
      : hasWon
        ? RANK.private
        : RANK.recruit;
  return rankedAt(rank, ["assault", "shadow", "siege"]);
}
