import { BAKE } from "./bake";

/** Where a room's files are, and by what bake. */
export interface Filed {
  base: string;
  bake: string;
}
export const GRANS: Filed = { base: "/tattletale/rooms/real/", bake: BAKE };
/**
 * A file of a room, by the name of its bake: they are kept for as long as a
 * year, and an old mesh under new light (or behind new rules) is a broken room.
 * On its own here, as the album wants the small pictures and nothing else.
 */
export const fileOf = ({ base, bake }: Filed, name: string): string =>
  `${base}${name}?v=${bake}`;
