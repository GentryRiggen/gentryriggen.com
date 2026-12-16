/**
 * House decks: made-up opponents for when there is no other player near your
 * rank, or no network. They are always called a house deck on screen. Each
 * is one of the factions' tuned decks, cut or grown to its rank's par
 * Clearance, with a callsign of its own that never changes.
 */

import type { CardId, FactionId } from "../battle/types";
import { shuffle } from "../battle/rng";
import {
  COMMANDER_DECKS,
  LEADER_DECKS,
  STARTER_BY_FACTION,
} from "../deck/presets";
import { fitDeck } from "../deck/tiers";
import { parAt } from "../ranked/par";
import { RANK, clampRank } from "../ranked/ranks";
import type { WalkerStageId } from "../walker/stages";
import { CALLSIGNS } from "./callsigns";
import { type DuelFoe, type LookId, stagesAt } from "./deck";

interface HousePilot {
  callsign: string;
  faction: FactionId;
  /** Below Captain, and from Captain up (the faction's unique cards in). */
  low: readonly CardId[];
  high: readonly CardId[];
  paint: LookId | null;
}

const pilot = (
  callsign: string,
  faction: FactionId,
  low: readonly CardId[],
  paint: LookId | null
): HousePilot => ({
  callsign,
  faction,
  low,
  high: LEADER_DECKS[faction],
  paint,
});

const starter = (faction: FactionId) => STARTER_BY_FACTION[faction].cards;

export const HOUSE_PILOTS: readonly HousePilot[] = [
  pilot("Iron Kettle", "brass", starter("brass"), null),
  pilot("Brickyard", "brass", COMMANDER_DECKS.brass, "brass-paint-court"),
  pilot("Third Gear", "rattlers", starter("rattlers"), null),
  pilot(
    "Tornado",
    "rattlers",
    COMMANDER_DECKS.rattlers,
    "rattlers-paint-candy"
  ),
  pilot("Low Tide", "quiet", starter("quiet"), null),
  pilot("Nightjar", "quiet", COMMANDER_DECKS.quiet, "quiet-paint-bone"),
  pilot("Porch Light", "overwatch", starter("overwatch"), null),
  pilot(
    "Sparrowhawk",
    "overwatch",
    COMMANDER_DECKS.overwatch,
    "overwatch-paint-night"
  ),
];

/** A house pilot at `rank`, with the Walker that rank has rebuilt. */
export function houseFoe(p: HousePilot, rank: number): DuelFoe {
  const at = clampRank(rank);
  const clearance = parAt(at);
  const [stage] = stagesAt(at);
  return {
    id: null,
    faction: p.faction,
    cards: fitDeck(at >= RANK.captain ? p.high : p.low, p.faction, clearance),
    clearance,
    rank: at,
    stage: stage as WalkerStageId,
    paint: p.paint,
    trim: null,
    trophy: null,
    callsign: CALLSIGNS.indexOf(p.callsign),
  };
}

/** Every house pilot at `rank`, in a new order. */
export function houseFoes(rank: number, random: () => number): DuelFoe[] {
  return shuffle(HOUSE_PILOTS, random).map((p) => houseFoe(p, rank));
}
