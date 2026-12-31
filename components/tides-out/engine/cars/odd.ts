import { digger } from "./odd/digger";
import { quack } from "./odd/quack";
import { rover } from "./odd/rover";
import { shark } from "./odd/shark";
import type { CarSpec } from "./spec";

/** Diggers, beasts, bathtubs. */
export const ODD_CARS: Readonly<Record<string, CarSpec>> = {
  digger,
  rover,
  shark,
  quack,
};
