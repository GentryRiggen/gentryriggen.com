import { BoxGeometry, MeshStandardMaterial } from "three";
import type { SeaLook } from "../../look";
import type { LandLook } from "../types";
import { KitchenView } from "./live";
import { room } from "./room";
import * as T from "./things";

/** Morning in the giant's kitchen: sun in at the window, a checked cloth. */
const SKY: SeaLook = {
  zenith: 0xdcecff,
  horizon: 0xf4ecdf,
  sun: 0xffefd6,
  sunAt: [4.1, 0.52],
  sunPower: 3.7,
  sky: 0xe6f1ff,
  floor: 0xd9a98a,
  skyPower: 1.05,
  haze: 0,
  clouds: 0,
  night: 0,
  sandLow: 0xe9c9a0,
  sandHigh: 0xfff1d6,
  stone: 0xb9783f,
  stoneTop: 0xe0a866,
  life: 0xd6262b,
  lifeTop: 0xfff6e6,
  growth: 0,
  wet: 0,
  embers: 0,
  shallow: 0x3fd8c8,
  deep: 0x06506e,
  exposure: 1.12,
};

export const kitchenLook: LandLook = {
  sky: SKY,
  haze: 0,
  backdrop: room,
  // The table is drawn by `extra`: no grid and no decks here.
  ground: () => new MeshStandardMaterial(),
  deck: () => new BoxGeometry(1, 1, 1),
  ramps: [0x1fa6a0, 0xfff3dc],
  models: {},
  toys: {
    pizza: T.plate,
    crate: T.sugar,
    melon: T.pea,
    tyre: T.loop,
    barrel: T.pot,
    domino: T.biscuit,
  },
  extra: (o) => new KitchenView(o),
};
