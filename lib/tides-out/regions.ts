import { FAR, FAR_IDS, type FarId } from "./far/places";
import type { SeaId } from "./ids";
import { clamp, fbm, lerp, noise, smooth, turnTo } from "./math";
import { HOME, SEAS } from "./seas";

/**
 * The open sea bed: Coral Bay in the middle, with the plug hole and home, and
 * five more places in a ring round it, and round those, far out, another five
 * (far/places.ts). Everything here is where the ground is
 * and what it looks like; open.ts puts things on it.
 */
export type RegionId = SeaId | "stunt" | FarId;
export const REGION_IDS: readonly RegionId[] = [
  "coral",
  "wrecks",
  "smokers",
  "ice",
  "trench",
  "stunt",
  ...FAR_IDS,
];
export const isFar = (id: RegionId): id is FarId =>
  (FAR_IDS as readonly string[]).includes(id);
/** The first six: Coral Bay, and the ring round it. */
export const NEAR_IDS = REGION_IDS.filter((id) => !isFar(id));
export const REGIONS = REGION_IDS.length;

/** From the plug hole to the middle of each place in the ring. */
export const RING = 690;
/** The same for the ones far out. */
export const FAR_RING = 1350;
export const OPEN_EDGE = 1620;
/** Where the first ring gives way to the far one. */
export const FAR_FROM = [985, 1085] as const;
/** Where Coral Bay gives way to the ring. */
const BAY = [345, 440] as const;

const ROUND: Readonly<Record<Exclude<RegionId, "coral">, number>> = {
  // Behind home, straight down the back of the hill.
  stunt: 0,
  wrecks: 72,
  smokers: 144,
  ice: 216,
  trench: 288,
  // Each in between two of the first ring's.
  airport: 36,
  city: 108,
  bones: 180,
  castle: 252,
  canyon: 324,
};
const rad = (deg: number) => (deg * Math.PI) / 180;
export const roundOf = (id: RegionId) => (id === "coral" ? 0 : rad(ROUND[id]));

const ringOf = (id: RegionId) => (isFar(id) ? FAR_RING : RING);
export const middleOf = (id: RegionId): { x: number; z: number } =>
  id === "coral"
    ? { x: 0, z: 0 }
    : {
        x: ringOf(id) * Math.cos(roundOf(id)),
        z: ringOf(id) * Math.sin(roundOf(id)),
      };

export const REGION_NAMES: Readonly<Record<RegionId, string>> = {
  coral: SEAS.coral.name,
  wrecks: SEAS.wrecks.name,
  smokers: SEAS.smokers.name,
  ice: SEAS.ice.name,
  trench: SEAS.trench.name,
  stunt: "Stunt Park",
  ...(Object.fromEntries(FAR_IDS.map((id) => [id, FAR[id].name])) as Record<
    FarId,
    string
  >),
};

const ROUNDS = REGION_IDS.map(roundOf);
/** How much of a place each region is, adding up to 1. */
export function zoneAt(x: number, z: number, out: Float32Array): void {
  out.fill(0);
  const r = Math.hypot(x, z);
  // Ragged borders, not ruled ones.
  const wave = 60 * (noise(x / 130 + 4, z / 130 + 9) - 0.5);
  const bay = 1 - smooth(BAY[0], BAY[1], r + wave);
  out[0] = bay;
  if (bay >= 1) return;
  const a = Math.atan2(z, x) + wave / Math.max(300, r);
  const away = smooth(FAR_FROM[0], FAR_FROM[1], r + wave);
  const ring = (from: number, to: number, share: number) => {
    if (share <= 0) return;
    let sum = 0;
    for (let i = from; i < to; i += 1) {
      const off = Math.abs(turnTo(ROUNDS[i], a));
      const w = 1 - smooth(rad(30), rad(42), off);
      out[i] = w;
      sum += w;
    }
    for (let i = from; i < to; i += 1) out[i] *= share / sum;
  };
  ring(1, NEAR_IDS.length, (1 - bay) * (1 - away));
  ring(NEAR_IDS.length, REGIONS, away);
}

const OUT = new Float32Array(REGIONS);
export function regionAt(x: number, z: number): RegionId {
  zoneAt(x, z, OUT);
  let best = 0;
  for (let i = 1; i < REGIONS; i += 1) if (OUT[i] > OUT[best]) best = i;
  return REGION_IDS[best];
}

const out = (id: RegionId, far: number) => {
  const m = middleOf(id);
  const a = roundOf(id);
  return { x: m.x + far * Math.cos(a), z: m.z + far * Math.sin(a) };
};

/** The volcano: a road winds up it, and down its middle is a hot surprise. */
export const VOLCANO = {
  ...middleOf("smokers"),
  r: 165,
  rim: 30,
  high: 92,
  pit: 26,
} as const;
/** The big snowy hill, with a ski jump off it. */
export const PEAK = { ...out("ice", 205), r: 150, high: 88 } as const;
/** A bowl to swoop round. */
export const BOWL = {
  x: middleOf("stunt").x + 70,
  z: 205,
  r: 74,
  deep: 25,
} as const;
/** Bump, bump, bump. */
export const WHOOPS = {
  x: middleOf("stunt").x - 10,
  z: -215,
  long: 300,
  wide: 46,
  high: 5.5,
  wave: 40,
} as const;

const ROAD_TURNS = 1.75;
/** The volcano's side, a road round it, and the hole in the top. */
function volcano(x: number, z: number): number {
  const v = VOLCANO;
  const dx = x - v.x;
  const dz = z - v.z;
  const r = Math.hypot(dx, dz);
  if (r > v.r) return 0;
  const side = (q: number) => {
    const u = clamp((q - v.rim) / (v.r - v.rim), 0, 1);
    return v.high * (1 - u) ** 1.35;
  };
  let y =
    side(r) + 3 * (noise(x / 18, z / 18) - 0.5) * smooth(v.r, v.r - 40, r);
  const a = Math.atan2(dz, dx);
  for (let k = 0; k <= 2; k += 1) {
    const t = (a / (Math.PI * 2) + 0.5 + k) / ROAD_TURNS;
    if (t < 0 || t > 1) continue;
    const at = lerp(v.r - 6, v.rim + 4, t);
    const off = Math.abs(r - at);
    if (off < 17) y = lerp(side(at), y, smooth(9, 17, off));
  }
  if (r < v.rim) {
    const rim = Math.max(y, v.high - 1);
    y = lerp(v.high - v.pit, rim, smooth(9, v.rim - 5, r));
  }
  return y;
}
function peak(x: number, z: number): number {
  const p = PEAK;
  const r = Math.hypot(x - p.x, z - p.z);
  if (r > p.r) return 0;
  // Flat on top, steep, then a long run out.
  return p.high * smooth(p.r, 14, r);
}

const SHARE = new Float32Array(REGIONS);
const MIDDLES = REGION_IDS.map(middleOf);
/** The bottom of the open sea, before anything is put on it. */
export function openShape(x: number, z: number): number {
  const w = SHARE;
  zoneAt(x, z, w);
  let y = 0;
  for (let i = 0; i < REGIONS; i += 1) {
    if (w[i] <= 0) continue;
    const id = REGION_IDS[i];
    const m = MIDDLES[i];
    const lx = x - m.x;
    const lz = z - m.z;
    const h =
      id === "stunt"
        ? 14 +
          5 *
            (fbm(x / 120 + 3, z / 120) - 0.5) *
            smooth(230, 330, Math.hypot(lx, lz))
        : isFar(id)
          ? FAR[id].shape(
              lx * Math.cos(ROUNDS[i]) + lz * Math.sin(ROUNDS[i]),
              lz * Math.cos(ROUNDS[i]) - lx * Math.sin(ROUNDS[i])
            )
          : SEAS[id].shape(lx, lz, Math.hypot(lx, lz));
    y += h * w[i];
  }
  y += volcano(x, z) * w[2] + peak(x, z) * w[3];
  if (w[5] > 0) {
    const b = Math.hypot(x - BOWL.x, z - BOWL.z);
    y -= BOWL.deep * smooth(BOWL.r, BOWL.r * 0.3, b) * w[5];
    const u = x - WHOOPS.x;
    const v = z - WHOOPS.z;
    y +=
      WHOOPS.high *
      (0.5 - 0.5 * Math.cos((u / WHOOPS.wave) * Math.PI * 2)) *
      smooth(WHOOPS.long / 2, WHOOPS.long / 2 - 20, Math.abs(u)) *
      smooth(WHOOPS.wide / 2 + 10, WHOOPS.wide / 2, Math.abs(v));
  }
  const r = Math.hypot(x, z);
  if (r > OPEN_EDGE - 95)
    y +=
      smooth(OPEN_EDGE - 95, OPEN_EDGE + 25, r) *
      (62 + 40 * fbm(x / 70, z / 70));
  const far = Math.hypot(x - HOME.x, z - HOME.z);
  return lerp(y, HOME.high, smooth(HOME.flat + 125, HOME.flat, far));
}
