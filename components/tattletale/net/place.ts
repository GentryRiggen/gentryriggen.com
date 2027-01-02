/** Where a game can be played together, and which room of the rules that is. */
const PLACES = { gran: "real" } as const;

export type TogetherPlace = keyof typeof PLACES;

/** Anything that isn't one of them is Gran's. */
export const placeOf = (id: string | null | undefined): TogetherPlace =>
  id && Object.prototype.hasOwnProperty.call(PLACES, id)
    ? (id as TogetherPlace)
    : "gran";

export const roomIn = (place: TogetherPlace): string => PLACES[place];
