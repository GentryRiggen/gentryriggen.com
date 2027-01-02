import type { Habit, Kind } from "../types";
import BODIES from "./bodies.json";

/** What there is to be in the museum: each stands about with its own sort. */
type Body = readonly (readonly number[])[];
const bodies: Readonly<Record<string, Body>> = BODIES;

const on = (name: string, habit: Habit) => ({ name, habit });
const FLOOR: Habit = { on: ["floor", "shelf"] };
const ROUND: Habit = { ...FLOOR, isRound: true };

const ALL = {
  amphora: on("A big old jar", { ...ROUND, with: ["urn"] }),
  urn: on("An urn", { ...ROUND, with: ["amphora"] }),
  statue: on("A statue", { ...FLOOR, with: ["bust"] }),
  bust: on("A stone head", { ...FLOOR, with: ["statue"] }),
  horse: on("A horse", { ...FLOOR, with: ["elephant"] }),
  elephant: on("An elephant", { ...FLOOR, with: ["horse"] }),
  ammonite: on("An ammonite", { ...FLOOR, with: ["shell", "egg"] }),
  egg: on("A dinosaur's egg", { ...ROUND, with: ["ammonite"] }),
  shell: on("A giant shell", { ...FLOOR, with: ["ammonite"] }),
  mask: on("A golden sun", { ...FLOOR, with: ["bust"] }),
  ship: on("A little ship", { ...FLOOR, with: ["mask"] }),
  post: on("A post with a rope", ROUND),
} as const;
export type MuseumKind = keyof typeof ALL;

export const KINDS: Readonly<Record<string, Kind>> = Object.fromEntries(
  Object.entries(ALL).map(([id, { name, habit }]) => [
    id,
    { size: 1, name, habit, bodies: bodies[id] },
  ])
);
