import { pictureOf } from "../inside/places";
import { PLACES } from "@/lib/tattletale/inside/places";
import type { PlaceId } from "@/lib/tattletale/inside/places/types";
import type { HouseId } from "@/lib/tattletale/types";
import { HOUSE_WORDS } from "@/lib/tattletale/voice/aboard";
import type { HouseCue } from "@/lib/tattletale/voice/script";

/** One of the houses with six nights (hers is "house"), or a real place. */
export type FrontId = "house" | "boat" | PlaceId;
export type Side = "hide" | "seek" | "friend";

export interface Front {
  id: FrontId;
  /** Under its picture. */
  name: string;
  /** Said when it is tapped, for whoever can't read that yet. */
  said: HouseCue;
  /** Small, for the row, and large, behind all of it. */
  picture: string;
  back: string;
  /** One of the houses with six nights, which are only for hiding. */
  house?: HouseId;
}

/**
 * Taken from the game by scripts/tattletale-pictures.mjs and -front.mjs, and
 * kept for a year: one that changes needs the next folder.
 */
const SMALL = "/tattletale-houses/v1";
const FRONT = "/tattletale-front/v1";

const house = (id: FrontId, which: HouseId): Front => ({
  id,
  name: HOUSE_WORDS[which].name,
  said: `to-${id}`,
  picture: `${SMALL}/${which}.webp`,
  back: `${FRONT}/back-${id}.webp`,
  house: which,
});
const [hers, ...others] = Object.values(PLACES).map(({ id, title }): Front => ({
  id,
  name: title,
  said: `to-${id}`,
  picture: pictureOf(id),
  back: id === "gran" ? `${FRONT}/back-gran.webp` : pictureOf(id),
}));

/**
 * Where you can play, in the order the title shows it. A new place is a line
 * in the two lists of places (lib/tattletale/inside/places has how) and comes
 * here by itself. What isn't there isn't shown, and nothing is ever grey.
 */
export const FRONTS: readonly Front[] = [
  house("house", "gran"),
  hers,
  house("boat", "boat"),
  ...others,
];

/** The three ways to play. A picture each, for a tall tile and a wide one. */
export const SIDES: readonly { id: Side; name: string; said: HouseCue }[] = [
  { id: "hide", name: "Hide", said: "front-hide" },
  { id: "seek", name: "Seek", said: "front-seek" },
  { id: "friend", name: "With a friend", said: "front-friend" },
];
export const sidePicture = (id: string, is: "tall" | "wide") =>
  `${FRONT}/${id}-${is}.webp`;

export const frontOf = (id: string | null): Front | undefined =>
  FRONTS.find((f) => f.id === id);

/** Her houses only have hiding, and not everywhere is for two: her room is. */
export const frontFor = (front: Front, side: Side): Front => {
  const isThere = front.house
    ? side === "hide"
    : side !== "friend" || !PLACES[front.id as PlaceId]?.isAlone;
  return isThere ? front : frontOf("gran")!;
};

/** Where that is played, or null: here, in the house, on one of its nights. */
export function addressOf(front: Front, side: Side): string | null {
  const { id, house } = frontFor(front, side);
  if (house) return null;
  return side === "friend"
    ? `/tattletale/together?place=${id}`
    : `/tattletale/inside?place=${id}&side=${side}`;
}
