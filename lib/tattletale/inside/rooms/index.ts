import type { Room } from "../types";
import { PLAIN } from "./plain";
import { REAL } from "./real";

export const ROOMS: Readonly<Record<string, Room>> = {
  [PLAIN.id]: PLAIN,
  [REAL.id]: REAL,
};

export const roomOf = (id: string): Room => ROOMS[id] ?? PLAIN;
