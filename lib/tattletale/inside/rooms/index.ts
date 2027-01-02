import type { Room } from "../types";
import { REAL } from "./real";

export const ROOMS: Readonly<Record<string, Room>> = {
  [REAL.id]: REAL,
};

export const roomOf = (id: string): Room => ROOMS[id] ?? REAL;
