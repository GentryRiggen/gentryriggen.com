import type { ReleaseLine } from "./shelf";

const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;
/** A Monday. */
const EPOCH = Date.UTC(2026, 0, 5);

/** The most weeks the grid shows: half a year. */
export const MAX_WEEKS = 26;

const weekOf = (day: string) =>
  Math.floor((Date.parse(`${day}T00:00:00Z`) - EPOCH) / WEEK_MS);

export interface ReleaseWeeks {
  /** The Monday of each week, ms UTC, oldest first. */
  starts: number[];
  /** Releases per week, by game id. */
  counts: Record<string, number[]>;
}

/** Releases per game per week, up to the week of the newest one. */
export function releaseWeeks(releases: readonly ReleaseLine[]): ReleaseWeeks {
  const weeks = releases.map((r) => weekOf(r.d)).filter(Number.isFinite);
  if (weeks.length === 0) return { starts: [], counts: {} };
  const last = Math.max(...weeks);
  const first = Math.max(Math.min(...weeks), last - MAX_WEEKS + 1);
  const size = last - first + 1;
  const counts: Record<string, number[]> = {};
  for (const r of releases) {
    const row = (counts[r.g] ??= Array.from({ length: size }, () => 0));
    const at = weekOf(r.d) - first;
    if (!(at >= 0)) continue;
    row[at] += 1;
  }
  return {
    starts: Array.from(
      { length: size },
      (_, i) => EPOCH + (first + i) * WEEK_MS
    ),
    counts,
  };
}

/**
 * Where each darker-to-brighter step of the grid starts. Fixed, and far
 * apart: one wild week (Hardpoint had 111) must not flatten all the others.
 */
export const SHADE_FROM = [1, 4, 10, 25] as const;

/** 0 (none) to 4, for the grid's shades. */
export const shadeOf = (count: number): number =>
  SHADE_FROM.filter((from) => count >= from).length;

export const daysBetween = (from: string, to: string): number =>
  Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS
  );

export const shortDay = (day: string | number): string =>
  new Date(
    typeof day === "number" ? day : `${day}T00:00:00Z`
  ).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
