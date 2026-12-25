import {
  COMBO_RULES,
  ORDERS,
  ORDER_RULES,
  UNITS,
  isOrder,
} from "@/lib/hardpoint/battle/cards";
import { gunNow, playCost } from "@/lib/hardpoint/battle/combo";
import { legalActions } from "@/lib/hardpoint/battle/engine";
import { FACTIONS, hitDamage } from "@/lib/hardpoint/battle/factions";
import { OVERDRIVES, OVERDRIVE_RULES } from "@/lib/hardpoint/battle/overdrive";
import type { BattleState, OrderId, Side } from "@/lib/hardpoint/battle/types";
import {
  type BattleView,
  isHidden,
  publicView,
} from "@/lib/hardpoint/battle/view";
import { cloakedLine } from "@/lib/hardpoint/guide";
import { cardName } from "./cardName";
import type { PlayedCard } from "./fx";
import type { PlaceKey, Selection, TargetOption } from "./targeting";

/**
 * The one line of words under the board (0.58.2 moved it here): what is
 * tapped. Always the same shape, so it can be read at a glance and nothing
 * that matters is cut off on a phone: the name, how it is right now (why it
 * can't be played, fired, jammed), then its rule. Cost, attack and hull are
 * on the card itself, and where it can go is lit on the board.
 */

/** What to tap for each kind of order. */
const ORDER_AIM_WORDS = {
  enemyLane: "Tap a lane.",
  enemyMech: "Tap one.",
  ownMech: "Tap one.",
  ownAnyMech: "Tap one.",
  ownMechOrWalker: "Tap one.",
  ownWalker: "Tap your Walker.",
  enemySlot: "Tap an enemy slot.",
  enemyAnySlot: "Tap an enemy slot.",
  ownSide: "Tap one of your lit mechs to play it.",
} as const;

/** Longer than this and a phone's two lines can't hold it. */
const TWO_LINES = 112;

/** Needs the smaller type, which fits three lines in the same room. */
export function isLongLine(text: string): boolean {
  return text.length > TWO_LINES;
}

/** The info line while an order just played is up: its whole rule. */
export function playedLine({ card, side }: PlayedCard): string {
  if (!isOrder(card.unit)) return "";
  const order = ORDERS[card.unit];
  return `${side === "player" ? "You play" : "They play"} ${order.name}: ${order.rule}`;
}

/** The set damage of the player's orders that hit enemy mechs. */
const ORDER_DAMAGE: Partial<Record<OrderId, number>> = {
  barrage: ORDER_RULES.barrageDamage,
  orbitalLance: ORDER_RULES.orbitalDamage,
};

/**
 * A rule's first sentence with what Dug In makes of its `damage` on the
 * enemy's front row, when the enemy has it and it changes the number:
 * "2 damage to every enemy mech in a lane, even unseen (1 to their front
 * row: Dug In). Lane empty after? ...".
 */
export function withDugIn(
  state: BattleState,
  rule: string,
  damage: number | undefined
): string {
  const foe = state.sides.enemy.faction ?? null;
  if (!foe || damage === undefined) return rule;
  const front = hitDamage(foe, 0, damage);
  if (front === damage) return rule;
  const end = rule.indexOf(".");
  const at = end === -1 ? rule.length : end;
  const clause = ` (${front} to their front row: ${FACTIONS[foe].traitName})`;
  return `${rule.slice(0, at)}${clause}${rule.slice(at)}`;
}

/** `name: now, then the rule`, with the gaps closed. */
function sentence(name: string, parts: readonly string[]): string {
  return `${name}: ${parts.filter(Boolean).join(" ")}`;
}

/** A ready Overdrive, read out: its rule, then (yours) what a tap does. */
function overdriveLine(
  state: BattleState,
  side: Side,
  isLooking: boolean
): string {
  const { faction } = state.sides[side];
  if (!faction) return "";
  const { name, aim } = OVERDRIVES[faction];
  if (side === "enemy") return `Their ${name}: ${OVERDRIVES[faction].rule}`;
  const rule =
    aim === "enemyLane"
      ? withDugIn(state, OVERDRIVES[faction].rule, OVERDRIVE_RULES.hammerDamage)
      : OVERDRIVES[faction].rule;
  if (state.active !== "player" || isLooking) return `${name}: ${rule}`;
  const canUse = legalActions(state).some((a) => a.type === "overdrive");
  const how = !canUse
    ? " Nothing for it to do right now."
    : aim === "enemyLane"
      ? ` ${ORDER_AIM_WORDS.enemyLane}`
      : // Its button now reads "Use <name>".
        " Tap Use to confirm.";
  return `${name}: ${rule}${how}`;
}

type SeenMech = NonNullable<BattleView["sides"][Side]["board"][number]>;

/** What is going on with a mech that its card only hints at. */
function mechNow(
  state: BattleState,
  side: Side,
  mech: Exclude<SeenMech, { hidden: true }>,
  can: { hit: boolean; step: boolean },
  isLooking: boolean
): string[] {
  if (isHidden(mech)) return [];
  const def = UNITS[mech.unit];
  const isMine = side === "player";
  const isMyTurn = state.active === "player" && !state.winner && !isLooking;
  const fires = def.pattern !== null && def.atk > 0;
  const ready =
    !isMine || !fires || mech.jammed
      ? ""
      : mech.deployedThisTurn
        ? "Fires next turn."
        : mech.hasAttacked
          ? can.step
            ? "Fired. It can still step."
            : "Fired this turn."
          : isMyTurn && !can.hit
            ? can.step
              ? "Nothing in reach from here. It can step."
              : "Nothing in reach."
            : "";
  return [
    mech.jammed ? "Jammed for a turn." : "",
    ready,
    mech.shielded ? "Shielded: the next hit does nothing." : "",
    mech.boost > 0 ? `+${mech.boost} on its next shot.` : "",
    mech.dark ? "Unseen until your next turn." : "",
    mech.marked
      ? `Marked: the next hit does ${COMBO_RULES.markDamage} more.`
      : "",
    mech.lit ? `Lit up: mechs hit it ${COMBO_RULES.litAtk} harder.` : "",
    mech.rigged
      ? `Rigged: what destroys it takes ${COMBO_RULES.rigDamage}.`
      : "",
  ];
}

export function infoLine(
  state: BattleState,
  selection: Selection,
  targets: ReadonlyMap<PlaceKey, TargetOption>,
  {
    isPuzzle = false,
    isLooking = false,
  }: {
    isPuzzle?: boolean;
    /** Watched back (0.98.0): the rules, never what to do with them. */
    isLooking?: boolean;
  } = {}
): string {
  const player = state.sides.player;
  // The board a battle ended on can still be read when it is watched back.
  if (state.winner && !isLooking) return "";
  const isMyTurn = state.active === "player" && !isLooking;
  if (selection?.kind === "card") {
    const card = player.hand.find((c) => c.uid === selection.uid);
    if (card) {
      const cost = playCost(player, card.unit);
      const short =
        isMyTurn && cost > player.power ? `Needs ${cost} power.` : "";
      const isStuck = isMyTurn && !short && targets.size === 0;
      if (isOrder(card.unit)) {
        const order = ORDERS[card.unit];
        return sentence(order.name, [
          short,
          isStuck ? "Nothing to aim it at right now." : "",
          withDugIn(state, order.rule, ORDER_DAMAGE[card.unit]),
          isMyTurn && !short && !isStuck ? ORDER_AIM_WORDS[order.aim] : "",
        ]);
      }
      return sentence(cardName(card), [
        short,
        isStuck ? "No empty slot for it right now." : "",
        UNITS[card.unit].rule,
      ]);
    }
  }
  // Watchtower and a Relay (which stands face-up, so this is public).
  const gun = gunNow(state, "player");
  const gunRule = withDugIn(
    state,
    `${gun} damage to a revealed enemy mech, once a turn.`,
    gun
  );
  if (selection?.kind === "gun") return `Walker gun: ${gunRule}`;
  if (selection?.kind === "trait") {
    const faction = state.sides[selection.side].faction;
    if (!faction) return "";
    const info = FACTIONS[faction];
    const whose = selection.side === "player" ? "Your" : "Their";
    return `${whose} trait, ${info.traitName}: ${info.traitRule}`;
  }
  if (selection?.kind === "overdrive") {
    return overdriveLine(state, selection.side, isLooking);
  }
  if (selection?.kind === "mech" || selection?.kind === "inspect") {
    const side = selection.kind === "mech" ? "player" : selection.side;
    const seen = publicView(state, "player").sides[side].board[selection.slot];
    if (seen) {
      if (isHidden(seen)) {
        return cloakedLine(seen.cost, state.sides[side].faction);
      }
      const options = [...targets.values()];
      const can = {
        hit: options.some((t) => t.action.type === "attack"),
        step: options.some((t) => t.action.type === "move"),
      };
      return sentence(cardName(seen), [
        ...mechNow(state, side, seen, can, isLooking),
        UNITS[seen.unit].rule,
      ]);
    }
  }
  if (selection?.kind === "walker") {
    if (selection.side === "enemy") {
      return "Enemy Walker: a mech can fire at it when its own lane has no enemy mechs.";
    }
    return player.gunUsed && isMyTurn
      ? "Your Walker gun has fired this turn. It's ready again next turn."
      : `Walker gun: ${gunRule}${isMyTurn ? " Nothing revealed to hit yet." : ""}`;
  }
  if (isLooking) return "Tap anything to read it.";
  if (!isMyTurn) return "Enemy turn. Tap anything to read it.";
  if (isPuzzle) {
    const left = state.sides.enemy.walker;
    return legalActions(state).some((a) => a.type !== "end")
      ? "Bring their Walker down this turn. Tap anything to read it."
      : `Out of moves. Their Walker has ${left} hull left.`;
  }
  // The same words every turn: the game doesn't point at moves.
  return "Your turn. Tap anything to read it.";
}
