import type { LookMaker } from "../engine/look";
import { REAL_LOOK } from "../../rooms/real/look";
import { PLAIN } from "./plain";

/** How each room is drawn, by the name that the rules have for it. */
const LOOKS: Record<string, LookMaker> = {
  plain: PLAIN,
  real: REAL_LOOK,
};

export const lookOf = (room: string): LookMaker => LOOKS[room] ?? PLAIN;
