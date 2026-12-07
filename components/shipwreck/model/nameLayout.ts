/**
 * The name texture's layout (`textures.ts`, `nameMap`: 1024 × 512, the
 * bow's name in the top half, the stern's and the port's in the bottom).
 * A ship whose letters carry an emblem (the Icon's crown and anchor) has
 * it in a square at the bottom middle, in the port's row (she has no port
 * under her name); boards show their part with `NameBoard.uv`.
 */

/** The emblem's square, px. */
export const NAME_EMBLEM_PX = 138;

/** Where the emblem sits in the name texture, [u0, v0, u1, v1]. */
export const NAME_EMBLEM_UV: [number, number, number, number] = [
  0.5 - NAME_EMBLEM_PX / 2 / 1024,
  0,
  0.5 + NAME_EMBLEM_PX / 2 / 1024,
  NAME_EMBLEM_PX / 512,
];

/** The stern's name alone, over the emblem, [u0, v0, u1, v1]. */
export const NAME_STERN_UV: [number, number, number, number] = [
  0, 0.29, 1, 0.5,
];

/**
 * The bow boards' size (m) for stacked letters (`NameStyle.stack`, the
 * Icon's): the texture squeezes the words across by this board's shape,
 * so they come out at their own proportions on her side.
 */
export const NAME_STACK_BOARD = { width: 104, height: 13 };
