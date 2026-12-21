// How tall the landmarks you can find stand, as drawn. The models
// (components/wingworks/flight/world/shapes.ts) are built to these numbers
// and discovery (progress/discovery.ts) measures "low enough to find it"
// from them; components/wingworks/__tests__/landmarkModels.test.ts holds
// the two together.

/**
 * The top of each landmark's model over its base (the landmark's `pos`,
 * where the world stands it), m, at scale 1.
 *
 * - lighthouse: the tip of its roof, on the home island's point.
 * - wreck: the top of its broken mast; its base is the sea floor on Palm
 *   Key's reef, about 2 m under the water.
 * - windmill: the tip of a sail at the top of its turn.
 * - waterfall: the top of the rocks it springs from; its base is the lip
 *   on Ridge Island's slope, where the water leaves it.
 */
export const LANDMARK_TOP = {
  lighthouse: 30.4,
  wreck: 14,
  windmill: 31,
  waterfall: 9,
} as const;

export type FindableKind = keyof typeof LANDMARK_TOP;
