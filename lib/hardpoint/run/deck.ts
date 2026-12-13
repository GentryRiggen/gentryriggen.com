/**
 * Run-deck helpers shared by the run, its events and the depot: which
 * upgrades a card can still take, what an upgrade makes, and the order the
 * deck shows in.
 */

import {
  TRACK_MAX,
  UNITS,
  UPGRADE_TRACKS,
  canTakeTrack,
  costOf,
  isUnit,
  upgradeSteps,
} from "../battle/cards";
import type { DeckCard, Track } from "./types";

export const TRACKS: readonly Track[] = UPGRADE_TRACKS;

/** The fewest cards a deck may have: the depot and events stop there. */
export const MIN_DECK = 8;

/**
 * The tracks this card can still climb (none for a Decoy, an order or a
 * maxed track).
 */
export function upgradeTracks(card: DeckCard): Track[] {
  return TRACKS.filter(
    (track) => canTakeTrack(card.unit, track) && card[track] < TRACK_MAX[track]
  );
}

/** The card an upgrade would make (for the before/after). */
export function upgraded(card: DeckCard, track: Track): DeckCard {
  return { ...card, [track]: Math.min(TRACK_MAX[track], card[track] + 1) };
}

/** Deck order for showing: by cost, then name, upgraded first. */
export function sortedDeck(deck: readonly DeckCard[]): DeckCard[] {
  return [...deck].sort(
    (a, b) =>
      costOf(a.unit) - costOf(b.unit) ||
      a.unit.localeCompare(b.unit) ||
      upgradeSteps(b) - upgradeSteps(a) ||
      a.id - b.id
  );
}

/**
 * The weakest mech in the deck (the lowest worth, then fewest upgrades,
 * then oldest): what an event trades away. Null when it has no mechs.
 */
export function weakestMech(deck: readonly DeckCard[]): DeckCard | null {
  let weakest: DeckCard | null = null;
  let weakestScore = Infinity;
  for (const card of deck) {
    if (!isUnit(card.unit)) continue;
    const score = UNITS[card.unit].value * 10 + upgradeSteps(card);
    if (score < weakestScore) {
      weakest = card;
      weakestScore = score;
    }
  }
  return weakest;
}
