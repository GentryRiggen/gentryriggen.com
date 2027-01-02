import type { Bench } from "./hull";
import { buildLower } from "./lower";
import { buildMain } from "./main";
import { buildRims } from "./panes";
import { buildTop } from "./top";

/** Everything in the rooms that is screwed down. */
export function buildRooms(b: Bench): void {
  buildLower(b);
  buildMain(b);
  buildTop(b);
  b.solid.take(buildRims());
}
