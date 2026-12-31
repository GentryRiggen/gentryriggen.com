import type { Land, Level, LevelId } from "../types";
import { catWorld, cerealWorld } from "./bowl";
import { eggWorld, peaWorld } from "./chase";
import { chopWorld, toastWorld } from "./cook";
import { tableWorld } from "./place";
import { live, type KitchenWorld } from "./table";
import {
  CAT,
  CEREAL,
  CHOP,
  EGG,
  LAND_LINE,
  OOPS,
  PEA,
  PLACE,
  saidIn,
  TOAST,
} from "./words";

export type { KitchenWorld } from "./table";

const level = (
  n: 1 | 2 | 3 | 4 | 5 | 6,
  name: string,
  words: { line: string; won: readonly string[] },
  world: (seed: number) => KitchenWorld,
  more: Partial<Level> = {}
): Level => ({
  id: `kitchen-${n}` as LevelId,
  name,
  line: words.line,
  won: words.won,
  wonk: null,
  quick: 20,
  world,
  step: live,
  says: saidIn(words),
  oops: OOPS,
  ...more,
});

export const kitchen: Land = {
  id: "kitchen",
  name: "The Giant's Kitchen",
  line: LAND_LINE,
  weight: 1,
  world: tableWorld,
  step: live,
  says: saidIn(PLACE),
  levels: [
    level(1, "Give peas a chance", PEA, peaWorld, { quick: 17 }),
    level(2, "Car-ton of eggs", EGG, eggWorld, { quick: 18 }),
    level(3, "Toast of the town", TOAST, toastWorld, { quick: 24 }),
    level(4, "Chop chop!", CHOP, chopWorld, { quick: 22, wonk: "carrot" }),
    level(5, "Cereal offender", CEREAL, cerealWorld, { quick: 20 }),
    level(6, "The hairy hills", CAT, catWorld, { quick: 17 }),
  ],
};
