import type { Progress } from "../progress";
import { kitchen } from "./kitchen";
import { moon } from "./moon";
import { GOLD_GNOME, OOPS } from "./play";
import {
  FLAGS_TO_OPEN,
  LAND_IDS,
  landOf,
  type Land,
  type LandId,
  type LevelId,
} from "./types";

export * from "./types";
export { levelIn } from "./play";

/** Every land there is so far, in the order the road goes. */
export const LANDS: readonly Land[] = [moon, kitchen];
export const landAt = (id: LandId): Land | undefined =>
  LANDS.find((l) => l.id === id);
export const levelAt = (id: LevelId) =>
  landAt(landOf(id))?.levels.find((l) => l.id === id);

/** The one after it on the road, if it has been built. */
export const landAfter = (id: LandId): Land | undefined =>
  LANDS[LANDS.findIndex((l) => l.id === id) + 1];

type Got = Pick<Progress, "lands">;
export const flagsIn = (p: Got, id: LandId): number =>
  LANDS.find((l) => l.id === id)?.levels.filter((l) => p.lands[l.id]).length ??
  0;
export const gnomesIn = (p: Got, id: LandId): number =>
  LANDS.find((l) => l.id === id)?.levels.filter((l) => p.lands[l.id]?.gnome)
    .length ?? 0;

/** The first is open from the start; three flags open each one after. */
export function isLandOpen(p: Got, id: LandId): boolean {
  const i = LAND_IDS.indexOf(id);
  const before = LANDS[LANDS.findIndex((l) => l.id === id) - 1];
  // Been there already: it stays open.
  if (i === 0 || !before || flagsIn(p, id) > 0) return true;
  return flagsIn(p, before.id) >= FLAGS_TO_OPEN;
}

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

export const NEXT_DOOR_SHUT = "Three flags, and this door opens. Off you pop!";
export const NEXT_DOOR_SOON = "Something is coming. We are still hammering.";
export const ALL_SIX = "All six flags! Behold, the giant golden gnome!";
export const DOOR_IN_SAND = "A door? In the sand? How did that get here?";

/** Every sentence the lands can say, for the recordings. */
export const LAND_LINES: readonly string[] = [
  ...new Set([
    NEXT_DOOR_SHUT,
    NEXT_DOOR_SOON,
    ALL_SIX,
    DOOR_IN_SAND,
    GOLD_GNOME,
    ...OOPS,
    ...LANDS.flatMap((l) => [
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
