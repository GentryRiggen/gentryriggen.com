import type { Place } from "../types";
import { clearly } from "../usual";
import { among, prowl } from "./somebody";
import { HALL } from "./hall";
import { KINDS } from "./kinds";
import { puppyOf, think } from "./puppy";
import { begin, caught, HIS_WALK, isTold, tell, turn } from "./sneak";

/**
 * The museum at night, and Bones, who has come down off his stand. He only
 * sees what moves: `sneak.ts` is the rule, `puppy.ts` is him.
 */
export const MUSEUM: Place = {
  id: "museum",
  title: "The museum",
  whole: "museum",
  isAlone: true,
  room: {
    ...HALL,
    view: { at: [7, 1.7, 4.2], far: 17.5, turn: 0, tilt: 0.46, most: 19 },
  },
  kinds: KINDS,
  seeker: {
    name: "Bones",
    they: "He",
    eye: 1.75,
    walk: HIS_WALK,
    pokes: 5,
    // It is only what moves that he sees.
    sense: (about) => (about.thing.isStirring ? 4 * clearly(about) : 0),
    think,
    doing: (mind) => puppyOf(mind).mood,
    asYou: { eye: 1.75, walk: 2.1 },
  },
  rules: { count: 2.9, seek: 240, extra: 0, noises: 0, hasHunch: false },
  tuck: among,
  hides: { act: prowl, rules: { seek: 100 } },
  begin,
  turn,
  caught,
  tell,
  isExtra: isTold,
};
