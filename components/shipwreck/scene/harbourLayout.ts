import type { QualityTier } from "@/lib/shipwreck/playback";
import { HONG_KONG_PLACE } from "./settings";

/**
 * Hong Kong harbour round the Queen Elizabeth's anchorage (README "The
 * Queen Elizabeth's day and night"), pure of three.js: the green hills
 * all round, the city's blocks along the shores, and junks at anchor. She
 * burned in the western part of Victoria Harbour, off Tsing Yi [Zolima];
 * Kowloon lies east of her, Hong Kong Island's north shore and the Peak
 * south-east across the water, Tsing Yi close west, Lantau's high hills
 * far off to the west-south-west. Every place, size and count here is
 * ours (a ruling): a hint of the place, no building drawn to its plans,
 * no names or signs. Heights only near the real ones (the Peak 552 m,
 * Lion Rock 495 m, Lantau Peak 934 m); 1972's blocks mostly ten to twenty
 * storeys.
 *
 * Positions are by true bearing and distance from her (she lies at the
 * scene's origin heading `HONG_KONG_PLACE.headingDeg`); `toThree` turns
 * them into scene axes (three.js x along her bow, y up, z to starboard).
 */

/** A hill: a rounded mound, by bearing and distance from her (m). */
export interface Hill {
  bearingDeg: number;
  distM: number;
  radiusM: number;
  heightM: number;
}

export const HK_HILLS: readonly Hill[] = [
  // Tsing Yi, close to the west: low green hills.
  { bearingDeg: 265, distM: 2300, radiusM: 1500, heightM: 300 },
  { bearingDeg: 300, distM: 2500, radiusM: 1000, heightM: 220 },
  // The New Territories behind Tsuen Wan and Kwai Chung, north.
  { bearingDeg: 345, distM: 6200, radiusM: 3200, heightM: 520 },
  { bearingDeg: 15, distM: 6800, radiusM: 2600, heightM: 460 },
  // Kowloon's hills behind the city: Lion Rock north-east.
  { bearingDeg: 50, distM: 7400, radiusM: 2600, heightM: 495 },
  { bearingDeg: 80, distM: 8200, radiusM: 2800, heightM: 430 },
  // Hong Kong Island across the harbour, the Peak south-east.
  { bearingDeg: 128, distM: 7200, radiusM: 2300, heightM: 430 },
  { bearingDeg: 150, distM: 6600, radiusM: 2400, heightM: 552 },
  { bearingDeg: 172, distM: 7000, radiusM: 2000, heightM: 360 },
  // Lantau, far off west-south-west, the highest.
  { bearingDeg: 232, distM: 15500, radiusM: 5200, heightM: 934 },
  { bearingDeg: 205, distM: 12500, radiusM: 3000, heightM: 420 },
];

/** A stretch of city: blocks between two bearings and two distances. */
export interface District {
  fromDeg: number;
  toDeg: number;
  nearM: number;
  farM: number;
  /** Share of the blocks (of the tier's count). */
  share: number;
  /** Block heights (m). */
  minH: number;
  maxH: number;
}

export const HK_DISTRICTS: readonly District[] = [
  // Kowloon: dense and flat, east of her.
  {
    fromDeg: 55,
    toDeg: 115,
    nearM: 3300,
    farM: 5600,
    share: 0.42,
    minH: 18,
    maxH: 62,
  },
  // Hong Kong Island's north shore, climbing toward the Peak.
  {
    fromDeg: 118,
    toDeg: 168,
    nearM: 4600,
    farM: 5900,
    share: 0.38,
    minH: 20,
    maxH: 70,
  },
  // Tsuen Wan and Kwai Chung's new towns and factories, north.
  {
    fromDeg: 335,
    toDeg: 25,
    nearM: 3200,
    farM: 4600,
    share: 0.2,
    minH: 12,
    maxH: 45,
  },
];

/** One block (scene axes): its centre on the ground, size and height. */
export interface CityBlock {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  /** 0..1: its wall tone and how many of its windows are lit. */
  tone: number;
}

/** A junk at anchor (scene axes), her heading (rad) and size. */
export interface Junk {
  x: number;
  z: number;
  yaw: number;
  lengthM: number;
}

export const HK_COUNTS: Record<QualityTier, { blocks: number; junks: number }> =
  {
    high: { blocks: 520, junks: 9 },
    medium: { blocks: 340, junks: 6 },
    low: { blocks: 160, junks: 3 },
  };

/** Her heading at the anchorage (true °; ours). */
export const HK_HEADING_DEG = HONG_KONG_PLACE.headingDeg;

function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/** A bearing and distance from her into scene axes (x, z). */
export function toThree(
  bearingDeg: number,
  distM: number,
  headingDeg: number = HK_HEADING_DEG
): [number, number] {
  const rel = ((bearingDeg - headingDeg) * Math.PI) / 180;
  return [distM * Math.cos(rel), distM * Math.sin(rel)];
}

/** The hill's height at `r` from its middle (m): a rounded mound. */
export function hillHeight(h: Hill, r: number): number {
  const u = r / h.radiusM;
  if (u >= 1) return 0;
  const k = 1 - u * u;
  return h.heightM * k * Math.sqrt(k);
}

/**
 * The city's blocks, nearest first (so a lower tier drawing fewer keeps
 * the near shore). Deterministic; `HK_COUNTS.high.blocks` of them.
 */
export function cityBlocks(headingDeg: number = HK_HEADING_DEG): CityBlock[] {
  const n = HK_COUNTS.high.blocks;
  const out: (CityBlock & { dist: number })[] = [];
  let i = 0;
  HK_DISTRICTS.forEach((d, k) => {
    const span = (d.toDeg - d.fromDeg + 360) % 360 || 360;
    const m = Math.round(n * d.share);
    for (let j = 0; j < m; j += 1, i += 1) {
      const bearing = d.fromDeg + span * hash(i, 1 + k);
      // More of them near the water.
      const u = Math.pow(hash(i, 7), 1.6);
      const dist = d.nearM + (d.farM - d.nearM) * u;
      const [x, z] = toThree(bearing, dist, headingDeg);
      const tall = hash(i, 3);
      out.push({
        x,
        z,
        w: 18 + 34 * hash(i, 4),
        d: 16 + 26 * hash(i, 5),
        h: d.minH + (d.maxH - d.minH) * tall * tall,
        tone: hash(i, 6),
        dist,
      });
    }
  });
  out.sort((a, b) => a.dist - b.dist);
  return out.slice(0, n).map(({ x, z, w, d, h, tone }) => ({
    x,
    z,
    w,
    d,
    h,
    tone,
  }));
}

/**
 * The junks at anchor round her, well clear of her and the fireboats
 * (500 m and more off), most important first.
 */
export function junks(headingDeg: number = HK_HEADING_DEG): Junk[] {
  const out: Junk[] = [];
  const bearings = [110, 300, 170, 20, 250, 70, 200, 330, 140];
  bearings.forEach((b, i) => {
    const [x, z] = toThree(b, 520 + 520 * hash(i, 11), headingDeg);
    out.push({
      x,
      z,
      // Head to the north-east monsoon, more or less.
      yaw:
        ((HK_HEADING_DEG - headingDeg + (hash(i, 12) - 0.5) * 40) * Math.PI) /
        180,
      lengthM: 22 + 14 * hash(i, 13),
    });
  });
  return out;
}
