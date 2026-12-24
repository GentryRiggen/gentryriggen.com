/**
 * The bath, in centimetres (three.js axes: x along the tub, y up from the
 * full bath's water, z across). Every ship is printed `PRINT_CM` long.
 */
export const PRINT_CM = 30;

export const TUB = {
  /** Inside half length and half width at the water, and on the floor. */
  halfL: 62,
  halfW: 34,
  floorHalfL: 54,
  floorHalfW: 28,
  /** The water's depth when full, and the rim's height over it. */
  depth: 30,
  rim: 8,
  /** The rim's width. */
  lip: 5,
  /** Its outline is a superellipse: 2 an oval, more a rounder rectangle. */
  square: 3.6,
} as const;

/** Metres of ship to centimetres of print. */
export function printScale(loa: number): number {
  return PRINT_CM / loa;
}

/** The inside half length and half width at height `y` (cm). */
export function tubHalf(y: number): { l: number; w: number } {
  const u = Math.max(0, Math.min(1.35, (y + TUB.depth) / TUB.depth));
  return {
    l: TUB.floorHalfL + (TUB.halfL - TUB.floorHalfL) * u,
    w: TUB.floorHalfW + (TUB.halfW - TUB.floorHalfW) * u,
  };
}

/** The outline's point at `angle` for the half length and width. */
export function outlineAt(
  angle: number,
  l: number,
  w: number
): [x: number, z: number] {
  const p = 2 / TUB.square;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [
    l * Math.sign(c) * Math.pow(Math.abs(c), p),
    w * Math.sign(s) * Math.pow(Math.abs(s), p),
  ];
}

/** Whether (x, z) is over the full bath's water, `margin` cm clear of it. */
export function isInTub(x: number, z: number, margin = 0): boolean {
  const l = TUB.halfL - margin;
  const w = TUB.halfW - margin;
  return (
    Math.pow(Math.abs(x) / l, TUB.square) +
      Math.pow(Math.abs(z) / w, TUB.square) <=
    1
  );
}
