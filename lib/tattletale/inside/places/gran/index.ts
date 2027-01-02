import { REAL, REAL_BODIES } from "../../rooms/real";
import type { Kind, Place } from "../types";
import { usual } from "../usual";
import { HABITS, INDOORS, SIZE } from "./kinds";

/** Gran's own living room and hall. */
export const GRAN: Place = {
  id: "gran",
  title: "Gran's living room",
  whole: "house",
  room: { ...REAL, isSplit: true },
  kinds: Object.fromEntries(
    INDOORS.map((k): [string, Kind] => [
      k,
      { size: SIZE[k], habit: HABITS[k], bodies: REAL_BODIES[k] },
    ])
  ),
  seeker: {
    name: "Gran",
    they: "She",
    eye: 1.45,
    walk: 0.9,
    pokes: 5,
    sense: usual,
  },
};
