import { ORDERS, UNITS } from "@/lib/hardpoint/battle/cards";
import type { FactionId, OrderId, UnitId } from "@/lib/hardpoint/battle/types";
import type { Expression } from "@/lib/hardpoint/commander/chatter";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { PrestigeId } from "@/lib/hardpoint/seasons/prestige";
import type { ColourId } from "@/lib/hardpoint/tree/catalog";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { isHerPilot } from "../pilot";

/**
 * Every rendered picture's address (0.28.0). They are made by
 * scripts/hardpoint-art and cached by URL, so changed art needs a new
 * folder number here and there.
 */
export const ART_VERSION = 6;

const ROOT = `/hardpoint/art/${ART_VERSION}`;

/**
 * Whose Walker: a commander's, yours, or (0.48.0) another player's in a
 * duel. Theirs are the same pictures as yours.
 */
export type WalkerWho = CommanderId | `you-${FactionId}` | `them-${FactionId}`;

const isTheirs = (who: WalkerWho): who is `them-${FactionId}` =>
  who.startsWith("them-");
const fileOf = (who: WalkerWho) =>
  isTheirs(who) ? who.replace("them-", "you-") : who;

/** A paint from a faction's tree or its prestige row. */
export type PaintId = ColourId | PrestigeId;

interface UnitArtOptions {
  /** The paint its side wears. */
  paint?: PaintId | null;
  /** Who plays it: a neutral card wears that side's colour (0.31.0). */
  side?: FactionId | null;
  /** The wide picture, for a slot on the board. */
  isWide?: boolean;
}

/** A mech's card art. */
export function unitArt(
  unit: UnitId,
  { paint = null, side = null, isWide = false }: UnitArtOptions = {}
): string {
  const name = `${ROOT}/${isWide ? "slot" : "mech"}-${unit}`;
  if (paint) return `${name}--${paint}.webp`;
  return side && UNITS[unit].faction === "neutral"
    ? `${name}-${side}.webp`
    : `${name}.webp`;
}

export function orderArt(
  order: OrderId,
  side: FactionId | null = null
): string {
  return side && ORDERS[order].faction === "neutral"
    ? `${ROOT}/play-${order}-${side}.webp`
    : `${ROOT}/play-${order}.webp`;
}

/** The battlefield behind the cards: a Walker in its side's light. */
export function arenaArt(
  who: CommanderId | `you-${FactionId}`,
  stage: WalkerStageId = "armoured"
): string {
  return `${ROOT}/arena-${who}${suffix(stage)}.webp`;
}

export function faceArt(id: CommanderId, expression: Expression): string {
  return `${ROOT}/face-${id}-${expression}.webp`;
}

/** "-wreck", "-armed"...: the armoured Walker is the one with no suffix. */
const suffix = (stage: WalkerStageId) =>
  stage === "armoured" ? "" : `-${stage}`;

/** "her-" when you fly as her (0.63.0): her own pictures of you. */
const herOf = () => (isHerPilot() ? "her-" : "");

/** The title's Walker and pilot, tall for a phone or wide. */
export function titleArt(
  faction: FactionId,
  isWide: boolean,
  stage: WalkerStageId = "armoured"
): string {
  return `${ROOT}/title-${isWide ? "wide-" : ""}${herOf()}${faction}${suffix(stage)}.webp`;
}

/** The field where you find your Walker, its eye dark or lit. */
export function fieldArt(isWide: boolean, isLit: boolean): string {
  return `${ROOT}/field-${herOf()}${isWide ? "wide-" : ""}${isLit ? "on" : "off"}.webp`;
}

/** The places of the salt film (0.72.0). */
export type SaltPlace =
  "stall" | "plain" | "morning" | "rope" | "salt" | "frames" | "cavern";

/** Where your Walker came from, painted (0.72.0): a place, wide or tall. */
export function saltArt(place: SaltPlace, isWide: boolean): string {
  return `${ROOT}/salt-${place}-${isWide ? "wide" : "tall"}.webp`;
}

/** Her, kneeling in the salt, off a green screen: dark, or her eye lit. */
export function saltHerArt(isLit: boolean): string {
  return `${ROOT}/salt-her${isLit ? "-lit" : ""}.webp`;
}

/** Juno or Cass (0.63.0), in a mood. */
export function costarArt(id: string, mood: string): string {
  return `${ROOT}/costar-${id}-${mood}.webp`;
}

/** You as her or him, to pick from (0.63.0). */
export function pickArt(body: "her" | "him"): string {
  return `${ROOT}/pick-${body}-2.webp`;
}

/** One Walker on black, dark or lit. Only yours has stages. */
export function stageArt(
  who: WalkerWho,
  isLit: boolean,
  stage: WalkerStageId = "armoured"
): string {
  return `${ROOT}/stage-${fileOf(who)}${suffix(stage)}-${isLit ? "on" : "off"}.webp`;
}

/** How a Walker stands as it goes (0.72.0): it is never a wreck yet. */
export type FallPose = "stagger" | "kneel" | "sag";

/**
 * A Walker in one of the end scenes' poses, lit, off a green screen
 * (0.72.0). Only yours has stages; a wreck in training goes as it stands.
 */
export function fallArt(
  who: WalkerWho,
  pose: FallPose,
  stage: WalkerStageId = "armoured"
): string {
  const file = fileOf(who);
  const at = file.startsWith("you-")
    ? suffix(stage === "wreck" ? "standing" : stage)
    : "";
  return `${ROOT}/fall-${file}${at}-${pose}.webp`;
}

/** You standing, for the Hangar (0.72.0): her or him. */
export function hangarPilotArt(): string {
  return `${ROOT}/hangar-pilot-${isHerPilot() ? "her" : "him"}.webp`;
}

/**
 * Your pilot's own pictures have a number of their own, so a new face
 * doesn't send everyone the whole folder again (0.50.1).
 */
const PILOT_VERSION = 2;
const pilotOf = (who: WalkerWho) => {
  // Another player's pilot is always him: their pick stays on their device.
  if (who.startsWith("you-") && isHerPilot())
    return `${who.replace("you-", "her-")}-${PILOT_VERSION}`;
  const file = fileOf(who);
  return file.startsWith("you-") ? `${file}-${PILOT_VERSION}` : file;
};

/** A pilot's running, standing and leaping frames, in one strip. */
export function pilotArt(who: WalkerWho): string {
  return `${ROOT}/pilot-${pilotOf(who)}.webp`;
}

/** A pilot getting out (0.37.0): in the rocket seat, then under the chute. */
export function ejectArt(who: WalkerWho): string {
  return `${ROOT}/eject-${pilotOf(who)}.webp`;
}
