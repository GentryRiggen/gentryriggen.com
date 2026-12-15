/**
 * Words for the How to play guide and the battle's info line, built from the
 * rules data (`UNITS`, `RULES`, `DECK_RULES`) so they can't drift from the
 * engine.
 */

import {
  DECK_RULES,
  ORDERS,
  ORDER_IDS,
  RULES,
  UNITS,
  UNIT_IDS,
  type OrderAim,
  type Pattern,
  canBeFaceDown,
  cardDef,
  costOf,
  poolOf,
  unitsCosting,
} from "./battle/cards";
import {
  FACTIONS,
  FACTION_IDS,
  type FactionDef,
  TRAIT_RULES,
} from "./battle/factions";
import type { CardId, FactionId, OrderId, UnitId } from "./battle/types";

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
        : pattern.frontOnly
          ? "Any lane: the front row only."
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
    def.deploy === "front" ? "Front row only." : "",
    def.landsFaceUp ? "Lands face-up: it never hides." : "",
    def.guardsNear
      ? "Guards the back slots of its own lane and the lanes beside it."
      : "",
    def.bombardBonus > 0
      ? `Hits the enemy Walker for ${def.bombardBonus} more.`
      : "",
    def.slipsPast
      ? "While unseen it can hit the enemy Walker even past their mechs."
      : "",
    def.stealth
      ? "Hidden: the enemy sees an empty slot, even after it fires. A Scout's ping, a Spotter or being hit shows it. An enemy shot that bumps into it shows it too, and that shot is spent."
      : "",
    def.scan === "lane"
      ? "Deployed, it shows every enemy mech in its lane, Stalkers too."
      : "",
    def.scan === "stealth"
      ? "Deployed, it pings its lane: any Stalker there shows."
      : "",
    def.legs ? legsLine() : "",
    // A combo card's rule is the whole of what it does.
    def.combo ? def.rule : "",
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
      reach:
        !def.pattern || def.atk <= 0
          ? "never"
          : def.pattern.lanes === "any"
            ? "any"
            : "lane",
      line:
        def.pattern && def.atk <= 0
          ? "Never fires and never hits back, but in front it still guards."
          : reachLine(def.pattern),
      notes: unitNotes(id),
    };
  }).sort((a, b) => a.cost - b.cost);
}

/** "a Scout", "an Artillery". */
function withArticle(name: string): string {
  return `${/^[aeiou]/i.test(name) ? "an" : "a"} ${name}`;
}

/**
 * "a Militia or a Holo Decoy": what a face-down card of `cost` could be,
 * from its side's `faction` when known (never a Stalker or a Shade: they
 * show no card at all).
 */
export function cloakedOptions(
  cost: number,
  faction: FactionId | null = null
): string {
  const names = unitsCosting(cost, faction).map((id) =>
    withArticle(UNITS[id].name)
  );
  return names.length ? names.join(" or ") : "something unknown";
}

/** The info line for a face-down enemy card. */
export function cloakedLine(
  cost: number,
  faction: FactionId | null = null
): string {
  return `Cloaked: ${cloakedOptions(cost, faction)}. It shows itself when it fires, steps or is hit.`;
}

/** The mechs with Legs built in ("the Strider"). */
function legsNames(): string {
  const names = UNIT_IDS.filter((id) => UNITS[id].legs).map(
    (id) => `the ${UNITS[id].name}`
  );
  return names.join(" and ");
}

/** The guide's one line on Legs. */
export function legsLine(): string {
  const who = legsNames();
  return `Legs (${who}): once a turn, tap it, then Move to step to an empty slot next to it. No power, and it can still fire, but stepping shows what it is.`;
}

/** Every cost a face-down card can have, cheapest first. */
export function cloakedCosts(): number[] {
  const costs = UNIT_IDS.filter(canBeFaceDown).map((id) => UNITS[id].cost);
  return [...new Set(costs)].sort((a, b) => a - b);
}

/** The units that hide completely (Stalkers, Shades), for the guide's note. */
export function stealthUnits(): UnitId[] {
  return UNIT_IDS.filter((id) => UNITS[id].stealth);
}

/** What an order can be aimed at, in a few plain words. */
export const ORDER_AIM_LINE: Record<OrderAim, string> = {
  enemyLane: "Aim: one enemy lane.",
  enemyMech: "Aim: one revealed enemy mech.",
  ownMech: "Aim: one of your ready mechs.",
  ownAnyMech: "Aim: any mech of yours.",
  ownWalker: "No aim: tap your Walker to play it.",
  ownMechOrWalker: "Aim: a damaged mech of yours, or your Walker.",
  enemySlot: "Aim: one enemy slot that isn't face-up.",
  enemyAnySlot: "Aim: any enemy slot, even one that looks empty.",
  ownSide: "No aim: your whole side at once.",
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

export interface FactionGuide extends FactionDef {
  /** Its own cards (Neutral ones left out), cheapest first. */
  cards: CardId[];
}

/** Each faction, its trait and its own cards, in the screens' order. */
export function factionGuides(): FactionGuide[] {
  return FACTION_IDS.map((id) => ({
    ...FACTIONS[id],
    cards: poolOf(id)
      .filter((c) => cardDef(c).faction === id)
      .sort(
        (a, b) =>
          costOf(a) - costOf(b) ||
          cardDef(a).name.localeCompare(cardDef(b).name)
      ),
  }));
}

/** The Neutral cards every faction shares, cheapest first. */
export function neutralCards(): CardId[] {
  return poolOf("brass")
    .filter((c) => cardDef(c).faction === "neutral")
    .sort((a, b) => costOf(a) - costOf(b));
}

/** The numbers the guide quotes, straight from the rules. */
export const GUIDE_NUMBERS = {
  deckSize: DECK_RULES.size,
  maxCopies: DECK_RULES.maxCopies,
  watchtowerGun: TRAIT_RULES.watchtowerGun,
  hotStartCost: TRAIT_RULES.hotStartCost,
  walkerHull: RULES.walkerHull,
  startPower: RULES.startPower,
  maxPower: RULES.maxPower,
  openingHand: RULES.openingHand,
  secondHand: RULES.openingHand + RULES.secondSideExtra,
  secondPower: RULES.startPower + RULES.secondSidePower,
  gunDamage: RULES.gunDamage,
} as const;
