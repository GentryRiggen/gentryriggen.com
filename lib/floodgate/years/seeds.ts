/**
 * The valleys there are, and how big each one's first flood is, in gates.
 * Picked from thirty by a pretend player who rings round whatever got wet: in
 * all of these it can do all six years, and seldom has nothing to do.
 * `years.play.test.ts` holds them to that. The looks (`seed % 5`) take turns.
 */
export interface Seed {
  readonly seed: number;
  readonly size: number;
}

export const SEEDS: readonly Seed[] = [
  { seed: 14, size: 4 },
  { seed: 12, size: 3 },
  { seed: 11, size: 3 },
  { seed: 18, size: 3.5 },
  { seed: 25, size: 5 },
  { seed: 9, size: 3.5 },
  { seed: 17, size: 3.5 },
  { seed: 16, size: 4.5 },
  { seed: 3, size: 4.5 },
  { seed: 5, size: 3 },
  { seed: 4, size: 5 },
  { seed: 22, size: 5.5 },
  { seed: 24, size: 4 },
  { seed: 29, size: 5 },
];

export const sizeOf = (seed: number): number =>
  SEEDS.find((one) => one.seed === seed)?.size ?? 4;

/** One that hasn't been looked after yet, or else any but the last. */
export function nextSeed(
  done: readonly string[],
  last: number | null,
  dice: () => number
): number {
  const isNew = ({ seed }: Seed) =>
    seed !== last && !done.includes(String(seed));
  const fresh = SEEDS.find(isNew);
  if (fresh) return fresh.seed;
  const others = SEEDS.filter(({ seed }) => seed !== last);
  return others[Math.floor(dice() * others.length)].seed;
}
