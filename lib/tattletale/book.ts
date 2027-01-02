import { HOUSE_IDS, HOUSES } from "./house";
import { PLACES } from "./inside/places";
import type { HouseId, KindId, Round } from "./types";

/**
 * The one album of the whole game: everything you have been, in every place,
 * with the stars of the best time. The stars are in the save and only grow,
 * so tabs and devices are joined; the photos stay on the device
 * (inside/album.ts).
 */

/** By page, 1 to 5: "gran/teapot", "boat/rope". */
export type Stars = Record<string, number>;

/** Her houses' own pages: hers is called what the title calls it. */
const HOUSE_PAGE: Readonly<Record<HouseId, string>> = {
  gran: "house",
  boat: "boat",
};

export interface Chapter {
  /** As on the title (`FrontId`). */
  id: string;
  kinds: readonly string[];
}

const ofHouse = (id: HouseId): Chapter => ({
  id: HOUSE_PAGE[id],
  kinds: Object.keys(HOUSES[id].owns),
});
/** A new place, or a new thing in one, is in here by itself. */
export const CHAPTERS: readonly Chapter[] = [
  ...HOUSE_IDS.map(ofHouse),
  ...Object.values(PLACES).map((p) => ({
    id: p.id as string,
    kinds: Object.keys(p.kinds),
  })),
];

export const starPage = (place: string, kind: string): string =>
  `${place}/${kind}`;
/** Under what name its photo is kept: Gran's living room came first. */
export const photoPage = (place: string, kind: string): string =>
  place === "gran" ? kind : starPage(place, kind);
/** And back: the page whose stars go with that photo. */
export const pageFrom = (photo: string): string =>
  photo.includes("/") ? photo : starPage("gran", photo);
/** Every one there is, by the name its photo is kept under. */
export const PHOTO_PAGES: readonly string[] = CHAPTERS.flatMap((c) =>
  c.kinds.map((kind) => photoPage(c.id, kind))
);

const MOST = 5;
/** More than there will ever be, and no more. */
const PAGES = 600;
const PAGE = /^[a-z][a-z0-9-]{0,23}\/[A-Za-z0-9-]{1,32}$/;

/**
 * Whatever can be read. A page this build has never heard of is kept: a later
 * one knows the place.
 */
export function starsFrom(o: unknown): Stars {
  const out: Stars = {};
  if (typeof o !== "object" || o === null || Array.isArray(o)) return out;
  for (const [page, n] of Object.entries(o).slice(0, PAGES))
    if (PAGE.test(page) && typeof n === "number" && n >= 1)
      out[page] = Math.min(MOST, Math.round(n));
  return out;
}

/** The better of each. */
export function joinStars(a: Stars, b: Stars): Stars {
  const out = { ...a };
  for (const [page, n] of Object.entries(b))
    out[page] = Math.max(out[page] ?? 0, n);
  return out;
}

/**
 * A round in one of her houses: what you were when she looked right at you and
 * walked on, last, and what that is worth. Three stars for it, one more if she
 * never found you at all, and one more if you ran home, or she used you and
 * never knew.
 */
export function fooledAs(
  r: Round
): { kind: KindId; stars: number; t: number } | null {
  let as: KindId | null = null;
  let got: { kind: KindId; t: number } | null = null;
  for (const { t, event } of r.log) {
    if (event.is === "fold") as = event.kind;
    else if (event.is === "hid") as = null;
    else if (event.is === "gasp" || event.is === "tag") {
      // Found as that: it didn't fool her after all.
      if (got?.kind === as) got = null;
      as = null;
    } else if (
      as &&
      (event.is === "pass" || (event.is === "used" && event.isKid))
    )
      got = { kind: as, t };
  }
  if (!got) return null;
  const isUsed = r.log.some((l) => l.event.is === "used" && l.event.isKid);
  const isClean = r.ending !== "caught" && !r.wasFound;
  return {
    ...got,
    stars: 3 + (isClean ? 1 : 0) + (isUsed || r.ending === "home" ? 1 : 0),
  };
}
export const housePage = (house: HouseId, kind: KindId): string =>
  starPage(HOUSE_PAGE[house], kind);
