import type { Lamp } from "@/components/tattletale/rooms/real/lamps";

/**
 * What lights the museum's hall: the moon through the roof, a brass lamp over
 * each glass case, one over either end, and two globes under the near gallery.
 * The bake reads them from here too (scripts/tattletale-rooms/museum).
 */
type Vec = readonly [number, number, number];

/** Towards the moon. */
export const MOON: Vec = [-0.42, 1, 0.3];

const WARM: Vec = [1, 0.6, 0.29];

/** Over the glass cases, and how far out. */
export const ARM = { y: 2.44, z: 0.74, xs: [1.3, 4.05, 7, 9.95, 12.7] };
/** Over the two ends of the hall. */
export const ENDS: readonly { at: Vec; wall: number }[] = [
  { at: [0.95, 2.82, 4.5], wall: 0 },
  { at: [13.05, 2.82, 4.5], wall: 14 },
];
export const GLOBES: readonly Vec[] = [
  [4.05, 2.85, 8.05],
  [9.95, 2.85, 8.05],
];

const down = (at: Vec, watts: number, fov: number, cone?: number): Lamp => ({
  at,
  to: [at[0] + 0.01, 0, at[2] + 0.02],
  fov,
  color: WARM,
  watts,
  far: 12,
  ...(cone !== undefined && { cone }),
});

export const LAMPS: readonly Lamp[] = [
  {
    at: [0, 0, 0],
    to: [7, 0, 4.5],
    fov: 0,
    color: [0.2, 0.42, 1],
    watts: 2.7,
    sun: true,
  },
  ...ARM.xs.map((x) => down([x, ARM.y, ARM.z], 62, 120, 0.5)),
  ...ENDS.map(({ at }) => down(at, 84, 120, 0.42)),
  ...GLOBES.map((at) => down(at, 40, 120, 0.4)),
];
