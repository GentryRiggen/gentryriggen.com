import { ORDERS, UNITS } from "@/lib/hardpoint/battle/cards";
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
export const ART_VERSION = 2;

const ROOT = `/hardpoint/art/${ART_VERSION}`;

/**
 * Your Walker's pictures as drawn on this device (0.43.0, hangar/
 * useOwnArt.ts), by the address of the shipped one each stands in for.
 */
let own: { key: string | null; urls: Map<string, string> } = {
  key: null,
  urls: new Map(),
};
let revision = 0;
const listeners = new Set<() => void>();

/**
 * Shows `pictures` in place of the shipped ones, for the look `key`. With
 * null pictures it only makes sure another look's aren't showing, and says
 * whether this one's are still to come.
 */
export function setOwnArt(
  key: string | null,
  pictures: readonly (readonly [string, Blob])[] | null
): boolean {
  if (!pictures && own.key === key) return own.urls.size === 0;
  const old = own;
  own = {
    key,
    urls: new Map(
      (pictures ?? []).map(([src, blob]) => [src, URL.createObjectURL(blob)])
    ),
  };
  if (old.urls.size > 0 || own.urls.size > 0) {
    revision += 1;
    listeners.forEach((listener) => listener());
  }
  // A picture on screen keeps its pixels; give React a moment to move on.
  window.setTimeout(
    () => old.urls.forEach((url) => URL.revokeObjectURL(url)),
    5000
  );
  return own.urls.size === 0;
}

export function subscribeOwnArt(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const ownArtRevision = () => revision;

const shown = (src: string) => own.urls.get(src) ?? src;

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
  return shown(`${ROOT}/arena-${who}${suffix(stage)}.webp`);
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
  return shown(
    `${ROOT}/title-${isWide ? "wide-" : ""}${faction}${suffix(stage)}.webp`
  );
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
  return shown(
    `${ROOT}/stage-${who}${suffix(stage)}-${isLit ? "on" : "off"}.webp`
  );
}

/** A pilot's running, standing and leaping frames, in one strip. */
export function pilotArt(who: CommanderId | `you-${FactionId}`): string {
  return `${ROOT}/pilot-${who}.webp`;
}

/** A pilot getting out (0.37.0): in the rocket seat, then under the chute. */
export function ejectArt(who: CommanderId | `you-${FactionId}`): string {
  return `${ROOT}/eject-${who}.webp`;
}
