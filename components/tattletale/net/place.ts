import { PLACES, placeOf as known } from "@/lib/tattletale/inside/places";
import type { PlaceId } from "@/lib/tattletale/inside/places/types";

/** Where a game can be played together. */
export type TogetherPlace = PlaceId;

/** Anything that isn't one of them, or is for one alone, is Gran's. */
export const placeOf = (id: string | null | undefined): TogetherPlace => {
  const place = known(id ?? "");
  return place.isAlone ? "gran" : place.id;
};

/** Which room of the rules that is. */
export const roomIn = (place: TogetherPlace): string => PLACES[place]!.room.id;
