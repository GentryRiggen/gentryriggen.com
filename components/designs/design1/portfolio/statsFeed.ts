/**
 * Live numbers for the homepage stats band, from the same nightly job that
 * draws the GitHub profile (github.com/gentryriggen/gentryriggen). The file
 * is public and fetched in the browser, so it is checked before use.
 */

export const LIVE_STATS_URL =
  "https://raw.githubusercontent.com/GentryRiggen/gentryriggen/main/assets/stats.json";

export interface LiveStats {
  /** Contributions in the last 12 months. */
  contributions: number;
  /** Weekly contribution counts, oldest first, at most 52. */
  weeks: number[];
}

const isCount = (n: unknown): n is number =>
  typeof n === "number" && Number.isFinite(n) && n >= 0;

export function parseLiveStats(data: unknown): LiveStats | null {
  if (typeof data !== "object" || data === null) return null;
  const { contributions, weeks } = data as Record<string, unknown>;
  if (!isCount(contributions)) return null;
  if (!Array.isArray(weeks) || !weeks.every(isCount)) return null;
  return { contributions, weeks: weeks.slice(-52) };
}

export async function fetchLiveStats(
  signal?: AbortSignal
): Promise<LiveStats | null> {
  try {
    const res = await fetch(LIVE_STATS_URL, { signal, cache: "no-store" });
    if (!res.ok) return null;
    return parseLiveStats(await res.json());
  } catch {
    return null;
  }
}
