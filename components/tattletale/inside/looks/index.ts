import type { LookMaker } from "../engine/look";
import { PLAIN } from "./plain";

/** How each room is drawn, by the name that the rules have for it. */
const LOOKS: Record<string, LookMaker> = { plain: PLAIN };

export const lookOf = (room: string): LookMaker => LOOKS[room] ?? PLAIN;
