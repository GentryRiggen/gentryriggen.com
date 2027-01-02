import type { Glow } from "../craft/sky";
import type { Craft } from "../craft/mesh";
import type { House, RoomId, Spot } from "@/lib/tattletale/types";
import type { Sky } from "../engine/weather";
import { BOAT_DRESS } from "./boat";
import type { Kit, Live } from "./boat/live";
import { buildCover, type Cover } from "./covers";
import {
  buildCurtain,
  buildDoor,
  buildHouse,
  buildLongClock,
  type Built,
  LANTERNS,
  PENDANTS,
  POTS,
} from "./house";
import { buildOutside, GLOWS } from "./outside";

/**
 * How a house looks: everything that is its own. What plays (rooms, stairs,
 * places to hide) is data in lib/tattletale/house; this is the same house as
 * a film set. A new house is a new one of these, and nothing else.
 */
export interface Dress {
  /** Everything that never moves. */
  build(house: House): Built;
  outside(): Craft;
  /** Lamps burning out of doors, and where smoke comes from. */
  glows: readonly Glow[];
  pots: readonly (readonly [number, number, number])[];
  /** The lamp that lights each room, and what colour it throws about. */
  pendants: Readonly<
    Record<RoomId, { x: number; drop: number; color: string }>
  >;
  lanterns: Readonly<
    Record<
      RoomId,
      { x: number; y: number; z: number; color: string; much: number }
    >
  >;
  bounce: Readonly<Record<RoomId, string>>;
  /** A door on that floor, hinged on its left edge along z. */
  door(f: number): Craft;
  /** How far some of them stand open; the others, 0.62. */
  opens: Readonly<Record<string, number>>;
  /** What hangs or stands before a place to hide; null: the set has it. */
  cover(spot: Spot): Cover | null;
  /** Home, in parts that move: two hands and a pendulum, or a bell. */
  home(): readonly HomePart[];
  /** The light round it, from where it stands on its floor. */
  halo: readonly [number, number, number];
  /** Where the kettle stands, x and up from the floor of the galley. */
  kettle: { f: number; x: number; y: number };
  /** What the camera may look at, if that isn't what Gran's house fills. */
  view?: { x0: number; x1: number; y0: number; y1: number };
  /** Where the saw went, as x0, x1, y0, y1: lit as an edge, by the rooms. */
  cut?: readonly [number, number, number, number];
  /** Six lamps out of doors: x, y, z and how bright. */
  pools?: readonly (readonly [number, number, number, number])[];
  /** Six nights of its own. */
  skies?: readonly Sky[];
  /** Papers, floors and pictures of its own, a sheet each. */
  prints?(): HTMLCanvasElement[];
  /** Everything out of doors, and what swings: in place of Gran's sky, snow,
   * smoke and glows. */
  live?(kit: Kit): Live;
}

export interface HomePart {
  craft: Craft;
  /** From where it stands, on its floor. */
  at: readonly [number, number, number];
  as: "body" | "hour" | "minute" | "bob";
}

const GRAN_DRESS: Dress = {
  build: buildHouse,
  outside: buildOutside,
  glows: GLOWS,
  pots: POTS,
  pendants: PENDANTS,
  lanterns: LANTERNS,
  bounce: {
    pantry: "#a89a6c",
    kitchen: "#d0a050",
    hall: "#a04a38",
    living: "#4f7460",
    bathroom: "#a0c4b8",
    landing: "#83647c",
    bedroom: "#c8887a",
    children: "#5876a0",
    attic: "#a87a4c",
  },
  door: buildDoor,
  opens: { "kitchen-hall": Math.PI - 0.72 },
  cover: (spot) => buildCurtain(spot.kind) ?? buildCover(spot.kind),
  home: () => {
    const { body, hour, minute, bob } = buildLongClock();
    return [
      { craft: body, at: [0, 0, -1.28], as: "body" },
      { craft: hour, at: [0, 1.76, -1.08], as: "hour" },
      { craft: minute, at: [0, 1.76, -1.073], as: "minute" },
      { craft: bob, at: [0, 1.42, -1.26], as: "bob" },
    ];
  },
  halo: [0, 1.7, -0.83],
  kettle: { f: 0, x: 6.63, y: 0.965 },
};

const DRESSES: Readonly<Record<House["id"], Dress>> = {
  gran: GRAN_DRESS,
  boat: BOAT_DRESS,
};

export const dressOf = (house: House): Dress => DRESSES[house.id];
