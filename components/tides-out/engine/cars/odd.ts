import { bathtub } from "./odd/bathtub";
import { digger } from "./odd/digger";
import { hotdog } from "./odd/hotdog";
import { quack } from "./odd/quack";
import { rover } from "./odd/rover";
import { shark } from "./odd/shark";
import type { CarSpec } from "./kinds";

/** Diggers, beasts, bathtubs. */
export const ODD_CARS: Readonly<Record<string, CarSpec>> = {
  digger,
  rover,
  shark,
  quack,
  bathtub,
  hotdog,
};
