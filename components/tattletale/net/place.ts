import { PLACES, placeOf as known } from "@/lib/tattletale/inside/places";
import type { PlaceId } from "@/lib/tattletale/inside/places/types";

/** Where a game can be played together: everywhere that there is. */
export type TogetherPlace = PlaceId;

/** Anything that isn't one of them is Gran's. */
export const placeOf = (id: string | null | undefined): TogetherPlace =>
  known(id ?? "").id;

/** Which room of the rules that is. */
export const roomIn = (place: TogetherPlace): string => PLACES[place]!.room.id;
