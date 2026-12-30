import {
  JOB_IDS,
  PART_IDS,
  PART_TOP,
  SEA_IDS,
  SEA_JOBS,
  SEA_SECRETS,
  type DriverId,
  type JobId,
  type PaintId,
  type PartId,
  type SeaId,
  type SecretId,
  type TopperId,
} from "./ids";

/**
 * What the player has done. Everything that counts only ever grows, so two
 * tabs or two devices join without losing anything (`joinProgress`).
 */
export interface Progress {
  /** Pearls ever earned; what is left to spend is `purse`. */
  earned: number;
  stars: Partial<Record<JobId, number>>;
  /** The best go at a job, in its own measure (`isBetter`). */
  best: Partial<Record<JobId, number>>;
  parts: Partial<Record<PartId, number>>;
  secrets: readonly SecretId[];
  /** Seas whose plug has been pulled. */
  seen: readonly SeaId[];
  /** Somersaults, ever. */
  flips: number;
  look: Look;
  sea: SeaId;
}

export interface Look {
  paint: PaintId;
  driver: DriverId;
  topper: TopperId;
}

export const newProgress = (): Progress => ({
  earned: 0,
  stars: {},
  best: {},
  parts: {},
  secrets: [],
  seen: [],
  flips: 0,
  look: { paint: "sunset", driver: "duck", topper: "surfboard" },
  sea: "coral",
});

/** Stars that open a sea. */
export const SEA_STARS: Readonly<Record<SeaId, number>> = {
  coral: 0,
  wrecks: 4,
  smokers: 12,
  ice: 22,
  trench: 34,
};

export const starsOf = (p: Progress): number =>
  JOB_IDS.reduce((n, id) => n + (p.stars[id] ?? 0), 0);
export const starsIn = (p: Progress, sea: SeaId): number =>
  SEA_JOBS[sea].reduce(
    (n, kind) => n + (p.stars[`${sea}-${kind}` as JobId] ?? 0),
    0
  );
export const isOpen = (p: Progress, sea: SeaId): boolean =>
  starsOf(p) >= SEA_STARS[sea];
/** The next sea to open, or null when all are. */
export const nextSea = (p: Progress): SeaId | null =>
  SEA_IDS.find((sea) => !isOpen(p, sea)) ?? null;
export const secretsIn = (p: Progress, sea: SeaId): number =>
  SEA_SECRETS[sea].filter((id) => p.secrets.includes(id)).length;

/** What each level of a part costs. */
export const PART_COST: readonly number[] = [30, 80, 160, 280];
export const partLevel = (p: Progress, part: PartId): number =>
  p.parts[part] ?? 0;
export const costOf = (p: Progress, part: PartId): number | null =>
  PART_COST[partLevel(p, part)] ?? null;
const spent = (p: Progress): number =>
  PART_IDS.reduce(
    (sum, part) =>
      sum +
      PART_COST.slice(0, partLevel(p, part)).reduce((a, cost) => a + cost, 0),
    0
  );
/** Pearls to spend. */
export const purse = (p: Progress): number => Math.max(0, p.earned - spent(p));

export function buy(p: Progress, part: PartId): Progress | null {
  const cost = costOf(p, part);
  if (cost === null || purse(p) < cost) return null;
  return {
    ...p,
    parts: {
      ...p.parts,
      [part]: Math.min(PART_TOP, partLevel(p, part) + 1),
    },
  };
}

/** Races, hunts and chases are times: less is better. */
export const isLessBetter = (id: JobId): boolean =>
  id.endsWith("-race") || id.endsWith("-hunt") || id.endsWith("-chase");
export const isBetter = (id: JobId, a: number, b: number | undefined) =>
  b === undefined || (isLessBetter(id) ? a < b : a > b);

export interface JobEnd {
  id: JobId;
  stars: number;
  /** In the job's own measure; null when a time was never set. */
  score: number | null;
  pearls: number;
}

/** Pearls for stars never had before. */
export const STAR_PEARLS = 15;

export function finishJob(
  p: Progress,
  end: JobEnd
): {
  progress: Progress;
  newStars: number;
  isBest: boolean;
  bonus: number;
  opened: SeaId | null;
} {
  const had = p.stars[end.id] ?? 0;
  const newStars = Math.max(0, end.stars - had);
  const isBest =
    end.score !== null && isBetter(end.id, end.score, p.best[end.id]);
  const bonus = newStars * STAR_PEARLS;
  const progress: Progress = {
    ...p,
    earned: p.earned + Math.max(0, end.pearls) + bonus,
    stars: newStars ? { ...p.stars, [end.id]: end.stars } : p.stars,
    best: isBest ? { ...p.best, [end.id]: end.score! } : p.best,
  };
  const opened =
    SEA_IDS.find((sea) => !isOpen(p, sea) && isOpen(progress, sea)) ?? null;
  return { progress, newStars, isBest, bonus, opened };
}

const joinMost = <K extends string>(
  a: Partial<Record<K, number>>,
  b: Partial<Record<K, number>>
): Partial<Record<K, number>> => {
  const out = { ...a };
  for (const key of Object.keys(b) as K[])
    out[key] = Math.max(out[key] ?? 0, b[key] ?? 0);
  return out;
};

/** `a` with whatever `b` has more of; `a`'s look and place are kept. */
export function joinProgress(a: Progress, b: Progress): Progress {
  const best = { ...a.best };
  for (const id of JOB_IDS) {
    const theirs = b.best[id];
    if (theirs !== undefined && isBetter(id, theirs, best[id]))
      best[id] = theirs;
  }
  return {
    ...a,
    earned: Math.max(a.earned, b.earned),
    stars: joinMost(a.stars, b.stars),
    best,
    parts: joinMost(a.parts, b.parts),
    secrets: [...a.secrets, ...b.secrets.filter((x) => !a.secrets.includes(x))],
    seen: [...a.seen, ...b.seen.filter((x) => !a.seen.includes(x))],
    flips: Math.max(a.flips, b.flips),
  };
}
