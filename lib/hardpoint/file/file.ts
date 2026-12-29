/**
 * A pilot's service file (0.101.0): what somebody else would want to know
 * about them. How high they have climbed with each faction, who they have
 * beaten, the cards that have been through the most with them and how much
 * they have collected. Pure, and read off the save: nothing is stored for
 * it. Closed ids and small numbers only, never anything typed, so the same
 * shape can be shown to another player.
 */

import { ARSENAL_IDS, COLOUR_IDS } from "../tree/catalog";
import type { ArsenalId } from "../tree/catalog";
import { ownedArsenal } from "../tree/tree";
import { FACTION_IDS } from "../battle/factions";
import type { CardId, FactionId } from "../battle/types";
import { type CommanderId, OPPONENTS } from "../commander/commanders";
import { DRAFT } from "../draft/state";
import { isTrainingOver } from "../drills/progress";
import type { WinLoss } from "../match";
import { PUZZLES } from "../puzzles/puzzles";
import type { SaveData } from "../save";
import { PRESTIGE_IDS } from "../seasons/prestige";
import { TOP_TIER, servicePoints, serviceTier } from "../service/records";
import { hasTrophy } from "../walker/trophies";
import type { Deeds } from "./deeds";

/** A card and the plays and kills it has behind it. */
export interface FiledCard {
  id: CardId;
  points: number;
}

export interface ServiceFile {
  /** The best rank ever reached with each faction; -1: never joined. */
  best: Record<FactionId, number>;
  /** Seasons finished at Warlord, by faction. */
  marks: Record<FactionId, number>;
  /** Ranked battles, every ladder together. */
  ranked: WinLoss;
  /** Duels won. */
  duels: number;
  /** Commanders beaten at least once, easiest first. */
  beaten: CommanderId[];
  /** The cards with the most service, most first (`FILED_CARDS` at most). */
  cards: FiledCard[];
  /** How many cards have reached the top service tier. */
  decorated: number;
  /** Special cards owned, in the catalog's order. */
  specials: ArsenalId[];
  /** Looks owned: paints, trims, banners and prestige Colours. */
  looks: number;
  /** Puzzles solved. */
  puzzles: number;
  /** The best Scrapyard run, in wins. */
  yard: number;
  /** What happened in single battles (0.102.0). */
  deeds: Deeds;
}

/** Cards a file names. */
export const FILED_CARDS = 3;

/** All there is to have, for "5 of 8". */
export const FILE_TOTALS = {
  commanders: OPPONENTS.length,
  specials: ARSENAL_IDS.length,
  looks: COLOUR_IDS.length + PRESTIGE_IDS.length,
  puzzles: PUZZLES.length,
  yard: DRAFT.wins,
} as const;

const byFaction = (of: (faction: FactionId) => number) =>
  Object.fromEntries(FACTION_IDS.map((f) => [f, of(f)])) as Record<
    FactionId,
    number
  >;

/** `save`'s file. Duels keep their record in a key of their own. */
export function fileOf(save: SaveData, duelsWon: number): ServiceFile {
  const { career, seasons, trees, prestige, service } = save;
  // Before the ladder there is no rank to show, only a faction joined.
  const isRanked = isTrainingOver(save.drills);
  const served = (Object.keys(service) as CardId[])
    .map((id) => ({ id, points: servicePoints(service[id]) }))
    .filter((card) => card.points > 0)
    // The id settles a tie, so the file never reshuffles by itself.
    .sort((a, b) => b.points - a.points || (a.id < b.id ? -1 : 1));
  const owned = new Set(FACTION_IDS.flatMap((f) => ownedArsenal(trees[f])));
  return {
    best: byFaction((f) =>
      isRanked && career.unlocked.includes(f) ? career.ladders[f].bestRank : -1
    ),
    marks: byFaction((f) => seasons.marks[f]),
    ranked: {
      won: FACTION_IDS.reduce((n, f) => n + career.ladders[f].record.won, 0),
      lost: FACTION_IDS.reduce((n, f) => n + career.ladders[f].record.lost, 0),
    },
    duels: duelsWon,
    beaten: OPPONENTS.filter((c) => hasTrophy(save.vs, c.id)).map((c) => c.id),
    cards: served.slice(0, FILED_CARDS),
    decorated: served.filter((c) => serviceTier(c.points) >= TOP_TIER).length,
    specials: ARSENAL_IDS.filter((id) => owned.has(id)),
    looks: FACTION_IDS.reduce(
      (n, f) =>
        n +
        trees[f].owned.length -
        ownedArsenal(trees[f]).length +
        prestige[f].owned.length,
      0
    ),
    puzzles: save.puzzles.length,
    yard: Math.min(FILE_TOTALS.yard, save.draft.best),
    deeds: {
      ...save.deeds,
      // Commanders have remembered your longest chain since 0.60.0.
      chain: Math.max(
        save.deeds.chain,
        ...OPPONENTS.map((c) => save.rivals[c.id]?.bestChain ?? 0)
      ),
    },
  };
}
