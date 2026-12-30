import type { FunPaint, Livery } from "./types";

/**
 * Paints just for fun (1.7): colours real ships of her kind wore in her
 * day, never hers. The liners' come from the big passenger lines of
 * 1900–1920 (Cunard's red funnels, White Star's buff, Blue Funnel's blue,
 * Union-Castle's lavender hull, Orient's corn hull, a royal yacht's white,
 * wartime grey); the laker's from Great Lakes fleets of the 1950s–70s
 * (black, grey, blue or green hulls; red, silver or orange stacks). Each
 * changes only colours: her hull, her funnels and their tops and bands,
 * her masts and boats (sRGB, plain numbers).
 */
interface FunDef {
  id: string;
  label: string;
  /** The year the look is of (for the save and the words). */
  year: number;
  paint: FunPaint;
  /** What it is like, where a set says more than the shared line. */
  source?: string;
}

const BLACK = 0x121315;
const TOP = 0x141416;
const RED_BOTTOM = 0x6a2419;
const GOLD = 0xc9a03a;
const BUFF = 0xbb7f3a;

/** Liners (the Titanic, Lusitania, Carpathia and Britannic). */
const LINER_FUN: readonly FunDef[] = [
  {
    id: "fun-cunard",
    label: "Cunard red funnels",
    year: 1912,
    paint: {
      topsides: BLACK,
      bottom: RED_BOTTOM,
      sheerLine: null,
      funnel: 0xcc5a28,
      funnelTop: TOP,
    },
  },
  {
    id: "fun-white-star",
    label: "White Star buff funnels",
    year: 1912,
    paint: {
      topsides: BLACK,
      bottom: RED_BOTTOM,
      sheerLine: GOLD,
      funnel: BUFF,
      funnelTop: TOP,
      mast: 0xa9835a,
    },
  },
  {
    id: "fun-blue-funnel",
    label: "Blue Funnel blue funnels",
    year: 1912,
    paint: {
      topsides: BLACK,
      bottom: 0x5a2a22,
      sheerLine: null,
      funnel: 0x4a7fb5,
      funnelTop: TOP,
    },
  },
  {
    id: "fun-lavender",
    label: "Union-Castle lavender hull",
    year: 1912,
    paint: {
      topsides: 0xa198ad,
      bottom: 0x7a2a22,
      boot: 0xe8e4d8,
      sheerLine: null,
      funnel: 0xc8452c,
      funnelTop: TOP,
    },
  },
  {
    id: "fun-orient",
    label: "Orient Line corn-coloured hull",
    year: 1912,
    paint: {
      topsides: 0xc2a46c,
      bottom: 0x6a2419,
      sheerLine: null,
      funnel: BUFF,
      funnelTop: TOP,
    },
  },
  {
    id: "fun-yacht",
    label: "All white, like a royal yacht",
    year: 1912,
    paint: {
      topsides: 0xe3dfd3,
      bottom: 0x2e4d2c,
      sheerLine: GOLD,
      funnel: 0xc9a24a,
      funnelTop: TOP,
      mast: 0xa9835a,
    },
  },
  {
    id: "fun-war-grey",
    label: "Wartime grey",
    year: 1917,
    paint: {
      topsides: 0x737980,
      bottom: 0x4a2a24,
      boot: 0x2c2f33,
      sheerLine: null,
      funnel: 0x7d8289,
      funnelTop: 0x6e737a,
      mast: 0x7d8289,
      boat: { hull: 0x9a9fa5, bottom: 0x7d8289 },
    },
  },
];

const LAKER_BOAT = (bottom: number) => ({ hull: 0xf1efe8, bottom });

/** Lake freighters (the Edmund Fitzgerald). */
const LAKER_FUN: readonly FunDef[] = [
  {
    id: "fun-silver-stack",
    label: "Red hull, silver stack",
    year: 1970,
    paint: {
      topsides: 0x611f1f,
      bottom: 0x4a1818,
      sheerLine: null,
      funnel: 0xb4b8bc,
      funnelTop: 0x161616,
      boat: LAKER_BOAT(0x611f1f),
    },
  },
  {
    id: "fun-black-hull",
    label: "Black hull, red stack",
    year: 1970,
    paint: {
      topsides: 0x1a1b1d,
      bottom: 0x4a1818,
      sheerLine: null,
      funnel: 0xa8261e,
      funnelTop: 0x161616,
      boat: LAKER_BOAT(0x1a1b1d),
    },
  },
  {
    id: "fun-grey-hull",
    label: "Grey hull, black stack",
    year: 1970,
    paint: {
      topsides: 0x686e75,
      bottom: 0x4a1818,
      sheerLine: null,
      funnel: 0x1f2022,
      funnelTop: 0x161616,
      boat: LAKER_BOAT(0x686e75),
    },
  },
  {
    id: "fun-blue-hull",
    label: "Blue hull, buff stack",
    year: 1970,
    paint: {
      topsides: 0x23426a,
      bottom: 0x4a1818,
      sheerLine: null,
      funnel: 0xc9a24a,
      funnelTop: 0x161616,
      boat: LAKER_BOAT(0x23426a),
    },
  },
  {
    id: "fun-green-hull",
    label: "Green hull, green stack",
    year: 1970,
    paint: {
      topsides: 0x2c4a37,
      bottom: 0x4a1818,
      sheerLine: null,
      funnel: 0x2c4a37,
      funnelTop: 0x161616,
      boat: LAKER_BOAT(0x2c4a37),
    },
  },
  {
    id: "fun-orange-stack",
    label: "Black hull, orange stack",
    year: 1970,
    paint: {
      topsides: 0x1a1b1d,
      bottom: 0x4a1818,
      sheerLine: null,
      funnel: 0xcf6a2b,
      funnelTop: 0x161616,
      boat: LAKER_BOAT(0x1a1b1d),
    },
  },
];

/** A cruise ship's lifeboats: orange (SOLAS) over a lower hull. */
const CRUISE_BOAT = (bottom: number) => ({
  hull: 0xe8801f,
  bottom,
  cover: 0xe8801f,
});
const CRUISE_BOTTOM = 0x5e2219;
const CRUISE_WHITE = 0xeeeeea;
const CRUISE_TOP = 0x18191b;

/**
 * Modern cruise ships (the Costa Concordia): hull colours and funnels the
 * big cruise fleets of the 1990s–2010s wore, by look, not by company. The
 * superstructure stays white in every one (only her hull to deck 3, its
 * bottom and boot-top, the funnel and its top, and the boats change).
 */
const CRUISE_FUN: readonly FunDef[] = [
  {
    id: "fun-navy-hull",
    label: "Navy blue hull",
    year: 2010,
    paint: {
      topsides: 0x1d2a47,
      bottom: CRUISE_BOTTOM,
      boot: 0xe8e6df,
      sheerLine: null,
      funnel: 0x1d2a47,
      funnelTop: CRUISE_TOP,
      boat: CRUISE_BOAT(0x1d2a47),
    },
  },
  {
    id: "fun-black-red",
    label: "Black hull, red funnel",
    year: 2010,
    paint: {
      topsides: 0x18191b,
      bottom: CRUISE_BOTTOM,
      boot: 0xd9d6cc,
      sheerLine: null,
      funnel: 0xb3342a,
      funnelTop: CRUISE_TOP,
      boat: CRUISE_BOAT(0x18191b),
    },
  },
  {
    id: "fun-blue-white",
    label: "Dark blue hull, white funnel",
    year: 2010,
    paint: {
      topsides: 0x223a63,
      bottom: CRUISE_BOTTOM,
      boot: 0xe8e6df,
      sheerLine: null,
      funnel: 0xeeede8,
      funnelTop: 0x2a2c30,
      boat: CRUISE_BOAT(0x223a63),
    },
  },
  {
    id: "fun-white-blue",
    label: "White hull, blue funnel",
    year: 2010,
    paint: {
      topsides: CRUISE_WHITE,
      bottom: CRUISE_BOTTOM,
      boot: 0x2f5c9e,
      sheerLine: null,
      funnel: 0x2f5c9e,
      funnelTop: CRUISE_TOP,
      boat: CRUISE_BOAT(0xf1efe8),
    },
  },
  {
    id: "fun-white-red",
    label: "White hull, red funnel",
    year: 2010,
    paint: {
      topsides: CRUISE_WHITE,
      bottom: CRUISE_BOTTOM,
      boot: 0x8e2a22,
      sheerLine: null,
      funnel: 0xb8382c,
      funnelTop: CRUISE_TOP,
      boat: CRUISE_BOAT(0xf1efe8),
    },
  },
  {
    id: "fun-green-hull",
    label: "Green hull",
    year: 2010,
    paint: {
      topsides: 0x2e4f3c,
      bottom: CRUISE_BOTTOM,
      boot: 0xe8e6df,
      sheerLine: null,
      funnel: 0xe9e7df,
      funnelTop: 0x2e4f3c,
      boat: CRUISE_BOAT(0x2e4f3c),
    },
  },
];

/** A riverboat's skiff: white over her hull's colour. */
const RIVER_BOAT = (bottom: number) => ({ hull: 0xf2f0ea, bottom });
const RIVER_BOTTOM = 0x5e2219;
const RIVER_TOP = 0x18191b;

/**
 * Riverboats (the American Heritage): hull and stack colours paddlewheel
 * boats on American rivers have worn, by look, not by company (a
 * steamboat's red hull, an all-white hull, the old packets' green and
 * brown, a navy hull with white stacks). Her white decks, her red wheel
 * and her stripes stay hers.
 */
const RIVER_FUN: readonly FunDef[] = [
  {
    id: "fun-river-red",
    label: "Steamboat red hull",
    year: 1910,
    paint: {
      topsides: 0x7a2621,
      bottom: 0x3a2a26,
      sheerLine: 0xe9e6dc,
      funnel: 0x1c1c1c,
      funnelTop: RIVER_TOP,
      boat: RIVER_BOAT(0x7a2621),
    },
  },
  {
    id: "fun-river-white",
    label: "All white, red stacks",
    year: 1927,
    paint: {
      topsides: 0xe9e6dc,
      bottom: RIVER_BOTTOM,
      sheerLine: 0x9c2b25,
      funnel: 0x9c2b25,
      funnelTop: RIVER_TOP,
      boat: RIVER_BOAT(0x9c2b25),
    },
  },
  {
    id: "fun-river-green",
    label: "Packet-boat green hull",
    year: 1905,
    paint: {
      topsides: 0x2c4a37,
      bottom: RIVER_BOTTOM,
      sheerLine: 0xc9a03a,
      funnel: 0x1c1c1c,
      funnelTop: 0xc9a03a,
      boat: RIVER_BOAT(0x2c4a37),
    },
  },
  {
    id: "fun-river-brown",
    label: "Old wooden brown hull",
    year: 1901,
    paint: {
      topsides: 0x4e3526,
      bottom: 0x2e2420,
      sheerLine: null,
      funnel: 0x2a2a2a,
      funnelTop: 0xb08a3a,
      boat: RIVER_BOAT(0x4e3526),
    },
  },
  {
    id: "fun-river-navy",
    label: "Navy hull, white stacks",
    year: 1990,
    paint: {
      topsides: 0x1d2a47,
      bottom: RIVER_BOTTOM,
      sheerLine: 0xb3342a,
      funnel: 0xeeede8,
      funnelTop: 0x1d2a47,
      boat: RIVER_BOAT(0x1d2a47),
    },
  },
];

/**
 * Tankers (the Atlantic Asphalt): a look product tankers have worn, by
 * look, not by company: a navy hull over red antifouling and a red
 * funnel. Her white house, her funnel's light band and her orange
 * lifeboat stay hers.
 */
const TANKER_FUN: readonly FunDef[] = [
  {
    id: "fun-tanker-navy",
    label: "Navy hull, red funnel",
    year: 2010,
    paint: {
      topsides: 0x1f3350,
      bottom: 0x8a2c24,
      sheerLine: null,
      funnel: 0x9c2b25,
      funnelTop: 0x18191b,
    },
  },
];

/**
 * Car carriers (the Felicity Ace): the sort of plain colours other car
 * carriers wear (by eye, ours), never hers (her ivory box over a blue
 * hull): a deep green box, all white, a navy box with a white top, a grey
 * box over red, and a white box over an orange hull. No company marks.
 */
const CAR_CARRIER_FUN: readonly FunDef[] = [
  {
    id: "fun-cc-green",
    label: "Deep green box",
    year: 2010,
    paint: {
      topsides: 0x1f4a3c,
      bottom: 0x7a2a22,
      boot: 0x18191b,
      sheerLine: null,
      funnel: 0x1f4a3c,
      funnelTop: 0x18191b,
      mast: 0xe6e6e0,
      boat: { hull: 0xe07b2a, bottom: 0xe07b2a, cover: 0xe07b2a },
    },
  },
  {
    id: "fun-cc-white",
    label: "All white",
    year: 2015,
    paint: {
      topsides: 0xf0f0ec,
      bottom: 0x8a2c24,
      boot: 0x18191b,
      sheerLine: null,
      funnel: 0xf0f0ec,
      funnelTop: 0x1d3a6e,
      mast: 0xf0f0ec,
    },
  },
  {
    id: "fun-cc-navy",
    label: "Navy box, white top",
    year: 2012,
    paint: {
      topsides: 0x1d2f52,
      bottom: 0x8a2c24,
      boot: 0x18191b,
      sheerLine: 0xf0f0ec,
      funnel: 0x1d2f52,
      funnelTop: 0xf0f0ec,
      mast: 0xf0f0ec,
    },
  },
  {
    id: "fun-cc-grey-red",
    label: "Grey box over red",
    year: 2008,
    paint: {
      topsides: 0x8d9298,
      bottom: 0xa3322a,
      boot: 0x18191b,
      sheerLine: null,
      funnel: 0xa3322a,
      funnelTop: 0x18191b,
      mast: 0x8d9298,
    },
  },
  {
    id: "fun-cc-orange",
    label: "White box, orange hull",
    year: 2018,
    paint: {
      topsides: 0xeeeeea,
      bottom: 0xcc652e,
      boot: 0x18191b,
      sheerLine: 0xcc652e,
      funnel: 0xcc652e,
      funnelTop: 0x18191b,
      mast: 0xeeeeea,
    },
  },
];

/**
 * Wooden polar ships and sealers (the Endurance): colours wooden ships of
 * her kind and day really wore, never hers (black, or white and gilt as
 * the Polaris): a ship-green hull, the red-brown of Norwegian sealers and
 * working boats, a whaler's grey, varnished wood, and black with a broad
 * white band (painted ports). Muted paint, buff or black funnels.
 */
const POLAR_FUN: readonly FunDef[] = [
  {
    id: "fun-ship-green",
    label: "Ship green hull",
    year: 1908,
    paint: {
      topsides: 0x2f4a3a,
      bottom: 0x5a2a22,
      sheerLine: 0xd8cfb8,
      funnel: 0xbb7f3a,
      funnelTop: TOP,
      mast: 0xa9835a,
    },
  },
  {
    id: "fun-sealer-red",
    label: "Sealer red-brown",
    year: 1910,
    paint: {
      topsides: 0x7a3328,
      bottom: 0x2a2a2a,
      sheerLine: 0xe6dfcc,
      funnel: 0x1c1c1e,
      funnelTop: TOP,
      mast: 0xb58c5a,
    },
  },
  {
    id: "fun-whaler-grey",
    label: "Whaler grey",
    year: 1910,
    paint: {
      topsides: 0x6c7075,
      bottom: 0x3a2a26,
      sheerLine: 0xe0ddd2,
      funnel: 0x8a8d90,
      funnelTop: TOP,
      mast: 0x8a8d90,
    },
  },
  {
    id: "fun-varnished",
    label: "Varnished wood",
    year: 1905,
    paint: {
      topsides: 0x7a5232,
      bottom: 0x3a2a22,
      sheerLine: GOLD,
      funnel: 0xbb7f3a,
      funnelTop: TOP,
      mast: 0xa9835a,
    },
  },
  {
    id: "fun-painted-ports",
    label: "Black with a white band",
    year: 1905,
    paint: {
      topsides: BLACK,
      bottom: RED_BOTTOM,
      sheerLine: 0xe8e4d8,
      funnel: 0x1c1c1e,
      funnelTop: TOP,
      mast: 0xd8cfb8,
    },
  },
];

/**
 * A 17th-century warship's (the Vasa's): colours other navies' great ships
 * of her century wore, never hers. Black, red, green and ochre were the
 * common paints of the 1600s (blue and gold costly, for flagships);
 * England's Sovereign of the Seas (1637) was black and gold, France's
 * flagships of the 1660s blue and gold. Her "funnel" is her red trim (her
 * recipe's `trimFollowsFunnel`: bulwarks, castles, port lids' insides).
 */
const SAIL_FUN: readonly FunDef[] = [
  {
    id: "fun-black-gold",
    label: "Black and gold",
    year: 1637,
    source:
      "Just for fun: black and gold, like England's Sovereign of the Seas (1637)",
    paint: {
      topsides: 0x16171a,
      bottom: 0x3a2a22,
      sheerLine: GOLD,
      funnel: GOLD,
      funnelTop: TOP,
      mast: 0x7a5232,
    },
  },
  {
    id: "fun-ochre-green",
    label: "Ochre and green",
    year: 1660,
    source:
      "Just for fun: ochre and green, common paints on ships of her century (green the Dutch favourite)",
    paint: {
      topsides: 0xb0823a,
      bottom: 0x3a2a22,
      sheerLine: 0x2f5a3a,
      funnel: 0x2f5a3a,
      funnelTop: TOP,
      mast: 0x7a5232,
    },
  },
  {
    id: "fun-royal-blue",
    label: "Royal blue and gold",
    year: 1668,
    source:
      "Just for fun: blue and gold, like France's royal flagships of the 1660s",
    paint: {
      topsides: 0x23396b,
      bottom: 0x3a2a22,
      sheerLine: GOLD,
      funnel: GOLD,
      funnelTop: TOP,
      mast: 0x7a5232,
    },
  },
  {
    id: "fun-red-black",
    label: "Red and black",
    year: 1640,
    source:
      "Just for fun: red and black, common paints on ships of her century",
    paint: {
      topsides: 0x8a2a22,
      bottom: 0x16171a,
      sheerLine: 0x16171a,
      funnel: 0x16171a,
      funnelTop: TOP,
      mast: 0x7a5232,
    },
  },
  {
    id: "fun-natural-oak",
    label: "Natural oak",
    year: 1628,
    source:
      "Just for fun: bare light oak, as many ships of her century went unpainted",
    paint: {
      topsides: 0x9a7448,
      bottom: 0x4a3524,
      sheerLine: 0xe6dfcc,
      funnel: 0x9a7448,
      funnelTop: TOP,
      mast: 0xa9835a,
    },
  },
];

function toLivery(d: FunDef, from?: string): Livery {
  return {
    id: d.id,
    label: d.label,
    year: d.year,
    sources: [d.source ?? "Just for fun: colours real ships of her kind wore"],
    swatches: [d.paint.topsides, d.paint.funnel],
    funnelPaint: { funnel: d.paint.funnel, top: d.paint.funnelTop },
    look: {
      hull: d.paint.topsides,
      funnel: d.paint.funnel,
      top: d.paint.funnelTop,
    },
    fun: { ...(from && { from }), paint: d.paint },
  };
}

/**
 * The liners' fun paints for one ship: all but `skip` (the ones that are
 * really hers), each painted over livery `from`.
 */
export function linerFun(
  skip: readonly string[],
  from?: string
): readonly Livery[] {
  return LINER_FUN.filter((d) => !skip.includes(d.id)).map((d) =>
    toLivery(d, from)
  );
}

/**
 * Only these of the liners' fun paints (a ship given just one or two, the
 * Storstad), each painted over livery `from`, in the set's order.
 */
export function linerFunOnly(
  ids: readonly string[],
  from?: string
): readonly Livery[] {
  return LINER_FUN.filter((d) => ids.includes(d.id)).map((d) =>
    toLivery(d, from)
  );
}

/** The laker's fun paints. */
export function lakerFun(): readonly Livery[] {
  return LAKER_FUN.map((d) => toLivery(d));
}

/**
 * Battleships (the Arizona): paints US battleships really wore in other
 * years, never hers in 1941: the Great White Fleet's white and buff
 * (1907–09), Measure 21 navy blue (1943) and Measure 22's two greys (1944).
 */
const WARSHIP_FUN: readonly FunDef[] = [
  {
    id: "fun-white-fleet",
    label: "Great White Fleet",
    year: 1907,
    paint: {
      topsides: 0xeeeee6,
      bottom: 0x5e2219,
      boot: 0x18191b,
      sheerLine: null,
      funnel: 0xc8a064,
      funnelTop: 0x18191b,
      mast: 0xc8a064,
      boat: { hull: 0xeeeee6, bottom: 0x5e2219 },
    },
  },
  {
    id: "fun-navy-blue",
    label: "Navy blue",
    year: 1943,
    paint: {
      topsides: 0x2e3a4c,
      bottom: 0x3a2a26,
      boot: 0x18191b,
      sheerLine: null,
      funnel: 0x2e3a4c,
      funnelTop: 0x18191b,
      mast: 0x2e3a4c,
      boat: { hull: 0x2e3a4c, bottom: 0x2e3a4c },
    },
  },
  {
    id: "fun-two-greys",
    label: "Two greys",
    year: 1944,
    paint: {
      topsides: 0x4c5258,
      bottom: 0x3a2a26,
      boot: 0x18191b,
      sheerLine: 0x9aa0a6,
      funnel: 0x9aa0a6,
      funnelTop: 0x18191b,
      mast: 0x9aa0a6,
      boat: { hull: 0x9aa0a6, bottom: 0x9aa0a6 },
    },
  },
  {
    id: "fun-dazzle",
    label: "Zigzag dazzle",
    year: 1918,
    paint: {
      topsides: 0x6f8aa0,
      bottom: 0x3a2a26,
      boot: 0x18191b,
      sheerLine: 0x1d2630,
      funnel: 0xd8dde2,
      funnelTop: 0x1d2630,
      mast: 0xd8dde2,
      boat: { hull: 0xd8dde2, bottom: 0x6f8aa0 },
    },
  },
  {
    id: "fun-haze-grey",
    label: "Haze grey",
    year: 1950,
    paint: {
      topsides: 0x8c9399,
      bottom: 0x7a2e24,
      boot: 0x18191b,
      sheerLine: null,
      funnel: 0x8c9399,
      funnelTop: 0x18191b,
      mast: 0x8c9399,
      boat: { hull: 0x8c9399, bottom: 0x8c9399 },
    },
  },
];

/** A battleship's fun paints (the Arizona's), painted over livery `from`. */
export function warshipFun(from?: string): readonly Livery[] {
  return WARSHIP_FUN.map((d) => toLivery(d, from));
}

/**
 * An aircraft carrier's (the Lexington's): the battleships' set without
 * Measure 21's navy blue (really hers at the Coral Sea), with the Ocean
 * Gray that Measure 14 carriers wore in 1941–42 (never hers).
 */
const CARRIER_EXTRA: readonly FunDef[] = [
  {
    id: "fun-ocean-grey",
    label: "Ocean grey",
    year: 1942,
    paint: {
      topsides: 0x66707a,
      bottom: 0x3a2a26,
      boot: 0x18191b,
      sheerLine: null,
      funnel: 0x66707a,
      funnelTop: 0x18191b,
      mast: 0x66707a,
      boat: { hull: 0x66707a, bottom: 0x66707a },
    },
  },
];

/** A carrier's fun paints (the Lexington's), painted over livery `from`. */
export function carrierFun(from?: string): readonly Livery[] {
  return [
    ...WARSHIP_FUN.filter((d) => d.id !== "fun-navy-blue"),
    ...CARRIER_EXTRA,
  ].map((d) => toLivery(d, from));
}

/** A modern cruise ship's fun paints (the Costa Concordia's). */
export function cruiseFun(): readonly Livery[] {
  return CRUISE_FUN.map((d) => toLivery(d));
}

/** A wooden polar ship's fun paints (the Endurance's). */
export function polarFun(): readonly Livery[] {
  return POLAR_FUN.map((d) => toLivery(d));
}

/** A 17th-century warship's fun paints (the Vasa's). */
export function sailFun(): readonly Livery[] {
  return SAIL_FUN.map((d) => toLivery(d));
}

/** A riverboat's fun paints (the American Heritage's). */
export function riverFun(): readonly Livery[] {
  return RIVER_FUN.map((d) => toLivery(d));
}

/** Other flavours of the Ice Cream Ship. */
const ICE_CREAM_FUN: readonly FunDef[] = [
  {
    id: "fun-choc-cone",
    label: "Chocolate cone, mint icing",
    year: 2026,
    paint: {
      topsides: 0x6b3d22,
      bottom: 0x5a3119,
      sheerLine: null,
      funnel: 0x9fe3c0,
      funnelTop: 0xc42a41,
    },
    source: "Just for fun: another flavour",
  },
  {
    id: "fun-blueberry",
    label: "Blueberry cone, vanilla icing",
    year: 2026,
    paint: {
      topsides: 0x7d86d8,
      bottom: 0x5f68b8,
      sheerLine: null,
      funnel: 0xfff3d6,
      funnelTop: 0xc42a41,
    },
    source: "Just for fun: another flavour",
  },
  {
    id: "fun-strawberry-cone",
    label: "Strawberry cone, lemon icing",
    year: 2026,
    paint: {
      topsides: 0xf08fae,
      bottom: 0xd87495,
      sheerLine: null,
      funnel: 0xffe680,
      funnelTop: 0xc42a41,
    },
    source: "Just for fun: another flavour",
  },
  {
    id: "fun-mint-cone",
    label: "Mint cone, chocolate icing",
    year: 2026,
    paint: {
      topsides: 0x8fd6b4,
      bottom: 0x6fb898,
      sheerLine: null,
      funnel: 0x5b3420,
      funnelTop: 0xc42a41,
    },
    source: "Just for fun: another flavour",
  },
  {
    id: "fun-cookies-and-cream",
    label: "Cookies and cream",
    year: 2026,
    paint: {
      topsides: 0x3a2f2c,
      bottom: 0x2b2220,
      sheerLine: null,
      funnel: 0xfaf6ec,
      funnelTop: 0xc42a41,
    },
    source: "Just for fun: another flavour",
  },
];

export function iceCreamFun(): readonly Livery[] {
  return ICE_CREAM_FUN.map((d) => toLivery(d));
}

/** A tanker's fun paints (the Atlantic Asphalt's), over livery `from`. */
export function tankerFun(from?: string): readonly Livery[] {
  return TANKER_FUN.map((d) => toLivery(d, from));
}

/** A car carrier's fun paints (the Felicity Ace's), over livery `from`. */
export function carCarrierFun(from?: string): readonly Livery[] {
  return CAR_CARRIER_FUN.map((d) => toLivery(d, from));
}

/**
 * A motor yacht's (the $1 Yacht's): her own jokes first, then colours
 * small motor yachts really wear. Nobody's logo or colours.
 */
const MOTOR_YACHT_FUN: readonly FunDef[] = [
  {
    id: "fun-billion-gold",
    label: "The billion-dollar gold",
    year: 2023,
    source: "Just for fun: a one-dollar boat painted like a treasure chest",
    paint: {
      topsides: 0xc08a1c,
      bottom: 0x6e4d12,
      boot: 0x4a3610,
      sheerLine: 0xf2dc94,
      funnel: 0xd4a330,
      funnelTop: 0x6e4d12,
      mast: 0xd4a330,
    },
  },
  {
    id: "fun-yacht-navy",
    label: "Navy blue hull",
    year: 2010,
    paint: {
      topsides: 0x1f2f4e,
      bottom: 0x7a2a22,
      boot: 0xeceae2,
      sheerLine: 0xeceae2,
      funnel: 0xeceae2,
      funnelTop: 0x1f2f4e,
    },
  },
  {
    id: "fun-yacht-seafoam",
    label: "Seafoam green",
    year: 1958,
    paint: {
      topsides: 0x9cc8b4,
      bottom: 0x2c5a4c,
      boot: 0xeceae2,
      sheerLine: 0xeceae2,
      funnel: 0xf0ece0,
      funnelTop: 0x9cc8b4,
    },
  },
  {
    id: "fun-yacht-red",
    label: "Rescue red",
    year: 1995,
    paint: {
      topsides: 0xa83a30,
      bottom: 0x2a2c30,
      boot: 0xeceae2,
      sheerLine: 0xeceae2,
      funnel: 0xeceae2,
      funnelTop: 0xa83a30,
    },
  },
  {
    id: "fun-yacht-duck",
    label: "Bath duck yellow",
    year: 2023,
    source: "Just for fun: painted like a duck in the bath",
    paint: {
      topsides: 0xe0c25a,
      bottom: 0xc07a3c,
      boot: 0xc07a3c,
      sheerLine: null,
      funnel: 0xe8d27c,
      funnelTop: 0xc07a3c,
    },
  },
  {
    id: "fun-yacht-grey",
    label: "Stealthy grey",
    year: 2018,
    paint: {
      topsides: 0x5c636a,
      bottom: 0x24282c,
      boot: 0x18191b,
      sheerLine: null,
      funnel: 0x868d94,
      funnelTop: 0x24282c,
    },
  },
];

/** Container ships' (the Tokio Express's): hulls box ships really wear,
 *  never hers. Nobody's logo. */
const BOX_SHIP_FUN: readonly FunDef[] = [
  {
    id: "fun-box-sky",
    label: "Sky blue hull",
    year: 1996,
    paint: {
      topsides: 0x4c9ac4,
      bottom: 0x8a2c24,
      sheerLine: null,
      funnel: 0x4c9ac4,
      funnelTop: 0x18191b,
      mast: 0xe6dcc0,
    },
  },
  {
    id: "fun-box-green",
    label: "Deep green hull",
    year: 1998,
    paint: {
      topsides: 0x1f5a42,
      bottom: 0x7a2a22,
      sheerLine: null,
      funnel: 0x1f5a42,
      funnelTop: 0x18191b,
      mast: 0xf0f0ec,
    },
  },
  {
    id: "fun-box-red",
    label: "Bright red hull",
    year: 2005,
    paint: {
      topsides: 0xb02a26,
      bottom: 0x2a2c30,
      sheerLine: null,
      funnel: 0xb02a26,
      funnelTop: 0xf0f0ec,
      mast: 0xf0f0ec,
    },
  },
  {
    id: "fun-box-navy",
    label: "Navy hull",
    year: 2002,
    paint: {
      topsides: 0x1c2f56,
      bottom: 0x8a2c24,
      sheerLine: null,
      funnel: 0xe6dcc0,
      funnelTop: 0x1c2f56,
      mast: 0xe6dcc0,
    },
  },
  {
    id: "fun-box-toy",
    label: "Toy box yellow",
    year: 1997,
    source: "Just for fun: painted like the box the toys came in",
    paint: {
      topsides: 0xdcb13c,
      bottom: 0xc0392b,
      sheerLine: null,
      funnel: 0x2f7fd0,
      funnelTop: 0xc0392b,
      mast: 0x2f7fd0,
    },
  },
];

/** A container ship's fun paints (the Tokio Express's), over `from`. */
export function boxShipFun(from?: string): readonly Livery[] {
  return BOX_SHIP_FUN.map((d) => toLivery(d, from));
}

/** A motor yacht's fun paints (the $1 Yacht's). */
export function motorYachtFun(): readonly Livery[] {
  return MOTOR_YACHT_FUN.map((d) => toLivery(d));
}
