import type { CarSpec } from "./kinds";
import { boneshaker } from "./earned/boneshaker";
import { chariot } from "./earned/chariot";
import { jumpjet } from "./earned/jumpjet";
import { nugget } from "./earned/nugget";
import { kingcrab } from "./earned/kingcrab";

/** Never free: each is found in five pieces, in one far place. */
export const EARNED_SPECS: Readonly<Record<string, CarSpec>> = {
  boneshaker,
  chariot,
  jumpjet,
  kingcrab,
  nugget,
};
