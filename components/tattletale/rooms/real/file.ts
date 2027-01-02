import type { Recipe } from "./recipe";

/**
 * A file of a room, by the name of its bake: they are kept for as long as a
 * year, and an old mesh under new light (or behind new rules) is a broken room.
 * On its own here, as the album wants the small pictures and nothing else.
 */
export const fileOf = (
  { base, bake }: Pick<Recipe, "base" | "bake">,
  name: string
) => `${base}${name}?v=${bake}`;
