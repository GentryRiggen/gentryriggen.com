import { JOB_IDS, type JobId, type SeaId, type SecretId } from "./ids";
import type { CarId } from "./cars";
import type { LevelId } from "./lands/types";
import { lookOf, statsFor, TUNE_START, type CarLook, type Tune } from "./looks";
import type { Stats } from "./drive";
import { joinPieces, type PiecesGot } from "./far/pieces";
import { joinMending, NEW_MENDING, type Mending } from "./titanic/mending";

/**
 * What the player has done. Everything that counts only ever grows, so two
 * tabs or two devices join without losing anything (`joinProgress`).
 */
export interface Progress {
  /**
   * From before 4.0, when there were pearls to pick up and thirty jobs with
   * stars: how many ever, the stars, and the best goes (`isBetter`). Nothing
   * shows them or adds to them any more, but they are kept and joined as they
   * always were: a child who has them loses nothing, and an older build on
   * another device still finds them.
   */
  earned: number;
  stars: Partial<Record<JobId, number>>;
  best: Partial<Record<JobId, number>>;
  secrets: readonly SecretId[];
  /** Seas whose plug has been pulled. */
  seen: readonly SeaId[];
  /** Somersaults, ever. */
  flips: number;
  /** The car she is in, how each one looks, and how they are set up. */
  car: CarId;
  looks: Partial<Record<CarId, CarLook>>;
  tune: Tune;
  /** How much of the Titanic is mended (titanic/). */
  titanic: Mending;
  /** Flags got in the lands behind the door: having one is having the flag;
   *  whether it was quick (gold), whether the golden gnome was found, and the
   *  best time (seconds; older saves have none). */
  lands: LandsGot;
  /** The pieces she has of the cars that have to be found (far/). */
  pieces: PiecesGot;
  /** "My builds": looks set aside for a car, each in its place. */
  builds?: Builds;
}
export const BUILD_SLOTS = 4;
export type Builds = Partial<Record<CarId, readonly (CarLook | null)[]>>;
/** A car's looks set aside, all its places, empty ones null. */
export const buildsOf = (p: Progress, car: CarId): (CarLook | null)[] =>
  Array.from({ length: BUILD_SLOTS }, (_, i) => p.builds?.[car]?.[i] ?? null);
export function keepBuild(p: Progress, slot: number): Progress {
  const list = buildsOf(p, p.car);
  list[slot] = lookNow(p);
  return { ...p, builds: { ...p.builds, [p.car]: list } };
}
/** `a`'s, with `b`'s wherever `a` has nothing. */
function joinBuilds(a: Progress, b: Progress): Builds | undefined {
  if (!b.builds) return a.builds;
  const out: Builds = { ...a.builds };
  for (const car of Object.keys(b.builds) as CarId[]) {
    const theirs = buildsOf(b, car);
    out[car] = buildsOf(a, car).map((x, i) => x ?? theirs[i]);
  }
  return out;
}
export type LandsGot = Partial<
  Record<LevelId, { quick: boolean; gnome: boolean; best?: number }>
>;

/** How this car looks now: as it was left, or as it came. */
export const lookNow = (p: Progress, car: CarId = p.car): CarLook =>
  p.looks[car] ?? lookOf(car);
export const statsOf = (p: Progress): Stats =>
  statsFor(p.car, lookNow(p), p.tune);

export const newProgress = (): Progress => ({
  earned: 0,
  stars: {},
  best: {},
  secrets: [],
  seen: [],
  flips: 0,
  car: "buggy",
  looks: {},
  tune: TUNE_START,
  titanic: NEW_MENDING,
  lands: {},
  pieces: {},
});

export const starsOf = (p: Progress): number =>
  JOB_IDS.reduce((n, id) => n + (p.stars[id] ?? 0), 0);
/** Races, hunts and chases are times: less is better. */
export const isLessBetter = (id: JobId): boolean =>
  id.endsWith("-race") || id.endsWith("-hunt") || id.endsWith("-chase");
export const isBetter = (id: JobId, a: number, b: number | undefined) =>
  b === undefined || (isLessBetter(id) ? a < b : a > b);

const joinMost = <K extends string>(
  a: Partial<Record<K, number>>,
  b: Partial<Record<K, number>>
): Partial<Record<K, number>> => {
  const out = { ...a };
  for (const key of Object.keys(b) as K[])
    out[key] = Math.max(out[key] ?? 0, b[key] ?? 0);
  return out;
};

/** Whatever either of them has. */
export function joinLands(a: LandsGot, b: LandsGot): LandsGot {
  const out = { ...a };
  for (const id of Object.keys(b) as LevelId[]) {
    const best = Math.min(a[id]?.best ?? Infinity, b[id]?.best ?? Infinity);
    out[id] = {
      quick: !!(a[id]?.quick || b[id]?.quick),
      gnome: !!(a[id]?.gnome || b[id]?.gnome),
      ...(best < Infinity && { best }),
    };
  }
  return out;
}

/** `a` with whatever `b` has more of; `a`'s car and looks are kept. */
export function joinProgress(a: Progress, b: Progress): Progress {
  const best = { ...a.best };
  for (const id of JOB_IDS) {
    const theirs = b.best[id];
    if (theirs !== undefined && isBetter(id, theirs, best[id]))
      best[id] = theirs;
  }
  const builds = joinBuilds(a, b);
  return {
    ...a,
    ...(builds && { builds }),
    earned: Math.max(a.earned, b.earned),
    stars: joinMost(a.stars, b.stars),
    best,
    // A car only the other one has touched keeps what was done to it.
    looks: { ...b.looks, ...a.looks },
    secrets: [...a.secrets, ...b.secrets.filter((x) => !a.secrets.includes(x))],
    seen: [...a.seen, ...b.seen.filter((x) => !a.seen.includes(x))],
    flips: Math.max(a.flips, b.flips),
    titanic: joinMending(a.titanic, b.titanic),
    lands: joinLands(a.lands, b.lands),
    pieces: joinPieces(a.pieces, b.pieces),
  };
}
