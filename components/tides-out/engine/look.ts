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
  /** The sand road here: its packed sand, and how much its edges glow. */
  road?: number;
  roadGlow?: number;
  shallow: number;
  deep: number;
  exposure: number;
}

export const LOOKS: Readonly<Record<RegionId, SeaLook>> = {
  coral: {
    zenith: 0x0c5fc0,
    horizon: 0xe9ddcc,
    sun: 0xffe2b8,
    sunAt: [2.45, 0.36],
    sunPower: 4.3,
    sky: 0xa9d2f2,
    floor: 0xc98d55,
    skyPower: 0.75,
    haze: 0.00085,
    clouds: 0.6,
    night: 0,
    sandLow: 0xd0a578,
    sandHigh: 0xf0d6ae,
    stone: 0x8a5c48,
    stoneTop: 0xd9a778,
    life: 0x4f8060,
    lifeTop: 0xd4687a,
    growth: 0.5,
    wet: 0.55,
    embers: 0,
    road: 0xb08458,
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
    road: 0xcdb892,
    shallow: 0x5fae98,
    deep: 0x0c3b42,
    exposure: 1,
  },
  smokers: {
    zenith: 0x4a2f7a,
    horizon: 0xf0935c,
    sun: 0xffb878,
    sunAt: [2.9, 0.24],
    sunPower: 4.6,
    sky: 0xb79ad6,
    floor: 0x8a4a34,
    skyPower: 1.3,
    haze: 0.0017,
    clouds: 0.75,
    night: 0.12,
    sandLow: 0x4c4248,
    sandHigh: 0x8b7670,
    stone: 0x332c36,
    stoneTop: 0x7a6465,
    life: 0xc9a63a,
    lifeTop: 0x8a3b26,
    growth: 0.42,
    wet: 0.3,
    embers: 1,
    road: 0xa39c98,
    shallow: 0x46b6b0,
    deep: 0x1a2c4e,
    exposure: 1.18,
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
    road: 0x8fb9d2,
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
    sandLow: 0x33475c,
    sandHigh: 0x647a8e,
    stone: 0x172230,
    stoneTop: 0x3a4d63,
    life: 0x1f8f8a,
    lifeTop: 0x7a3fb0,
    growth: 0.5,
    wet: 0.7,
    embers: 0,
    road: 0x5d7890,
    roadGlow: 1,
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
    road: 0xc27c4a,
    shallow: 0x3fd8d0,
    deep: 0x0a4f8e,
    exposure: 0.95,
  },
  // The far ones. A wide pale desert, and nothing in the sky but sky.
  airport: {
    zenith: 0x2f74c4,
    horizon: 0xf4e7cf,
    sun: 0xfff0cf,
    sunAt: [2.2, 0.46],
    sunPower: 4.4,
    sky: 0xbcd8f4,
    floor: 0xcfae7c,
    skyPower: 0.85,
    haze: 0.0009,
    clouds: 0.3,
    night: 0,
    sandLow: 0xc9b183,
    sandHigh: 0xf3e6c4,
    stone: 0x8c7a5c,
    stoneTop: 0xd3bd92,
    life: 0x8f9a5a,
    lifeTop: 0xc9a254,
    growth: 0.22,
    wet: 0.12,
    embers: 0,
    road: 0x9a917f,
    shallow: 0x4fd0c4,
    deep: 0x0a4a6e,
    exposure: 0.95,
  },
  // Sea-green light, rose marble.
  city: {
    zenith: 0x146a7e,
    horizon: 0xcdeedd,
    sun: 0xfff2c8,
    sunAt: [2.7, 0.4],
    sunPower: 3.8,
    sky: 0x9fe0d4,
    floor: 0x7fa892,
    skyPower: 1.05,
    haze: 0.0013,
    clouds: 0.35,
    night: 0,
    sandLow: 0x86b09c,
    sandHigh: 0xdcecd0,
    stone: 0x9a7f80,
    stoneTop: 0xe9d3c6,
    life: 0x1f8a78,
    lifeTop: 0xd77fa8,
    growth: 0.55,
    wet: 0.8,
    embers: 0,
    road: 0xe4d2bd,
    shallow: 0x4fe0c0,
    deep: 0x07505a,
    exposure: 0.98,
  },
  // A hot old valley, late in the day.
  bones: {
    zenith: 0x4a78a0,
    horizon: 0xf6d59a,
    sun: 0xffd48c,
    sunAt: [3.3, 0.3],
    sunPower: 4.4,
    sky: 0xd8cfae,
    floor: 0xa9743c,
    skyPower: 0.9,
    haze: 0.0013,
    clouds: 0.6,
    night: 0,
    sandLow: 0xa5743f,
    sandHigh: 0xe6bd7c,
    stone: 0x6d4a30,
    stoneTop: 0xc58f55,
    life: 0x4f7a34,
    lifeTop: 0x9db04a,
    growth: 0.62,
    wet: 0.3,
    embers: 0,
    road: 0xdcc096,
    shallow: 0x5ec6a4,
    deep: 0x10485a,
    exposure: 0.97,
  },
  // The best day at the beach there ever was.
  castle: {
    zenith: 0x0f6fe0,
    horizon: 0xd8f0f4,
    sun: 0xfff0c4,
    sunAt: [2.4, 0.5],
    sunPower: 4.6,
    sky: 0xb6e2ff,
    floor: 0xe0b46a,
    skyPower: 0.95,
    haze: 0.0008,
    clouds: 0.55,
    night: 0,
    sandLow: 0xe2b35e,
    sandHigh: 0xffe7a6,
    stone: 0xb9803c,
    stoneTop: 0xf0c878,
    life: 0x3fa6a8,
    lifeTop: 0xf08a7a,
    growth: 0.2,
    wet: 0.5,
    embers: 0,
    road: 0xc9924a,
    shallow: 0x3fe0dc,
    deep: 0x0a5a9a,
    exposure: 0.93,
  },
  // Red rock under an orange sky.
  canyon: {
    zenith: 0x3a5a9c,
    horizon: 0xffb27a,
    sun: 0xffc48a,
    sunAt: [2.9, 0.3],
    sunPower: 4.6,
    sky: 0xe0b8a4,
    floor: 0xa04a28,
    skyPower: 0.95,
    haze: 0.0011,
    clouds: 0.45,
    night: 0,
    sandLow: 0xa8522e,
    sandHigh: 0xe8935a,
    stone: 0x7a2f1e,
    stoneTop: 0xd9794a,
    life: 0x6d7d3c,
    lifeTop: 0xc9a040,
    growth: 0.25,
    wet: 0.08,
    embers: 0,
    road: 0xdca678,
    shallow: 0x4fc0b0,
    deep: 0x123f5c,
    exposure: 0.97,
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
