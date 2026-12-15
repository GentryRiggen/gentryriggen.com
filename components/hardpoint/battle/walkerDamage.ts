/** How broken a Walker looks on the battlefield, from its hull (0.33.0). */
export type DamageLevel = 0 | 1 | 2 | 3;

/** 0 whole, 1 smoking, 2 burning, 3 coming apart. */
export function damageLevel(hull: number, max: number): DamageLevel {
  if (max <= 0) return 0;
  const left = Math.max(0, hull) / max;
  if (left > 0.7) return 0;
  if (left > 0.45) return 1;
  return left > 0.2 ? 2 : 3;
}

/**
 * A place on the picture that burns, as a share of its side. `from` is the
 * level it starts at, and it grows with every level after.
 */
interface Wound {
  x: number;
  y: number;
  from: DamageLevel;
  size: number;
}

/** Their Walker faces you, yours has its back to you. */
export const WOUNDS: Record<"foe" | "own", readonly Wound[]> = {
  foe: [
    { x: 0.71, y: 0.19, from: 1, size: 1 },
    { x: 0.41, y: 0.27, from: 2, size: 0.8 },
    { x: 0.24, y: 0.2, from: 3, size: 1 },
    { x: 0.57, y: 0.34, from: 3, size: 0.7 },
  ],
  own: [
    { x: 0.77, y: 0.41, from: 1, size: 0.9 },
    { x: 0.36, y: 0.43, from: 2, size: 0.8 },
    { x: 0.6, y: 0.4, from: 3, size: 1 },
    { x: 0.25, y: 0.42, from: 3, size: 0.8 },
  ],
};

/** Torn plate, hot at the edges: jagged lines as shares of the side. */
export const CRACKS: Record<
  "foe" | "own",
  readonly { from: DamageLevel; path: readonly (readonly [number, number])[] }[]
> = {
  foe: [
    {
      from: 1,
      path: [
        [0.62, 0.2],
        [0.585, 0.235],
        [0.6, 0.265],
        [0.56, 0.3],
        [0.575, 0.33],
      ],
    },
    {
      from: 2,
      path: [
        [0.4, 0.22],
        [0.43, 0.25],
        [0.415, 0.285],
        [0.46, 0.31],
        [0.45, 0.36],
      ],
    },
    {
      from: 3,
      path: [
        [0.5, 0.24],
        [0.485, 0.29],
        [0.52, 0.33],
        [0.505, 0.39],
      ],
    },
  ],
  // On its wings and back, clear of the hull bar lower down.
  own: [
    {
      from: 1,
      path: [
        [0.65, 0.26],
        [0.625, 0.3],
        [0.65, 0.335],
        [0.62, 0.385],
      ],
    },
    {
      from: 2,
      path: [
        [0.325, 0.25],
        [0.36, 0.295],
        [0.34, 0.335],
        [0.38, 0.385],
      ],
    },
    {
      from: 3,
      path: [
        [0.5, 0.335],
        [0.525, 0.365],
        [0.49, 0.39],
        [0.51, 0.425],
      ],
    },
  ],
};
