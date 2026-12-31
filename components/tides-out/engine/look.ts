import { Color, Vector3 } from "three";
import { REGION_IDS, type RegionId } from "@/lib/tides-out/regions";

/** How each sea is lit and coloured. Colours are sRGB hex. */
export interface SeaLook {
  /** Straight up, and along the horizon (the haze is the same). */
  zenith: number;
  horizon: number;
  sun: number;
  /** Round (radians) and up (0 to 1). */
  sunAt: readonly [number, number];
  sunPower: number;
  /** Light from the sky and off the ground. */
  sky: number;
  floor: number;
  skyPower: number;
  haze: number;
  clouds: number;
  /** Stars and northern lights. */
  night: number;
  sandLow: number;
  sandHigh: number;
  stone: number;
  stoneTop: number;
  /** What grows over it, or lies on it, and how much. */
  life: number;
  lifeTop: number;
  growth: number;
  /** Wet shine: how much of the ground has it. */
  wet: number;
  /** Glowing cracks in the ground. */
  embers: number;
  shallow: number;
  deep: number;
  exposure: number;
}

export const LOOKS: Readonly<Record<RegionId, SeaLook>> = {
  coral: {
    zenith: 0x1c74c4,
    horizon: 0xffcf9a,
    sun: 0xffd08e,
    sunAt: [2.45, 0.34],
    sunPower: 4.6,
    sky: 0xbfe0f5,
    floor: 0xc98d55,
    skyPower: 0.8,
    haze: 0.00095,
    clouds: 0.55,
    night: 0,
    sandLow: 0xc08a55,
    sandHigh: 0xf0cd92,
    stone: 0x7d5f52,
    stoneTop: 0xc09a78,
    life: 0x47704a,
    lifeTop: 0xc4607a,
    growth: 0.62,
    wet: 0.55,
    embers: 0,
    shallow: 0x3fd8c8,
    deep: 0x06506e,
    exposure: 0.98,
  },
  wrecks: {
    zenith: 0x3d6f7c,
    horizon: 0xf0cd9c,
    sun: 0xffe0a8,
    sunAt: [3.6, 0.24],
    sunPower: 3.9,
    sky: 0xb4cfcc,
    floor: 0x7a6a4c,
    skyPower: 1,
    haze: 0.0016,
    clouds: 0.85,
    night: 0,
    sandLow: 0x6d6050,
    sandHigh: 0xc2a27c,
    stone: 0x4b4a42,
    stoneTop: 0x9a8a72,
    life: 0x5d6a4a,
    lifeTop: 0x8a4a24,
    growth: 0.42,
    wet: 0.85,
    embers: 0,
    shallow: 0x5fae98,
    deep: 0x0c3b42,
    exposure: 1,
  },
  smokers: {
    zenith: 0x3b2355,
    horizon: 0xff8a4c,
    sun: 0xffa45c,
    sunAt: [2.9, 0.17],
    sunPower: 3.7,
    sky: 0xb287b8,
    floor: 0x8a3a22,
    skyPower: 0.95,
    haze: 0.0017,
    clouds: 0.75,
    night: 0.12,
    sandLow: 0x3a2f35,
    sandHigh: 0x6e5a58,
    stone: 0x231f26,
    stoneTop: 0x54474a,
    life: 0xc9a63a,
    lifeTop: 0x8a3b26,
    growth: 0.42,
    wet: 0.3,
    embers: 1,
    shallow: 0x46b6b0,
    deep: 0x1a2c4e,
    exposure: 1.02,
  },
  ice: {
    zenith: 0x3e8fd0,
    horizon: 0xf6e3ea,
    sun: 0xfff0d2,
    sunAt: [2.1, 0.27],
    sunPower: 3.1,
    sky: 0xcfe6ff,
    floor: 0x9fc6de,
    skyPower: 1.1,
    haze: 0.0015,
    clouds: 0.4,
    night: 0.0,
    sandLow: 0xbcd6e4,
    sandHigh: 0xf4f8fb,
    stone: 0x5b7c94,
    stoneTop: 0xc3dbe8,
    life: 0x7fc4e2,
    lifeTop: 0xeaf6ff,
    growth: 0.3,
    wet: 0.25,
    embers: 0,
    shallow: 0x7fe0ea,
    deep: 0x0d5a8a,
    exposure: 0.86,
  },
  trench: {
    zenith: 0x050b1e,
    horizon: 0x15405c,
    sun: 0x9fc4ff,
    sunAt: [2.6, 0.5],
    sunPower: 1.25,
    sky: 0x4b7fb0,
    floor: 0x123244,
    skyPower: 1.5,
    haze: 0.0026,
    clouds: 0.1,
    night: 1,
    sandLow: 0x24364a,
    sandHigh: 0x4a6076,
    stone: 0x172230,
    stoneTop: 0x3a4d63,
    life: 0x1f8f8a,
    lifeTop: 0x7a3fb0,
    growth: 0.5,
    wet: 0.7,
    embers: 0,
    shallow: 0x1f7f92,
    deep: 0x04182c,
    exposure: 1.42,
  },
  // Candy colours under a big blue sky.
  stunt: {
    zenith: 0x1768d8,
    horizon: 0xffd9c4,
    sun: 0xffe2b0,
    sunAt: [2.3, 0.42],
    sunPower: 4.5,
    sky: 0xc4dcff,
    floor: 0xd8a070,
    skyPower: 0.95,
    haze: 0.0009,
    clouds: 0.5,
    night: 0,
    sandLow: 0xdc9a62,
    sandHigh: 0xffdfae,
    stone: 0x9c4a5c,
    stoneTop: 0xf0a274,
    life: 0x2fa7a0,
    lifeTop: 0xe8629a,
    growth: 0.34,
    wet: 0.3,
    embers: 0,
    shallow: 0x3fd8d0,
    deep: 0x0a4f8e,
    exposure: 0.95,
  },
};

const HUES = ["zenith", "horizon", "sun", "sky", "floor", "sandHigh"] as const;
const SIZES = [
  "sunPower",
  "skyPower",
  "haze",
  "clouds",
  "night",
  "exposure",
] as const;
type Hue = (typeof HUES)[number];
type Size = (typeof SIZES)[number];

/** Where the light comes from. */
export const sunDirection = (look: Pick<SeaLook, "sunAt">): Vector3 => {
  const [a, up] = look.sunAt;
  const flat = Math.sqrt(1 - up * up);
  return new Vector3(Math.cos(a) * flat, up, Math.sin(a) * flat);
};

/**
 * The light and the sky where she is, going over from one place's to the
 * next's as she crosses between them.
 */
export class Mood implements Record<Hue, Color>, Record<Size, number> {
  readonly zenith = new Color();
  readonly horizon = new Color();
  readonly sun = new Color();
  readonly sky = new Color();
  readonly floor = new Color();
  readonly sandHigh = new Color();
  sunPower = 1;
  skyPower = 1;
  haze = 0;
  clouds = 0;
  night = 0;
  exposure = 1;
  readonly sunWay = new Vector3();
  private readonly parts: {
    hues: Record<Hue, Color>;
    look: SeaLook;
    way: Vector3;
  }[];

  constructor(
    ids: readonly RegionId[] = REGION_IDS,
    /** Or a look of its own: a land's. */
    looks: readonly SeaLook[] = ids.map((id) => LOOKS[id])
  ) {
    this.parts = looks.map((look) => ({
      look,
      way: sunDirection(look),
      hues: Object.fromEntries(
        HUES.map((h) => [h, new Color(look[h])])
      ) as Record<Hue, Color>,
    }));
  }

  /** `share` adds up to 1. */
  mix(share: ArrayLike<number>): void {
    for (const h of HUES) this[h].setRGB(0, 0, 0);
    for (const s of SIZES) this[s] = 0;
    this.sunWay.set(0, 0, 0);
    this.parts.forEach((p, i) => {
      const k = share[i];
      if (k <= 0) return;
      for (const h of HUES) {
        const c = p.hues[h];
        const to = this[h];
        to.setRGB(to.r + c.r * k, to.g + c.g * k, to.b + c.b * k);
      }
      for (const s of SIZES) this[s] += p.look[s] * k;
      this.sunWay.addScaledVector(p.way, k);
    });
    this.sunWay.normalize();
  }
}
