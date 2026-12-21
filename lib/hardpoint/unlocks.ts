/**
 * The unlock ladder (0.24.0): a new player sees one Play button, and the
 * rest of the game opens one piece at a time from progress already made.
 * Pure, and derived from the save: the only state of its own is which
 * unlock cards have shown (`SaveData.unlocksSeen`).
 *
 * "Your rank" here is the best any ladder has ever reached
 * (`bestRankOverall`), which a season's reset keeps, so an unlock is never
 * taken away. Nothing opens before training is over except factions
 * (which only a recruit brings, at Sergeant).
 */

import { isTrainingOver } from "./drills/progress";
import { bestRankOverall, hasDecks } from "./ranked/career";
import { RANK } from "./ranked/ranks";
import type { SaveData } from "./save";
import { EARLY_GAME_REV } from "./version";

export type UnlockId =
  | "rank"
  | "scrap"
  | "contracts"
  | "scrapyard"
  | "decks"
  | "puzzles"
  | "factions"
  | "seasons";

/** The order they open in (and their cards show in). */
export const UNLOCK_ORDER: readonly UnlockId[] = [
  "rank",
  "scrap",
  "contracts",
  "scrapyard",
  "decks",
  "puzzles",
  "factions",
  "seasons",
];

export function isUnlockId(v: unknown): v is UnlockId {
  return (
    typeof v === "string" && (UNLOCK_ORDER as readonly string[]).includes(v)
  );
}

/** Has `save` earned `id`? */
export function hasUnlock(save: SaveData, id: UnlockId): boolean {
  const isRanked = isTrainingOver(save.drills);
  const best = bestRankOverall(save.career);
  switch (id) {
    case "rank":
      return isRanked;
    // Contracts (0.80.0) and the Scrapyard (0.89.0) open with the Scrap
    // they pay.
    case "scrap":
    case "contracts":
    case "scrapyard":
      return isRanked && best >= RANK.private;
    // With the decks (0.34.0): by then you have seen most of the cards.
    case "puzzles":
    case "decks":
      return isRanked && hasDecks(save.career);
    case "factions":
      return save.career.unlocked.length > 1;
    case "seasons":
      // Only from Sergeant: before that a season turns over quietly, even
      // one that went into the Hall.
      return isRanked && best >= RANK.sergeant;
  }
}

/** Everything `save` has earned, in `UNLOCK_ORDER`. */
export function earnedUnlocks(save: SaveData): UnlockId[] {
  return UNLOCK_ORDER.filter((id) => hasUnlock(save, id));
}

/** The first earned unlock whose card hasn't shown yet, if any. */
export function nextUnseenUnlock(save: SaveData): UnlockId | null {
  return (
    earnedUnlocks(save).find((id) => !save.unlocksSeen.includes(id)) ?? null
  );
}

/** Each unlock's card: a title and one plain sentence. */
export const UNLOCK_COPY: Record<UnlockId, { title: string; line: string }> = {
  rank: {
    title: "Unlocked: Ranks",
    line: "You enter the ledger as a Recruit. Play starts a ranked battle. Each win earns stars.",
  },
  scrap: {
    title: "Unlocked: Upgrades",
    line: "Every ranked battle you finish pays Scrap. Spend it on special cards and new looks in Upgrades.",
  },
  contracts: {
    title: "Unlocked: Contracts",
    line: "Faction leaders post work daily and weekly. Ranked battles and duels count. Finished contracts pay Scrap.",
  },
  scrapyard: {
    title: "Unlocked: Scrapyard",
    line: "Draft a deck from the wreckage, one card of three at a time, then fight until seven wins or three losses. Wins pay Scrap.",
  },
  decks: {
    title: "Unlocked: Decks",
    line: "Build a deck of 20 cards from one faction and Neutral, up to 2 of each. Practice is open too.",
  },
  puzzles: {
    title: "Unlocked: Puzzles",
    line: "One turn to bring down a Walker. Each puzzle you solve opens the next on the map.",
  },
  factions: {
    title: "Unlocked: Factions",
    line: "Another faction has offered you a place. Choose who you fight for on the rank screen.",
  },
  seasons: {
    title: "Unlocked: Seasons",
    line: "A season lasts six weeks. Each ladder drops three ranks at the close. The Hall of Service keeps your best.",
  },
};

/**
 * Offer this save a fresh start? It was started before the early game last
 * changed, hasn't said no to this change, and has played (a battle, a
 * drill won, or a run from before 0.12.0).
 */
export function shouldOfferFreshStart(save: SaveData): boolean {
  const { wins, losses, runsStarted } = save.stats;
  const hasPlayed = wins + losses + runsStarted + save.drills.cleared > 0;
  return (
    save.startedRev < EARLY_GAME_REV &&
    save.declinedRev < EARLY_GAME_REV &&
    hasPlayed
  );
}
