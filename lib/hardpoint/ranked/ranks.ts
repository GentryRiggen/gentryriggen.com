/**
 * The ranked ladders (0.13.0; one per faction since 0.15.0): ten ranks,
 * climbed by winning. Pure data and rules: the save keeps a `RankedState`
 * per faction, a finished ranked battle goes through `applyResult`, and
 * the screens only read.
 *
 * - Stars to fill a rank: 3 from Recruit to Corporal, 4 from Sergeant to
 *   Captain, 5 from Major up (`starsFor`).
 * - A win is +1 star. Win again on a full rank and you are promoted (0
 *   stars).
 * - A loss is -1 star. Lose on 0 stars and you drop a rank (one star short
 *   of full there), except at a floor rank (Sergeant, Captain, General):
 *   once reached, you never drop below it.
 * - The third win in a row, and every win after it while the streak
 *   lasts, is worth an extra star, below Captain only.
 * - Warlord is the top: wins there count as Warlord victories (stars cap
 *   and still guard against a drop to General).
 * - Who you fight (`opponentFor`): one of two of the opponent's faction
 *   below Captain and one of two from Captain up (`RANKED_FOES`, 0.86.0),
 *   taking turns by your wins over them, as sharp as your rank says
 *   (`SHARPNESS`). Which faction comes next is ./career.ts's shuffle bag.
 */

import type { CommanderId } from "../commander/commanders";
import type { FactionId } from "../battle/types";
import { NO_RECORD, type WinLoss, withResult } from "../match";

export interface RankDef {
  name: string;
  /** Once reached, a loss never takes you below this rank. */
  isFloor: boolean;
  /** Stars to fill this rank (a win on a full rank promotes). */
  stars: number;
}

/** The ranks, lowest first. A rank is its index here. */
export const RANKS: readonly RankDef[] = [
  { name: "Recruit", isFloor: true, stars: 3 },
  { name: "Private", isFloor: false, stars: 3 },
  { name: "Corporal", isFloor: false, stars: 3 },
  { name: "Sergeant", isFloor: true, stars: 4 },
  { name: "Lieutenant", isFloor: false, stars: 4 },
  { name: "Captain", isFloor: true, stars: 4 },
  { name: "Major", isFloor: false, stars: 5 },
  { name: "Colonel", isFloor: false, stars: 5 },
  { name: "General", isFloor: true, stars: 5 },
  { name: "Warlord", isFloor: false, stars: 5 },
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

/** A band of ranks on the ladder (0.24.2), split at the floors. */
export type RankTierId = "enlisted" | "lance" | "field" | "high";

export interface RankTier {
  id: RankTierId;
  name: string;
  /** Its lowest rank: always a floor. */
  from: number;
  /** Its highest rank. */
  to: number;
}

/**
 * The ranks in bands, lowest first: each starts at a floor, so a band
 * once reached is never left (until the season ends). The badges change
 * metal with the band: steel, bronze and brass, gold, then black and gold.
 */
export const RANK_TIERS: readonly RankTier[] = [
  { id: "enlisted", name: "Enlisted", from: RANK.recruit, to: RANK.corporal },
  {
    id: "lance",
    name: "Lance Leaders",
    from: RANK.sergeant,
    to: RANK.lieutenant,
  },
  { id: "field", name: "Field Command", from: RANK.captain, to: RANK.colonel },
  { id: "high", name: "High Command", from: RANK.general, to: RANK.warlord },
];

/** The band `rank` sits in. */
export function tierOf(rank: number): RankTier {
  const r = clampRank(rank);
  return RANK_TIERS.find((t) => r >= t.from && r <= t.to) ?? RANK_TIERS[0];
}

export const RANKED_RULES = {
  /** The most stars any rank holds. */
  maxStars: 5,
  /** The win in a row that starts earning the bonus star. */
  streakForBonus: 3,
  /** The bonus star is earned only below this rank. */
  bonusBelow: RANK.captain,
  /** Reaching one of these (with any faction) unlocks the next faction. */
  unlockAt: [RANK.sergeant, RANK.captain, RANK.general],
} as const;

/** How sharply the AI plays at a rank (0.15.0): sloppy low, sharp high. */
export interface Sharpness {
  /** How much each move's worth is blurred (lib/hardpoint/battle/ai.ts). */
  noise: number;
  /**
   * Looks a move ahead (0.23.0, lib/hardpoint/battle/lookahead.ts): from
   * General up, so Warlord stays hard to earn.
   */
  isSharp: boolean;
  /** Their Walker's hull: below yours low down, always shown. */
  walkerHull: number;
  /** One word for it, on the rank screen. */
  label: string;
  /** 1 to 5, drawn as pips. */
  pips: number;
}

/** Each rank's opponent sharpness, lowest rank first. */
export const SHARPNESS: readonly Sharpness[] = [
  { noise: 3, isSharp: false, walkerHull: 11, label: "Sloppy", pips: 1 },
  { noise: 2.6, isSharp: false, walkerHull: 12, label: "Sloppy", pips: 1 },
  { noise: 2.2, isSharp: false, walkerHull: 13, label: "Careless", pips: 2 },
  { noise: 1.7, isSharp: false, walkerHull: 14, label: "Careless", pips: 2 },
  { noise: 1.2, isSharp: false, walkerHull: 14, label: "Steady", pips: 3 },
  { noise: 0.8, isSharp: false, walkerHull: 16, label: "Steady", pips: 3 },
  { noise: 0.5, isSharp: false, walkerHull: 16, label: "Sharp", pips: 4 },
  { noise: 0.3, isSharp: false, walkerHull: 16, label: "Sharp", pips: 4 },
  { noise: 0.15, isSharp: true, walkerHull: 16, label: "Ruthless", pips: 5 },
  { noise: 0, isSharp: true, walkerHull: 16, label: "Ruthless", pips: 5 },
];

/** How sharp your opponent plays at `rank`. */
export function sharpnessAt(rank: number): Sharpness {
  return SHARPNESS[clampRank(rank)];
}

/**
 * Each faction's lieutenant: who you fight from that faction below
 * Captain. From Captain up its leader comes in person.
 */
export const LIEUTENANTS: Readonly<Record<FactionId, CommanderId>> = {
  brass: "rook",
  rattlers: "brix",
  quiet: "okoro",
  overwatch: "harrow",
};

/**
 * Who may fight for each faction (0.86.0): two below Captain and two from
 * Captain up, the newer face first. Varga and Kessra came over from
 * Practice; the other four are the seconds.
 */
export const RANKED_FOES: Readonly<
  Record<
    FactionId,
    { below: readonly CommanderId[]; above: readonly CommanderId[] }
  >
> = {
  brass: { below: ["odell", "rook"], above: ["kessra", "vane"] },
  rattlers: { below: ["ratchet", "brix"], above: ["gristle", "rattle"] },
  quiet: { below: ["teller", "okoro"], above: ["hollis", "wren"] },
  overwatch: { below: ["imre", "harrow"], above: ["varga", "pell"] },
};

/**
 * Who fights for `faction` against a player at `rank`. They take turns by
 * your wins over them (`vs`, wins in Practice too): each win brings the
 * other one, and a loss brings the same one back for the rematch. Nothing
 * random and nothing stored.
 */
export function opponentFor(
  faction: FactionId,
  rank: number,
  vs: Readonly<Partial<Record<CommanderId, WinLoss>>> = {}
): CommanderId {
  const band = RANKED_FOES[faction];
  const pool = clampRank(rank) < RANK.captain ? band.below : band.above;
  const wins = pool.reduce((sum, id) => sum + (vs[id]?.won ?? 0), 0);
  return pool[wins % pool.length];
}

/** Your place on one faction's ladder, as the save keeps it. */
export interface RankedState {
  rank: number;
  /** 0 to `starsFor(rank)`, on this rank. */
  stars: number;
  /** Ranked wins in a row (a loss resets it). */
  streak: number;
  /** Wins as Warlord. */
  warlordWins: number;
  /** The highest rank you have reached. */
  bestRank: number;
  /** Ranked battles won and lost. */
  record: WinLoss;
}

/** A ladder at `rank` with no stars. */
export function rankedAt(rank: number): RankedState {
  const at = clampRank(rank);
  return {
    rank: at,
    stars: 0,
    streak: 0,
    warlordWins: 0,
    bestRank: at,
    record: { ...NO_RECORD },
  };
}

/** A new ladder: Recruit. */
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

/** Stars that fill `rank`. */
export function starsFor(rank: number): number {
  return RANKS[clampRank(rank)].stars;
}

/** The lowest rank a loss can take you to from `rank`. */
export function floorOf(rank: number): number {
  for (let r = clampRank(rank); r > 0; r -= 1) {
    if (RANKS[r].isFloor) return r;
  }
  return 0;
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
}

/** One star up: promotes from a full rank (Warlord just caps). */
function gainStar(state: RankedState): RankedState {
  const full = starsFor(state.rank);
  if (state.rank === TOP_RANK) {
    return { ...state, stars: Math.min(full, state.stars + 1) };
  }
  if (state.stars < full) {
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
      after.stars < starsFor(after.rank);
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
      // One star short of full: a win fills it, the next promotes.
      stars: starsFor(before.rank - 1) - 1,
      streak: 0,
      record,
    };
  }
  after = { ...after, bestRank: Math.max(before.bestRank, after.rank) };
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
 * Where a player who played before ranked starts (a new player gets
 * `newRanked`):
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
  return rankedAt(rank);
}
