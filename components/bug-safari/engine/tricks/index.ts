/** Every trick that is ready to play, by its id. */
import type { TrickId } from "@/lib/bug-safari/tricks";
import { trickMode, type MakeTrick, type TrickOptions } from "./base";
import { dance } from "./dance";
import { dip } from "./dip";
import { eyes } from "./eyes";
import { flash } from "./flash";
import { fwoop } from "./fwoop";
import { lamp } from "./lamp";
import { purple } from "./purple";
import { seek } from "./seek";
import { shake } from "./shake";
import { snack } from "./snack";
import { stomp } from "./stomp";

const MAKE: Record<TrickId, MakeTrick> = {
  dance,
  dip,
  eyes,
  flash,
  fwoop,
  lamp,
  purple,
  seek,
  shake,
  snack,
  stomp,
};

export function createTrick(options: TrickOptions) {
  return trickMode(options, MAKE[options.trick]);
}
