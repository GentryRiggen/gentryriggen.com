import type { HouseId } from "@/lib/tattletale/types";
import { HOUSE_WORDS } from "@/lib/tattletale/voice/aboard";
import type { HouseCue } from "@/lib/tattletale/voice/script";

/**
 * Where you can play: one row for each, in the order the title shows them. A
 * place is in here when it can be played, and not before: what isn't there
 * isn't shown, and nothing is ever grey.
 */
export type FrontId = "house" | "gran" | "boat" | "museum" | "armoury";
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

export const FRONTS: readonly Front[] = [
  {
    id: "house",
    name: HOUSE_WORDS.gran.name,
    said: "to-house",
    picture: `${SMALL}/gran.webp`,
    back: `${FRONT}/back-house.webp`,
    house: "gran",
  },
  {
    id: "gran",
    name: "Gran's living room",
    said: "to-gran",
    picture: `${SMALL}/inside.webp`,
    back: `${FRONT}/back-gran.webp`,
  },
  {
    id: "boat",
    name: HOUSE_WORDS.boat.name,
    said: "to-boat",
    picture: `${SMALL}/boat.webp`,
    back: `${FRONT}/back-boat.webp`,
    house: "boat",
  },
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

/** Her houses only have hiding: for the rest it is her living room. */
export const frontFor = (front: Front, side: Side): Front =>
  front.house && side !== "hide" ? frontOf("gran")! : front;

/** Where that is played, or null: here, in the house, on one of its nights. */
export function addressOf(front: Front, side: Side): string | null {
  const { id, house } = frontFor(front, side);
  if (house) return null;
  return side === "friend"
    ? `/tattletale/together?place=${id}`
    : `/tattletale/inside?place=${id}&side=${side}`;
}
