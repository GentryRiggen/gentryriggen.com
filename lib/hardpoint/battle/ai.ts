import {
  RULES,
  UNITS,
  backOf,
  canBombard,
  frontOf,
  isFront,
  laneOf,
  reachableSlots,
  unitsCosting,
} from "./cards";
import { viewActions } from "./engine";
import type { Action, SlotIndex, Target, UnitId } from "./types";
import { type BattleView, type SeenMech, isHidden, otherSide } from "./view";

/**
 * One possible result of an attack, seen from the attacker's side. A
 * face-down defender gives one outcome per unit it could be (same cost),
 * each equally likely.
 */
export interface AttackOutcome {
  weight: number;
  /** The defender's unit, `null` when the target is the Walker. */
  unit: UnitId | null;
  damage: number;
  destroyed: boolean;
  /** Damage the attacker takes back. */
  back: number;
  attackerDestroyed: boolean;
}

/** What a mech in the view could be: itself, or every unit of its cost. */
function candidates(mech: SeenMech): { unit: UnitId; hull: number }[] {
  if (!isHidden(mech)) return [{ unit: mech.unit, hull: mech.hull }];
  return unitsCosting(mech.cost).map((unit) => ({
    unit,
    hull: UNITS[unit].hull,
  }));
}

/**
 * Predicts an attack from public information only (the player's preview and
 * the AI both use it). `from` is "walker" for the Walker's gun.
 */
export function predictAttack(
  view: BattleView,
  from: SlotIndex | "walker",
  target: Target
): AttackOutcome[] {
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  const attacker = from === "walker" ? null : me.board[from];
  if (attacker && isHidden(attacker)) return [];
  const damage = attacker ? UNITS[attacker.unit].atk : RULES.gunDamage;
  if (target.kind === "walker") {
    return [
      {
        weight: 1,
        unit: null,
        damage,
        destroyed: damage >= foe.walker,
        back: 0,
        attackerDestroyed: false,
      },
    ];
  }
  const defender = foe.board[target.slot];
  if (!defender) return [];
  const options = candidates(defender);
  return options.map(({ unit, hull }) => {
    const def = UNITS[unit];
    const destroyed = !def.pattern || hull <= damage;
    const answers =
      attacker !== null &&
      !destroyed &&
      def.atk > 0 &&
      reachableSlots(def.pattern, laneOf(target.slot), me.board).includes(
        from as SlotIndex
      );
    const back = answers ? def.atk : 0;
    return {
      weight: 1 / options.length,
      unit,
      damage,
      destroyed,
      back,
      attackerDestroyed: attacker !== null && back >= attacker.hull,
    };
  });
}

/** Rough worth of a unit at `hull`. */
function worth(unit: UnitId, hull: number): number {
  const def = UNITS[unit];
  return def.value * (0.5 + (0.5 * Math.max(0, hull)) / def.hull);
}

/** Expected value of a mech that may be face-down. */
function seenWorth(mech: SeenMech): number {
  const options = candidates(mech);
  return (
    options.reduce((sum, c) => sum + worth(c.unit, c.hull), 0) / options.length
  );
}

const WALKER_POINT = 0.8;
const PARTIAL = 0.6;
const LETHAL = 1000;

function scoreAttack(
  view: BattleView,
  from: SlotIndex | "walker",
  target: Target
): number {
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  const attacker = from === "walker" ? null : me.board[from];
  const outcomes = predictAttack(view, from, target);
  if (target.kind === "walker") {
    const { damage, destroyed } = outcomes[0];
    if (destroyed) return LETHAL;
    const urgency = foe.walker <= 8 ? 1.5 : 1;
    return damage * WALKER_POINT * urgency;
  }
  const defender = foe.board[target.slot];
  if (!defender) return -Infinity;
  let score = 0;
  for (const o of outcomes) {
    const unit = o.unit as UnitId;
    const def = UNITS[unit];
    const hull = isHidden(defender) ? def.hull : defender.hull;
    let s = o.destroyed
      ? worth(unit, hull)
      : (worth(unit, hull) * PARTIAL * o.damage) / def.hull;
    if (attacker && !isHidden(attacker) && o.back > 0) {
      const mine = UNITS[attacker.unit];
      s -= o.attackerDestroyed
        ? worth(attacker.unit, attacker.hull)
        : (worth(attacker.unit, attacker.hull) * PARTIAL * o.back) / mine.hull;
    }
    score += s * o.weight;
  }
  // Learning what a face-down card is has some worth; showing yours costs.
  if (isHidden(defender)) score += 0.3;
  if (attacker && !isHidden(attacker) && !attacker.revealed) score -= 0.15;
  return score;
}

function scoreDeploy(view: BattleView, unit: UnitId, slot: SlotIndex): number {
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  const def = UNITS[unit];
  const lane = laneOf(slot);
  const front = isFront(slot);
  const myCount = me.board.filter(Boolean).length;
  let score = 0.6 + def.cost * 0.35;

  // Holding lanes: an empty lane lets their mechs bombard our Walker.
  const laneEmpty = !me.board[frontOf(lane)] && !me.board[backOf(lane)];
  if (laneEmpty) score += 1.1;

  // Guarding the back row.
  const behind = me.board[backOf(lane)];
  if (front && behind) score += 0.25 * seenWorth(behind);
  if (!front && !me.board[frontOf(lane)]) score -= 0.3;

  // Row by role: reachers sit back, brawlers and fakes stand in front.
  const pattern = def.pattern;
  const sitsBack = pattern && (pattern.ignoresGuard || pattern.lanes === "any");
  if (sitsBack) score += front ? -0.6 : 0.6;
  else score += front ? 0.4 : -0.3;

  // Threat next turn.
  if (pattern) {
    if (canBombard(pattern, lane, foe.board)) score += 0.7;
    else if (reachableSlots(pattern, lane, foe.board).length > 0) score += 0.3;
  }

  // Danger: what their board could do to it next turn.
  const after = me.board.map((m, i) => (i === slot ? ({} as object) : m));
  let incoming = 0;
  foe.board.forEach((mech, i) => {
    if (!mech) return;
    const options = candidates(mech);
    for (const c of options) {
      const p = UNITS[c.unit].pattern;
      if (reachableSlots(p, laneOf(i as SlotIndex), after).includes(slot)) {
        incoming += UNITS[c.unit].atk / options.length;
      }
    }
  });
  if (incoming >= def.hull) score -= 0.3 * def.value;

  // Not overfilling: keep room, don't dump everything.
  if (myCount >= 4) score -= 0.8 * (myCount - 3);
  return score;
}

/** How much the AI likes `action`. Ending the turn scores 0. */
export function scoreAction(view: BattleView, action: Action): number {
  switch (action.type) {
    case "end":
      return 0;
    case "deploy": {
      const card = view.sides[view.me].hand?.find((c) => c.uid === action.card);
      return card ? scoreDeploy(view, card.unit, action.slot) : -Infinity;
    }
    case "attack":
      return scoreAttack(view, action.from, action.target);
    case "gun":
      return scoreAttack(view, "walker", { kind: "mech", slot: action.slot });
  }
}

/**
 * The greedy commander: the best-scoring action, or `end` when nothing
 * scores above zero. Sees only `view`, so it can't cheat.
 */
export function chooseAction(view: BattleView): Action {
  let best: Action = { type: "end" };
  let bestScore = 0.05;
  for (const action of viewActions(view)) {
    const score = scoreAction(view, action);
    if (score > bestScore) {
      best = action;
      bestScore = score;
    }
  }
  return best;
}
