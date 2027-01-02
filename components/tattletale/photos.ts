import {
  ALBUM_KEY,
  fitted,
  newAlbum,
  parseAlbum,
  type Album,
} from "@/lib/tattletale/inside/album";
import { pageFrom } from "@/lib/tattletale/book";
import type { Mark } from "@/lib/tattletale/inside/types";
import { earn } from "./progress";

/** The album's photos, on this device. What they are worth is in the save. */

export const readAlbum = (): Album => {
  try {
    return parseAlbum(localStorage.getItem(ALBUM_KEY));
  } catch {
    return newAlbum();
  }
};
export const writeAlbum = (album: Album): void => {
  try {
    localStorage.setItem(ALBUM_KEY, JSON.stringify(fitted(album)));
  } catch {
    // Full, or not allowed: it lasts as long as the page.
  }
};

/**
 * Before 0.18 the stars were with the photos only: into the save with them,
 * once. Not again: the next one to sign in here hasn't earned them.
 */
export function gatherStars(): void {
  const album = readAlbum();
  if (album.isCounted) return;
  for (const [page, kept] of Object.entries(album.best))
    if (kept) earn(pageFrom(page), kept.name);
  writeAlbum({ ...album, isCounted: true });
}

const WIDE = 360;
const TALL = 240;
/** In the middle of what so many stars are, out of a hundred. */
const TOTALS = [0, 20, 41, 58, 74, 91];

/** The big photo of a round in one of her houses, small, if it is the best. */
export function keepPhoto(page: string, stars: number, big: string): void {
  const total = TOTALS[stars];
  if ((readAlbum().best[page]?.total ?? -1) > total) return;
  const img = new Image();
  img.onload = () => {
    const sheet = document.createElement("canvas");
    sheet.width = WIDE;
    sheet.height = TALL;
    sheet.getContext("2d")?.drawImage(img, 0, 0, WIDE, TALL);
    const picture = sheet.toDataURL("image/jpeg", 0.8);
    const album = readAlbum();
    const name = stars as Mark["name"];
    writeAlbum({
      ...album,
      best: { ...album.best, [page]: { total, name, picture } },
    });
  };
  img.src = big;
}
