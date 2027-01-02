import { hasOwn } from "@/lib/game-kit/compat";
import type { Room } from "../types";
import { ARMOURY_PLACE } from "./armoury";
import { GRAN } from "./gran";
import { MUSEUM } from "./museum";
import type { Place, PlaceId } from "./types";

/** Everywhere there is, in the order of the title: one line each. */
export const PLACES: Partial<Record<PlaceId, Place>> = {
  gran: GRAN,
  armoury: ARMOURY_PLACE,
  museum: MUSEUM,
};

const all = Object.values(PLACES);
/** By its own name, or by its room's. */
const byName = new Map(
  all.flatMap((p) => [
    [p.id as string, p],
    [p.room.id, p],
  ])
);

export const isPlace = (id: string): boolean => byName.has(id);
/** Anything that isn't one of them is Gran's. */
export const placeOf = (id: string): Place => byName.get(id) ?? GRAN;
export const roomOf = (id: string): Room => placeOf(id).room;

/** Something that somebody can be there. */
export const isKindIn = (where: string, v: unknown): v is string =>
  typeof v === "string" && hasOwn(placeOf(where).kinds, v);
