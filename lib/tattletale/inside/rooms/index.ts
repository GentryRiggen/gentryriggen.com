import type { Room } from "../types";
import { PLAIN } from "./plain";

export const ROOMS: Readonly<Record<string, Room>> = { [PLAIN.id]: PLAIN };

export const roomOf = (id: string): Room => ROOMS[id] ?? PLAIN;
