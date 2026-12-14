/**
 * Seasons and prestige (0.21.0; design section 5): pure rules. A season is
 * a fixed six-week window on the device clock; when one ends, every
 * faction's ladder drops back a little and a faction that finished at
 * Warlord earns a prestige mark. The save keeps a `SeasonState`; the end
 * is applied lazily, the next time the game looks at the clock
 * (./catchUp.ts).
 *
 * - Season 1 began on Monday 14 December 2026, 00:00 UTC (a clock before
 *   that counts as season 1 too). Each season is 42 days
 *   (`SEASON_RULES.lengthDays`): the design's pace of 350 to 450 battles
 *   to Warlord at 8 to 10 a day.
 * - The soft reset: each ladder drops 3 ranks (Warlord to Major, Sergeant
 *   to Recruit), with no stars, no streak and no Warlord victories. Floors
 *   are re-earned: a floor only holds once you reach it again. Your best
 *   rank ever, your records and everything you bought are kept.
 * - Prestige: finish a season at Warlord and that faction gains a mark
 *   (I, II, III...). Marks are looks and lines, never power.
 * - The Hall of Service: each finished season's peak and final rank per
 *   faction, kept for good.
 */

import { FACTION_IDS } from "../battle/factions";
import type { FactionId } from "../battle/types";
import { type RankedState, TOP_RANK, clampRank } from "../ranked/ranks";

export const DAY_MS = 24 * 60 * 60 * 1000;

export const SEASON_RULES = {
  /** Season 1's first moment: Monday 14 December 2026, 00:00 UTC. */
  firstStartMs: Date.UTC(2026, 11, 14),
  lengthDays: 42,
  /** Ranks each ladder drops when a season ends. */
  drop: 3,
} as const;

const LENGTH_MS = SEASON_RULES.lengthDays * DAY_MS;

/** The season the clock says it is (1 before season 1 began, too). */
export function seasonAt(nowMs: number): number {
  if (!Number.isFinite(nowMs) || nowMs < SEASON_RULES.firstStartMs) return 1;
  return Math.floor((nowMs - SEASON_RULES.firstStartMs) / LENGTH_MS) + 1;
}

/** When season `n` begins. */
export function seasonStartMs(n: number): number {
  return SEASON_RULES.firstStartMs + (Math.max(1, n) - 1) * LENGTH_MS;
}

/** When season `n` ends (the next one's first moment). */
export function seasonEndMs(n: number): number {
  return seasonStartMs(n + 1);
}

/**
 * Whole days left in season `n` at `nowMs`, rounded up (0 once over), never
 * more than a season's length: a clock set back after a season ended (or
 * before season 1) still reads as the season's first day (0.23.2).
 */
export function daysLeft(n: number, nowMs: number): number {
  const left = Math.ceil((seasonEndMs(n) - nowMs) / DAY_MS);
  if (!Number.isFinite(left)) return SEASON_RULES.lengthDays;
  return Math.max(0, Math.min(SEASON_RULES.lengthDays, left));
}

/** "41 days left", "1 day left", "Last day". */
export function daysLeftLine(days: number): string {
  if (days <= 1) return "Last day";
  return `${days} days left`;
}

/** Where a ladder at `rank` starts the next season. */
export function resetRank(rank: number): number {
  return Math.max(0, clampRank(rank) - SEASON_RULES.drop);
}

/**
 * A ladder after the season ends: 3 ranks down, no stars, no streak, no
 * Warlord victories. Its best rank ever and its record are kept.
 */
export function resetLadder(ladder: RankedState): RankedState {
  return {
    ...ladder,
    rank: resetRank(ladder.rank),
    stars: 0,
    streak: 0,
    warlordWins: 0,
  };
}

/** I, II, III... (a mark's number as it is shown). */
export function roman(n: number): string {
  const steps: readonly [number, string][] = [
    [1000, "M"],
    [900, "CM"],
    [500, "D"],
    [400, "CD"],
    [100, "C"],
    [90, "XC"],
    [50, "L"],
    [40, "XL"],
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let left = Math.max(0, Math.floor(n));
  let out = "";
  for (const [value, numeral] of steps) {
    while (left >= value) {
      out += numeral;
      left -= value;
    }
  }
  return out;
}

/** One faction's season, as the Hall of Service keeps it. */
export interface SeasonRow {
  faction: FactionId;
  /** The highest rank it held that season. */
  peak: number;
  /** Where it finished. */
  final: number;
  /** Where the reset put it for the next season. */
  next: number;
  /** Warlord victories that season. */
  warlordWins: number;
  /** It finished at Warlord: a mark was earned. */
  isMarked: boolean;
  /** The marks it holds with that season's (0 without any). */
  marks: number;
}

/** A finished season: each faction you had then, in the order they joined. */
export interface SeasonRecord {
  season: number;
  rows: SeasonRow[];
}

export type Marks = Record<FactionId, number>;

export interface SeasonState {
  /** The season the ladders are in. */
  current: number;
  /** The latest finished season whose end scene has shown (0: none). */
  seen: number;
  /** This season's peak rank per faction. */
  peaks: Record<FactionId, number>;
  /** Finished seasons, oldest first: the Hall of Service. */
  history: SeasonRecord[];
  /** Prestige marks per faction. */
  marks: Marks;
}

function perFaction<T>(make: (f: FactionId) => T): Record<FactionId, T> {
  return Object.fromEntries(FACTION_IDS.map((f) => [f, make(f)])) as Record<
    FactionId,
    T
  >;
}

export function noMarks(): Marks {
  return perFaction(() => 0);
}

/**
 * Season 1 for a save with these ladders: each faction's peak so far is
 * where it stands now, with no marks and nothing in the Hall.
 */
export function newSeasons(
  ladders: Readonly<Record<FactionId, RankedState>>,
  current = 1
): SeasonState {
  return {
    current,
    seen: 0,
    peaks: perFaction((f) => ladders[f].rank),
    history: [],
    marks: noMarks(),
  };
}

/** `faction` reached `rank` this season: its peak, if higher. */
export function notePeak(
  seasons: SeasonState,
  faction: FactionId,
  rank: number
): SeasonState {
  const at = clampRank(rank);
  if (at <= seasons.peaks[faction]) return seasons;
  return { ...seasons, peaks: { ...seasons.peaks, [faction]: at } };
}

/** The finished season whose end scene is still to show, if any. */
export function unseenSeason(seasons: SeasonState): SeasonRecord | null {
  const last = seasons.history[seasons.history.length - 1];
  return last && last.season > seasons.seen ? last : null;
}

/** The end scene was shown: it never shows again. */
export function markSeen(seasons: SeasonState): SeasonState {
  const last = seasons.history[seasons.history.length - 1];
  return last && last.season > seasons.seen
    ? { ...seasons, seen: last.season }
    : seasons;
}

export interface SeasonEnd {
  ladders: Record<FactionId, RankedState>;
  seasons: SeasonState;
}

/**
 * The season in `seasons.current` is over and `next` begins: every
 * ladder drops (`resetLadder`), a faction at Warlord gains a mark, and
 * the factions you had (`unlocked`) go into the Hall, unless none of them
 * had climbed at all (nothing to show: no record, no scene). However many
 * seasons the clock skipped, the reset happens once: a season you never
 * played costs nothing. A `next` that isn't later changes nothing.
 */
export function endSeason(
  ladders: Readonly<Record<FactionId, RankedState>>,
  seasons: SeasonState,
  unlocked: readonly FactionId[],
  next: number
): SeasonEnd {
  if (next <= seasons.current) return { ladders: { ...ladders }, seasons };
  const marks = { ...seasons.marks };
  const after = perFaction((f) => resetLadder(ladders[f]));
  const rows: SeasonRow[] = unlocked.map((faction) => {
    const final = ladders[faction].rank;
    const isMarked = final === TOP_RANK;
    if (isMarked) marks[faction] += 1;
    return {
      faction,
      peak: Math.max(seasons.peaks[faction], final),
      final,
      next: after[faction].rank,
      warlordWins: ladders[faction].warlordWins,
      isMarked,
      marks: marks[faction],
    };
  });
  const hasClimbed = rows.some((r) => r.peak > 0);
  return {
    ladders: after,
    seasons: {
      ...seasons,
      current: next,
      peaks: perFaction((f) => after[f].rank),
      history: hasClimbed
        ? [...seasons.history, { season: seasons.current, rows }]
        : seasons.history,
      marks,
    },
  };
}
