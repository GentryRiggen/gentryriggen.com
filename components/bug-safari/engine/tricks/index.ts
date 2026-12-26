/** Every trick that is ready to play, by its id. */
import type { TrickId } from "@/lib/bug-safari/tricks";
import { trickMode, type MakeTrick, type TrickOptions } from "./base";
import { dance } from "./dance";
import { flash } from "./flash";
import { seek } from "./seek";
import { shake } from "./shake";
import { snack } from "./snack";
import { stomp } from "./stomp";

const MAKE: Partial<Record<TrickId, MakeTrick>> = {
  shake,
  stomp,
  flash,
  seek,
  snack,
  dance,
};

export function createTrick(options: TrickOptions) {
  return trickMode(options, MAKE[options.trick] ?? shake);
}
