import { BAKE } from "./bake";

export const BASE = "/tattletale/rooms/real/";
/**
 * A file of the room, by the name of this bake: they are kept for as long as a
 * year, and an old mesh under new light (or behind new rules) is a broken room.
 * On its own here, as the album wants the small pictures and nothing else.
 */
export const fileOf = (name: string) => `${BASE}${name}?v=${BAKE}`;
