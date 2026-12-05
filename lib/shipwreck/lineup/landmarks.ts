/**
 * Things a child knows, at their real sizes, to line the ships up against
 * (the line-up). Metres; feet where the source gives feet.
 */

const FT = 0.3048;
const IN = 0.0254;

export type LandmarkId = "esb" | "field" | "bus" | "whale";

/** One block of a stepped shape, centred on the landmark's middle. */
export interface Tier {
  /** Width along the row, depth across it, m. */
  w: number;
  d: number;
  /** Bottom and top above the ground, m. */
  y0: number;
  y1: number;
}

export interface Landmark {
  id: LandmarkId;
  name: string;
  /** For the label over it. */
  shortName: string;
  /** Its size along the row, m. */
  lengthM: number;
  /** Its height, m (the whale: its body's depth). */
  heightM: number;
  /** Across the row, m. */
  depthM: number;
  /** The skyscraper's roof (its height is to the tip of its mast). */
  roofM?: number;
  /** The football field's 100 yards, goal line to goal line. */
  playM?: number;
  /** Where the size comes from. */
  source: string;
}

/**
 * Esbnyc.com, Facts & Figures: 1,250 ft to the roof (381 m), 1,454 ft to
 * the tip of the mast (443 m). The steps are simplified; the heights are
 * true. The base fills its block, 424 x 187 ft (129 x 57 m).
 */
export const ESB_ROOF_M = 1250 * FT; // 381.0
export const ESB_TIP_M = 1454 * FT; // 443.2
export const ESB_TIERS: readonly Tier[] = [
  { w: 129, d: 57, y0: 0, y1: 25 },
  { w: 100, d: 48, y0: 25, y1: 90 },
  { w: 70, d: 40, y0: 90, y1: 265 },
  { w: 52, d: 32, y0: 265, y1: 320 },
  { w: 28, d: 28, y0: 320, y1: 373 },
  { w: 16, d: 16, y0: 373, y1: ESB_ROOF_M },
  // The mast, as a thin block for tapping (drawn as a tapering spire).
  { w: 5, d: 5, y0: ESB_ROOF_M, y1: ESB_TIP_M },
];

/** NFL Rulebook, Rule 1: 360 x 160 ft, goal posts on the end lines,
 *  crossbar 10 ft up, uprights 35 ft above it. */
export const FIELD_GOAL_LINES_M = 100 * 3 * FT; // 91.44
export const FIELD_CROSSBAR_M = 10 * FT;
export const FIELD_UPRIGHT_M = 35 * FT;

/** Florida DOE school bus specifications: a 71-passenger Type C, 476 in
 *  long, 121 in high (body about 8 ft wide). */
export const BUS_LENGTH_M = 476 * IN; // 12.09
export const BUS_HEIGHT_M = 121 * IN; // 3.07

export const LANDMARKS: readonly Landmark[] = [
  {
    id: "field",
    name: "A football field",
    shortName: "Football field",
    lengthM: 360 * FT,
    heightM: FIELD_CROSSBAR_M + FIELD_UPRIGHT_M,
    depthM: 160 * FT,
    playM: FIELD_GOAL_LINES_M,
    source: "NFL Rulebook, Rule 1 (360 x 160 ft; posts 10 ft + 35 ft)",
  },
  {
    id: "bus",
    name: "A school bus",
    shortName: "School bus",
    lengthM: BUS_LENGTH_M,
    heightM: BUS_HEIGHT_M,
    depthM: 8 * FT,
    source: "Florida DOE school bus specifications (Type C, 71 seats)",
  },
  {
    id: "esb",
    name: "The Empire State Building",
    shortName: "Empire State Building",
    lengthM: ESB_TIERS[0].w,
    heightM: ESB_TIP_M,
    depthM: ESB_TIERS[0].d,
    roofM: ESB_ROOF_M,
    source: "esbnyc.com, Facts & Figures (1,250 ft roof, 1,454 ft tip)",
  },
  {
    id: "whale",
    name: "The biggest blue whale",
    shortName: "Blue whale",
    // The longest reliably measured: 29.9 m (Britannica; NOAA Fisheries
    // gives "up to" about 100 ft).
    lengthM: 30,
    heightM: 4.5,
    depthM: 5,
    source: "Britannica, NOAA Fisheries (longest measured about 30 m)",
  },
];

export function landmark(id: LandmarkId): Landmark {
  const l = LANDMARKS.find((x) => x.id === id);
  if (!l) throw new Error(`No landmark ${id}`);
  return l;
}
