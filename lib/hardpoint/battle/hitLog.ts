/**
 * "What hit you" (0.16.0): the damage your side took, as plain facts for
 * the loss card. Never advice: each line says what hit what, for how
 * much and how often, and nothing about what to do. Pure.
 */

import { cardDef } from "./cards";
import { OVERDRIVES } from "./overdrive";
import type {
  BattleEvent,
  BattleState,
  CardId,
  FactionId,
  Side,
  UnitId,
} from "./types";
import { otherSide } from "./view";

/** What dealt a hit. */
export type HitSource =
  | { kind: "mech"; unit: UnitId; isReturnFire: boolean }
  | { kind: "gun" }
  | { kind: "order"; card: CardId }
  | { kind: "overdrive"; faction: FactionId }
  | { kind: "fatigue" };

/** One hit on your side: a mech of yours (by unit) or your Walker. */
export interface Hit {
  source: HitSource;
  victim: UnitId | "walker";
  damage: number;
}

/**
 * The hits `side` took in one move: `events` are what applying it gave,
 * `before` the state it was applied to (who stood where).
 */
export function hitsTaken(
  before: BattleState,
  events: readonly BattleEvent[],
  side: Side = "player"
): Hit[] {
  const foe = otherSide(side);
  const theirs = before.sides[foe].board;
  const mine = before.sides[side].board;
  const hits: Hit[] = [];
  let source: HitSource | null = null;
  for (const e of events) {
    switch (e.type) {
      case "attack":
        if (e.side !== foe) source = null;
        else if (e.from === "walker") source = { kind: "gun" };
        else {
          const unit = theirs[e.from]?.unit;
          source = unit ? { kind: "mech", unit, isReturnFire: false } : null;
        }
        break;
      case "returnFire": {
        const unit = e.side === foe ? theirs[e.from]?.unit : undefined;
        source = unit ? { kind: "mech", unit, isReturnFire: true } : null;
        break;
      }
      case "order":
        source = e.side === foe ? { kind: "order", card: e.card.unit } : null;
        break;
      // A trap of theirs goes off in the middle of your move.
      case "tripwire":
        source = e.side === foe ? { kind: "order", card: "tripwire" } : null;
        break;
      case "rigBlast":
        source = e.side === foe ? { kind: "order", card: "rigged" } : null;
        break;
      case "overdrive":
        source =
          e.side === foe ? { kind: "overdrive", faction: e.faction } : null;
        break;
      case "fatigue":
        source = e.side === side ? { kind: "fatigue" } : null;
        break;
      case "hit": {
        const victim = mine[e.slot]?.unit;
        if (e.side === side && source && victim && e.damage > 0) {
          hits.push({ source, victim, damage: e.damage });
        }
        break;
      }
      case "walkerHit":
        if (e.side === side && source && e.damage > 0) {
          hits.push({ source, victim: "walker", damage: e.damage });
        }
        break;
    }
  }
  return hits;
}

/** Hits alike (same source, same victim, same damage), counted. */
export interface HitGroup extends Hit {
  count: number;
}

function sourceKey(source: HitSource): string {
  switch (source.kind) {
    case "mech":
      return `${source.unit}${source.isReturnFire ? ":back" : ""}`;
    case "order":
      return `order:${source.card}`;
    case "overdrive":
      return `overdrive:${source.faction}`;
    default:
      return source.kind;
  }
}

/** The `n` biggest of `hits`, alike ones together, the most damage first. */
export function biggestHits(hits: readonly Hit[], n = 3): HitGroup[] {
  const groups = new Map<string, HitGroup>();
  for (const hit of hits) {
    const key = `${sourceKey(hit.source)}>${hit.victim}>${hit.damage}`;
    const group = groups.get(key);
    if (group) group.count += 1;
    else groups.set(key, { ...hit, count: 1 });
  }
  return [...groups.values()]
    .sort(
      (a, b) => b.damage * b.count - a.damage * a.count || b.damage - a.damage
    )
    .slice(0, n);
}

function times(count: number): string {
  if (count === 1) return "";
  if (count === 2) return ", twice";
  return `, ${count} times`;
}

/** "Their Artillery hit your Walker for 4, twice." */
export function hitLine(group: HitGroup): string {
  const victim =
    group.victim === "walker"
      ? "your Walker"
      : `your ${cardDef(group.victim).name}`;
  const tail = ` for ${group.damage}${times(group.count)}.`;
  const { source } = group;
  switch (source.kind) {
    case "mech":
      return source.isReturnFire
        ? `Their ${cardDef(source.unit).name} hit back at ${victim}${tail}`
        : `Their ${cardDef(source.unit).name} hit ${victim}${tail}`;
    case "gun":
      return `Their Walker's gun hit ${victim}${tail}`;
    case "order":
      return `Their ${cardDef(source.card).name} hit ${victim}${tail}`;
    case "overdrive":
      return `Their ${OVERDRIVES[source.faction].name} hit ${victim}${tail}`;
    case "fatigue":
      return `Your empty deck hit ${victim}${tail}`;
  }
}
