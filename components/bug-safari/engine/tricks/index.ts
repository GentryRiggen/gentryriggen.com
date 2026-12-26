/** Every trick that is ready to play, by its id. */
import type { TrickId } from "@/lib/bug-safari/tricks";
import { trickMode, type MakeTrick, type TrickOptions } from "./base";
import { dip } from "./dip";
import { flash } from "./flash";
import { fwoop } from "./fwoop";
import { lamp } from "./lamp";
import { purple } from "./purple";
import { seek } from "./seek";
import { shake } from "./shake";
import { stomp } from "./stomp";

const MAKE: Partial<Record<TrickId, MakeTrick>> = {
  shake,
  stomp,
  dip,
  lamp,
  flash,
  fwoop,
  purple,
  seek,
};

export function createTrick(options: TrickOptions) {
  return trickMode(options, MAKE[options.trick] ?? shake);
}
