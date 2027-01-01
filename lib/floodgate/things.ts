/**
 * How big each thing is and what the water can do with it. They are toys on a
 * model of the land, so they are a good deal bigger than life. Speeds are what
 * `Field.vx/vz` hold: units a second.
 */
import type { ThingId, ThingKind } from "./types";

const kind = (
  r: number,
  h: number,
  floatsAt: number,
  buoyancy: number,
  grip: number
): ThingKind => ({ r, h, floatsAt, buoyancy, grip });

export const KINDS: Record<ThingId, ThingKind> = {
  house: kind(2.2, 4, 0.8, 0.5, 2),
  shed: kind(1.6, 2.6, 0.6, 0.6, 1.6),
  barn: kind(3, 4.6, 0.95, 0.5, 2.2),
  windmill: kind(2, 7, 1.3, 0.4, 2.8),
  bridge: kind(3.4, 1.6, 0.5, 0.7, 2),
  fence: kind(1.8, 1.2, 0.5, 0.8, 1.6),
  outhouse: kind(1.1, 2.8, 0.55, 0.7, 1.2),
  tent: kind(1.8, 2, 0.4, 0.8, 0.8),
  beachhut: kind(1.7, 3, 0.65, 0.6, 1.4),
  sandcastle: kind(4, 4.6, 2.2, 0, 3.5),
  castle: kind(4, 4.6, 3.5, 0, 6),
  lighthouse: kind(2.2, 9, 3.5, 0.3, 6),
  jetty: kind(3, 1.4, 1.1, 0.7, 3),
  watertower: kind(1.7, 6.4, 1.2, 0.5, 2.6),
  signpost: kind(0.8, 2.2, 0.7, 0.8, 1.6),
  bakery: kind(2.4, 4.6, 0.8, 0.5, 2),
  shop: kind(2.2, 3.8, 0.8, 0.5, 2),
  stall: kind(1.5, 2.4, 0.5, 0.8, 1.2),
  school: kind(2.8, 5.4, 0.9, 0.5, 2.2),
  museum: kind(3, 4.4, 1, 0.4, 2.6),
  clocktower: kind(1.7, 9, 1.4, 0.3, 3.2),
  bandstand: kind(2.4, 4, 0.8, 0.6, 2),
  bigwheel: kind(3.4, 9.5, 1.3, 0.3, 3),
  greenhouse: kind(2.2, 3, 0.6, 0.6, 1.6),
  lamppost: kind(0.5, 3.2, 1, 0.4, 2.4),
  washing: kind(1.8, 2, 0.6, 0.7, 1.6),
  picnic: kind(1.5, 1.2, 0.4, 0.8, 1),
  statue: kind(1.3, 4.6, 1.6, 0, 3.6),
  slide: kind(1.6, 3.4, 1.4, 0.5, 2.6),
  kite: kind(1, 9, 1, 0.5, 2.2),
  balloon: kind(2.2, 9, 0.9, 0.6, 2),
  oak: kind(2.2, 5, 1.2, 0.6, 3),
  pine: kind(1.6, 6, 1.1, 0.6, 2.8),
  palm: kind(1.8, 5.6, 1, 0.7, 2.6),
  cactus: kind(1, 3.4, 1.1, 0.5, 2.2),
  bush: kind(1.1, 1.2, 0.8, 0.7, 2),
  boulder: kind(1.5, 1.8, 1.4, 0, 4.2),
  duck: kind(1.6, 2.6, 0.45, 1, 0),
  bathtub: kind(1.8, 1.8, 0.6, 0.8, 0),
  rowboat: kind(2, 1.3, 0.4, 0.9, 0),
  piano: kind(1.8, 2.4, 0.7, 0, 0),
  beachball: kind(1.4, 2.8, 0.25, 1, 0),
  barrel: kind(1.1, 2.2, 0.8, 0.7, 0),
  log: kind(1.8, 1.1, 0.55, 0.7, 0),
  canoe: kind(2.3, 1.1, 0.35, 0.9, 0),
  toilet: kind(1.8, 2.8, 0.8, 0.1, 0),
  gnome: kind(1.1, 2.6, 0.5, 0.2, 0),
};

/**
 * How far above its foot a thing turns when it leans or rolls: a ball about its
 * middle, a felled tree so that it lies on the ground and not in it. In its own
 * size; times `Thing.size` on the map.
 */
export const pivotOf = (id: ThingId): number =>
  Math.min(KINDS[id].h / 2, KINDS[id].r);
