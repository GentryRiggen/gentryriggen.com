import type { BuildFun, BuildToys } from "./kinds";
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
import { arch, cannon, goal, hoop, lanes, trampoline } from "./stunts";
import { box, jobboard, sign, ufo } from "./wonders";

export type { ToyModel } from "./kinds";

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
export const buildFun: BuildFun = {
  trampoline,
  hoop,
  cannon,
  lanes,
  goal,
  arch,
  box,
  sign,
  jobboard,
  ufo,
};
