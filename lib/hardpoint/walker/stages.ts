/**
 * What state your Walker is in (0.29.0): a wreck in training, rebuilt as
 * your best rank climbs. Looks only, and derived from the save: a season's
 * reset keeps your best rank, so a stage is never undone.
 */

import { isTrainingOver } from "../drills/progress";
import { bestRankOverall } from "../ranked/career";
import { RANK } from "../ranked/ranks";
import type { SaveData } from "../save";

/** Lowest first. */
export const WALKER_STAGES = [
  "wreck",
  "standing",
  "armoured",
  "armed",
  "warlord",
] as const;
export type WalkerStageId = (typeof WALKER_STAGES)[number];

export function walkerStage(
  save: Pick<SaveData, "drills" | "career">
): WalkerStageId {
  if (!isTrainingOver(save.drills)) return "wreck";
  const best = bestRankOverall(save.career);
  if (best >= RANK.warlord) return "warlord";
  if (best >= RANK.captain) return "armed";
  if (best >= RANK.corporal) return "armoured";
  return "standing";
}

/** The stage `after` reached that `before` had not, if any. */
export function rebuiltTo(
  before: Pick<SaveData, "drills" | "career">,
  after: Pick<SaveData, "drills" | "career">
): WalkerStageId | null {
  const now = walkerStage(after);
  return WALKER_STAGES.indexOf(now) > WALKER_STAGES.indexOf(walkerStage(before))
    ? now
    : null;
}

/** What each stage is called, and what the next one brings (0.42.0). */
export const STAGE_INFO: Readonly<
  Record<WalkerStageId, { name: string; next: string }>
> = {
  wreck: {
    name: "Wreck",
    next: "Finish training and it stands up, with both arms.",
  },
  standing: { name: "Standing", next: "New armour at Corporal." },
  armoured: { name: "Armoured", next: "Cannon and missiles at Captain." },
  armed: { name: "Armed", next: "Horns, blades and gold at Warlord." },
  warlord: {
    name: "Warlord",
    next: "Nothing left to rebuild. They can see you coming.",
  },
};

/**
 * What the rebuild scene says: a title and what you find on the way
 * (0.45.0). It answers who flew your Walker before you, a piece at each
 * stage; the commanders know the rest (`RECOGNISED` in
 * ../commander/storyLines.ts, where the whole story is written down).
 * Since 0.69.0 she was found in the salt under the farmer's field, and
 * every part comes off the Meridian frames down there (./origin.ts).
 */
export const REBUILT_COPY: Readonly<
  Record<Exclude<WalkerStageId, "wreck">, { title: string; line: string }>
> = {
  standing: {
    title: "It stands",
    line: "On legs off a Meridian frame. Up top, the grass round the old vent was cut short. Somebody had been mowing round it.",
  },
  armoured: {
    title: "New armour",
    line: "New plates off the frames. Under the old ones, every dent is in its back. There isn't a scratch on the front.",
  },
  armed: {
    title: "Armed",
    line: "Fitting a cannon off the frames, you find a list behind the seat, in pencil. Thirty-one names, and a dog.",
  },
  warlord: {
    title: "Warlord",
    line: "The farmer who mowed round the vent climbed down to look. “You got up, then,” she told it. She left you her old gloves. Pilot's gloves.",
  },
};

/**
 * Said out loud as the rebuild's words come in (0.91.0), by the farmer
 * (speaker "farmer", the voice that told 0.87.0's opening): the woman who
 * told everyone to keep off her field climbs down at Warlord.
 * Spoken lines (lib/hardpoint/voice/script.ts): after changing one, run
 * `npm run voices:hardpoint`.
 */
export const REBUILT_SAID: Readonly<
  Partial<Record<Exclude<WalkerStageId, "wreck">, string>>
> = {
  warlord: "You got up, then.",
};
