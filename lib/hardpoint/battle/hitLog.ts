/**
 * "What hit you" (0.16.0): the damage your side took, as plain facts for
 * the loss card. Never advice: each line says what hit what, for how
 * much and how often, and nothing about what to do. Pure.
 */

import { LANES, cardDef, laneOf } from "./cards";
import { OVERDRIVES } from "./overdrive";
import type {
  BattleEvent,
  BattleState,
  CardId,
  FactionId,
  Lane,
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
  /** The round it landed in. */
  round: number;
  /**
   * Where it landed: the lane your mech stood in, or the one a mech of
   * theirs hit your Walker from. Null when it has none (an empty deck).
   */
  lane: Lane | null;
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
  /** The lane of the mech of theirs that is firing. */
  let from: Lane | null = null;
  const { round } = before;
  for (const e of events) {
    switch (e.type) {
      case "attack":
        from = e.from === "walker" ? null : laneOf(e.from);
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
        from = null;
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
        from = null;
        break;
      case "fatigue":
        source = e.side === side ? { kind: "fatigue" } : null;
        from = null;
        break;
      case "hit": {
        const victim = mine[e.slot]?.unit;
        if (e.side === side && source && victim && e.damage > 0) {
          const lane = laneOf(e.slot);
          hits.push({ source, victim, damage: e.damage, round, lane });
        }
        break;
      }
      case "walkerHit":
        if (e.side === side && source && e.damage > 0) {
          const hit = { source, damage: e.damage, round, lane: from };
          hits.push({ ...hit, victim: "walker" });
        }
        break;
    }
  }
  return hits;
}

/** Hits alike (same source, same victim, same damage), counted. */
export interface HitGroup extends Pick<Hit, "source" | "victim" | "damage"> {
  count: number;
  /** The rounds they landed in, in order, each once. */
  rounds: number[];
  /** The lanes they came down, left to right, each once. */
  lanes: Lane[];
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
    const { source, victim, damage, round, lane } = hit;
    const rounds = new Set([...(group?.rounds ?? []), round]);
    const lanes = new Set([...(group?.lanes ?? []), lane]);
    groups.set(key, {
      source,
      victim,
      damage,
      count: (group?.count ?? 0) + 1,
      rounds: [...rounds].sort((a, b) => a - b),
      lanes: LANES.filter((l) => lanes.has(l)),
    });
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

const LANE_NAMES = ["left", "middle", "right"] as const;

/** "Middle lane, rounds 4 to 8." Where and when a line's hits landed. */
export function hitPlace({ rounds, lanes }: HitGroup): string {
  const first = rounds[0];
  const last = rounds[rounds.length - 1];
  const when = first === last ? `round ${first}` : `rounds ${first} to ${last}`;
  const names = lanes.map((lane) => LANE_NAMES[lane]).join(" and ");
  const where =
    lanes.length === LANES.length
      ? "every lane, "
      : lanes.length > 0
        ? `${names} ${lanes.length > 1 ? "lanes" : "lane"}, `
        : "";
  const line = `${where}${when}.`;
  return line.charAt(0).toUpperCase() + line.slice(1);
}

/** "Their Artillery hit your Walker for 4, twice." */
export function hitLine(
  group: Pick<HitGroup, "source" | "victim" | "damage" | "count">
): string {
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
