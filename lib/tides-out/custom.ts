import {
  COLOR_IDS,
  type BackId,
  type ColorId,
  type FinishId,
  type NoseId,
} from "./cars";

/**
 * The custom shop: the real ways to change a car. Every one of these is an
 * optional part of a look (`CarLook extends Shop`), and a car that has none
 * of them is as it came, so an old save needs nothing done to it. Ids are
 * append only: a save holds them.
 */
export const RIM_IDS = [
  "none",
  "five",
  "split",
  "multi",
  "mesh",
  "dish",
  "turbine",
  "blade",
  "star",
  "steel",
  "beadlock",
  "wire",
  "solid",
] as const;
export type RimId = (typeof RIM_IDS)[number];

export const TYRE_IDS = [
  "road",
  "low",
  "slick",
  "offroad",
  "whitewall",
  "redline",
] as const;
export type TyreId = (typeof TYRE_IDS)[number];

export const KIT_IDS = [
  "splitter",
  "skirts",
  "diffuser",
  "arches",
  "scoop",
  "blower",
  "rack",
  "hydraulics",
] as const;
export type KitId = (typeof KIT_IDS)[number];

export const EXHAUST_IDS = [
  "none",
  "twin",
  "quad",
  "cannon",
  "side",
  "stacks",
] as const;
export type ExhaustId = (typeof EXHAUST_IDS)[number];

export const STRIPE_IDS = [
  "none",
  "racing",
  "offset",
  "side",
  "slash",
  "roof",
  "checker",
  "half",
] as const;
export type StripeId = (typeof STRIPE_IDS)[number];

/** What shines: under the car, and in the headlamps. */
export const LIGHT_IDS = [
  "none",
  "white",
  "xenon",
  "blue",
  "aqua",
  "green",
  "yellow",
  "orange",
  "red",
  "pink",
  "purple",
  "rainbow",
] as const;
export type LightId = (typeof LIGHT_IDS)[number];

export const TINT_IDS = [
  "none",
  "limo",
  "sky",
  "emerald",
  "amber",
  "rose",
  "mirror",
] as const;
export type TintId = (typeof TINT_IDS)[number];

/** Never typed: these are all there are. */
export const PLATE_IDS = [
  "none",
  "tide1",
  "vroom",
  "splash",
  "gnome",
  "boss",
  "turbo",
  "zoom",
  "shark",
  "fast",
  "ocean",
  "oops",
  "king",
  "bubble",
  "legend",
  "noway",
] as const;
export type PlateId = (typeof PLATE_IDS)[number];

/** Slammed, low, as it came, high, lifted. */
export const RIDES = [-0.75, -0.4, 0, 0.8, 1.7] as const;
export const RIDE_NAMES = ["Slammed", "Low", "Normal", "High", "Lifted"];
export const RIDE_MID = 2;
/** Tyres: times as wide. */
export const WIDTHS = [0.7, 1, 1.4] as const;
export const WIDTH_NAMES = ["Skinny", "Normal", "Fat"];
export const WIDTH_MID = 1;
export const TOP_NUMBER = 99;

export interface Shop {
  /** Real rims, in place of the wheels a toy would have. */
  rim?: RimId;
  rimColor?: ColorId;
  tyre?: TyreId;
  ride?: number;
  width?: number;
  kit?: readonly KitId[];
  exhaust?: ExhaustId;
  stripe?: StripeId;
  /** The third paint: stripes, and the roof. */
  c?: ColorId;
  neon?: LightId;
  lamps?: LightId;
  tint?: TintId;
  /** 0 to 99, or -1 for none. */
  number?: number;
  plate?: PlateId;
}

/** Everything a car has when nobody has touched it. */
export const STOCK_SHOP: Required<Shop> = {
  rim: "none",
  rimColor: "silver",
  tyre: "road",
  ride: RIDE_MID,
  width: WIDTH_MID,
  kit: [],
  exhaust: "none",
  stripe: "none",
  c: "snow",
  neon: "none",
  lamps: "none",
  tint: "none",
  number: -1,
  plate: "none",
};
export const shopOf = (look: Shop): Required<Shop> => ({
  ...STOCK_SHOP,
  ...look,
});

const LISTS = {
  rim: RIM_IDS,
  rimColor: COLOR_IDS,
  tyre: TYRE_IDS,
  exhaust: EXHAUST_IDS,
  stripe: STRIPE_IDS,
  c: COLOR_IDS,
  neon: LIGHT_IDS,
  lamps: LIGHT_IDS,
  tint: TINT_IDS,
  plate: PLATE_IDS,
} as const;

/** The shop's part of a look from a save. `own` is what the car came with.
 *  Whatever is as it came is left out, so an untouched car stays small. */
export function cleanShop(raw: Record<string, unknown>, own: Shop): Shop {
  const out: Record<string, unknown> = {};
  const base = shopOf(own);
  for (const key of Object.keys(STOCK_SHOP) as (keyof Shop)[]) {
    const x = raw[key];
    let is = false;
    if (key === "kit") is = Array.isArray(x);
    else if (key === "ride" || key === "width" || key === "number") {
      const [low, high] = {
        ride: [0, RIDES.length - 1],
        width: [0, WIDTHS.length - 1],
        number: [-1, TOP_NUMBER],
      }[key];
      is =
        typeof x === "number" && Number.isInteger(x) && x >= low && x <= high;
    } else is = (LISTS[key] as readonly unknown[]).includes(x);
    const value = !is
      ? base[key]
      : key === "kit"
        ? KIT_IDS.filter((id) => (x as unknown[]).includes(id))
        : x;
    const has = JSON.stringify(value) !== JSON.stringify(STOCK_SHOP[key]);
    // What the car came with stays said, or taking it off would not last.
    if (has || own[key] !== undefined) out[key] = value;
  }
  return out as Shop;
}

export const hasKit = (look: Shop, id: KitId): boolean =>
  look.kit?.includes(id) ?? false;
/** On, or off again. */
export const flipKit = (look: Shop, id: KitId): readonly KitId[] =>
  KIT_IDS.filter((k) => hasKit(look, k) !== (k === id));

// ---- How it feels: a little, never enough to spoil a car

export function shopStats(look: Shop): {
  top: number;
  grip: number;
  drag: number;
  spring: number;
} {
  const s = shopOf(look);
  const up = s.ride - RIDE_MID;
  const isReal = s.rim !== "none";
  const mud = isReal && s.tyre === "offroad";
  const slick = isReal && s.tyre === "slick";
  return {
    top: 1 - 0.012 * up + (slick ? 0.02 : 0) - (mud ? 0.01 : 0),
    grip: 1 - 0.025 * up + 0.05 * (s.width - WIDTH_MID) + (slick ? 0.06 : 0),
    drag: 1 - 0.07 * Math.max(0, up) - (mud ? 0.15 : 0),
    spring: 1 + 0.03 * up + (hasKit(look, "hydraulics") ? 0.06 : 0),
  };
}

// ---- The dice

export interface MixLook extends Shop {
  a: ColorId;
  b: ColorId;
  finish: FinishId;
  back: BackId;
  nose: NoseId;
  wheelSize: number;
}
type Paints = readonly [
  a: ColorId,
  b: ColorId,
  c: ColorId,
  rim: ColorId,
  light: LightId,
];
/** Colours that belong together: paint, trim, stripe, rims, and the light. */
const PALETTES: readonly Paints[] = [
  ["cherry", "ink", "snow", "ink", "red"],
  ["ink", "gravel", "mango", "mango", "orange"],
  ["ocean", "ink", "snow", "silver", "blue"],
  ["midnight", "silver", "sky", "silver", "aqua"],
  ["snow", "ink", "tomato", "tomato", "red"],
  ["lemon", "ink", "ink", "ink", "yellow"],
  ["forest", "sand", "vanilla", "mango", "green"],
  ["grape", "ink", "lilac", "silver", "purple"],
  ["silver", "ink", "cherry", "gravel", "xenon"],
  ["lagoon", "vanilla", "vanilla", "silver", "aqua"],
  ["sunset", "ink", "vanilla", "ink", "orange"],
  ["flamingo", "ink", "snow", "snow", "pink"],
  ["lime", "ink", "ink", "ink", "green"],
  ["sky", "midnight", "sunset", "snow", "blue"],
  ["chocolate", "vanilla", "vanilla", "mango", "yellow"],
  ["gravel", "ink", "lime", "ink", "green"],
];

/** "Mix!": as somebody who knows cars would build it. */
export function shopMix(roll: () => number): MixLook {
  const one = <T>(list: readonly T[]) => list[Math.floor(roll() * list.length)];
  const maybe = (share: number) => roll() < share;
  const some = (...list: [KitId, number][]) =>
    KIT_IDS.filter((id) => list.some(([k, p]) => k === id && maybe(p)));
  const [a, b, c, rimColor, light] = one(PALETTES);
  const paint = { a, b, c, rimColor, rim: one(RIM_IDS.slice(1)) };
  const lit = {
    neon: maybe(0.7) ? light : "none",
    lamps: maybe(0.6) ? one(["white", "xenon", light] as const) : "none",
    tint: one(["none", "limo", "limo", "mirror"] as const),
    plate: one(PLATE_IDS),
  } as const;
  const kind = one(["street", "race", "mud", "show"] as const);
  if (kind === "race")
    return {
      ...paint,
      ...lit,
      neon: "none",
      rim: one(["five", "split", "mesh", "multi", "blade"] as const),
      tyre: one(["slick", "low"] as const),
      ride: one([0, 1]),
      width: 2,
      wheelSize: 1,
      kit: some(
        ["splitter", 1],
        ["skirts", 0.9],
        ["diffuser", 0.9],
        ["arches", 0.7]
      ),
      exhaust: one(["side", "twin", "cannon"] as const),
      stripe: one(["racing", "offset", "side", "slash"] as const),
      number: Math.floor(roll() * 100),
      finish: one(["shiny", "metallic", "satin", "carbon"] as const),
      back: one(["gtwing", "ducktail", "dragwing"] as const),
      nose: "none",
    };
  if (kind === "mud")
    return {
      ...paint,
      ...lit,
      neon: "none",
      rim: one(["beadlock", "steel", "five", "solid"] as const),
      tyre: "offroad",
      ride: one([3, 4]),
      width: one([1, 2]),
      wheelSize: one([1, 2]),
      kit: some(["rack", 0.85], ["arches", 0.8], ["scoop", 0.4]),
      exhaust: one(["stacks", "side", "twin"] as const),
      stripe: one(["none", "side", "roof", "slash"] as const),
      number: maybe(0.4) ? Math.floor(roll() * 100) : -1,
      finish: one(["matte", "satin", "shiny"] as const),
      back: "none",
      nose: maybe(0.7) ? "bullbar" : "none",
    };
  if (kind === "show")
    return {
      ...paint,
      ...lit,
      neon: light,
      rim: one(["wire", "dish", "multi", "star"] as const),
      tyre: one(["whitewall", "redline"] as const),
      ride: one([0, 0, 1]),
      width: 1,
      wheelSize: one([0, 1]),
      kit: some(["hydraulics", 1], ["skirts", 0.6]),
      exhaust: one(["twin", "side"] as const),
      stripe: one(["roof", "side", "none", "checker"] as const),
      number: -1,
      finish: one(["candy", "pearl", "metallic", "gold"] as const),
      back: "none",
      nose: "none",
    };
  return {
    ...paint,
    ...lit,
    tyre: "low",
    ride: one([0, 1, 1]),
    width: one([1, 2]),
    wheelSize: 1,
    kit: some(
      ["splitter", 0.8],
      ["skirts", 0.8],
      ["diffuser", 0.7],
      ["scoop", 0.35],
      ["blower", 0.2]
    ),
    exhaust: one(["twin", "quad", "cannon"] as const),
    stripe: one(["none", "none", "racing", "roof", "slash"] as const),
    number: maybe(0.2) ? Math.floor(roll() * 100) : -1,
    finish: one(["metallic", "pearl", "candy", "satin", "shiny"] as const),
    back: one(["ducktail", "gtwing", "none"] as const),
    nose: "none",
  };
}

/** "Crazy!": anything at all. */
export function shopCrazy(roll: () => number): Shop {
  const one = <T>(list: readonly T[]) => list[Math.floor(roll() * list.length)];
  return {
    rim: roll() < 0.4 ? one(RIM_IDS) : "none",
    rimColor: one(COLOR_IDS),
    tyre: one(TYRE_IDS),
    ride: Math.floor(roll() * RIDES.length),
    width: Math.floor(roll() * WIDTHS.length),
    kit: KIT_IDS.filter(() => roll() < 0.35),
    exhaust: one(EXHAUST_IDS),
    stripe: one(STRIPE_IDS),
    c: one(COLOR_IDS),
    neon: one(LIGHT_IDS),
    lamps: one(LIGHT_IDS),
    tint: one(TINT_IDS),
    number: roll() < 0.5 ? Math.floor(roll() * 100) : -1,
    plate: one(PLATE_IDS),
  };
}

/** Said out loud, each recorded ahead of time. */
export const SHOP_LINES = {
  hydraulics: "Bouncy springs! Honk the horn and watch it hop!",
  saved: "Saved! That one's a keeper.",
} as const;

// ---- What the garage calls things

export const RIMS: Readonly<Record<RimId, string>> = {
  none: "Its own",
  five: "Five spoke",
  split: "Split five",
  multi: "Ten spoke",
  mesh: "Mesh",
  dish: "Deep dish",
  turbine: "Turbine",
  blade: "Blades",
  star: "Star",
  steel: "Steelies",
  beadlock: "Beadlock",
  wire: "Wire",
  solid: "Aero disc",
};
export const TYRES: Readonly<Record<TyreId, string>> = {
  road: "Road",
  low: "Low profile",
  slick: "Race slick",
  offroad: "Off-road",
  whitewall: "Whitewall",
  redline: "Red line",
};
export const KITS: Readonly<Record<KitId, string>> = {
  splitter: "Splitter",
  skirts: "Side skirts",
  diffuser: "Diffuser",
  arches: "Wide arches",
  scoop: "Bonnet scoop",
  blower: "Blower",
  rack: "Roof lights",
  hydraulics: "Hydraulics",
};
export const EXHAUSTS: Readonly<Record<ExhaustId, string>> = {
  none: "Its own",
  twin: "Twin",
  quad: "Quad",
  cannon: "Cannon",
  side: "Side pipes",
  stacks: "Stacks",
};
export const STRIPES: Readonly<Record<StripeId, string>> = {
  none: "None",
  racing: "Racing",
  offset: "One side",
  side: "Side stripe",
  slash: "Slashes",
  roof: "Two-tone",
  checker: "Checker roof",
  half: "Half and half",
};
export const LIGHTS: Readonly<Record<LightId, { name: string; hex: number }>> =
  {
    none: { name: "Off", hex: 0xfff2c2 },
    white: { name: "White", hex: 0xffffff },
    xenon: { name: "Ice blue", hex: 0xa9d4ff },
    blue: { name: "Blue", hex: 0x1e5bff },
    aqua: { name: "Aqua", hex: 0x14f0e0 },
    green: { name: "Green", hex: 0x24ff4a },
    yellow: { name: "Yellow", hex: 0xffe21f },
    orange: { name: "Orange", hex: 0xff7a14 },
    red: { name: "Red", hex: 0xff1f1f },
    pink: { name: "Pink", hex: 0xff2fa0 },
    purple: { name: "Purple", hex: 0x9a30ff },
    rainbow: { name: "Rainbow", hex: 0xff2fa0 },
  };
export const TINTS: Readonly<
  Record<TintId, { name: string; hex: number; metal: number }>
> = {
  none: { name: "Its own", hex: 0x1c2830, metal: 0.2 },
  limo: { name: "Limo black", hex: 0x030405, metal: 0.05 },
  sky: { name: "Sky blue", hex: 0x2f9be8, metal: 0.75 },
  emerald: { name: "Emerald", hex: 0x1fae6c, metal: 0.75 },
  amber: { name: "Amber", hex: 0xf09a1c, metal: 0.75 },
  rose: { name: "Rose", hex: 0xe8558f, metal: 0.75 },
  mirror: { name: "Mirror", hex: 0xe8f0f5, metal: 1 },
};
export const PLATES: Readonly<Record<PlateId, string>> = {
  none: "None",
  tide1: "TIDE 1",
  vroom: "VROOM",
  splash: "SPLASH",
  gnome: "GNOME",
  boss: "BOSS",
  turbo: "TURBO",
  zoom: "ZOOM",
  shark: "SHARK",
  fast: "2 FAST",
  ocean: "OCEAN",
  oops: "OOPS",
  king: "KING",
  bubble: "BUBBLE",
  legend: "LEGEND",
  noway: "NO WAY",
};
