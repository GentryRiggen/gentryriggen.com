import type { CarSpec } from "./kinds";
import { bigcup } from "./won/bigcup";
import { billy } from "./won/billy";
import { dodgem } from "./won/dodgem";
import { glitch } from "./won/glitch";
import { stomper } from "./won/stomper";
import { toastbird } from "./won/toastbird";

/** Never free either: one for every flag in a land (lands/prizes.ts). */
export const PRIZE_SPECS: Readonly<Record<string, CarSpec>> = {
  stomper,
  bigcup,
  toastbird,
  dodgem,
  billy,
  glitch,
};
