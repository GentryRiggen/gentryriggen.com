import {
  SEA_IDS,
  SECRET_IDS,
  type SeaId,
  type SecretId,
} from "@/lib/tides-out/ids";

/** Pictures taken in the game itself (scripts/tides-out-pictures.mjs); a new
 *  look needs a new folder, as they are kept for a year. */
const DIR = "/tides-out-art/v1";
export const seaPicture = (id: SeaId) => `${DIR}/sea-${id}.webp`;
export const secretPicture = (id: SecretId) => `${DIR}/lost-${id}.webp`;
export const ALL_PICTURES: readonly string[] = [
  ...SEA_IDS.map(seaPicture),
  ...SECRET_IDS.map(secretPicture),
];
