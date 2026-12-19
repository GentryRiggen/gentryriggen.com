/**
 * A shared deck (the real-decks design, 2026-12-16): what a player's deck
 * looks like to others. Catalog ids and small numbers only, never anything
 * typed and never who it belongs to. Pure: what to share is read off the
 * save here, and whatever comes back from the network goes through
 * `parseSharedDeck` before anything uses it.
 */

import { hasOwn } from "../../game-kit/compat";
import { CARD_IDS, DECK_RULES, isInPool } from "../battle/cards";
import { isFactionId } from "../battle/factions";
import type { CardId, FactionId } from "../battle/types";
import { readyDeck } from "../active";
import { type CommanderId, isCommanderId } from "../commander/commanders";
import { isCardId } from "../deck/rules";
import {
  MAX_CLEARANCE,
  MIN_CLEARANCE,
  clearanceNeeded,
  fitDeck,
  fitsClearance,
} from "../deck/tiers";
import { edgeAt } from "../ranked/par";
import { RANK, TOP_RANK } from "../ranked/ranks";
import type { SaveData } from "../save";
import {
  PRESTIGE,
  type PrestigeId,
  type PrestigeKind,
  isPrestigeId,
} from "../seasons/prestige";
import { COLOURS, type ColourId, isColourId } from "../tree/catalog";
import {
  WALKER_STAGES,
  type WalkerStageId,
  walkerStage,
} from "../walker/stages";
import { isCallsign } from "./callsigns";

/** A paint or a trim, from a faction's tree or its prestige row. */
export type LookId = ColourId | PrestigeId;

export interface SharedDeck {
  faction: FactionId;
  /** All 20, in the catalog's order. */
  cards: CardId[];
  /**
   * How heavy the deck is, C1 to C10 (../deck/tiers.ts). Nothing shows it:
   * it is in the stored shape, and firestore.rules checks it.
   */
  clearance: number;
  rank: number;
  stage: WalkerStageId;
  paint: LookId | null;
  trim: LookId | null;
  trophy: CommanderId | null;
  /** An index into `CALLSIGNS`. */
  callsign: number;
}

/** Whoever flies it is the computer; `id` is null for a house deck. */
export interface DuelFoe extends SharedDeck {
  id: string | null;
}

/**
 * The stages a Walker may be at with a ladder at `rank`: your best rank sets
 * it, so it can be ahead of the rank but never behind. Nobody shares a wreck
 * (training comes first).
 */
export function stagesAt(rank: number): readonly WalkerStageId[] {
  const from =
    rank >= RANK.warlord
      ? "warlord"
      : rank >= RANK.captain
        ? "armed"
        : rank >= RANK.corporal
          ? "armoured"
          : "standing";
  return WALKER_STAGES.slice(WALKER_STAGES.indexOf(from));
}

/** Is `id` a look of `kind` that `faction` can wear? */
export function isLookOf(
  id: unknown,
  faction: FactionId,
  kind: PrestigeKind
): id is LookId {
  const item = isColourId(id)
    ? COLOURS[id]
    : isPrestigeId(id)
      ? PRESTIGE[id]
      : null;
  return item !== null && item.faction === faction && item.kind === kind;
}

/** The cards there are two of, and those there is one of. */
export function splitCards(cards: readonly CardId[]): {
  pairs: CardId[];
  singles: CardId[];
} {
  const count = (id: CardId) => cards.filter((c) => c === id).length;
  return {
    pairs: CARD_IDS.filter((id) => count(id) === 2),
    singles: CARD_IDS.filter((id) => count(id) === 1),
  };
}

/** The deck two lists stand for, or null unless it is exactly legal. */
function joinCards(
  pairs: unknown,
  singles: unknown,
  faction: FactionId,
  clearance: number
): CardId[] | null {
  if (!Array.isArray(pairs) || !Array.isArray(singles)) return null;
  if (pairs.length * 2 + singles.length !== DECK_RULES.size) return null;
  const distinct: unknown[] = [...pairs, ...singles];
  if (new Set(distinct).size !== distinct.length) return null;
  if (!distinct.every((c): c is CardId => isCardId(c) && isInPool(c, faction)))
    return null;
  const cards = CARD_IDS.flatMap((id) =>
    pairs.includes(id) ? [id, id] : singles.includes(id) ? [id] : []
  );
  return fitsClearance(cards, clearance) ? cards : null;
}

const isInt = (v: unknown, lo: number, hi: number): v is number =>
  typeof v === "number" && Number.isInteger(v) && v >= lo && v <= hi;

/**
 * A deck somebody else wrote, checked in full, or null if anything about it
 * is off: an unknown card, an illegal deck, another faction's paint, a
 * callsign past the end. Firestore's rules check the same, so this is for
 * an older or newer build's decks and for whatever the rules missed.
 */
export function parseSharedDeck(v: unknown): SharedDeck | null {
  if (typeof v !== "object" || v === null) return null;
  const field = (key: string): unknown =>
    hasOwn(v, key) ? (v as Record<string, unknown>)[key] : undefined;
  const faction = field("faction");
  const clearance = field("clearance");
  const rank = field("rank");
  const stage = field("stage");
  const callsign = field("callsign");
  if (
    !isFactionId(faction) ||
    !isInt(rank, 0, TOP_RANK) ||
    !isInt(clearance, MIN_CLEARANCE, MAX_CLEARANCE) ||
    clearance > edgeAt(rank) ||
    !isCallsign(callsign) ||
    !(stagesAt(rank) as readonly unknown[]).includes(stage)
  ) {
    return null;
  }
  const look = (key: PrestigeKind): LookId | null | undefined => {
    const id = field(key);
    if (id === "none") return null;
    return isLookOf(id, faction, key) ? id : undefined;
  };
  const paint = look("paint");
  const trim = look("trim");
  const trophy = field("trophy");
  if (paint === undefined || trim === undefined) return null;
  if (trophy !== "none" && !isCommanderId(trophy)) return null;
  const cards = joinCards(field("pairs"), field("singles"), faction, clearance);
  if (!cards) return null;
  return {
    faction,
    cards,
    clearance,
    rank,
    stage: stage as WalkerStageId,
    paint,
    trim,
    trophy: trophy === "none" ? null : trophy,
    callsign,
  };
}

/** A shared deck as plain fields, the way it is stored. */
export function fieldsOf(deck: SharedDeck) {
  return {
    faction: deck.faction as string,
    ...(splitCards(deck.cards) as { pairs: string[]; singles: string[] }),
    clearance: deck.clearance,
    rank: deck.rank,
    stage: deck.stage as string,
    paint: (deck.paint ?? "none") as string,
    trim: (deck.trim ?? "none") as string,
    trophy: (deck.trophy ?? "none") as string,
    callsign: deck.callsign,
  };
}

/** Two decks others would see as the same one. */
export function sameDeck(a: SharedDeck, b: SharedDeck): boolean {
  return JSON.stringify(fieldsOf(a)) === JSON.stringify(fieldsOf(b));
}

/**
 * `cards` as others meet them, with the lowest Clearance they fit. A deck
 * shared at `rank` may only be so heavy (`edgeAt`, the same in
 * firestore.rules), and since 0.61.0 yours may be heavier: the copy then
 * has its heaviest cards swapped for light ones, so it can still be shared
 * and low ranks don't meet a top rank's deck.
 */
export function shareableCards(
  cards: readonly CardId[],
  faction: FactionId,
  rank: number
): { cards: CardId[]; clearance: number } {
  const most = edgeAt(rank);
  const fitted = fitDeck(cards, faction, most);
  return { cards: fitted, clearance: clearanceNeeded(fitted) ?? most };
}

/** Is the copy of `save`'s deck that others meet lighter than your own? */
export function isSharedLighter(save: SaveData): boolean {
  const choice = readyDeck(save);
  if (!choice) return false;
  const { rank } = save.career.ladders[choice.faction];
  return !fitsClearance(choice.cards, edgeAt(rank));
}

/**
 * The deck `save` would share now: the one it plays ranked with, or null
 * while that one can't play.
 */
export function sharedDeckOf(
  save: SaveData,
  callsign: number
): SharedDeck | null {
  const choice = readyDeck(save);
  if (!choice) return null;
  const { faction } = choice;
  const { rank } = save.career.ladders[faction];
  const { equipped } = save.trees[faction];
  const { worn } = save.prestige[faction];
  // Through the same check as everyone else's: nothing is ever sent that
  // the game wouldn't take back (a Walker still a wreck, say).
  return parseSharedDeck(
    fieldsOf({
      faction,
      ...shareableCards(choice.cards, faction, rank),
      rank,
      stage: walkerStage(save),
      paint: worn.paint ?? equipped.paint,
      trim: worn.trim ?? equipped.trim,
      // Nothing is worn since 0.77.0 (the kill board): the field stays for
      // the rules and older builds.
      trophy: null,
      callsign,
    })
  );
}
