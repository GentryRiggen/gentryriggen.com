import type { FactionId, OrderId, UnitId } from "@/lib/hardpoint/battle/types";
import type { Expression } from "@/lib/hardpoint/commander/chatter";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { PrestigeId } from "@/lib/hardpoint/seasons/prestige";
import type { ColourId } from "@/lib/hardpoint/tree/catalog";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";

/**
 * Every rendered picture's address (0.28.0). They are made by
 * scripts/hardpoint-art and cached by URL, so changed art needs a new
 * folder number here and there.
 */
export const ART_VERSION = 1;

const ROOT = `/hardpoint/art/${ART_VERSION}`;

/** A paint from a faction's tree or its prestige row. */
export type PaintId = ColourId | PrestigeId;

/** A mech's card art, in `paint` when its side wears one. */
export function unitArt(unit: UnitId, paint: PaintId | null = null): string {
  return paint
    ? `${ROOT}/unit-${unit}--${paint}.webp`
    : `${ROOT}/unit-${unit}.webp`;
}

export function orderArt(order: OrderId): string {
  return `${ROOT}/order-${order}.webp`;
}

export function faceArt(id: CommanderId, expression: Expression): string {
  return `${ROOT}/face-${id}-${expression}.webp`;
}

/** "-wreck", "-armed"...: the armoured Walker is the one with no suffix. */
const suffix = (stage: WalkerStageId) =>
  stage === "armoured" ? "" : `-${stage}`;

/** The title's Walker and pilot, tall for a phone or wide. */
export function titleArt(
  faction: FactionId,
  isWide: boolean,
  stage: WalkerStageId = "armoured"
): string {
  return `${ROOT}/title-${isWide ? "wide-" : ""}${faction}${suffix(stage)}.webp`;
}

/** The field where you find your Walker, its eye dark or lit. */
export function fieldArt(isWide: boolean, isLit: boolean): string {
  return `${ROOT}/field${isWide ? "-wide" : ""}-${isLit ? "on" : "off"}.webp`;
}

/** One Walker on black, dark or lit. Only yours has stages. */
export function stageArt(
  who: CommanderId | `you-${FactionId}`,
  isLit: boolean,
  stage: WalkerStageId = "armoured"
): string {
  return `${ROOT}/stage-${who}${suffix(stage)}-${isLit ? "on" : "off"}.webp`;
}

/** A pilot's running, standing and leaping frames, in one strip. */
export function pilotArt(who: CommanderId | `you-${FactionId}`): string {
  return `${ROOT}/pilot-${who}.webp`;
}
