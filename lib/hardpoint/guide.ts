/**
 * Words for the How to play guide and the battle's info line, built from the
 * rules data (`UNITS`, `RULES`, `RUN`) so they can't drift from the engine.
 */

import {
  RULES,
  UNITS,
  UNIT_IDS,
  type Pattern,
  unitsCosting,
} from "./battle/cards";
import type { UnitId } from "./battle/types";
import { RUN } from "./run/run";

/** Which enemy slots a pattern reaches, in one plain line. */
export function reachLine(pattern: Pattern | null): string {
  if (!pattern)
    return "Never fires. Any hit pops it, but in front it still guards.";
  if (pattern.lanes === "any") {
    return pattern.ignoresGuard
      ? "Any lane: any enemy mech, front or back, even past a guard."
      : "Any lane: the front of any lane, or the back of a lane whose front is empty.";
  }
  return pattern.ignoresGuard
    ? "Its own lane only: front or back, even past a guard."
    : "Its own lane only: the front, or the back when the front is empty.";
}

/** A short tag for cards that reach past their own lane, or null. */
export function reachTag(pattern: Pattern | null): string | null {
  return pattern?.lanes === "any" ? "ANY LANE" : null;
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
    };
  }).sort((a, b) => a.cost - b.cost);
}

/** "a Scout", "an Artillery". */
function withArticle(name: string): string {
  return `${/^[aeiou]/i.test(name) ? "an" : "a"} ${name}`;
}

/** "a Scout or a Holo Decoy": what a face-down card of `cost` could be. */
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

/** Every cost a card can have, cheapest first. */
export function cloakedCosts(): number[] {
  return [...new Set(UNIT_IDS.map((id) => UNITS[id].cost))].sort(
    (a, b) => a - b
  );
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
} as const;
