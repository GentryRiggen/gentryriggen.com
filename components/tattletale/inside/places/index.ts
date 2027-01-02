import { placeOf } from "@/lib/tattletale/inside/places";
import type { PlaceId } from "@/lib/tattletale/inside/places/types";
import type { PlaceLook } from "./types";

interface Shown {
  /** A real frame of the game, 3 to 2, for the title. */
  picture: string;
  /** All that draws it: never before somebody plays there. */
  load: () => Promise<PlaceLook>;
}

/** How each place looks: one line each. */
const SHOWN: Partial<Record<PlaceId, Shown>> = {
  gran: {
    picture: "/tattletale-houses/v1/inside.webp",
    load: () => import("./gran").then((m) => m.GRAN_LOOK),
  },
  armoury: {
    picture: "/tattletale-houses/v1/armoury.webp",
    load: () => import("./armoury").then((m) => m.ARMOURY_LOOK),
  },
};

const shownOf = (place: string): Shown =>
  SHOWN[placeOf(place).id] ?? SHOWN.gran!;

/** By the name of the place, or of its room. */
export const pictureOf = (place: string): string => shownOf(place).picture;
export const loadLook = (place: string): Promise<PlaceLook> =>
  shownOf(place).load();
