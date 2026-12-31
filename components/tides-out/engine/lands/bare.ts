import { MeshStandardMaterial } from "three";
import type { SeaLook } from "../look";
import { slab } from "./gear";
import type { LandLook } from "./types";

const SKY: SeaLook = {
  zenith: 0x4f8fd0,
  horizon: 0xdfeeff,
  sun: 0xfff1d8,
  sunAt: [2.3, 0.6],
  sunPower: 3,
  sky: 0xdfeeff,
  floor: 0x9a9a8a,
  skyPower: 0.9,
  haze: 0.002,
  clouds: 0.4,
  night: 0,
  sandLow: 0x8a8a7a,
  sandHigh: 0xd8d4c4,
  stone: 0x777777,
  stoneTop: 0xaaaaaa,
  life: 0x777777,
  lifeTop: 0xaaaaaa,
  growth: 0,
  wet: 0,
  embers: 0,
  shallow: 0x3fd8c8,
  deep: 0x06506e,
  exposure: 1,
};

/** A land nobody has dressed yet, to be replaced. */
export const bareLook = (low: number, high: number): LandLook => ({
  sky: { ...SKY, sandLow: low, sandHigh: high },
  haze: 0.002,
  ground: () => new MeshStandardMaterial({ color: high, roughness: 0.9 }),
  deck: (k) => slab(k, 6, 0),
  ramps: [0xf2571a, 0xfff3dc],
  models: {},
});
