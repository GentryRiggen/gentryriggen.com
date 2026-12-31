import type { PropId } from "./landmarks";

/**
 * What things on the sea bed are to the wheels. The scene's lengths: the
 * buggy is 9 long, 7 wide and 5.5 high, and does about 60 a second. `yaw` is
 * round from +x to +z. Pure: the pictures are in components/tides-out.
 */
export interface Solid {
  x: number;
  z: number;
  r: number;
  /** How high it is: over that, she flies clear. */
  h: number;
  /** It only lies there: hit, it goes to bits. Whose place it stands in. */
  loose?: Loose;
}

/** A prop on the sand that breaks. */
export interface Loose {
  id: PropId;
  /** In bits, for now. */
  isGone?: boolean;
}

/** A slope to drive up, low end behind, high end the way `yaw` points. */
export interface Ramp {
  x: number;
  z: number;
  yaw: number;
  long: number;
  wide: number;
  high: number;
  /** Over the ground at the low end (a deck reached from another ramp). */
  base?: number;
}

/** A landmark, standing at the middle and facing +x. */
export interface Footprint {
  /** Nothing else is put within this of its middle. */
  r: number;
  solids: readonly Solid[];
  ramps: readonly Ramp[];
}
