import { DIVE_FINDS } from "../dive/finds";
import { CHALLENGES } from "../ram/challenges";
import { SHIP_IDS, getShip } from "../ships";
import type { ShipId } from "../ships/types";
import { OUTCOME_IDS } from "../types";

/**
 * The Captain's sticker book (1.58): the ids, the eras and the stickers a
 * save proves on its own. Pure, and free of the save module (which
 * imports this to back-fill an older save), so it reads only the save's
 * plain fields (`StickerProof`).
 *
 * A sticker id is `<ship>:<kind>` for a ship's page, `book:<kind>` for the
 * book-wide ones on the cover.
 */

/** A ship page's stickers, in the page's order. */
export const SHIP_STICKER_KINDS = [
  "story",
  "movie",
  "whatif",
  "stars",
  "finds",
  "walk",
  "name",
] as const;
export type ShipStickerKind = (typeof SHIP_STICKER_KINDS)[number];

/** The cover's book-wide stickers, in the cover's order. */
export const BOOK_STICKER_KINDS = [
  "crash",
  "ten-finds",
  "ten-sunk",
  "every-era",
  "every-ending",
] as const;
export type BookStickerKind = (typeof BOOK_STICKER_KINDS)[number];

export function shipStickerId(ship: ShipId, kind: ShipStickerKind): string {
  return `${ship}:${kind}`;
}

export function bookStickerId(kind: BookStickerKind): string {
  return `book:${kind}`;
}

/** How many different ships "Sank 10 ships" asks for (fewer if the game
 *  ever had fewer ships). */
export const SUNK_GOAL = Math.min(10, SHIP_IDS.length);
/** How many dive finds "10 treasures" asks for, across every ship. */
export const FINDS_GOAL = 10;

/**
 * The eras a ship's year falls in (her story's year: the Vasa's 1628, the
 * Titanic's 1912). "Every era" asks for a sunk ship from each era that
 * has at least one ship in the game (`ERAS_IN_GAME`).
 */
export const ERAS = [
  { id: "sail", label: "Sailing days", before: 1850 },
  { id: "early", label: "Early 1900s", before: 1920 },
  { id: "middle", label: "Middle 1900s", before: 1980 },
  { id: "today", label: "Today", before: Infinity },
] as const;
export type EraId = (typeof ERAS)[number]["id"];

export function eraOf(year: number): EraId {
  return (ERAS.find((e) => year < e.before) ?? ERAS[ERAS.length - 1]).id;
}

export const ERAS_IN_GAME: readonly EraId[] = ERAS.map((e) => e.id).filter(
  (era) => SHIP_IDS.some((id) => eraOf(getShip(id).year) === era)
);

/** The parts of the save a sticker can be proven from. */
export interface StickerProof {
  seen: { endings: readonly string[] };
  found?: Partial<Record<ShipId, readonly string[]>>;
  stars?: Readonly<Record<string, number>>;
  styleByShip?: Partial<Record<ShipId, { name?: { text: string } }>>;
  /** Unknown ids (a newer build's ships) are kept but never counted. */
  sunk?: readonly string[];
}

/**
 * Every sticker the save proves by itself, whenever it is read: each ship
 * whose dive finds are all found, both ships of a challenge won with three
 * stars, each ship given a name of the player's own, and the book-wide
 * counts (finds, ships sunk, eras, endings). Stickers earned by watching
 * (her story, the movie, a What if, a walk, a crash) are never proven
 * here: the game gives them as they happen.
 */
export function provenStickers(p: StickerProof): string[] {
  const out: string[] = [];
  const found = p.found ?? {};
  let findCount = 0;
  for (const ship of SHIP_IDS) {
    const mine = found[ship] ?? [];
    const finds = DIVE_FINDS[ship] ?? [];
    // Only finds this build knows count (an old or renamed id does not).
    findCount += finds.filter((f) => mine.includes(f.id)).length;
    if (finds.length > 0 && finds.every((f) => mine.includes(f.id)))
      out.push(shipStickerId(ship, "finds"));
  }
  for (const c of CHALLENGES) {
    if (p.stars?.[c.id] !== 3) continue;
    for (const ship of [c.target, c.rammer]) {
      const id = shipStickerId(ship, "stars");
      if (!out.includes(id)) out.push(id);
    }
  }
  for (const ship of SHIP_IDS) {
    if (p.styleByShip?.[ship]?.name?.text.trim())
      out.push(shipStickerId(ship, "name"));
  }
  if (findCount >= FINDS_GOAL) out.push(bookStickerId("ten-finds"));
  const sunk = (p.sunk ?? []).filter((s): s is ShipId =>
    (SHIP_IDS as readonly string[]).includes(s)
  );
  if (new Set(sunk).size >= SUNK_GOAL) out.push(bookStickerId("ten-sunk"));
  const eras = new Set(sunk.map((s) => eraOf(getShip(s).year)));
  if (ERAS_IN_GAME.every((e) => eras.has(e)))
    out.push(bookStickerId("every-era"));
  if (OUTCOME_IDS.every((o) => p.seen.endings.includes(o)))
    out.push(bookStickerId("every-ending"));
  return out;
}
