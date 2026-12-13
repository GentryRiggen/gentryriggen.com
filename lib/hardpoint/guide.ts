/**
 * Words for the How to play guide and the battle's info line, built from the
 * rules data (`UNITS`, `RULES`, `RUN`) so they can't drift from the engine.
 */

import {
  ORDERS,
  ORDER_IDS,
  RULES,
  UNITS,
  UNIT_IDS,
  type OrderAim,
  type Pattern,
  canTakeTrack,
  unitsCosting,
} from "./battle/cards";
import type { OrderId, UnitId } from "./battle/types";
import { MODULE_PICKS } from "./run/modules";
import { RUN } from "./run/run";

/** Which enemy slots a pattern reaches, in one plain line. */
export function reachLine(pattern: Pattern | null): string {
  if (!pattern)
    return "Never fires. Any hit pops it, but in front it still guards.";
  const reach = pattern.revealedOnly
    ? pattern.lanes === "any"
      ? "Any lane: any revealed enemy mech, front or back, even past a guard."
      : "Its own lane only: any revealed enemy mech there."
    : pattern.lanes === "any"
      ? pattern.ignoresGuard
        ? "Any lane: any enemy mech, front or back, even past a guard."
        : "Any lane: the front of any lane, or the back of a lane whose front is empty."
      : pattern.ignoresGuard
        ? "Its own lane only: front or back, even past a guard."
        : "Its own lane only: the front, or the back when the front is empty.";
  const extras = [
    pattern.remote ? "Nothing can hit back." : "",
    pattern.bombards ? "" : "Can't fire at the Walker.",
  ].filter(Boolean);
  return [reach, ...extras].join(" ");
}

/**
 * The few words on a card for what makes it different, or null:
 * "HIDDEN" (a Stalker; "FOUND" once the enemy has seen it), "ANY REVEALED"
 * (drones), "ANY LANE" (Artillery).
 */
export function unitTag(unit: UnitId, isFound = false): string | null {
  const def = UNITS[unit];
  if (def.stealth) return isFound ? "FOUND" : "HIDDEN";
  if (def.pattern?.revealedOnly) return "ANY REVEALED";
  return def.pattern?.lanes === "any" ? "ANY LANE" : null;
}

/** What a unit does besides firing, in short plain lines. */
export function unitNotes(unit: UnitId): string[] {
  const def = UNITS[unit];
  return [
    def.deploy === "back" ? "Back row only." : "",
    def.stealth
      ? "Hidden: the enemy sees an empty slot, even after it fires. A Scout's ping, a Spotter or being hit shows it. An enemy shot that bumps into it shows it too, and that shot is spent."
      : "",
    def.scan === "lane"
      ? "Deployed, it shows every enemy mech in its lane, Stalkers too."
      : "",
    def.scan === "stealth"
      ? "Deployed, it pings its lane: any Stalker there shows."
      : "",
  ].filter(Boolean);
}

export interface UnitGuide {
  id: UnitId;
  name: string;
  cost: number;
  atk: number;
  hull: number;
  /** "lane": stays in its lane; "any": reaches across lanes; "never": can't fire. */
  reach: "lane" | "any" | "never";
  line: string;
  /** Anything else it does (deploy rules, hiding, scans). */
  notes: string[];
}

/** One guide row per unit, in deck order of cost. */
export function unitGuides(): UnitGuide[] {
  return UNIT_IDS.map((id): UnitGuide => {
    const def = UNITS[id];
    return {
      id,
      name: def.name,
      cost: def.cost,
      atk: def.atk,
      hull: def.hull,
      reach: !def.pattern
        ? "never"
        : def.pattern.lanes === "any"
          ? "any"
          : "lane",
      line: reachLine(def.pattern),
      notes: unitNotes(id),
    };
  }).sort((a, b) => a.cost - b.cost);
}

/** "a Scout", "an Artillery". */
function withArticle(name: string): string {
  return `${/^[aeiou]/i.test(name) ? "an" : "a"} ${name}`;
}

/**
 * "a Scout or a Holo Decoy": what a face-down card of `cost` could be (never
 * a Stalker: it shows no card at all).
 */
export function cloakedOptions(cost: number, isUpgraded = false): string {
  const names = unitsCosting(cost)
    // Upgrades only go on mechs that fire.
    .filter((id) => !isUpgraded || UNITS[id].pattern)
    .map((id) => withArticle(UNITS[id].name));
  return names.length ? names.join(" or ") : "something unknown";
}

/** The info line for a face-down enemy card. */
export function cloakedLine(cost: number, isUpgraded = false): string {
  const ups = isUpgraded ? " It's upgraded." : "";
  return `Cloaked: ${cloakedOptions(cost, isUpgraded)}.${ups} It shows itself when it fires or is hit.`;
}

/**
 * The guide's one line on Legs. Which units keep to the back row when they
 * step comes from the rules data.
 */
export function legsLine(): string {
  const backOnly = UNIT_IDS.filter(
    (id) => canTakeTrack(id, "legs") && UNITS[id].deploy === "back"
  ).map((id) => withArticle(UNITS[id].name));
  const back = backOnly.length
    ? ` ${capitalise(backOnly.join(" or "))} keeps to the back row.`
    : "";
  return `Legs (an upgrade): once a turn, tap the mech, then MOVE to step to an empty slot next to it. No power, it stays cloaked, and it can still fire.${back}`;
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Every cost a face-down card can have, cheapest first. */
export function cloakedCosts(): number[] {
  const costs = UNIT_IDS.filter((id) => !UNITS[id].stealth).map(
    (id) => UNITS[id].cost
  );
  return [...new Set(costs)].sort((a, b) => a - b);
}

/** The units that hide completely (Stalkers), for the guide's note. */
export function stealthUnits(): UnitId[] {
  return UNIT_IDS.filter((id) => UNITS[id].stealth);
}

/** What an order can be aimed at, in a few plain words. */
export const ORDER_AIM_LINE: Record<OrderAim, string> = {
  enemyLane: "Aim: one enemy lane.",
  enemyMech: "Aim: one revealed enemy mech.",
  ownMech: "Aim: one of your ready mechs.",
  ownMechOrWalker: "Aim: a damaged mech of yours, or your Walker.",
};

export interface OrderGuide {
  id: OrderId;
  name: string;
  cost: number;
  line: string;
  aim: string;
}

/** One guide row per order, cheapest first. */
export function orderGuides(): OrderGuide[] {
  return ORDER_IDS.map((id) => {
    const def = ORDERS[id];
    return {
      id,
      name: def.name,
      cost: def.cost,
      line: def.rule,
      aim: ORDER_AIM_LINE[def.aim],
    };
  }).sort((a, b) => a.cost - b.cost);
}

/** The numbers the guide quotes, straight from the rules. */
export const GUIDE_NUMBERS = {
  commanders: RUN.battles,
  startPower: RULES.startPower,
  maxPower: RULES.maxPower,
  openingHand: RULES.openingHand,
  secondHand: RULES.openingHand + RULES.secondSideExtra,
  secondPower: RULES.startPower + RULES.secondSidePower,
  gunDamage: RULES.gunDamage,
  patchUp: RUN.patchUp,
  startModules: MODULE_PICKS.start,
  eliteModules: MODULE_PICKS.elite,
} as const;
