import type { SeaId } from "@/lib/tides-out/ids";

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

export const LOOKS: Readonly<Record<SeaId, SeaLook>> = {
  coral: {
    zenith: 0x2f86c9,
    horizon: 0xffd9a8,
    sun: 0xffdca6,
    sunAt: [2.45, 0.34],
    sunPower: 3.9,
    sky: 0xbfe0f5,
    floor: 0xc98d55,
    skyPower: 1.05,
    haze: 0.00125,
    clouds: 0.55,
    night: 0,
    sandLow: 0xc08a55,
    sandHigh: 0xf0cd92,
    stone: 0x7d5f52,
    stoneTop: 0xc09a78,
    life: 0x2f8a72,
    lifeTop: 0xd9577a,
    growth: 0.55,
    wet: 0.55,
    embers: 0,
    shallow: 0x3fd8c8,
    deep: 0x06506e,
    exposure: 0.98,
  },
  wrecks: {
    zenith: 0x3d6f7c,
    horizon: 0xe3cfa0,
    sun: 0xffe0a8,
    sunAt: [3.6, 0.24],
    sunPower: 3.4,
    sky: 0xb4cfcc,
    floor: 0x7a6a4c,
    skyPower: 1,
    haze: 0.0021,
    clouds: 0.85,
    night: 0,
    sandLow: 0x6f6448,
    sandHigh: 0xb09a6c,
    stone: 0x4b4a42,
    stoneTop: 0x8b8468,
    life: 0x55663a,
    lifeTop: 0x8a4a24,
    growth: 0.6,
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
    skyPower: 0.85,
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
    exposure: 1.25,
  },
};
