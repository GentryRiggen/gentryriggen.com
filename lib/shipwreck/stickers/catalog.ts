import { findsFor } from "../dive/finds";
import { CHALLENGES } from "../ram/challenges";
import { SHIP_IDS, defaultWreckOf } from "../ships";
import type { ShipId, WreckId } from "../ships/types";
import { STORY_SURVIVED } from "../story";
import type { OutcomeId } from "../types";
import { walkMapFor } from "../walk/registry";
import {
  BOOK_STICKER_KINDS,
  FINDS_GOAL,
  SHIP_STICKER_KINDS,
  SUNK_GOAL,
  bookStickerId,
  shipStickerId,
  type BookStickerKind,
  type ShipStickerKind,
} from "./proof";

/**
 * Which stickers the book offers, and their words. Every page comes from
 * `SHIP_IDS` and each ship's own data, never her id: a sticker is offered
 * only where she can earn it (finds to dive for, a challenge she is in,
 * decks to walk), so a new ship joins the book with no change here.
 */

export interface Sticker {
  id: string;
  /** Her page's ship, or null for a book-wide sticker (the cover's). */
  ship: ShipId | null;
  kind: ShipStickerKind | BookStickerKind;
  /** The sticker's own words: a few, for a six-year-old. */
  label: string;
  /** How to earn it, one plain line (shown while it is still grey). */
  hint: string;
}

/** Whether her own story ends with her afloat (the Olympic's, say): her
 *  What-if sticker is then for any What if, not for saving her. */
export function storySurvives(ship: ShipId): boolean {
  return STORY_SURVIVED.includes(defaultWreckOf(ship));
}

/** Stories whose sticker has words (and a picture, `StickerBadge`) of its
 *  own instead of "Her story". */
const STORY_LABEL: Partial<Record<ShipId, string>> = {
  felicity: "Toasted Lambo",
  winterhaven: "Glug!",
  tokio: "Toy spill!",
  revenge: "Crunch!",
  arabia: "Tree-mendous!",
  icecream: "Brain freeze!",
};

/** The same for a ship saved in What if? ("Saved her!" for the rest): the
 *  $1 Yacht's is a gold dollar that says "Worth every penny". */
const SAVED_WORDS: Partial<Record<ShipId, { label: string; hint: string }>> = {
  winterhaven: { label: "Worth it!", hint: "Plug all her leaks in What if?" },
};

function shipSticker(ship: ShipId, kind: ShipStickerKind): Sticker {
  const id = shipStickerId(ship, kind);
  switch (kind) {
    case "story":
      return {
        id,
        ship,
        kind,
        label: STORY_LABEL[ship] ?? "Her story",
        hint: "Watch her story to the end",
      };
    case "movie":
      return {
        id,
        ship,
        kind,
        label: "Movie star",
        hint: "Watch her movie to the end",
      };
    case "whatif":
      return storySurvives(ship)
        ? {
            id,
            ship,
            kind,
            label: "What if?",
            hint: "Finish a What if? with her",
          }
        : {
            id,
            ship,
            kind,
            label: "Saved her!",
            hint: "Save her in What if?",
            ...SAVED_WORDS[ship],
          };
    case "stars":
      return {
        id,
        ship,
        kind,
        label: "3 stars",
        hint: "Win 3 stars in her challenge",
      };
    case "finds":
      return {
        id,
        ship,
        kind,
        label: "Treasure",
        hint: "Find all her treasures",
      };
    case "walk":
      return {
        id,
        ship,
        kind,
        label: "On deck",
        hint: "Walk on her decks",
      };
    case "name":
      return {
        id,
        ship,
        kind,
        label: "My ship",
        hint: "Give her your own name",
      };
  }
}

/** Whether `ship` can earn a sticker of `kind` at all. */
function offers(ship: ShipId, kind: ShipStickerKind): boolean {
  switch (kind) {
    case "finds":
      return findsFor(ship).length > 0;
    case "stars":
      return CHALLENGES.some((c) => c.target === ship || c.rammer === ship);
    case "walk":
      return walkMapFor(ship) !== null;
    default:
      return true;
  }
}

/** Her page's stickers, in order: only the ones she can earn. */
export function stickersOfShip(ship: ShipId): readonly Sticker[] {
  return SHIP_STICKER_KINDS.filter((k) => offers(ship, k)).map((k) =>
    shipSticker(ship, k)
  );
}

const BOOK_WORDS: Record<BookStickerKind, { label: string; hint: string }> = {
  // "Crashed two ships": a ship crash (or a challenge) to its end.
  crash: { label: "Ship crash!", hint: "Crash two ships together" },
  "ten-finds": {
    label: `${FINDS_GOAL} treasures`,
    hint: `Find ${FINDS_GOAL} treasures`,
  },
  "ten-sunk": {
    label: `${SUNK_GOAL} wrecks`,
    hint: `Sink ${SUNK_GOAL} different ships`,
  },
  "every-era": {
    label: "Every era",
    hint: "Sink old ships and new ones",
  },
  "every-ending": {
    label: "Every ending",
    hint: "See every kind of ending",
  },
};

/** The cover's book-wide stickers. */
export const BOOK_STICKERS: readonly Sticker[] = BOOK_STICKER_KINDS.map(
  (kind) => ({ id: bookStickerId(kind), ship: null, kind, ...BOOK_WORDS[kind] })
);

/** Every page, in the title's order: each ship and her stickers. */
export const STICKER_PAGES: readonly {
  ship: ShipId;
  stickers: readonly Sticker[];
}[] = SHIP_IDS.map((ship) => ({ ship, stickers: stickersOfShip(ship) }));

/** Every sticker in the book: the cover's, then each page's. */
export const ALL_STICKERS: readonly Sticker[] = [
  ...BOOK_STICKERS,
  ...STICKER_PAGES.flatMap((p) => p.stickers),
];

const BY_ID = new Map(ALL_STICKERS.map((s) => [s.id, s]));

/** A sticker by id (undefined: not in this build's book). */
export function stickerOf(id: string): Sticker | undefined {
  return BY_ID.get(id);
}

/** How many of this build's stickers `earned` holds (a newer build's
 *  unknown ids are kept in the save but never counted). */
export function earnedCount(earned: readonly string[]): number {
  let n = 0;
  for (const id of new Set(earned)) if (BY_ID.has(id)) n += 1;
  return n;
}

/** How a run ended, as the stickers need it. */
export interface RunEnd {
  ship: ShipId;
  wreck: WreckId;
  mode: "real" | "whatif";
  /** Started as "Watch the movie" (or its Watch again). */
  movie: boolean;
  /** A ship crash (ram mode, a challenge's too). */
  ram: boolean;
  outcome: OutcomeId;
}

/** Whether an ending leaves her wrecked (sunk, broken or on the rocks). */
export function isWrecked(outcome: OutcomeId): boolean {
  return (
    outcome === "sank" || outcome === "broke-in-two" || outcome === "aground"
  );
}

/**
 * The stickers a run earns at its end. Her story, her movie and her What
 * if count only in her own story (the one her Play button plays); any
 * ship crash to the end earns the book's crash sticker.
 */
export function stickersForRun(r: RunEnd): string[] {
  if (r.ram) return [bookStickerId("crash")];
  if (r.wreck !== defaultWreckOf(r.ship)) return [];
  if (r.mode === "real") {
    const out = [shipStickerId(r.ship, "story")];
    if (r.movie) out.push(shipStickerId(r.ship, "movie"));
    return out;
  }
  return storySurvives(r.ship) || r.outcome === "floated"
    ? [shipStickerId(r.ship, "whatif")]
    : [];
}

/** The walk sticker for `ship`, or null when she has no decks to walk. */
export function walkSticker(ship: ShipId): string | null {
  return offers(ship, "walk") ? shipStickerId(ship, "walk") : null;
}
