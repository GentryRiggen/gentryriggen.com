import {
  BACK_IDS,
  CAR_IDS,
  FINISH_IDS,
  NOSE_IDS,
  PATTERN_IDS,
  TRAIL_IDS,
  WHEEL_IDS,
  WHO_IDS,
} from "@/lib/tides-out/cars";
import type { LandId } from "@/lib/tides-out/lands";
import {
  EXHAUST_IDS,
  KIT_IDS,
  RIM_IDS,
  STRIPE_IDS,
  TYRE_IDS,
} from "@/lib/tides-out/custom";
import {
  SEA_IDS,
  SECRET_IDS,
  type SeaId,
  type SecretId,
} from "@/lib/tides-out/ids";
import { WONK_IDS, type WonkId } from "@/lib/tides-out/wonk";
import { REAL_CARS } from "@/lib/tides-out/looks";

/** Pictures taken in the game itself (scripts/tides-out-pictures.mjs); a new
 *  look needs a new folder, as they are kept for a year. */
const DIR = "/tides-out-art/v1";
/** What the garage has, and the map: another folder, so that the pictures
 *  that haven't changed since 1.0 stay where they are. */
const DIR2 = "/tides-out-art/v2";
/** The real cars and their wheels. */
const DIR4 = "/tides-out-art/v4";
const REAL_WHEELS: readonly string[] = [
  "alloy",
  "mesh",
  "dish",
  "trail",
  "wire",
];
const isReal = (kind: string, id: string) =>
  kind === "car"
    ? (REAL_CARS as readonly string[]).includes(id)
    : kind === "wheels" && REAL_WHEELS.includes(id);
/** The custom shop's. */
const DIR5 = "/tides-out-art/v5";
const SHOP_BITS: ReadonlySet<string> = new Set([
  ...["metallic", "pearl", "candy", "satin", "carbon", "gold"].map(
    (id) => `finish-${id}`
  ),
  ...["ducktail", "gtwing", "dragwing"].map((id) => `back-${id}`),
]);
export const seaPicture = (id: SeaId) => `${DIR}/sea-${id}.webp`;
export const secretPicture = (id: SecretId) => `${DIR}/lost-${id}.webp`;
/** The lands that are open: each has its picture. */
export const LAND_PICTURES = [
  "moon",
  "kitchen",
  "match",
  "fair",
  "goat",
  "arcade",
] as const satisfies readonly LandId[];
export const landPicture = (id: LandId) => `${DIR2}/land-${id}.webp`;
/** The second one: with the far ring (3.0). */
export const MAP_PICTURE = `${DIR2}/map-2.webp`;

/** The wonky cars: a folder of their own again, as the others are kept. */
const DIR3 = "/tides-out-art/v3";
/** Those that have had theirs taken; the rest are shown by name. */
export const WONKS_TAKEN: readonly WonkId[] = WONK_IDS;
export const wonkPicture = (id: WonkId): string | undefined =>
  WONKS_TAKEN.includes(id) ? `${DIR3}/wonk-${id}.webp` : undefined;

/** Each thing in the garage, by the part of the look it is. */
const BITS = {
  car: CAR_IDS,
  pattern: PATTERN_IDS,
  finish: FINISH_IDS,
  wheels: WHEEL_IDS,
  who: WHO_IDS,
  back: BACK_IDS,
  nose: NOSE_IDS,
  trail: TRAIL_IDS,
  roof: ["surfboard"],
  rim: RIM_IDS,
  tyre: TYRE_IDS,
  kit: KIT_IDS,
  exhaust: EXHAUST_IDS,
  stripe: STRIPE_IDS,
} as const;
const IN_SHOP: ReadonlySet<string> = new Set([
  "rim",
  "tyre",
  "kit",
  "exhaust",
  "stripe",
]);
export type BitKind = keyof typeof BITS;
export const bitPicture = (kind: BitKind, id: string): string =>
  kind === "roof" && id !== "surfboard"
    ? secretPicture(id as SecretId)
    : `${isReal(kind, id) ? DIR4 : IN_SHOP.has(kind) || SHOP_BITS.has(`${kind}-${id}`) ? DIR5 : DIR2}/${kind}-${id}.webp`;

export const ALL_PICTURES: readonly string[] = [
  ...SEA_IDS.map(seaPicture),
  ...SECRET_IDS.map(secretPicture),
  MAP_PICTURE,
  ...LAND_PICTURES.map(landPicture),
  ...WONKS_TAKEN.map((id) => wonkPicture(id)!),
  ...(Object.keys(BITS) as BitKind[]).flatMap((kind) =>
    BITS[kind].filter((id) => id !== "none").map((id) => bitPicture(kind, id))
  ),
];
