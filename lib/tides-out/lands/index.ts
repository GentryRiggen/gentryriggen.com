import type { Progress } from "../progress";
import { arcade } from "./arcade";
import { fair } from "./fair";
import { goat } from "./goat";
import { kitchen } from "./kitchen";
import { match } from "./match";
import { middle } from "./middle";
import { moon } from "./moon";
import { GOLD_GNOME, OOPS } from "./play";
import {
  FLAGS_TO_OPEN,
  landOf,
  type Land,
  type LandId,
  type LevelId,
  type PlaceId,
} from "./types";

export * from "./types";
export * from "./crowns";
export { levelIn } from "./play";

/** Every land there is so far, in the order they open. */
export const LANDS = [
  moon,
  match,
  kitchen,
  fair,
  goat,
  arcade,
] as readonly (Land & {
  id: LandId;
})[];
export const landAt = (id: PlaceId): Land | undefined =>
  id === "middle" ? middle : LANDS.find((l) => l.id === id);
export const levelAt = (id: LevelId) =>
  landAt(landOf(id))?.levels.find((l) => l.id === id);

type Got = Pick<Progress, "lands">;
export const flagsIn = (p: Got, id: LandId): number =>
  LANDS.find((l) => l.id === id)?.levels.filter((l) => p.lands[l.id]).length ??
  0;
export const gnomesIn = (p: Got, id: LandId): number =>
  LANDS.find((l) => l.id === id)?.levels.filter((l) => p.lands[l.id]?.gnome)
    .length ?? 0;

export const flagsEver = (p: Got): number =>
  LANDS.reduce((n, l) => n + flagsIn(p, l.id), 0);
/** How many more flags, from anywhere, before it opens. */
export const flagsToGo = (p: Got, id: LandId): number =>
  // Been there already: it stays open.
  flagsIn(p, id) > 0 ? 0 : Math.max(0, FLAGS_TO_OPEN[id] - flagsEver(p));
export const isLandOpen = (p: Got, id: LandId): boolean =>
  flagsToGo(p, id) === 0;
/** Every flag it has. */
export const isLandDone = (p: Got, id: LandId): boolean =>
  flagsIn(p, id) === landAt(id)!.levels.length;

/** What "Next!" goes to: the next without a flag, or null: all done. */
export function nextLevel(p: Got, id: LevelId): LevelId | null {
  const land = landAt(landOf(id));
  if (!land) return null;
  const at = land.levels.findIndex((l) => l.id === id);
  const n = land.levels.length;
  for (let i = 1; i < n; i += 1) {
    const l = land.levels[(at + i) % n];
    if (!p.lands[l.id]) return l.id;
  }
  return at + 1 < n ? land.levels[at + 1].id : null;
}

export const PLANET_SHUT =
  "Not yet! Win a few more flags, and that one wakes up.";
export const PLANET_OPEN = "Look up! Another planet has just woken up.";
export const ALL_FLAGS = "Every single flag! Behold, the giant golden gnome!";
export const DOWN_THERE = "Ooh! There is a whole universe down that plughole.";

/** Every sentence the lands can say, for the recordings. */
export const LAND_LINES: readonly string[] = [
  ...new Set([
    PLANET_SHUT,
    PLANET_OPEN,
    ALL_FLAGS,
    DOWN_THERE,
    GOLD_GNOME,
    ...OOPS,
    ...[middle, ...LANDS].flatMap((l) => [
      l.line,
      ...(l.says ?? []),
      ...l.levels.flatMap((v) => [
        v.line,
        ...v.won,
        ...(v.oops ?? []),
        ...(v.says ?? []),
      ]),
    ]),
  ]),
];
