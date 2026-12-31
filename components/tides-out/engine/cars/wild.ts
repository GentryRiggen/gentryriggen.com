import type { CarSpec } from "./kinds";
import { banana } from "./wild/banana";
import { burger } from "./wild/burger";
import { croc } from "./wild/croc";
import { dragon } from "./wild/dragon";
import { guitar } from "./wild/guitar";
import { pirate } from "./wild/pirate";
import { rex } from "./wild/rex";
import { rocket } from "./wild/rocket";
import { saucer } from "./wild/saucer";
import { skate } from "./wild/skate";
import { sub } from "./wild/sub";
import { titanic } from "./wild/titanic";
import { toilet } from "./wild/toilet";
import { train } from "./wild/train";
import { trolley } from "./wild/trolley";

/** Nothing you'd meet anywhere. */
export const WILD_CARS: Readonly<Record<string, CarSpec>> = {
  banana,
  burger,
  croc,
  dragon,
  guitar,
  pirate,
  rex,
  rocket,
  saucer,
  skate,
  sub,
  toilet,
  titanic,
  train,
  trolley,
};
