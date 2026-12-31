import type { ToyId } from "./cars";

/** How big each toy is, long, high and wide: the picture fills this exactly. */
export interface ToySize {
  long: number;
  high: number;
  wide: number;
  /** 1 is a crate. A light one flies further. */
  heavy: number;
  /** 0 a brick, 1 a bouncy ball. */
  bouncy: number;
  /** Round: it rolls, and never comes to rest on a side. */
  isRound?: boolean;
}

export const TOYS: Readonly<Record<ToyId, ToySize>> = {
  pin: { long: 3.2, high: 9, wide: 3.2, heavy: 0.6, bouncy: 0.35 },
  crate: { long: 5, high: 5, wide: 5, heavy: 1, bouncy: 0.2 },
  barrel: { long: 4.2, high: 5.6, wide: 4.2, heavy: 1.1, bouncy: 0.25 },
  cone: { long: 3, high: 4, wide: 3, heavy: 0.3, bouncy: 0.45 },
  domino: { long: 1.6, high: 12, wide: 6.4, heavy: 1.2, bouncy: 0.1 },
  tyre: { long: 5.4, high: 2, wide: 5.4, heavy: 0.6, bouncy: 0.75 },
  gnome: { long: 3, high: 5.4, wide: 3, heavy: 0.7, bouncy: 0.3 },
  flamingo: { long: 3.6, high: 8, wide: 1.8, heavy: 0.35, bouncy: 0.5 },
  fridge: { long: 4.4, high: 9, wide: 5, heavy: 1.9, bouncy: 0.12 },
  jelly: { long: 6, high: 5, wide: 6, heavy: 0.7, bouncy: 0.9 },
  melon: { long: 5, high: 5, wide: 5, heavy: 0.9, bouncy: 0.3, isRound: true },
  duck: { long: 8, high: 7.4, wide: 6, heavy: 0.4, bouncy: 0.7 },
  piano: { long: 9, high: 7, wide: 11, heavy: 2, bouncy: 0.1 },
  toilet: { long: 9, high: 11, wide: 7, heavy: 1.3, bouncy: 0.15 },
  dino: { long: 11, high: 9, wide: 5, heavy: 1, bouncy: 0.45 },
  cow: { long: 10, high: 8, wide: 6, heavy: 0.6, bouncy: 0.6 },
  pizza: { long: 9, high: 1.4, wide: 9, heavy: 0.5, bouncy: 0.2 },
  sofa: { long: 6, high: 6, wide: 11, heavy: 1.2, bouncy: 0.5 },
  ball: {
    long: 12,
    high: 12,
    wide: 12,
    heavy: 0.3,
    bouncy: 0.8,
    isRound: true,
  },
};
