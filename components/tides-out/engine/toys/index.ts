import type { BuildFun, BuildToys } from "./spec";
import {
  barrel,
  cone,
  crate,
  domino,
  flamingo,
  fridge,
  gnome,
  jelly,
  melon,
  pin,
  tyre,
} from "./skittles";

import {
  beachball,
  cow,
  dino,
  duck,
  piano,
  pizza,
  sofa,
  toilet,
} from "./oddments";

export type { ToyModel } from "./spec";

export const buildToy: BuildToys = {
  pin,
  crate,
  barrel,
  cone,
  domino,
  tyre,
  gnome,
  flamingo,
  fridge,
  jelly,
  melon,
  duck,
  piano,
  toilet,
  dino,
  cow,
  pizza,
  sofa,
  ball: beachball,
};
export const buildFun: Partial<BuildFun> = {};
