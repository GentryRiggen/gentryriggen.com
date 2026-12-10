import { WATER_PARK } from "./icon";

/**
 * Where the Icon class's model puts the things you walk among: the numbers
 * `components/shipwreck/model/iconRecipe.ts` draws her from and
 * `lib/shipwreck/walk/iconDecks.ts` walks her by (lib cannot import
 * components, so they live here and the recipe imports them). Changing one
 * moves the model and the walk together; `walk/__tests__/iconMap.test.ts`
 * checks the walk against what the recipe draws. The Legend of the Seas is
 * the same steel, so these are hers too.
 *
 * Ship frame: metres, x forward, y to port. Decks are her game decks
 * (`ICON_DECKS`, 20 to 1). Her upper works' edge, from deck 8 up, is her
 * deck edge plus `ICON_OVERHANG_M` (`icon.ts`).
 */

type XY = readonly [number, number];
type XYZ = readonly [number, number, number];

/** The boat recess (decks 5–6), aft to forward, and how far its wall is set in. */
export const ICON_RECESS: [number, number] = [-140, 108];
export const ICON_RECESS_INSET = 6.6;
/** Her lifeboats: big ones, as the Oasis class's (ours, by eye). */
export const ICON_BOAT = { length: 12, beam: 4.2, depth: 2.3 };
/** Liferaft racks at each end of the boat rows: four canisters from each x. */
export const ICON_LIFERAFT_RACKS = {
  fromX: [100.5, -138.5] as const,
  count: 4,
};

/**
 * The balcony zone (decks 8–15), aft to forward: the open deck 16 over
 * them (the water park's floor and the strips beside the pool deck's
 * house) spans it too.
 */
export const ICON_BALCONY: [number, number] = [-150, 70];
/** The stern's two balcony towers (decks 8–15): their after end, and each one's width in from her side; the canyon between them is open. */
export const ICON_TOWER_AFT_X = -176;
export const ICON_TOWER_WIDTH = 18;
/** The canyon's forward wall (decks 8–15, full width): its after face. */
export const ICON_CANYON_HEAD_X = ICON_BALCONY[0] - 2;
/** Deck 16's side rails start here (just forward of the towers' after end). */
export const ICON_DECK16_RAIL_AFT_X = -175.5;

/**
 * The AquaDome: a wide, low teardrop on the bridge block (deck 13), about
 * 54 m across and 48 m long, its crown about deck 18 (her 50 m wide,
 * `icon.ts` [CH]; lower than her 25 m so it reads as the wide, low
 * teardrop of her photographs), widest 2/5 of the way aft of its nose.
 */
export const ICON_DOME = {
  x: 100,
  fore: 19,
  aft: 29,
  radius: 27,
  drumH: 2,
  domeH: 13,
  rows: 8,
  cols: 28,
};

/** Her two funnels side by side on the pool deck's roof: each one's y off her middle, and its oval foot. */
export const ICON_FUNNEL_TWIN = { twinY: 11, semiA: 7.5, semiB: 6.5 };

/** The radar mast on the pool deck's roof (deck 18). */
export const ICON_MAST_X = 70;
/** White radar balls on the roof (deck 18), aft of the dome: middle's height over it, radius. */
export const ICON_RADOMES: readonly {
  x: number;
  y: number;
  dz: number;
  r: number;
}[] = [
  { x: 64, y: 14, dz: 2.4, r: 2.2 },
  { x: 64, y: -14, dz: 2.4, r: 2.2 },
  { x: 52, y: 7, dz: 2.4, r: 1.8 },
  { x: 52, y: -7, dz: 2.4, r: 1.8 },
];

/** A flat thing on a deck in plan: its middle and size. */
export interface IconPad {
  c: XY;
  size: XY;
}
/**
 * The pool deck's roof (deck 18): the big pool and the small one, the two
 * hot tubs, the sun loungers beside the big pool.
 */
export const ICON_SUN_DECK: {
  pools: readonly IconPad[];
  hotTubs: readonly IconPad[];
  loungers: readonly IconPad[];
} = {
  pools: [
    { c: [-40, 0], size: [22, 12] },
    { c: [-12, 0], size: [14, 9] },
  ],
  hotTubs: [
    { c: [6, 10], size: [4, 4] },
    { c: [6, -10], size: [4, 4] },
  ],
  loungers: [
    { c: [-40, 10], size: [20, 3] },
    { c: [-40, -10], size: [20, 3] },
  ],
};

/**
 * The crown-and-anchor signs: a white fin on each side of the pool deck's
 * house (from deck 16, standing over its roof), its middle `inset` in from
 * the house's side, `thick` thick.
 */
export const ICON_SIGN = { x: -30, size: 11, inset: 0.35, thick: 0.6 };

/**
 * The water park on deck 16 (Category 6, Thrill Island): six slide towers,
 * each tube coiling down round its tower (the kit's `waterSlide`, 3.4 m
 * out) and turned every which way so they tangle.
 */
export const ICON_SLIDE_TOWERS: readonly { c: XY; turn: number }[] = [
  { c: [-142, 12], turn: 0 },
  { c: [-142, -2], turn: Math.PI * 0.5 },
  { c: [-133, 8], turn: Math.PI },
  { c: [-132, -9], turn: -Math.PI * 0.5 },
  { c: [-121, 12], turn: Math.PI * 0.75 },
  { c: [-143, -14], turn: Math.PI * 0.25 },
];
/** Each slide tower's plan size and height, and the tubes' radius. */
export const ICON_SLIDE_TOWER = { size: 2.2, h: 8.6 };
export const ICON_SLIDE_TUBE_R = 0.8;
/** The water park's floor. */
const PARK_Z = WATER_PARK.baseZ;
/**
 * The two long tubes from Thrill Island's frame, swooping round the park
 * and down to the deck: each a cubic Bézier's four control points.
 */
export const ICON_SWOOPS: readonly (readonly [XYZ, XYZ, XYZ, XYZ])[] = [
  [
    [-116, -8, 66.4],
    [-115, 10, 66],
    [-137, 21, 63],
    [-149, 14, PARK_Z + 0.6],
  ],
  [
    [-122, -20, 66],
    [-134, -22, 65],
    [-149, -12, 62],
    [-146, 4, PARK_Z + 0.6],
  ],
];
/** The water park's splash pool on deck 16. */
export const ICON_PARK_POOL: IconPad = { c: [-112, 16], size: [8, 6] };
/** Thrill Island's open frame: its legs' x and y (a leg at each end and the middle of each side), each leg's size. */
export const ICON_THRILL = {
  fx: [-122, -114] as [number, number],
  fy: [-20, -8] as [number, number],
  leg: 0.5,
};

/**
 * The stern towers' tops (deck 16): the FlowRider to starboard, a pool and
 * sun loungers to port, each across the middle of its tower (`y` at
 * `atX`: her upper works' edge there less half a tower).
 */
export const ICON_TOWER_TOPS = {
  atX: -164,
  flowRider: { x: -164, size: [15, 11] as XY },
  pool: { x: -160, size: [10, 8] as XY },
  loungers: { x: -171, size: [6, 12] as XY },
};
