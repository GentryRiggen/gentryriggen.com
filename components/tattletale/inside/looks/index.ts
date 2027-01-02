import { REAL_LOOK } from "../../rooms/real/look";
import type { LookMaker } from "../engine/look";

/** How each room is drawn, by the name that the rules have for it. */
const LOOKS: Readonly<Record<string, LookMaker>> = { real: REAL_LOOK };

export const lookOf = (room: string): LookMaker => LOOKS[room] ?? REAL_LOOK;
