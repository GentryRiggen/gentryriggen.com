/**
 * When to suggest signing in: after training, at Corporal and at Sergeant,
 * once each, and "Not now" is the end of it until the next. Pure.
 */

import { isTrainingOver } from "../drills/progress";
import { bestRankOverall } from "../ranked/career";
import { RANK, rankName } from "../ranked/ranks";
import type { SaveData } from "../save";

export const INVITE_KEY = "hardpoint:invites:v1";

/** The last milestone there is: past it, nothing is suggested. */
export const LAST_MILESTONE = 3;

/** How far `save` is worth saving: 0 (not yet) to 3. */
export function milestoneOf(save: SaveData): number {
  if (!isTrainingOver(save.drills)) return 0;
  const best = bestRankOverall(save.career);
  return best >= RANK.sergeant ? LAST_MILESTONE : best >= RANK.corporal ? 2 : 1;
}

/** The invitation's first words. */
export function inviteLine(save: SaveData): string {
  return milestoneOf(save) <= 1
    ? "Training is behind you, and your game is saved only on this device."
    : `You've made ${rankName(bestRankOverall(save.career))}, and your game is saved only on this device.`;
}
