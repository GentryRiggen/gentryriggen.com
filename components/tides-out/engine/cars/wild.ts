import type { CarSpec } from "./kinds";
import { pirate } from "./wild/pirate";
import { rex } from "./wild/rex";
import { rocket } from "./wild/rocket";
import { saucer } from "./wild/saucer";
import { sub } from "./wild/sub";
import { titanic } from "./wild/titanic";
import { toilet } from "./wild/toilet";

/** Nothing you'd meet anywhere. */
export const WILD_CARS: Readonly<Record<string, CarSpec>> = {
  pirate,
  rex,
  rocket,
  saucer,
  sub,
  toilet,
  titanic,
};
