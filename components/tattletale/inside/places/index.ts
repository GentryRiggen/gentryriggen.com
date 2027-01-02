import { placeOf } from "@/lib/tattletale/inside/places";
import type { PlaceId } from "@/lib/tattletale/inside/places/types";
import { BAKE } from "../../rooms/real/bake";
import { fileOf } from "../../rooms/real/file";
import { BAKE as ARMOURY_BAKE } from "./armoury/bake";
import { BAKE as MUSEUM_BAKE } from "./museum/bake";
import type { PlaceLook } from "./types";

interface Shown {
  /** A real frame of the game, 3 to 2, for the title. */
  picture: string;
  /** All that draws it: never before somebody plays there. */
  load: () => Promise<PlaceLook>;
  /**
   * The address of a small picture of a thing, cut out, for the album: known
   * without any of what draws the place. With none, its name is written.
   */
  icon?: (kind: string) => string;
}

/** How each place looks: one line each. */
const SHOWN: Partial<Record<PlaceId, Shown>> = {
  gran: {
    picture: "/tattletale-houses/v1/inside.webp",
    load: () => import("./gran").then((m) => m.GRAN_LOOK),
    icon: (kind) =>
      fileOf(
        { base: "/tattletale/rooms/real/", bake: BAKE },
        `icons/${kind}.webp`
      ),
  },
  armoury: {
    picture: "/tattletale-houses/v1/armoury.webp",
    load: () => import("./armoury").then((m) => m.ARMOURY_LOOK),
    icon: (kind) =>
      fileOf(
        { base: "/tattletale/rooms/armoury/", bake: ARMOURY_BAKE },
        `icons/${kind}.webp`
      ),
  },
  museum: {
    picture: "/tattletale-houses/v1/museum.webp",
    load: () => import("./museum").then((m) => m.MUSEUM_LOOK),
    icon: (kind) =>
      fileOf(
        { base: "/tattletale/rooms/museum/", bake: MUSEUM_BAKE },
        `icons/${kind}.webp`
      ),
  },
};

const shownOf = (place: string): Shown =>
  SHOWN[placeOf(place).id] ?? SHOWN.gran!;

/** By the name of the place, or of its room. */
export const pictureOf = (place: string): string => shownOf(place).picture;
export const iconOf = (place: string, kind: string): string | null =>
  shownOf(place).icon?.(kind) ?? null;
export const loadLook = (place: string): Promise<PlaceLook> =>
  shownOf(place).load();
