import type { SeaLook } from "../../look";
import { slab } from "../gear";
import type { LandLook } from "../types";
import { parkFloor } from "./ground";
import { MatchView } from "./live";
import { parkModels } from "./models";

/** Late on a summer's afternoon, with everybody there. */
const SKY: SeaLook = {
  zenith: 0x2f7fd0,
  horizon: 0xffe0b0,
  sun: 0xffd9a0,
  sunAt: [2.42, 0.4],
  sunPower: 4.4,
  sky: 0xbcdcf6,
  floor: 0x7f9a4c,
  skyPower: 0.95,
  haze: 0.0009,
  clouds: 0.55,
  night: 0,
  sandLow: 0x6a8a3c,
  sandHigh: 0xb8c878,
  stone: 0x8a8a7a,
  stoneTop: 0xcfcab4,
  life: 0x4f8a3a,
  lifeTop: 0x9ab84a,
  growth: 0,
  wet: 0,
  embers: 0,
  shallow: 0x3fd8c8,
  deep: 0x06506e,
  exposure: 1.02,
};

export const matchLook: LandLook = {
  sky: SKY,
  haze: 0.0009,
  ground: parkFloor,
  deck: (k) => slab(k, 6, 0),
  ramps: [0xd3202c, 0xfff3dc],
  models: parkModels,
  extra: (o) => new MatchView(o),
};
