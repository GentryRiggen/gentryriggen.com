import {
  RULES,
  UNITS,
  backOf,
  canBombard,
  canUpgrade,
  frontOf,
  isFront,
  laneOf,
  reachableSlots,
  statsOf,
  unitsCosting,
  valueOf,
} from "./cards";
import { viewActions } from "./engine";
import type { Action, Card, SlotIndex, Target, UnitId } from "./types";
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

/** One thing a mech could be, with the stats it would have. */
interface Candidate {
  unit: UnitId;
  atk: number;
  hull: number;
  maxHull: number;
  value: number;
}

/**
 * What a mech in the view could be: itself, or every unit of its cost
 * carrying its (visible) upgrades. Upgraded means it can't be a Decoy.
 */
function candidates(mech: SeenMech): Candidate[] {
  if (!isHidden(mech)) {
    return [
      {
        unit: mech.unit,
        atk: mech.atk,
        hull: mech.hull,
        maxHull: mech.maxHull,
        value: valueOf(mech),
      },
    ];
  }
  const isUpgraded = mech.guns + mech.plating > 0;
  const units = unitsCosting(mech.cost).filter(
    (unit) => !isUpgraded || canUpgrade(unit)
  );
  return units.map((unit) => {
    const spec = { unit, guns: mech.guns, plating: mech.plating };
    const stats = statsOf(spec);
    return {
      unit,
      atk: stats.atk,
      hull: stats.hull,
      maxHull: stats.hull,
      value: valueOf(spec),
    };
  });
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
  const damage = attacker ? attacker.atk : RULES.gunDamage;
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
  const attackerDef = attacker ? UNITS[attacker.unit] : null;
  // Drones can't be answered at all.
  const isRemote = !!attackerDef?.pattern?.remote;
  // Firing reveals the attacker (not a Stalker) before any reply comes.
  const after = me.board.map((m, i) =>
    m && i === from && !attackerDef?.stealth ? { ...m, revealed: true } : m
  );
  return options.map((c) => {
    const def = UNITS[c.unit];
    const destroyed = !def.pattern || c.hull <= damage;
    const answers =
      attacker !== null &&
      !isRemote &&
      !destroyed &&
      c.atk > 0 &&
      reachableSlots(def.pattern, laneOf(target.slot), after).includes(
        from as SlotIndex
      );
    const back = answers ? c.atk : 0;
    return {
      weight: 1 / options.length,
      unit: c.unit,
      damage,
      destroyed,
      back,
      attackerDestroyed: attacker !== null && back >= attacker.hull,
    };
  });
}

/** Rough worth of a mech at `hull` of `maxHull`. */
function worth(value: number, hull: number, maxHull: number): number {
  return value * (0.5 + (0.5 * Math.max(0, hull)) / maxHull);
}

/** Expected value of a mech that may be face-down. */
function seenWorth(mech: SeenMech): number {
  const options = candidates(mech);
  return (
    options.reduce((sum, c) => sum + worth(c.value, c.hull, c.maxHull), 0) /
    options.length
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
  // Outcomes come in the same order as the defender's candidates.
  const options = candidates(defender);
  let score = 0;
  outcomes.forEach((o, i) => {
    const c = options[i];
    const theirs = worth(c.value, c.hull, c.maxHull);
    let s = o.destroyed ? theirs : (theirs * PARTIAL * o.damage) / c.maxHull;
    if (attacker && !isHidden(attacker) && o.back > 0) {
      const mine = worth(valueOf(attacker), attacker.hull, attacker.maxHull);
      s -= o.attackerDestroyed
        ? mine
        : (mine * PARTIAL * o.back) / attacker.maxHull;
    }
    score += s * o.weight;
  });
  // Learning what a face-down card is has some worth; showing yours costs
  // (a Stalker never shows by firing).
  if (isHidden(defender)) score += 0.3;
  if (
    attacker &&
    !isHidden(attacker) &&
    !attacker.revealed &&
    !UNITS[attacker.unit].stealth
  ) {
    score -= 0.15;
  }
  return score;
}

function scoreDeploy(view: BattleView, card: Card, slot: SlotIndex): number {
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  const def = UNITS[card.unit];
  const stats = statsOf(card);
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

  // A Spotter's look down the lane: face-down cards there get named, and
  // an empty-looking lane may hide a Stalker.
  if (def.scan === "lane") {
    const there = [frontOf(lane), backOf(lane)].map((s) => foe.board[s]);
    const hidden = there.filter((m) => m && isHidden(m)).length;
    score += 0.45 * hidden + (there.some((m) => !m) ? 0.15 : 0);
  }

  // Danger: what their board could do to it next turn. Nothing can aim at a
  // Stalker they haven't found.
  const after = me.board.map((m, i) => (i === slot ? { revealed: false } : m));
  let incoming = 0;
  foe.board.forEach((mech, i) => {
    if (!mech || def.stealth) return;
    const options = candidates(mech);
    for (const c of options) {
      const p = UNITS[c.unit].pattern;
      if (reachableSlots(p, laneOf(i as SlotIndex), after).includes(slot)) {
        incoming += c.atk / options.length;
      }
    }
  });
  if (incoming >= stats.hull) score -= 0.3 * valueOf(card);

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
      return card ? scoreDeploy(view, card, action.slot) : -Infinity;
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
