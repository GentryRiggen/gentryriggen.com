import { ORDERS, UNITS } from "@/lib/hardpoint/battle/cards";
import type { FactionId, OrderId, UnitId } from "@/lib/hardpoint/battle/types";
import type { Expression } from "@/lib/hardpoint/commander/chatter";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { PrestigeId } from "@/lib/hardpoint/seasons/prestige";
import type { ColourId } from "@/lib/hardpoint/tree/catalog";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import type { OpeningPlace } from "@/lib/hardpoint/walker/origin";
import { isHerPilot, pilotBody } from "../pilot";

/**
 * Every picture's address (0.28.0). They are painted by
 * scripts/hardpoint-paint (every one since 0.75.0) and cached by URL for a
 * year, so changed art needs a new folder number here and in paint.mjs, or
 * a new file name.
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

/** The opening's places the salt film painted first (0.72.0). */
const SALT_PLACES: Partial<Record<OpeningPlace, SaltPlace>> = {
  plain: "plain",
  morning: "morning",
  salt: "salt",
  cavern: "cavern",
  frames: "frames",
};
/** The opening's places with you in them: painted once per body. */
const PLACES_WITH_YOU: readonly OpeningPlace[] = [
  "fog",
  "road",
  "knelt",
  "wreck",
  "lip",
];

/**
 * The opening (0.87.0): a place, wide or tall; you are in some of them, as
 * her or him (`pilotBody`).
 */
export function openingArt(place: OpeningPlace, isWide: boolean): string {
  const salt = SALT_PLACES[place];
  if (salt) return saltArt(salt, isWide);
  const you = PLACES_WITH_YOU.includes(place) ? `-${pilotBody()}` : "";
  return `${ROOT}/opening-${place}${you}-${isWide ? "wide" : "tall"}.webp`;
}

/** You from behind, off a green screen, to stand before her in the salt. */
export function openingYouBackArt(): string {
  return `${ROOT}/opening-you-back-${pilotBody()}.webp`;
}

/** You as her or him, to pick from (0.63.0). */
export function pickArt(body: "her" | "him"): string {
  return `${ROOT}/pick-${body}-3.webp`;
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
  return `${ROOT}/hangar-pilot-${isHerPilot() ? "her" : "him"}-2.webp`;
}

/**
 * Whoever stands in front of a Walker at the showdown (0.80.0): a
 * commander, you, or another player in a duel, who is never shown as
 * anyone in particular (one anonymous pilot, in their side's light).
 */
export type DuelistWho = CommanderId | "you" | `them-${FactionId}`;

/** A pilot standing full-body, off a green screen (0.80.0). */
export function duelistArt(who: DuelistWho): string {
  if (who === "you")
    return `${ROOT}/duel-you-${isHerPilot() ? "her" : "him"}-2.webp`;
  if (who.startsWith("them-"))
    return `${ROOT}/duel-anyone-${who.slice("them-".length)}.webp`;
  return `${ROOT}/duel-${who}.webp`;
}
