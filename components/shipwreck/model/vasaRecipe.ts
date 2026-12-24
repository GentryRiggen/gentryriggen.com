import {
  VASA_COLOURS as VC,
  VASA_PORTS_A_SIDE,
  VASA_PORT_M,
  vasaSheerZ,
} from "@/lib/shipwreck/ships/vasa";
import type { PortholeRow, ShipSpec } from "@/lib/shipwreck/ships/types";
import { createHullSurface } from "./hullSurface";
import type {
  Block,
  BoxPart,
  Hatch,
  MastRecipe,
  Panel,
  Placement,
  Prism,
  RigBox,
  RigPart,
  RigSpar,
  Sail,
  ShipLayout,
  ShipPaint,
  ShipRecipe,
  V3,
  Wire,
} from "./titanicRecipe";

/**
 * The Vasa's details (spec R1, R8; README, "The Vasa"): the Swedish
 * warship of 1628, the game's first sailing warship. Her dark oak hull
 * with its heavy wales and strong tumblehome; two gun decks of twelve
 * ports a side, the lids swung up (red inside, a gilded lion's face) and
 * the bronze muzzles showing; the red bulwarks and castles with their
 * gilded carvings; the beakhead with the leaping gilded lion and the
 * bowsprit (her 69 m sparred length); the high square stern with the
 * quarter galleries, the stern windows and the carved transom (the royal
 * arms between two lions, the Vasa sheaf, figures) up to the taffrail and
 * its lanterns. Three masts and the bowsprit with tops, topmasts and
 * yards; the four sails set that day (the foresail, the fore and main
 * topsails and the lateen mizzen), full to leeward (the wind on her
 * starboard side), the other six furled; standing rigging with ratlines;
 * Swedish flags.
 *
 * Sources: the Vasa Museum's 1:10 model and its painted stern (the
 * colours), photographs of her in the museum (the shape and the
 * carvings), Wikipedia [WP] (her size, ten sails, 64 guns); her ship data
 * (`lib/shipwreck/ships/vasa.ts`) for her hull, decks, castles, gunport
 * rows and the 52.5 m from her keel to her main truck. Every spar's height
 * and length is ours, from the model and the photographs, scaled to her.
 *
 * No funnels, no boats, no lit panes. Her sails and flags are canvas: in
 * the wooden tail of her paint list, so a dive whose wood is gone (hers:
 * the canvas rotted away) leaves them out while her rig stands.
 *
 * Ship frame: metres, x forward, y to port, z up from the keel at
 * midships.
 */

const TO_RAD = Math.PI / 180;

/** Her paints (R8), by livery id. */
export type VasaLivery = "colours-1628" | "museum-today";

interface VasaLook {
  /** The hull's oak above her waterline, and under it. */
  oak: number;
  bottom: number;
  /** The wales and the knee of her head: the oak a shade darker. */
  wale: number;
  /** The red: bulwarks, castles, beakhead bulkhead, port lids' insides. */
  trim: number;
  /** Carvings: gilt, and painted red, blue, green and flesh. */
  gold: number;
  red: number;
  blue: number;
  green: number;
  flesh: number;
  /** The stern's and the shield's dark ground behind the carvings. */
  shield: number;
  /** Masts, yards, the tops' rims. */
  mast: number;
  /** Her decks' planks (a tint over the pine; missing: the pine's own). */
  deck?: number;
  /** The guns' bronze and the lanterns' glass. */
  bronze: number;
  glass: number;
}

/** Her colours (sRGB). */
export const VASA_LOOKS: Record<VasaLivery, VasaLook> = {
  // The museum's 1:10 model and the colour research [VM]: oiled oak, red
  // panels, the carvings painted and gilded.
  "colours-1628": {
    oak: VC.oak,
    bottom: 0x4a3624,
    wale: 0x4c3422,
    trim: VC.red,
    gold: VC.gold,
    red: 0xb5382c,
    blue: VC.blue,
    green: 0x3f6a3a,
    flesh: 0xd9a58a,
    shield: VC.blue,
    mast: 0x7a5636,
    bronze: 0x8a6a35,
    glass: 0xf2e2a8,
  },
  // In the museum today: the oak nearly black-brown after 333 years in
  // the Baltic and its conservation, every carving the same dark wood.
  "museum-today": {
    oak: VC.darkOak,
    bottom: VC.darkerOak,
    wale: 0x221911,
    trim: 0x2a1f16,
    gold: 0x33261a,
    red: 0x2e2218,
    blue: 0x2b2117,
    green: 0x2d2218,
    flesh: 0x35281c,
    shield: 0x271d15,
    mast: 0x2a1f16,
    deck: 0x4a3a2c,
    bronze: 0x3a3026,
    glass: 0x4a4034,
  },
};

/** Canvas: her sails, new in 1628 (ours: unbleached linen). */
export const VASA_CANVAS = 0xe8dcc0;
/** A gun deck's dark through an open port. */
const DARK = 0x0d0a08;
/** Iron: the caps on her mastheads, the anchors. */
const IRON = 0x2a2724;
/** The Swedish flag's blue and yellow. */
export const VASA_FLAG = { blue: 0x1f4f9a, yellow: 0xf2c12e } as const;

/**
 * Her masts and spars (ours, from her model; heights over the keel). The
 * main truck at 52.5 m is hers [WP] (her data's, R1).
 */
export const VASA_RIG = {
  fore: { x: 18.5, top: 25.5, cap: 27.0, topHead: 38.5, truck: 46.5 },
  main: { x: -1, top: 28.5, cap: 30.0, topHead: 43.0, truck: 52.5 },
  mizzen: { x: -15.5, top: 24.0, cap: 25.2, truck: 35.0 },
  /** The bowsprit's heel on her forecastle, its steeve and length. */
  bowsprit: { heelX: 22.5, heelZ: 13.0, steeveDeg: 30, length: 25 },
  /** The tops' radii (round platforms). */
  topR: { fore: 1.9, main: 2.2, mizzen: 1.5 },
  /** Every square yard braced round to the wind on her starboard beam. */
  braceDeg: 22,
} as const;

/**
 * Her yards (ours): height over the keel and length; `set` for the four
 * sails set on 10 August 1628 [VM-ACC], the rest furled.
 */
export const VASA_YARDS = {
  foreCourse: { mast: "fore", z: 23.5, length: 18.5, set: true },
  foreTopsail: { mast: "fore", z: 36.0, length: 12.5, set: true },
  foreTopgallant: { mast: "fore", z: 44.0, length: 7.0, set: false },
  mainCourse: { mast: "main", z: 26.8, length: 22.5, set: false },
  mainTopsail: { mast: "main", z: 40.5, length: 15.0, set: true },
  mainTopgallant: { mast: "main", z: 49.5, length: 8.5, set: false },
  mizzenTopsail: { mast: "mizzen", z: 31.5, length: 8.0, set: false },
} as const;

/** The lateen mizzen's yard (ours): its fore end low, its after end high. */
export const VASA_LATEEN = {
  fore: [-8.0, 0, 15.5] as V3,
  aft: [-27.5, 0, 30.5] as V3,
  /** The sail's clew, sheeted aft over her stern. */
  clew: [-24.0, 0, 21.0] as V3,
};

/** Her ten sails by name; the four set that day [VM-ACC]. */
export const VASA_SAILS_SET = [
  "foresail",
  "fore-topsail",
  "main-topsail",
  "mizzen",
] as const;
export const VASA_SAILS_FURLED = [
  "fore-topgallant",
  "main-course",
  "main-topgallant",
  "mizzen-topsail",
  "spritsail",
  "sprit-topsail",
] as const;

/**
 * Her gunports on one row of her data (`spec.portholes`), as the model
 * draws them: `VASA_PORTS_A_SIDE` evenly along the row's run, each at the
 * row's height following her sheer (the sim's rule). Returns each port's
 * middle (x, z).
 */
export function vasaGunports(
  row: PortholeRow,
  sheerZ: (x: number) => number = vasaSheerZ
): { x: number; z: number }[] {
  const n = VASA_PORTS_A_SIDE;
  const step = (row.toX - row.fromX) / n;
  const mid = (row.fromX + row.toX) / 2;
  return Array.from({ length: n }, (_, i) => {
    const x = row.fromX + step * (i + 0.5);
    const z = row.followsSheer ? row.z + sheerZ(x) - sheerZ(mid) : row.z;
    return { x, z };
  });
}

/** A leaping lion's outline, facing +a (ours), about 4.2 × 2.8. */
const LION: [number, number][] = [
  [0.0, 0.0],
  [0.45, -0.05],
  [0.55, 0.25],
  [0.95, 0.7],
  [1.6, 0.85],
  [2.25, 1.0],
  [2.75, 1.05],
  [3.4, 1.2],
  [3.75, 1.3],
  [3.85, 1.5],
  [3.55, 1.55],
  [2.95, 1.5],
  [2.95, 1.62],
  [3.3, 1.78],
  [3.05, 1.92],
  [3.35, 2.05],
  [3.25, 2.25],
  [2.95, 2.4],
  [2.75, 2.6],
  [2.55, 2.5],
  [2.35, 2.75],
  [2.1, 2.55],
  [1.85, 2.7],
  [1.65, 2.35],
  [1.4, 2.15],
  [1.0, 1.8],
  [0.4, 1.55],
  [0.05, 1.45],
  [-0.35, 1.8],
  [-0.55, 2.2],
  [-0.75, 2.05],
  [-0.5, 1.7],
  [-0.2, 1.25],
  [-0.15, 0.6],
  [-0.05, 0.2],
];
/** A lion rampant's outline (standing, forepaws raised), facing +a. */
const LION_RAMPANT: [number, number][] = [
  [0.0, 0.0],
  [0.45, 0.0],
  [0.35, 0.25],
  [0.55, 0.65],
  [0.5, 0.95],
  [0.65, 1.3],
  [0.95, 1.35],
  [1.1, 1.55],
  [1.0, 1.65],
  [0.75, 1.55],
  [0.8, 1.7],
  [1.05, 1.9],
  [0.95, 2.0],
  [0.7, 1.85],
  [0.7, 2.0],
  [0.9, 2.1],
  [0.75, 2.2],
  [0.8, 2.3],
  [0.55, 2.45],
  [0.35, 2.4],
  [0.4, 2.25],
  [0.15, 2.15],
  [0.25, 1.95],
  [0.0, 1.8],
  [0.05, 1.5],
  [-0.1, 1.0],
  [-0.35, 0.8],
  [-0.6, 1.1],
  [-0.55, 1.5],
  [-0.75, 1.65],
  [-0.85, 1.4],
  [-0.7, 1.05],
  [-0.45, 0.65],
  [-0.2, 0.45],
  [-0.1, 0.15],
];
/** The lion's mane and body, thicker than its outline (its volume). */
const LION_MANE: [number, number][] = [
  [1.5, 1.6],
  [2.0, 1.35],
  [2.7, 1.5],
  [2.95, 1.95],
  [2.85, 2.4],
  [2.4, 2.65],
  [1.8, 2.55],
  [1.45, 2.2],
];
const LION_BODY: [number, number][] = [
  [0.15, 0.45],
  [1.2, 0.85],
  [2.4, 1.05],
  [2.5, 1.7],
  [1.0, 1.75],
  [0.05, 1.4],
];
/** A carved figure standing, 1 tall (scaled), its feet at (0, 0): a
 *  robed figure with one arm raised. */
const FIGURE: [number, number][] = [
  [-0.15, 0],
  [0.15, 0],
  [0.11, 0.4],
  [0.17, 0.47],
  [0.21, 0.63],
  [0.16, 0.67],
  [0.12, 0.56],
  [0.12, 0.74],
  [0.05, 0.78],
  [0.06, 0.84],
  [0.06, 0.92],
  [0, 0.97],
  [-0.06, 0.92],
  [-0.06, 0.84],
  [-0.05, 0.78],
  [-0.12, 0.74],
  [-0.12, 0.55],
  [-0.16, 0.47],
  [-0.11, 0.4],
];
/** A heater shield, 1.4 wide, its middle at (0, 0). */
const SHIELD: [number, number][] = [
  [-0.7, 0.6],
  [-0.7, -0.3],
  [-0.4, -0.75],
  [0, -0.95],
  [0.4, -0.75],
  [0.7, -0.3],
  [0.7, 0.6],
];
/** An open crown, its band's foot at (0, 0). */
const CROWN: [number, number][] = [
  [-0.55, 0],
  [0.55, 0],
  [0.62, 0.45],
  [0.32, 0.25],
  [0.18, 0.55],
  [0, 0.3],
  [-0.18, 0.55],
  [-0.32, 0.25],
  [-0.62, 0.45],
];
/** The Vasa sheaf (the house of Vasa's emblem), its foot at (0, 0). */
const SHEAF: [number, number][] = [
  [-0.25, 0],
  [0.25, 0],
  [0.12, 0.45],
  [0.13, 0.55],
  [0.4, 1.0],
  [0.25, 1.15],
  [0, 1.05],
  [-0.25, 1.15],
  [-0.4, 1.0],
  [-0.13, 0.55],
  [-0.12, 0.45],
];

const scaled = (pts: [number, number][], k: number): [number, number][] =>
  pts.map(([a, b]) => [a * k, b * k]);
const mirrored = (pts: [number, number][]): [number, number][] =>
  pts.map(([a, b]): [number, number] => [-a, b]).reverse();
const octagon = (r: number): [number, number][] =>
  Array.from({ length: 8 }, (_, i) => {
    const t = ((i + 0.5) / 8) * Math.PI * 2;
    return [r * Math.cos(t), r * Math.sin(t)];
  });

export function vasaRecipe(
  spec: ShipSpec,
  livery: string = "colours-1628"
): ShipRecipe {
  const look = VASA_LOOKS[livery as VasaLivery] ?? VASA_LOOKS["colours-1628"];
  // Her square stern above the tuck, and her bluff bow under the
  // beakhead: drawn over her data's finer ends above the water (the sim
  // keeps its offsets; README, "The Vasa").
  const hull = createHullSurface(
    spec,
    { fromX: -12, halfBreadth: 3.9, exponent: 8, zFrom: 5.0, zTo: 6.5 },
    { fromX: 14, exponent: 2.2, zFrom: 7.5, zTo: 10.0, tip: 1.5 }
  );
  const deckByName = new Map(spec.decks.map((d, i) => [d.name, i]));
  const deckIndex = (name: string): number => {
    const i = deckByName.get(name);
    if (i === undefined) throw new Error(`no deck ${name}`);
    return i;
  };
  const deckZ = (name: string, x: number): number =>
    spec.decks[deckIndex(name)].z + (spec.sheerZ(x) - spec.depth);
  const Sh = (x: number) => deckZ("Upper", x);
  const edge = (x: number) => hull.topHalfBreadth(x);
  const hb = (x: number, z: number) => hull.halfBreadth(x, z);
  const stern = hull.xMin;
  const stem = hull.xMax;
  const sides = [1, -1] as const;

  const paint: ShipPaint = {
    // Her "funnel" is her red trim: a fun paint's funnel colour repaints
    // it (`trimFollowsFunnel`).
    funnel: look.trim,
    funnelTop: look.gold,
    sheerLine: null,
    name: "VASA",
    mast: look.mast,
    port: "",
    hull: {
      topsides: look.oak,
      bottom: look.bottom,
      relief: 0.3,
      strakes: 0.42,
    },
  };

  const layout: ShipLayout = {
    sternX: stern,
    stemX: stem,
    forecastleFrom: stem,
    poopTo: stern,
    bridgeDeckFrom: 0,
    bridgeDeckTo: 0,
    boatDeckFrom: 0,
    boatDeckTo: 0,
    promenadeEnclosedFrom: stem,
    aHouseInset: 0,
    // Her bottom's darker (tarred) oak to her waterline, no boot-top.
    loadWaterline: spec.draught,
    bootTop: 0,
  };

  const boxes: BoxPart[] = [];
  const prisms: Prism[] = [];
  const panels: Panel[] = [];
  const slides: NonNullable<ShipRecipe["slides"]> = [];
  const sails: Sail[] = [];
  const staffs: NonNullable<ShipRecipe["staffs"]> = [];
  /** Turned and domed carvings (cones): drawn as a fixed rig part. */
  const cones: RigSpar[] = [];
  const pick = (k: number) =>
    [look.gold, look.red, look.gold, look.blue, look.gold, look.green][
      ((k % 6) + 6) % 6
    ];

  /** A carved figure facing `n` (horizontal), feet at `o`, `h` tall. */
  function figure(
    o: V3,
    n: V3,
    h: number,
    color: number,
    lod: 1 | 2 | undefined = 2
  ): void {
    const u: V3 = [-n[1], n[0], 0];
    const depth = Math.max(0.1, h * 0.13);
    prisms.push({
      o,
      u,
      v: [0, 0, 1],
      pts: scaled(FIGURE, h),
      depth,
      color,
      ...(lod ? { lod } : {}),
    });
    // Its face painted (the 1628 carvings' flesh; dark in the museum).
    if (color !== look.gold)
      prisms.push({
        o: [o[0] + n[0] * 0.02, o[1] + n[1] * 0.02, o[2] + h * 0.89],
        u,
        v: [0, 0, 1],
        pts: octagon(h * 0.065),
        depth: depth + 0.02,
        color: look.flesh,
        lod: 2,
      });
  }
  /** A run along her side (port when `s` is 1) `out` m off her surface. */
  const alongSide = (
    x0: number,
    x1: number,
    zAt: (x: number) => number,
    s: 1 | -1,
    out: number,
    breadth: (x: number, z: number) => number = hb,
    step = 1.0
  ): V3[] => {
    const n = Math.max(2, Math.ceil((x1 - x0) / step));
    return Array.from({ length: n + 1 }, (_, i) => {
      const x = x0 + ((x1 - x0) * i) / n;
      const z = zAt(x);
      return [x, s * (breadth(x, z) + out), z];
    });
  };

  // -------------------------------------------------------------------------
  // Her decks and castles (her data's boxes, R1): the upper deck planked,
  // the waist's red bulwark with its gilded rail, the forecastle, and aft
  // the quarterdeck, the poop over it and the top of her carved stern.
  const [, qdBox, poopBox, sternBox] = spec.superstructure;
  const QD_TO = qdBox.toX;
  const qdH = qdBox.topZ - Sh((stern + QD_TO) / 2);
  const poopH = poopBox.topZ - (poopBox.baseZ ?? qdBox.topZ);
  const sternH = sternBox.topZ - (sternBox.baseZ ?? poopBox.topZ);
  const POOP_TO = poopBox.toX;
  const STERN_TO = sternBox.toX;
  const POOP_HW = poopBox.halfBreadthM ?? 3.9;
  const STERN_HW = sternBox.halfBreadthM ?? 3.2;
  // The forecastle from her data's box to the beakhead bulkhead (ours: a
  // flat front where her bow's top is still 5 m across).
  const FC_FROM = spec.superstructure[0].fromX;
  const FC_TO = 24.5;
  const fcH = spec.superstructure[0].topZ - Sh((FC_FROM + FC_TO) / 2);
  const WAIST_H = 1.25;
  const qdTop = (x: number) => Sh(x) + qdH;
  const poopTop = (x: number) => qdTop(x) + poopH;
  const sternTop = (x: number) => poopTop(x) + sternH;
  const fcTop = (x: number) => Sh(x) + fcH;

  const deckTint = look.deck === undefined ? {} : { roofColor: look.deck };
  const blocks: Block[] = [
    {
      id: "upper-deck",
      x0: stern,
      x1: stem - 0.02,
      deck: "Upper",
      h: 0.02,
      wall: "white",
      wallColor: look.oak,
      roof: "pine",
      ...deckTint,
      ends: false,
    },
    {
      id: "waist",
      x0: QD_TO,
      x1: FC_FROM,
      deck: "Upper",
      h: WAIST_H,
      strip: 0.18,
      wall: "white",
      wallColor: look.trim,
      roof: "paint",
      roofColor: look.gold,
      ends: false,
    },
    {
      id: "forecastle",
      x0: FC_FROM,
      x1: FC_TO,
      deck: "Upper",
      h: fcH,
      wall: "white",
      wallColor: look.trim,
      roof: "pine",
      ...deckTint,
    },
    {
      id: "quarterdeck",
      x0: stern,
      x1: QD_TO,
      deck: "Upper",
      h: qdH,
      wall: "white",
      wallColor: look.trim,
      roof: "pine",
      ...deckTint,
    },
    {
      id: "poop",
      x0: stern,
      x1: POOP_TO,
      deck: "Upper",
      dz: qdH,
      h: poopH,
      halfWidth: POOP_HW,
      wall: "white",
      wallColor: look.trim,
      roof: "pine",
      ...deckTint,
    },
    {
      id: "stern-top",
      x0: stern,
      x1: STERN_TO,
      deck: "Upper",
      dz: qdH + poopH,
      h: sternH,
      halfWidth: STERN_HW,
      wall: "white",
      wallColor: look.trim,
      roof: "pine",
      ...deckTint,
    },
  ];

  // Gilded mouldings along the castles' and the waist's edges, and the
  // balustrades on the castles' tops (high).
  for (const s of sides) {
    const qdEdge = (x: number) => edge(x) + 0.03;
    slides.push(
      {
        points: alongSide(
          stern + 0.3,
          QD_TO,
          (x) => qdTop(x) - 0.08,
          s,
          0.05,
          (x) => edge(x)
        ),
        r: 0.09,
        color: look.gold,
      },
      {
        points: alongSide(
          stern + 0.3,
          QD_TO,
          (x) => Sh(x) + 0.12,
          s,
          0.05,
          (x) => edge(x)
        ),
        r: 0.08,
        color: look.gold,
        lod: 1,
      },
      {
        points: alongSide(
          FC_FROM,
          FC_TO,
          (x) => fcTop(x) - 0.08,
          s,
          0.05,
          (x) => edge(x)
        ),
        r: 0.09,
        color: look.gold,
      },
      {
        points: alongSide(
          FC_FROM,
          FC_TO,
          (x) => Sh(x) + 0.12,
          s,
          0.05,
          (x) => edge(x)
        ),
        r: 0.08,
        color: look.gold,
        lod: 1,
      }
    );
    // Balustrades: a gilded rail on posts round the castles' tops.
    const rail = (
      x0: number,
      x1: number,
      top: (x: number) => number,
      half: (x: number) => number
    ) => {
      slides.push({
        points: alongSide(
          x0,
          x1,
          (x) => top(x) + 0.9,
          s,
          -0.1,
          (x) => half(x)
        ),
        r: 0.06,
        color: look.gold,
        lod: 1,
      });
      for (let x = x0 + 0.3; x < x1 - 0.2; x += 0.7)
        boxes.push({
          c: [x, s * (half(x) - 0.1), top(x) + 0.45],
          size: [0.09, 0.09, 0.9],
          color: look.gold,
          lod: 2,
        });
    };
    rail(stern + 0.4, POOP_TO, qdTop, () => qdEdge(POOP_TO + 1) - 0.1);
    rail(POOP_TO, QD_TO, qdTop, qdEdge);
    rail(stern + 0.4, STERN_TO, poopTop, () => POOP_HW);
    rail(STERN_TO, POOP_TO, poopTop, () => POOP_HW);
    rail(FC_FROM + 0.3, FC_TO - 0.3, fcTop, (x) => edge(x));
    // Gilded brackets on the waist's red bulwark (high).
    for (let x = QD_TO + 1.2; x < FC_FROM - 0.6; x += 1.6)
      boxes.push({
        c: [x, s * (edge(x) + 0.05), Sh(x) + WAIST_H * 0.5],
        size: [0.22, 0.08, WAIST_H * 0.8],
        color: look.gold,
        lod: 2,
      });
    // Figures along the castles' red sides, between their ports (high).
    let k = 0;
    for (let x = stern + 4.6; x < QD_TO - 0.8; x += 1.9) {
      figure(
        [x, s * (edge(x) + 0.06), Sh(x) + 0.3],
        [0, s, 0],
        qdH - 0.6,
        pick(k++)
      );
    }
    for (let x = stern + 1.2; x < POOP_TO - 0.5; x += 1.6) {
      figure(
        [x, s * (POOP_HW + 0.06), qdTop(x) + 0.2],
        [0, s, 0],
        poopH - 0.4,
        pick(k++)
      );
    }
    // The castles' small ports (light guns) and windows: dark.
    for (const x of [-21.5, -18.5, -15.5]) {
      const z = Sh(x) + qdH * 0.45;
      const y = s * (edge(x) + 0.04);
      panels.push({
        pts: [
          [x - 0.3, y, z - 0.3],
          [x + 0.3, y, z - 0.3],
          [x + 0.3, y, z + 0.3],
          [x - 0.3, y, z + 0.3],
        ],
        n: [0, s, 0],
        color: DARK,
        lod: 1,
      });
    }
  }

  // -------------------------------------------------------------------------
  // Her wales: the heavy strakes along her side (ours, from her model):
  // under the lower gun deck's ports, between the two rows and under her
  // upper deck, following her sheer.
  const sheerRise = (x: number) => spec.sheerZ(x) - spec.sheerZ(0);
  const WALES = [
    { z: 5.75, r: 0.16 },
    { z: 5.25, r: 0.13 },
    { z: 7.6, r: 0.15 },
    { z: 9.62, r: 0.13 },
  ];
  WALES.forEach((w, i) => {
    for (const s of sides) {
      const zAt = (x: number) => w.z + sheerRise(x);
      // From where her side is broad enough at its height, aft and forward.
      let x0 = stern + 0.2;
      while (hb(x0, zAt(x0)) < 1.0 && x0 < 0) x0 += 0.25;
      let x1 = stem - 0.2;
      while (hb(x1, zAt(x1)) < 0.6 && x1 > 0) x1 -= 0.25;
      slides.push({
        points: alongSide(x0, x1, zAt, s, w.r * 0.4),
        r: w.r,
        color: look.wale,
        ...(i === 1 ? { lod: 1 as const } : {}),
      });
    }
  });

  // -------------------------------------------------------------------------
  // Her gunports (her data's rows, R4): the dark opening, the lid swung up
  // and out (oak outside, red inside with a gilded lion's face) and the
  // bronze muzzle in the port.
  const LID_UP = 72 * TO_RAD;
  const LID = 0.72;
  const LID_T = 0.1;
  const half = VASA_PORT_M / 2;
  function gunport(x: number, z: number, s: 1 | -1): void {
    const at = (dx: number, dz: number, out: number): V3 => [
      x + dx,
      s * (hb(x + dx, z + dz) + out),
      z + dz,
    ];
    panels.push({
      pts: [
        at(-half, -half, 0.02),
        at(half, -half, 0.02),
        at(half, half, 0.02),
        at(-half, half, 0.02),
      ],
      n: [0, s, 0],
      color: DARK,
    });
    const hinge = at(0, half + 0.02, 0.04);
    const out: V3 = [0, s * Math.cos(LID_UP), Math.sin(LID_UP)];
    const inner: V3 = [0, s * Math.sin(LID_UP), -Math.cos(LID_UP)];
    const c: V3 = [
      hinge[0] + (out[0] * LID) / 2,
      hinge[1] + (out[1] * LID) / 2,
      hinge[2] + (out[2] * LID) / 2,
    ];
    const yaw = (s * Math.PI) / 2;
    boxes.push({
      c,
      size: [LID, LID, LID_T],
      color: look.oak,
      yaw,
      pitch: LID_UP,
    });
    const face = (k: number): V3 => [
      c[0] + inner[0] * k,
      c[1] + inner[1] * k,
      c[2] + inner[2] * k,
    ];
    boxes.push({
      c: face(LID_T / 2 + 0.012),
      size: [LID - 0.06, LID - 0.06, 0.024],
      color: look.trim,
      yaw,
      pitch: LID_UP,
      lod: 1,
    });
    prisms.push({
      o: face(LID_T / 2 + 0.05),
      u: [1, 0, 0],
      v: out,
      pts: octagon(0.17),
      depth: 0.05,
      color: look.gold,
      lod: 2,
    });
    slides.push({
      points: [at(0, 0, -0.5), at(0, 0, 0.42)],
      r: 0.15,
      color: look.bronze,
      lod: 1,
    });
    slides.push({
      points: [at(0, 0, 0.3), at(0, 0, 0.42)],
      r: 0.19,
      color: look.bronze,
      lod: 2,
    });
  }
  for (const row of spec.portholes ?? [])
    for (const p of vasaGunports(row))
      gunport(p.x, p.z, row.side === "port" ? 1 : -1);

  // -------------------------------------------------------------------------
  // Her stern (ours, from her painted model's stern and the museum): the
  // counter's oak with her stern chase ports and the rudder head; over it
  // a red transom board from her upper deck to the arched crest over her
  // taffrail, its bands gilded; the lower gallery with her windows and the
  // Vasa sheaf; the royal arms (the shield with its gold cross under the
  // crown, two lions rampant holding it); figures; the three lanterns; a
  // quarter gallery at each corner.
  const SX = stern - 0.06;
  const aft: V3 = [-1, 0, 0];
  const across: V3 = [0, -1, 0];
  const up: V3 = [0, 0, 1];
  const zDeck = Sh(stern);
  const zQd = qdTop(stern);
  const zPoop = poopTop(stern);
  const zTop = sternTop(stern);
  const qdHalf = edge(stern + 0.6);
  const board: [number, number][] = [
    [-qdHalf, zDeck - 0.6],
    [qdHalf, zDeck - 0.6],
    [qdHalf + 0.05, zQd],
    [POOP_HW + 0.05, zQd],
    [POOP_HW + 0.05, zPoop],
    [STERN_HW + 0.05, zPoop],
    [STERN_HW + 0.05, zTop],
    [STERN_HW * 0.75, zTop + 0.7],
    [STERN_HW * 0.4, zTop + 1.15],
    [0, zTop + 1.3],
    [-STERN_HW * 0.4, zTop + 1.15],
    [-STERN_HW * 0.75, zTop + 0.7],
    [-STERN_HW - 0.05, zTop],
    [-STERN_HW - 0.05, zPoop],
    [-POOP_HW - 0.05, zPoop],
    [-POOP_HW - 0.05, zQd],
    [-qdHalf - 0.05, zQd],
  ];
  const sternPrism = (
    pts: [number, number][],
    color: number,
    dx: number,
    depth = 0.12,
    lod?: 1 | 2
  ) =>
    prisms.push({
      o: [SX - dx, 0, 0],
      u: across,
      v: up,
      pts,
      depth,
      color,
      ...(lod ? { lod } : {}),
    });
  sternPrism(board, look.trim, 0, 0.16);
  // The gilded bands across her stern.
  for (const [z, w] of [
    [zDeck - 0.6, qdHalf],
    [zDeck + 1.0, qdHalf],
    [zQd, POOP_HW + 0.05],
    [zPoop, STERN_HW + 0.05],
    [zTop, STERN_HW + 0.05],
  ] as const)
    boxes.push({
      c: [SX - 0.12, 0, z],
      size: [0.12, 2 * w + 0.1, 0.2],
      color: look.gold,
    });
  // The counter's wing transom band, and its stern chase ports.
  boxes.push({
    c: [counterAt(7.4) - 0.1, 0, 7.4],
    size: [0.14, 2 * hb(stern + 0.8, 7.4) + 0.1, 0.22],
    color: look.gold,
  });
  for (const z of [6.3, 8.5])
    for (const y of [-1.6, 1.6]) {
      const x = counterAt(z) - 0.04;
      panels.push({
        pts: [
          [x, y - half, z - half],
          [x, y + half, z - half],
          [x, y + half, z + half],
          [x, y - half, z + half],
        ],
        n: aft,
        color: DARK,
      });
    }
  /** Her counter's surface x at height z (on the centre line, a little out). */
  function counterAt(z: number): number {
    let x = stern;
    while (hb(x, z) < 1.7 && x < stern + 6) x += 0.05;
    return x;
  }
  // The lower gallery: windows either side of the Vasa sheaf.
  const zGal = zDeck + 1.2;
  for (const y of [-2.9, -1.7, 1.7, 2.9])
    panels.push({
      pts: [
        [SX - 0.1, y - 0.42, zGal],
        [SX - 0.1, y + 0.42, zGal],
        [SX - 0.1, y + 0.42, zGal + 1.25],
        [SX - 0.1, y - 0.42, zGal + 1.25],
      ],
      n: aft,
      color: DARK,
    });
  sternPrism(
    scaled(SHEAF, 1.45).map(([a, b]) => [a, b + zGal - 0.05]),
    look.gold,
    0.12,
    0.14
  );
  // Figures between the windows, and the tall corner figures.
  [-3.55, -2.3, 2.3, 3.55].forEach((y, i) =>
    figure([SX - 0.12, y, zGal - 0.1], aft, 1.55, pick(i + 1), 1)
  );
  // The royal arms on the poop's stern: the blue shield with its gold
  // cross, the crown over it, two gilded lions rampant either side.
  const zArms = (zQd + zPoop) / 2 - 0.05;
  sternPrism(
    scaled(SHIELD, 1.2).map(([a, b]) => [a, b + zArms]),
    look.shield,
    0.12,
    0.16
  );
  sternPrism(
    [
      [-0.11, zArms - 1.05],
      [0.11, zArms - 1.05],
      [0.11, zArms + 0.7],
      [-0.11, zArms + 0.7],
    ],
    look.gold,
    0.22,
    0.05,
    1
  );
  sternPrism(
    [
      [-0.82, zArms + 0.05],
      [0.82, zArms + 0.05],
      [0.82, zArms + 0.27],
      [-0.82, zArms + 0.27],
    ],
    look.gold,
    0.22,
    0.05,
    1
  );
  sternPrism(
    scaled(CROWN, 1.2).map(([a, b]) => [a, b + zArms + 0.8]),
    look.gold,
    0.14,
    0.16
  );
  // The lions rampant either side of the shield, facing it.
  for (const s of sides) {
    const pts = scaled(LION_RAMPANT, 0.95);
    // Seen from astern the left one (on her port side) as drawn, the
    // right one mirrored.
    const facing = s > 0 ? pts : mirrored(pts);
    const shift = s > 0 ? -1.75 : 1.75;
    sternPrism(
      facing.map(([a, b]): [number, number] => [a + shift, b + zArms - 1.15]),
      look.gold,
      0.14,
      0.18,
      1
    );
  }
  // The stern top's sides, and a frieze of gilded medallions low on her
  // transom (high).
  for (const s of sides)
    [stern + 0.9, stern + 2.1].forEach((x, i) =>
      figure(
        [x, s * (STERN_HW + 0.06), poopTop(x) + 0.2],
        [0, s, 0],
        sternH - 0.5,
        pick(i + 4),
        2
      )
    );
  for (let y = -3; y <= 3.01; y += 1)
    sternPrism(
      octagon(0.22).map(([a, b]) => [a + y, b + zDeck + 0.25]),
      look.gold,
      0.13,
      0.06,
      2
    );
  // Figures either side of the arms and along the crest (high).
  [-3.3, 3.3].forEach((y, i) =>
    figure([SX - 0.12, y, zQd + 0.15], aft, zPoop - zQd - 0.3, pick(i + 3), 1)
  );
  [-2.4, -1.2, 1.2, 2.4].forEach((y, i) =>
    figure([SX - 0.12, y, zPoop + 0.15], aft, 1.9, pick(i), 2)
  );
  // The crest's middle: a gilded cartouche (ours, simplified).
  sternPrism(
    octagon(0.75).map(([a, b]) => [a, b + zTop + 0.45]),
    look.gold,
    0.14,
    0.1,
    1
  );
  // The three lanterns over her taffrail (high).
  for (const [y, z, s] of [
    [0, zTop + 1.3, 1.0],
    [2.5, zTop + 0.85, 0.8],
    [-2.5, zTop + 0.85, 0.8],
  ] as const) {
    const x = stern + 0.35;
    boxes.push({
      c: [x, y, z + 0.15 * s],
      size: [0.5 * s, 0.5 * s, 0.3 * s],
      color: look.gold,
      lod: 2,
    });
    boxes.push({
      c: [x, y, z + 0.75 * s],
      size: [0.6 * s, 0.6 * s, 0.9 * s],
      color: look.glass,
      lod: 2,
    });
    cones.push({
      a: [x, y, z + 1.2 * s],
      b: [x, y, z + 1.85 * s],
      r0: 0.42 * s,
      r1: 0.04,
      paint: look.gold,
      lod: 2,
    });
  }
  // The quarter galleries: a turret at each corner of her stern, red,
  // windows, gilded frames, a domed cap and a pendant under it.
  for (const s of sides) {
    const gx0 = stern + 0.35;
    const gx1 = stern + 3.8;
    const gz0 = zDeck + 0.35;
    const gz1 = zQd + 0.2;
    const wall = edge(stern + 2.0);
    const gy = s * (wall + 0.4);
    boxes.push({
      c: [(gx0 + gx1) / 2, gy, (gz0 + gz1) / 2],
      size: [gx1 - gx0, 0.95, gz1 - gz0],
      color: look.trim,
    });
    for (const z of [gz0, gz1])
      boxes.push({
        c: [(gx0 + gx1) / 2, gy + s * 0.05, z],
        size: [gx1 - gx0 + 0.15, 1.1, 0.18],
        color: look.gold,
      });
    for (const x of [gx0 + 0.95, gx1 - 0.95])
      panels.push({
        pts: [
          [x - 0.4, gy + s * 0.49, gz0 + 0.8],
          [x + 0.4, gy + s * 0.49, gz0 + 0.8],
          [x + 0.4, gy + s * 0.49, gz1 - 0.6],
          [x - 0.4, gy + s * 0.49, gz1 - 0.6],
        ],
        n: [0, s, 0],
        color: DARK,
        lod: 1,
      });
    const gxm = (gx0 + gx1) / 2;
    cones.push(
      {
        a: [gxm, gy, gz1 + 0.05],
        b: [gxm, gy, gz1 + 1.3],
        r0: 1.0,
        r1: 0.35,
        paint: look.trim,
        lod: 1,
      },
      {
        a: [gxm, gy, gz1 + 1.25],
        b: [gxm, gy, gz1 + 2.0],
        r0: 0.38,
        r1: 0.04,
        paint: look.gold,
        lod: 1,
      },
      {
        a: [gxm, gy - s * 0.1, gz0],
        b: [gxm, gy - s * 0.1, gz0 - 1.1],
        r0: 0.5,
        r1: 0.04,
        paint: look.gold,
        lod: 1,
      }
    );
    figure([gx0 - 0.05, gy, gz0 + 0.1], aft, gz1 - gz0 - 0.3, pick(s + 2), 2);
  }
  // Her ensign staff over the stern.
  const ensignFoot: V3 = [STERN_TO - 0.6, 0, zTop];
  const ensignTop: V3 = [STERN_TO - 0.9, 0, zTop + 7.5];
  staffs.push({ foot: ensignFoot, top: ensignTop });

  // -------------------------------------------------------------------------
  // Her bow: the beakhead bulkhead (the forecastle's red front with its
  // figures), the beakhead's platform reaching forward over the knee of
  // her head (her cutwater), the head rails curving down to the gilded
  // lion leaping at its tip, the catheads and anchors.
  const fwd: V3 = [1, 0, 0];
  const fcHalf = edge(FC_TO);
  // Figures across the beakhead bulkhead (high).
  [-1.8, -0.6, 0.6, 1.8].forEach((y, i) =>
    figure([FC_TO + 0.05, y, Sh(FC_TO) + 0.2], fwd, fcH - 0.4, pick(i + 2), 2)
  );
  // The knee of her head (her cutwater), in her side's oak, a gilded
  // moulding along each side of it.
  const KNEE: [number, number][] = [
    [23.7, 4.5],
    [25.5, 5.0],
    [27.3, 5.9],
    [28.9, 7.0],
    [30.4, 8.2],
    [31.6, 9.2],
    [32.4, 9.9],
    [32.0, 10.6],
    [30.6, 10.65],
    [28.5, 10.6],
    [26.8, 10.4],
    [26.2, 8.6],
    [25.4, 7.2],
    [24.2, 5.8],
  ];
  prisms.push({
    o: [0, 0, 0],
    u: [1, 0, 0],
    v: [0, 0, 1],
    pts: KNEE,
    depth: 0.45,
    color: look.oak,
  });
  for (const s of sides)
    slides.push({
      points: KNEE.slice(1, 7).map(([x, z]): V3 => [x, s * 0.24, z + 0.25]),
      r: 0.07,
      color: look.gold,
      lod: 1,
    });
  // The beakhead's platform, rising a little forward.
  const beakZ = 10.75;
  const beakRise = 6 * TO_RAD;
  prisms.push({
    o: [FC_TO - 0.2, 0, beakZ],
    u: [Math.cos(beakRise), 0, Math.sin(beakRise)],
    v: [0, 1, 0],
    pts: [
      [0, -fcHalf + 0.2],
      [3.5, -1.6],
      [7.6, -0.45],
      [7.6, 0.45],
      [3.5, 1.6],
      [0, fcHalf - 0.2],
    ],
    depth: 0.25,
    color: look.oak,
  });
  // The head rails, red, from the bulkhead's sides down to the lion.
  for (const s of sides)
    for (const [dz, lod] of [
      [1.6, undefined],
      [0.7, 1],
    ] as const) {
      const pts: V3[] = [];
      for (let i = 0; i <= 6; i += 1) {
        const t = i / 6;
        pts.push([
          FC_TO + 0.1 + 7.2 * t,
          s * ((fcHalf - 0.3) * (1 - t) ** 1.3 + 0.32),
          beakZ + dz * (1 - t) ** 0.8 + 0.25 + Math.sin(Math.PI * t) * 0.35,
        ]);
      }
      slides.push({
        points: pts,
        r: 0.11,
        color: look.trim,
        ...(lod ? { lod } : {}),
      });
    }
  // Figures on the head rails (the Roman emperors, high).
  for (const s of sides)
    for (const t of [0.3, 0.55])
      figure(
        [
          FC_TO + 7.2 * t,
          s * ((fcHalf - 0.3) * (1 - t) ** 1.3 + 0.32),
          beakZ + 0.2,
        ],
        [0, s, 0],
        1.3,
        pick(Math.round(t * 10)),
        2
      );
  // The lion, leaping forward and up from the knee's tip: its outline,
  // and its mane and body thicker (its volume).
  const lionTilt = 18 * TO_RAD;
  const lionAt = (pts: [number, number][], depth: number): Prism => ({
    o: [30.9, 0, 10.35],
    u: [Math.cos(lionTilt), 0, Math.sin(lionTilt)],
    v: [-Math.sin(lionTilt), 0, Math.cos(lionTilt)],
    pts,
    depth,
    color: look.gold,
  });
  prisms.push(
    lionAt(LION, 0.7),
    lionAt(LION_MANE, 1.2),
    lionAt(LION_BODY, 1.0)
  );
  // The catheads, and an anchor hung at each (medium and high).
  for (const s of sides) {
    const cx = FC_TO - 1.2;
    const cz = fcTop(cx) - 0.4;
    const cy = s * (edge(cx) + 0.6);
    boxes.push({ c: [cx, cy, cz], size: [0.45, 1.6, 0.45], color: look.wale });
    const ax = cx - 0.4;
    const ay = s * (edge(cx) + 0.45);
    boxes.push(
      { c: [ax, ay, cz - 2.0], size: [0.22, 0.22, 3.4], color: IRON, lod: 1 },
      {
        c: [ax, ay, cz - 0.5],
        size: [0.3, 2.4, 0.3],
        color: look.wale,
        lod: 1,
      },
      {
        c: [ax - 0.45, ay, cz - 3.45],
        size: [1.2, 0.2, 0.2],
        color: IRON,
        pitch: -0.6,
        lod: 1,
      },
      {
        c: [ax + 0.45, ay, cz - 3.45],
        size: [1.2, 0.2, 0.2],
        color: IRON,
        pitch: 0.6,
        lod: 1,
      }
    );
  }

  // -------------------------------------------------------------------------
  // Her rig (ours, from her model; R1's 52.5 m main truck): masts with
  // round tops, topmasts and topgallant masts in the doublings, yards
  // braced to the wind on her starboard beam, the bowsprit with its
  // spritsail yard and sprit topmast, the lateen mizzen; the four sails
  // set that day full to port, the others furled; shrouds with ratlines,
  // stays and backstays (high: the rigging is lines).
  const R = VASA_RIG;
  const brace = R.braceDeg * TO_RAD;
  // A yard's unit vector from its starboard arm to its port arm: braced
  // with the port arm aft, the starboard forward (the wind on her
  // starboard beam); the sails' belly: forward and to port.
  const yardDir: V3 = [-Math.sin(brace), Math.cos(brace), 0];
  const leeward: V3 = [Math.cos(brace), Math.sin(brace), 0];
  const spar = (
    a: V3,
    b: V3,
    r0: number,
    r1 = r0,
    p: RigSpar["paint"] = "mast",
    extra: Partial<RigSpar> = {}
  ): RigSpar => ({ a, b, r0, r1, paint: p, ...extra });
  const wire = (a: V3, b: V3): Wire => ({ a, b, kind: "rig" });
  const arm = (x: number, z: number, d: number): V3 => [
    x + yardDir[0] * d,
    yardDir[1] * d,
    z,
  ];
  /** A yard across the mast at (x, z), tapered to its arms; furled canvas
   *  along its top when its sail is not set. */
  function yard(x: number, z: number, length: number, furled: boolean) {
    const h = length / 2;
    const r = Math.max(0.12, length * 0.011);
    const out: RigSpar[] = [
      spar([x, 0, z], arm(x, z, h), r, r * 0.45),
      spar([x, 0, z], arm(x, z, -h), r, r * 0.45),
    ];
    if (furled)
      out.push(
        spar(
          arm(x, z + r * 1.1, h * 0.85),
          arm(x, z + r * 1.1, -h * 0.85),
          r * 1.5,
          r * 1.5,
          VASA_CANVAS
        )
      );
    return out;
  }
  /** A square sail set from a yard (head) down to its clews (foot). */
  function squareSail(
    x: number,
    zHead: number,
    headLen: number,
    xFoot: number,
    zFoot: number,
    footLen: number,
    belly: number
  ): void {
    sails.push({
      head: [arm(x, zHead, -headLen / 2), arm(x, zHead, headLen / 2)],
      foot: [arm(xFoot, zFoot, -footLen / 2), arm(xFoot, zFoot, footLen / 2)],
      belly,
      toward: leeward,
      color: VASA_CANVAS,
    });
  }
  /** Shrouds from the mast at `zTop` down to `feet` on both sides, with
   *  ratlines every 0.45 m across them. */
  function shrouds(
    xTop: number,
    zTop: number,
    feet: (s: 1 | -1) => V3[],
    topHalf = 0.35,
    heavy = false
  ): Wire[] {
    const out: Wire[] = [];
    for (const s of sides) {
      const lines = feet(s).map((f): [V3, V3] => [
        [xTop, s * topHalf, zTop],
        f,
      ]);
      for (const [a, b] of lines)
        if (heavy) rope(a, b);
        else out.push(wire(a, b));
      const zLow = Math.max(...lines.map(([, b]) => b[2])) + 0.6;
      const at = ([a, b]: [V3, V3], z: number): V3 => {
        const t = (z - b[2]) / (a[2] - b[2]);
        return [b[0] + (a[0] - b[0]) * t, b[1] + (a[1] - b[1]) * t, z];
      };
      for (let z = zLow; z < zTop - 0.8; z += 0.45)
        for (let i = 0; i < lines.length - 1; i += 1)
          out.push(wire(at(lines[i], z), at(lines[i + 1], z)));
    }
    return out;
  }
  /**
   * Her lower shrouds and her stays as thin ropes (medium and high), so
   * she is rigged at medium too; the rest of her rigging (ratlines,
   * topmast shrouds, backstays) is lines (high).
   */
  const ropes: RigSpar[] = [];
  const ROPE = 0x3a3128;
  function rope(a: V3, b: V3, r = 0.05): Wire[] {
    ropes.push({ a, b, r0: r, r1: r, paint: ROPE, thin: true, lod: 1 });
    return [];
  }
  /** The channels' chain plates: `n` shroud feet abreast mast `x`. */
  const chains =
    (x: number, n: number, z: (x: number) => number, out = 0.75) =>
    (s: 1 | -1): V3[] =>
      Array.from({ length: n }, (_, i) => {
        const fx = x + 0.8 - i * 0.95;
        return [fx, s * (edge(fx) + out), z(fx)];
      });
  /** A top: a round platform, its rim in her trim, at `z` on mast `x`. */
  const top = (x: number, z: number, r: number): RigSpar[] => [
    spar([x + 0.2, 0, z - 0.12], [x + 0.2, 0, z + 0.12], r, r, "mast"),
    spar([x + 0.2, 0, z + 0.1], [x + 0.2, 0, z + 0.55], r, r, look.trim, {
      lod: 1,
    }),
  ];
  /** The cap over a lower masthead, with the topmast forward of it. */
  const cap = (x: number, z: number): RigBox => ({
    c: [x + 0.35, 0, z],
    size: [1.3, 0.75, 0.35],
    paint: IRON,
  });

  const F = R.fore;
  const M = R.main;
  const Z = R.mizzen;
  const Y = VASA_YARDS;
  const foreDeck = Sh(F.x);
  const mainDeck = Sh(M.x);
  const mizDeck = qdTop(Z.x);
  const foreTopX = F.x + 0.55;
  const mainTopX = M.x + 0.6;
  const mizTopX = Z.x + 0.45;

  // The bowsprit and the sprit topmast at its end.
  const steeve = R.bowsprit.steeveDeg * TO_RAD;
  const bsHeel: V3 = [R.bowsprit.heelX, 0, R.bowsprit.heelZ];
  const along = (len: number): V3 => [
    bsHeel[0] + len * Math.cos(steeve),
    0,
    bsHeel[2] + len * Math.sin(steeve),
  ];
  const bsEnd = along(R.bowsprit.length);
  const spritTopFoot = along(R.bowsprit.length - 2.2);
  const spritTopHead: V3 = [spritTopFoot[0] + 0.3, 0, spritTopFoot[2] + 7];
  const spritYardAt = along(15);
  const spritYard: V3 = [spritYardAt[0], 0, spritYardAt[2] - 1.4];
  const spritTopYard: V3 = [spritTopHead[0], 0, spritTopHead[2] - 1.5];

  const rig: RigPart[] = [
    {
      id: "fore",
      pivot: [F.x, 0, foreDeck],
      fixed: true,
      spars: [
        spar([F.x, 0, foreDeck - 0.3], [F.x, 0, F.cap + 0.2], 0.42, 0.32),
        spar(
          [foreTopX, 0, F.top - 1.5],
          [foreTopX, 0, F.topHead + 0.6],
          0.27,
          0.18
        ),
        spar(
          [foreTopX + 0.25, 0, F.topHead - 1.2],
          [foreTopX + 0.25, 0, F.truck],
          0.15,
          0.08
        ),
        ...top(F.x, F.top, R.topR.fore),
        ...yard(F.x + 0.55, Y.foreCourse.z, Y.foreCourse.length, false),
        ...yard(foreTopX + 0.4, Y.foreTopsail.z, Y.foreTopsail.length, false),
        ...yard(
          foreTopX + 0.5,
          Y.foreTopgallant.z,
          Y.foreTopgallant.length,
          true
        ),
      ],
      boxes: [cap(F.x, F.cap)],
      wires: [
        ...shrouds(
          F.x,
          F.top - 0.4,
          chains(F.x, 5, (x) => fcTop(x) - 0.5),
          0.35,
          true
        ),
        ...shrouds(
          foreTopX,
          F.topHead - 0.3,
          (s) =>
            [-0.9, 0, 0.9].map((dx): V3 => [
              F.x + dx,
              s * (R.topR.fore - 0.2),
              F.top + 0.1,
            ]),
          0.2
        ),
        // The fore stay to the bowsprit, the topmast stay to its end.
        ...rope([F.x + 0.3, 0, F.top - 0.2], along(9.5), 0.08),
        wire(
          [foreTopX + 0.2, 0, F.topHead - 0.3],
          along(R.bowsprit.length - 3)
        ),
        wire([foreTopX + 0.3, 0, F.truck - 1.2], spritTopHead),
        // Topmast backstays.
        ...sides.map((s) =>
          wire(
            [foreTopX, s * 0.2, F.topHead - 0.3],
            [F.x - 4.2, s * (edge(F.x - 4.2) + 0.5), Sh(F.x - 4.2) + 1.0]
          )
        ),
      ],
    },
    {
      id: "main",
      pivot: [M.x, 0, mainDeck],
      fixed: true,
      spars: [
        spar([M.x, 0, mainDeck - 0.3], [M.x, 0, M.cap + 0.2], 0.52, 0.38),
        spar(
          [mainTopX, 0, M.top - 1.6],
          [mainTopX, 0, M.topHead + 0.6],
          0.32,
          0.2
        ),
        spar(
          [mainTopX + 0.3, 0, M.topHead - 1.3],
          [mainTopX + 0.3, 0, M.truck],
          0.17,
          0.09
        ),
        ...top(M.x, M.top, R.topR.main),
        ...yard(M.x + 0.6, Y.mainCourse.z, Y.mainCourse.length, true),
        ...yard(mainTopX + 0.45, Y.mainTopsail.z, Y.mainTopsail.length, false),
        ...yard(
          mainTopX + 0.55,
          Y.mainTopgallant.z,
          Y.mainTopgallant.length,
          true
        ),
      ],
      boxes: [cap(M.x, M.cap)],
      wires: [
        ...shrouds(
          M.x,
          M.top - 0.4,
          chains(M.x, 6, (x) => Sh(x) + WAIST_H - 0.2),
          0.35,
          true
        ),
        ...shrouds(
          mainTopX,
          M.topHead - 0.3,
          (s) =>
            [-1.0, 0, 1.0].map((dx): V3 => [
              M.x + dx,
              s * (R.topR.main - 0.2),
              M.top + 0.1,
            ]),
          0.22
        ),
        // The main stay down to the forecastle, the topmast stays to the
        // fore top and topmast head.
        ...rope(
          [M.x + 0.4, 0, M.top - 0.2],
          [F.x - 0.6, 0, fcTop(F.x - 0.6)],
          0.09
        ),
        ...rope([mainTopX + 0.3, 0, M.topHead - 0.3], [F.x + 0.2, 0, F.top]),
        wire(
          [mainTopX + 0.4, 0, M.truck - 1.3],
          [foreTopX, 0, F.topHead - 0.2]
        ),
        ...sides.map((s) =>
          wire(
            [mainTopX, s * 0.22, M.topHead - 0.3],
            [M.x - 6.5, s * (edge(M.x - 6.5) + 0.5), Sh(M.x - 6.5) + 1.0]
          )
        ),
      ],
    },
    {
      id: "mizzen",
      pivot: [Z.x, 0, mizDeck],
      fixed: true,
      spars: [
        spar([Z.x, 0, mizDeck - 0.3], [Z.x, 0, Z.cap + 0.2], 0.32, 0.24),
        spar([mizTopX, 0, Z.top - 1.2], [mizTopX, 0, Z.truck], 0.18, 0.09),
        ...top(Z.x, Z.top, R.topR.mizzen),
        spar(VASA_LATEEN.fore, VASA_LATEEN.aft, 0.2, 0.11),
        ...yard(
          mizTopX + 0.35,
          Y.mizzenTopsail.z,
          Y.mizzenTopsail.length,
          true
        ),
      ],
      boxes: [cap(Z.x, Z.cap)],
      wires: [
        ...shrouds(
          Z.x,
          Z.top - 0.3,
          chains(Z.x, 4, (x) => qdTop(x) - 0.4, 0.5),
          0.35,
          true
        ),
        ...rope([Z.x + 0.3, 0, Z.top - 0.2], [M.x - 0.5, 0, mainDeck + 7]),
        wire([mizTopX + 0.2, 0, Z.truck - 1.0], [mainTopX, 0, M.top + 0.6]),
        // The lateen's sheet to her stern.
        wire(VASA_LATEEN.clew, [stern + 0.5, 0.6, zTop + 0.6]),
      ],
    },
    {
      id: "bowsprit",
      pivot: bsHeel,
      fixed: true,
      spars: [
        spar(bsHeel, bsEnd, 0.42, 0.2),
        spar(spritTopFoot, spritTopHead, 0.14, 0.07),
        spar(
          [spritTopFoot[0], 0, spritTopFoot[2] + 0.6],
          [spritTopFoot[0], 0, spritTopFoot[2] + 0.9],
          0.8,
          0.8,
          "mast",
          { lod: 1 }
        ),
        ...yard(spritYard[0], spritYard[2], 13.0, true),
        ...yard(spritTopYard[0], spritTopYard[2], 6.5, true),
      ],
      wires: [
        // Gammoning and the bobstay down to her knee.
        wire(along(3.5), [28.8, 0, 8.0]),
        wire(along(1.8), [26.6, 0, 7.0]),
        // The spritsail yard's lifts.
        ...sides.map((s) =>
          wire(arm(spritYard[0], spritYard[2], s * 6.2), along(20))
        ),
      ],
    },
  ];

  rig.push(
    { id: "carvings", pivot: [stern, 0, zDeck], fixed: true, spars: cones },
    { id: "ropes", pivot: [M.x, 0, mainDeck], fixed: true, spars: ropes }
  );

  // The four sails set that day [VM-ACC]: full and bellied to port.
  // The foresail from its yard to its clews over the forecastle.
  squareSail(
    F.x + 0.85,
    Y.foreCourse.z - 0.25,
    Y.foreCourse.length * 0.94,
    F.x + 1.4,
    fcTop(F.x) + 2.2,
    Y.foreCourse.length * 1.0,
    1.5
  );
  // The fore topsail to the fore yard's arms.
  squareSail(
    foreTopX + 0.7,
    Y.foreTopsail.z - 0.2,
    Y.foreTopsail.length * 0.92,
    F.x + 0.85,
    Y.foreCourse.z + 0.35,
    Y.foreCourse.length * 0.93,
    1.6
  );
  // The main topsail to the main yard's arms (its course furled).
  squareSail(
    mainTopX + 0.75,
    Y.mainTopsail.z - 0.2,
    Y.mainTopsail.length * 0.92,
    M.x + 0.9,
    Y.mainCourse.z + 0.6,
    Y.mainCourse.length * 0.9,
    1.8
  );
  // The lateen mizzen under its yard, its clew sheeted aft.
  sails.push({
    head: [
      [VASA_LATEEN.fore[0], 0.35, VASA_LATEEN.fore[2] - 0.25],
      [VASA_LATEEN.aft[0], 0.35, VASA_LATEEN.aft[2] - 0.25],
    ],
    foot: [
      [VASA_LATEEN.fore[0], 0.35, VASA_LATEEN.fore[2] - 0.25],
      [VASA_LATEEN.clew[0], 0.45, VASA_LATEEN.clew[2]],
    ],
    belly: 1.2,
    toward: [0, 1, 0],
    color: VASA_CANVAS,
  });

  // Swedish flags (blue, the yellow cross) at her trucks and on her
  // ensign staff, flying to port (to leeward).
  const flag = (staff: V3, fly: number, hoist: number): void => {
    const [x, y, z] = staff;
    sails.push({
      head: [
        [x, y + 0.12, z],
        [x - fly * 0.15, y + 0.12 + fly, z - fly * 0.1],
      ],
      foot: [
        [x, y + 0.12, z - hoist],
        [x - fly * 0.15, y + 0.12 + fly, z - hoist - fly * 0.1],
      ],
      belly: hoist * 0.12,
      toward: [1, 0, 0],
      color: VASA_FLAG.blue,
      flag: true,
      cross: { color: VASA_FLAG.yellow, u: 0.375, v: 0.5, width: 0.2 },
    });
  };
  flag([foreTopX + 0.25, 0, F.truck - 0.2], 3.2, 2.0);
  flag([mainTopX + 0.3, 0, M.truck - 0.2], 3.8, 2.4);
  flag([mizTopX, 0, Z.truck - 0.2], 2.8, 1.8);
  flag(ensignTop, 5.6, 3.5);

  // Channels (the planks the shrouds' chain plates spread from) and the
  // waist's gratings, the main hatch, the capstan.
  for (const s of sides)
    for (const [x, n, z] of [
      [F.x - 1.2, 5.6, fcTop(F.x) - 0.6],
      [M.x - 1.6, 6.8, Sh(M.x) + WAIST_H - 0.3],
      [Z.x - 1.0, 4.4, qdTop(Z.x) - 0.5],
    ] as const)
      boxes.push({
        c: [x, s * (edge(x) + 0.42), z],
        size: [n, 0.85, 0.18],
        color: look.wale,
      });
  const hatches: Hatch[] = [
    { x0: 4.0, x1: 7.0, hw: 1.3, z: Sh(5.5), h: 0.35, color: 0x2a2018 },
    { x0: -8.0, x1: -5.0, hw: 1.2, z: Sh(-6.5), h: 0.35, color: 0x2a2018 },
    { x0: 10.0, x1: 12.5, hw: 1.1, z: Sh(11.2), h: 0.35, color: 0x2a2018 },
  ];
  const capstans: Placement[] = [
    { p: [-9.6, 0, Sh(-9.6)], yaw: 0, scale: 1.3 },
  ];
  // Her whipstaff's house and the binnacle: none drawn (look only).

  // The masts as her other parts read them (ram mode's stand-in): drawn by
  // the rig parts.
  const mast = (
    id: MastRecipe["id"],
    x: number,
    base: number,
    topZ: number,
    r0: number
  ): MastRecipe => ({
    id,
    x,
    baseZ: base,
    topZ,
    r0,
    r1: r0 * 0.35,
    rake: 0,
    rigged: true,
  });
  const masts: MastRecipe[] = [
    mast("fore", F.x, foreDeck, F.truck, 0.42),
    mast("main", M.x, mainDeck, M.truck, 0.52),
    mast("mizzen", Z.x, mizDeck, Z.truck, 0.32),
  ];

  // Her rudder on the raked sternpost, its head under her counter.
  const rudderTop = 9.0;
  const postX = (z: number) => -spec.lbp / 2 - 0.15 * Math.max(0, z);
  const rudder: ShipRecipe["rudder"] = {
    outline: [
      [postX(0.2) - 0.05, 0.2],
      [postX(0.2) - 1.5, 0.2],
      [postX(rudderTop) - 0.8, rudderTop],
      [postX(rudderTop) - 0.05, rudderTop],
    ],
    thickness: 0.4,
    centre: [postX(4) - 0.6, 0, 4],
    posts: [],
  };

  return {
    spec,
    hull,
    layout,
    deckIndex,
    deckZ,
    ledgeDecks: ["Upper gun", "Lower gun", "Orlop"],
    houses: [],
    domes: [],
    // A sailing ship: no funnels, no smoke.
    funnels: [],
    masts,
    boats: [],
    davits: [],
    lights: [],
    vents: [],
    benches: [],
    bollards: [],
    capstans,
    cranes: [],
    hatches,
    rails: [],
    wires: [],
    funnelGuys: [],
    propellers: [],
    rudder,
    bossings: [],
    anchors: [],
    names: [],
    paint,
    blocks,
    boxes,
    staffs,
    slides,
    rig,
    sails,
    prisms,
    panels,
    planked: true,
    trimFollowsFunnel: true,
  };
}
