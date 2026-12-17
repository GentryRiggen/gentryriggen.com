/**
 * Scrap (0.17.0): what a ranked battle pays into your one wallet
 * (`SaveData.scrap`, shared by every faction since 0.61.0). A win pays 3, a loss 1, and a promotion a bonus equal
 * to the new rank's number (Private is 2, Warlord 10), the first time
 * that faction reaches the rank. A battle given up (0.23.2) pays nothing:
 * at a floor rank it costs no star, so starting and giving up would farm
 * the loss's Scrap. Practice pays nothing. Pure.
 */

export const SCRAP_RULES = {
  win: 3,
  loss: 1,
} as const;

/** What one ranked battle paid. */
export interface ScrapPay {
  /** For the win or the loss. */
  base: number;
  /** For a promotion (0 without one). */
  bonus: number;
}

/** A rank's number, as players count it: Recruit is 1. */
export function rankNumber(rank: number): number {
  return rank + 1;
}

/**
 * What a ranked battle pays: `promotedTo` is the rank it promoted you to,
 * or null; `isGivenUp` when you gave it up before it was over.
 */
export function scrapFor(
  isWin: boolean,
  promotedTo: number | null,
  isGivenUp = false
): ScrapPay {
  return {
    base: isWin ? SCRAP_RULES.win : isGivenUp ? 0 : SCRAP_RULES.loss,
    bonus: promotedTo === null ? 0 : rankNumber(promotedTo),
  };
}

/** A pay's total. */
export function paid(pay: ScrapPay): number {
  return pay.base + pay.bonus;
}
