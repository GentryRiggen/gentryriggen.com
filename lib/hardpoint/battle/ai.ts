import {
  COMBO_RULES,
  DECK_RULES,
  KIT_RULES,
  LANES,
  RULES,
  ORDERS,
  ORDER_RULES,
  SLOTS,
  UNITS,
  backOf,
  canBombard,
  cardDef,
  costOf,
  frontOf,
  isFront,
  FIELD_KIT,
  isCombo,
  isOrder,
  laneOf,
  reachableSlots,
  unitsCosting,
  valueOf,
} from "./cards";
import {
  answerNow,
  attackNow,
  gunNow,
  isFreeNow,
  landedDamage,
  playCost,
  shotDamage,
} from "./combo";
import { isReady, lastOrder, viewActions } from "./engine";
import { hasTrait, hitDamage, isHotStart } from "./factions";
import { OVERDRIVE_RULES, isOverdriveHull } from "./overdrive";
import type {
  Action,
  Card,
  CardId,
  FactionId,
  Lane,
  Mech,
  OrderId,
  OrderTarget,
  SlotIndex,
  Target,
  UnitId,
} from "./types";
import {
  type BattleView,
  type SeenMech,
  type SideView,
  isHidden,
  isUnseen,
  otherSide,
} from "./view";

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
  /** How likely it is to be this, out of 1. */
  share: number;
}

/**
 * How much a face-down guess weighs a unique card against a base one: few
 * decks carry the Arsenal's cards, and none below a Captain's opponent.
 */
export const ARSENAL_GUESS = 0.1;
/** A combo card (0.38.0) is likelier, but no starter holds one. */
export const COMBO_GUESS = 0.2;
/**
 * The field kit (0.92.0): in no starter, no commander's deck and no lesson,
 * so a commander doesn't expect one behind a card back until that side has
 * shown it (0.97.0, `SideView.shown`). Any weight before that moved how the
 * AI reads every face-down card of its cost (the faction matrix and the
 * lessons both shifted), so it is none; a face-down card that could only be
 * one still is (`candidates`). The player's own preview and the guide always
 * name every card it could be.
 */
export const KIT_GUESS = 0;

/** How likely a guess is to be this card, next to a base one. */
export function guessWeight(id: CardId): number {
  if (cardDef(id).arsenal) return ARSENAL_GUESS;
  if (FIELD_KIT.includes(id)) return KIT_GUESS;
  return isCombo(id) ? COMBO_GUESS : 1;
}

/** What a side has shown that its hidden cards are guessed from. */
type Shown = Pick<SideView, "shown" | "board" | "discard">;

/**
 * `guessWeight` for one side's hidden cards, knowing what it has shown. A
 * field kit card seen this battle is in the deck for certain, so it counts
 * as much as a base card, less the copies in plain sight: face-up on the
 * board or in the discard, those aren't behind a card back. One card shown
 * says nothing about the others of the kit.
 */
export function guessWeights(side: Shown): (id: CardId) => number {
  if (side.shown.length === 0) return guessWeight;
  const weights = new Map<CardId, number>();
  for (const id of side.shown) {
    const inSight =
      side.discard.filter((card) => card.unit === id).length +
      side.board.filter((m) => m && !isHidden(m) && m.unit === id).length;
    const left = Math.max(0, DECK_RULES.maxCopies - inSight);
    weights.set(id, left / DECK_RULES.maxCopies);
  }
  return (id) => weights.get(id) ?? guessWeight(id);
}

/**
 * What a mech in the view could be: itself, or every unit of its cost in
 * its side's faction (public), each at full hull, a unique card less
 * likely than a base one and a field kit card only once it was shown.
 */
function candidates(
  mech: SeenMech,
  side: SideView,
  everyCard = false
): Candidate[] {
  if (!isHidden(mech)) {
    return [
      {
        unit: mech.unit,
        atk: mech.atk,
        hull: mech.hull,
        maxHull: mech.maxHull,
        value: valueOf(mech.unit),
        share: 1,
      },
    ];
  }
  const all = unitsCosting(mech.cost, side.faction);
  // The preview's odds stay as they are, whatever has been shown.
  const weigh = everyCard ? guessWeight : guessWeights(side);
  const likely = all.filter((unit) => weigh(unit) > 0);
  // The player's preview names every card it could be, the field kit as
  // likely as the other combo cards.
  const units = everyCard || likely.length === 0 ? all : likely;
  const weightOf = (unit: UnitId) =>
    likely.length === 0 ? 1 : weigh(unit) || COMBO_GUESS;
  const total = units.reduce((sum, unit) => sum + weightOf(unit), 0);
  return units.map((unit) => ({
    unit,
    atk: UNITS[unit].atk,
    hull: UNITS[unit].hull,
    maxHull: UNITS[unit].hull,
    value: valueOf(unit),
    share: weightOf(unit) / total,
  }));
}

/**
 * Predicts an attack from public information only (the player's preview and
 * the AI both use it). `from` is "walker" for the Walker's gun. The preview
 * passes `everyCard`: a face-down target might be any card of its cost,
 * the field kit included, which a commander doesn't expect yet.
 */
export function predictAttack(
  view: BattleView,
  from: SlotIndex | "walker",
  target: Target,
  everyCard = false
): AttackOutcome[] {
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  const attacker = from === "walker" ? null : me.board[from];
  if (attacker && isHidden(attacker)) return [];
  // An Overcharge adds to the shot; Watchtower to the gun.
  const aimed = target.kind === "mech" ? foe.board[target.slot] : null;
  const shot = attacker
    ? shotDamage(view, view.me, attacker, aimed)
    : gunNow(view, view.me);
  if (target.kind === "walker") {
    // The Wrecker hits a Walker harder.
    const bonus = attacker ? UNITS[attacker.unit].bombardBonus : 0;
    return [
      {
        weight: 1,
        unit: null,
        damage: shot + bonus,
        destroyed: shot + bonus >= foe.walker,
        back: 0,
        attackerDestroyed: false,
      },
    ];
  }
  const defender = foe.board[target.slot];
  if (!defender) return [];
  const options = candidates(defender, foe, everyCard);
  // Dug In takes the edge off hits on their front row, and on ours; Hold
  // the Line (public, on a face-up mech) takes all of it.
  const isShielded = !isHidden(defender) && defender.shielded === true;
  const damage = landedDamage(foe.faction, target.slot, defender, shot);
  // A jammed mech can't hit back (only a face-up mech can be jammed).
  const isJammed = !isHidden(defender) && defender.jammed;
  const attackerDef = attacker ? UNITS[attacker.unit] : null;
  // Drones can't be answered at all.
  const isRemote = !!attackerDef?.pattern?.remote;
  // Firing reveals the attacker (not a Stalker) before any reply comes; the
  // reply is aimed as the defender sees our board (our other unseen
  // Stalkers are empty slots to it).
  const after = me.board.map((m, i) => {
    if (!m || isHidden(m)) return m;
    if (i === from) {
      return attackerDef?.stealth ? m : { ...m, revealed: true };
    }
    return isUnseen(m) ? null : m;
  });
  // What a face-up one hits back with, our shooter showing.
  const answer = isHidden(defender)
    ? null
    : answerNow(
        {
          sides: { ...view.sides, [view.me]: { ...me, board: after } },
        },
        otherSide(view.me),
        defender
      );
  return options.map((c) => {
    const def = UNITS[c.unit];
    const destroyed = !isShielded && (!def.pattern || c.hull <= damage);
    const answers =
      attacker !== null &&
      !isRemote &&
      !isJammed &&
      // All Eyes: nothing answers this turn.
      !me.allEyes &&
      !destroyed &&
      c.atk > 0 &&
      reachableSlots(def.pattern, laneOf(target.slot), after).includes(
        from as SlotIndex
      );
    const grudge = !isHidden(defender) && def.holdsGrudge ? 1 : 0;
    const back = answers
      ? hitDamage(
          me.faction,
          from as SlotIndex,
          (answer ?? c.atk + def.retort) + grudge
        )
      : 0;
    return {
      weight: c.share,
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
function seenWorth(mech: SeenMech, side: SideView): number {
  const options = candidates(mech, side);
  return options.reduce(
    (sum, c) => sum + worth(c.value, c.hull, c.maxHull) * c.share,
    0
  );
}

const WALKER_POINT = 0.8;
const PARTIAL = 0.6;
/** A Ripsaw's kill: another shot to come. */
const RAMPAGE = 1;
const LETHAL = 1000;

/**
 * What learning what a hidden enemy is is worth: more for a dearer card,
 * and more again with a Drone Bay to send at it (drones and the Walker gun
 * only hit revealed mechs).
 */
const INFO_BASE = 0.15;
const INFO_PER_COST = 0.1;
const INFO_PER_BAY = 0.5;
/** A Spotter names a whole lane at once, without trading for it. */
const SPOTTER_INFO = 1.4;
/** A Drone Bay with no revealed target, and one per revealed target. */
const BAY_IDLE = -0.6;
const BAY_PER_TARGET = 0.45;
/** A Scout's ping down a lane that looks empty: a Stalker may be there. */
const PROBE = 0.35;
/** Moving must beat standing still by this much (no shuffling about). */
const MOVE_COST = 0.15;

/** Drone Bays the AI has on the board or in hand. */
function droneBays(view: BattleView): number {
  const me = view.sides[view.me];
  const bays = (unit: UnitId) => UNITS[unit].pattern?.revealedOnly === true;
  return (
    me.board.filter((m) => m && !isHidden(m) && bays(m.unit)).length +
    (me.hand ?? []).filter((c) => !isOrder(c.unit) && bays(c.unit)).length
  );
}

/** What a reveal is worth against Fade: it lasts only till their turn ends. */
const FADE_INFO = 0.6;

function infoWorth(view: BattleView, cost: number): number {
  const foe = view.sides[otherSide(view.me)];
  return (
    (INFO_BASE + INFO_PER_COST * cost) *
    (1 + INFO_PER_BAY * Math.min(1, droneBays(view))) *
    (hasTrait(foe.faction, "fade") ? FADE_INFO : 1)
  );
}

/** What a Sleeper gives up by firing before it is fully wound. */
function waking(mech: SeenMech | null): number {
  if (!mech || isHidden(mech) || !UNITS[mech.unit].sleeps) return 0;
  if (mech.revealed || (mech.charge ?? 0) >= COMBO_RULES.sleeperMax) return 0;
  return COMBO_RULES.sleeperStep * WALKER_POINT * 0.8;
}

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
    return damage * WALKER_POINT * urgency - waking(attacker);
  }
  const defender = foe.board[target.slot];
  if (!defender) return -Infinity;
  // Outcomes come in the same order as the defender's candidates.
  const options = candidates(defender, foe);
  let score = 0;
  outcomes.forEach((o, i) => {
    const c = options[i];
    const theirs = worth(c.value, c.hull, c.maxHull);
    let s = o.destroyed ? theirs : (theirs * PARTIAL * o.damage) / c.maxHull;
    if (o.destroyed && attacker && !isHidden(attacker)) {
      if (UNITS[attacker.unit].rampages) s += RAMPAGE;
    }
    if (attacker && !isHidden(attacker) && o.back > 0) {
      const mine = worth(
        valueOf(attacker.unit),
        attacker.hull,
        attacker.maxHull
      );
      s -= o.attackerDestroyed
        ? mine
        : (mine * PARTIAL * o.back) / attacker.maxHull;
    }
    score += s * o.weight;
  });
  // A hit shows what a face-down card is (when it survives to be seen);
  // showing yours costs a little (a Stalker never shows by firing, and
  // Fade hides it again).
  if (isHidden(defender)) score += infoWorth(view, defender.cost);
  if (
    attacker &&
    !isHidden(attacker) &&
    !attacker.revealed &&
    !UNITS[attacker.unit].stealth &&
    !hasTrait(me.faction, "fade")
  ) {
    score -= 0.15;
  }
  // A Sleeper strikes early only for a kill worth having.
  if (!outcomes.every((o) => o.destroyed)) score -= waking(attacker);
  return score;
}

/**
 * What their face-down card would fire for if it were `c`. A field kit card
 * they have shown is known for what it does: an Ambusher hits harder from
 * a card back. (The rest are guessed at their plain attack, as ever.)
 */
function faceDownShot(
  view: BattleView,
  uid: number,
  c: Candidate,
  target: SeenMech | { revealed: boolean } | null
): number {
  if (!FIELD_KIT.includes(c.unit)) return c.atk;
  const shooter: Mech = {
    uid,
    unit: c.unit,
    atk: c.atk,
    maxHull: c.maxHull,
    hull: c.hull,
    revealed: false,
    deployedThisTurn: false,
    hasAttacked: false,
    hasMoved: false,
    jammed: false,
    boost: 0,
    hitThisTurn: false,
  };
  const at = target && "uid" in target ? target : null;
  return shotDamage(view, otherSide(view.me), shooter, at);
}

/**
 * Expected damage the opponent's visible mechs could aim at `slot` next
 * turn, against our `board` (a hidden Stalker still guards: a shot past it
 * bumps into it).
 */
function incomingAt(
  view: BattleView,
  board: readonly (SeenMech | { revealed: boolean } | null)[],
  slot: SlotIndex
): number {
  const foe = view.sides[otherSide(view.me)];
  const mine = view.sides[view.me].faction;
  let incoming = 0;
  foe.board.forEach((mech, i) => {
    // A jammed mech can't fire on its next turn.
    if (!mech || (!isHidden(mech) && mech.jammed)) return;
    const options = candidates(mech, foe);
    for (const c of options) {
      const p = UNITS[c.unit].pattern;
      if (reachableSlots(p, laneOf(i as SlotIndex), board).includes(slot)) {
        const atk = isHidden(mech)
          ? faceDownShot(view, mech.uid, c, board[slot])
          : attackNow(view, otherSide(view.me), mech);
        incoming += hitDamage(mine, slot, atk) * c.share;
      }
    }
  });
  return incoming;
}

function scoreDeploy(view: BattleView, card: Card, slot: SlotIndex): number {
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  if (isOrder(card.unit)) return -Infinity;
  const unit = card.unit;
  const def = UNITS[unit];
  const hull = def.hull;
  const lane = laneOf(slot);
  const front = isFront(slot);
  const myCount = me.board.filter(Boolean).length;
  let score = 0.6 + def.cost * 0.35;
  // A free one leaves the power for something else.
  if (isFreeNow(me, unit)) score += FREE_CARD;
  // A Loader wants a gun in front of it.
  if (def.loads) {
    const gunner = me.board[frontOf(lane)];
    score += gunner && !isHidden(gunner) && gunner.atk > 0 ? 1.4 : -0.8;
  }

  // Holding lanes: an empty lane lets their mechs bombard our Walker.
  const laneEmpty = !me.board[frontOf(lane)] && !me.board[backOf(lane)];
  if (laneEmpty) score += 1.1;

  // Guarding the back row (a Cathedral guards the lanes beside it too).
  const behind = me.board[backOf(lane)];
  if (front && behind) score += 0.25 * seenWorth(behind, me);
  if (front && def.guardsNear) {
    for (const l of LANES) {
      const back = me.board[backOf(l)];
      if (l !== lane && Math.abs(l - lane) <= 1 && back && !me.board[l]) {
        score += 0.25 * seenWorth(back, me);
      }
    }
  }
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

  const there = [frontOf(lane), backOf(lane)].map((s) => foe.board[s]);
  // A Spotter's look down the lane names every face-down card there, and
  // an empty-looking lane may hide a Stalker.
  if (def.scan === "lane") {
    for (const m of there) {
      if (m && isHidden(m)) score += SPOTTER_INFO * infoWorth(view, m.cost);
    }
    if (there.some((m) => !m) && foe.turnsTaken > 0) score += 0.15;
  }
  // A Scout's ping: worth more where the lane looks empty, since that is
  // where a Stalker would be (and where our bombards would bump into it).
  if (def.scan === "stealth" && foe.turnsTaken > 0 && there.every((m) => !m)) {
    score += PROBE;
  }
  // Drones only hit what has been revealed: a Bay with nothing to shoot
  // at is idle.
  if (pattern?.revealedOnly) {
    const targets = foe.board.filter((m) => m && !isHidden(m)).length;
    score += targets === 0 ? BAY_IDLE : BAY_PER_TARGET * Math.min(3, targets);
  }

  // Danger: what their board could do to it next turn. Nothing can aim at a
  // Stalker they haven't found.
  if (!def.stealth) {
    const after = me.board.map((m, i) =>
      i === slot ? { revealed: false } : m
    );
    if (incomingAt(view, after, slot) >= hull) {
      score -= 0.3 * valueOf(unit);
    }
  }

  // Hot Start or a Hotrod: it may fire at once, so its best shot now
  // counts too.
  if (
    pattern &&
    (def.charges || isHotStart(me.faction, me.hotStartUsed, def.cost))
  ) {
    score += HOT_SHOT * bestAttackFrom(view, unit, slot);
  }
  // A Field Medic wants a hurt mech in front of it, face-up.
  if (def.mends) {
    const patient = me.board[frontOf(lane)];
    if (patient && !isHidden(patient) && patient.revealed) {
      const hurt = Math.min(KIT_RULES.mend, patient.maxHull - patient.hull);
      score += hurt > 0 ? 0.3 * hurt : 0.2;
    }
  }
  // A Relay: a harder gun every turn, if nothing else stands to do it.
  if (
    def.boostsGun &&
    !me.board.some((m) => m && !isHidden(m) && UNITS[m.unit].boostsGun)
  ) {
    score += 0.5;
  }

  // Not overfilling: keep room, don't dump everything.
  if (myCount >= 4) score -= 0.8 * (myCount - 3);
  return score;
}

/** A card that costs nothing to play right now. */
const FREE_CARD = 1;

/** Share of a Hot Start mech's best shot a deploy counts (it may not fire). */
const HOT_SHOT = 0.8;

/** The best shot a fresh `unit` at `slot` could take at once. */
function bestAttackFrom(
  view: BattleView,
  unit: UnitId,
  slot: SlotIndex
): number {
  const def = UNITS[unit];
  const placed = {
    uid: -1,
    unit,
    atk: def.atk,
    maxHull: def.hull,
    hull: def.hull,
    revealed: false,
    deployedThisTurn: false,
    hasAttacked: false,
    hasMoved: true,
    jammed: false,
    boost: 0,
    hitThisTurn: false,
  };
  const me = view.sides[view.me];
  const board = me.board.map((m, i) => (i === slot ? placed : m));
  const after: BattleView = {
    ...view,
    sides: { ...view.sides, [view.me]: { ...me, board } },
  };
  return bestAttack(after, slot);
}

/** The best attack `from` could make now (0 when nothing is worth it). */
function bestAttack(view: BattleView, from: SlotIndex): number {
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  const mech = me.board[from];
  if (!mech || isHidden(mech) || !isReady(mech)) return 0;
  const pattern = UNITS[mech.unit].pattern;
  let best = 0;
  for (const slot of reachableSlots(pattern, laneOf(from), foe.board)) {
    best = Math.max(best, scoreAttack(view, from, { kind: "mech", slot }));
  }
  if (canBombard(pattern, laneOf(from), foe.board)) {
    best = Math.max(best, scoreAttack(view, from, { kind: "walker" }));
  }
  return best;
}

/**
 * How well placed our board is for their next turn: lanes held (an empty
 * one lets them bombard), back mechs guarded, mechs out of reach of what
 * could destroy them, each where its pattern likes to stand, and lanes we
 * could bombard through.
 */
function boardScore(view: BattleView, board: (SeenMech | null)[]): number {
  const foe = view.sides[otherSide(view.me)];
  let score = 0;
  for (const lane of LANES) {
    if (board[frontOf(lane)] || board[backOf(lane)]) score += 1;
  }
  for (const slot of SLOTS) {
    const mech = board[slot];
    if (!mech || isHidden(mech)) continue;
    const value = worth(valueOf(mech.unit), mech.hull, mech.maxHull);
    const pattern = UNITS[mech.unit].pattern;
    const front = isFront(slot);
    if (!front && board[frontOf(laneOf(slot))]) score += 0.25 * value;
    if (!isUnseen(mech)) {
      const incoming = incomingAt(view, board, slot);
      score -=
        incoming >= mech.hull
          ? 0.5 * value
          : (0.15 * value * incoming) / mech.maxHull;
    }
    const sitsBack =
      pattern && (pattern.ignoresGuard || pattern.lanes === "any");
    if (sitsBack) score += front ? -0.3 : 0.3;
    else score += front ? 0.2 : -0.15;
    if (pattern && canBombard(pattern, laneOf(slot), foe.board)) score += 0.4;
  }
  return score;
}

/**
 * A Legs step: how much better our board stands after it, plus what it
 * does for this mech's attack this turn. A step that opens a better shot
 * (a clear lane to bombard through) is worth that shot, so it is taken
 * before firing; one that loses a shot counts the loss, so the mech fires
 * first and steps after.
 */
function scoreMove(view: BattleView, from: SlotIndex, to: SlotIndex): number {
  const me = view.sides[view.me];
  const board = [...me.board];
  board[to] = board[from];
  board[from] = null;
  const moved: BattleView = {
    ...view,
    sides: { ...view.sides, [view.me]: { ...me, board } },
  };
  let score = boardScore(view, board) - boardScore(view, me.board);
  const here = bestAttack(view, from);
  const there = bestAttack(moved, to);
  if (there > here) score += there;
  else score += there - here;
  return score - MOVE_COST;
}

/**
 * What a point of power spent on an order could have bought instead: an
 * order must beat this to be played (deploys usually come first, and an
 * order takes what power is left).
 */
const ORDER_POWER = 0.55;
/** A card drawn now. */
const DRAW_WORTH = 0.9;
/** A slot that looks empty might hide a Stalker for a Scan or a Barrage. */
const UNSEEN_CHANCE = 0.2;

/** The view with one of our mechs (or one of theirs) changed. */
function withMech(
  view: BattleView,
  side: "me" | "foe",
  slot: SlotIndex,
  change: Partial<Mech>
): BattleView {
  const who = side === "me" ? view.me : otherSide(view.me);
  const board = view.sides[who].board.map((m, i) =>
    i === slot && m && !isHidden(m) ? { ...m, ...change } : m
  );
  return {
    ...view,
    sides: { ...view.sides, [who]: { ...view.sides[who], board } },
  };
}

/** Our best attacks this turn, summed over every ready mech. */
function attackPotential(view: BattleView): number {
  return SLOTS.reduce<number>((sum, slot) => sum + bestAttack(view, slot), 0);
}

/** A Scan: what it names in the lane, plus the card it draws. */
function scoreScan(view: BattleView, lane: Lane): number {
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  let score = 0;
  for (const slot of [frontOf(lane), backOf(lane)]) {
    const m = foe.board[slot];
    if (m && isHidden(m)) score += SPOTTER_INFO * infoWorth(view, m.cost);
    else if (!m && foe.turnsTaken > 0) score += UNSEEN_CHANCE * PROBE * 2;
  }
  // The Scan's own slot leaves room in the hand, so the card never burns.
  if (me.deckCount + me.discard.length > 0)
    score += DRAW_WORTH * ORDER_RULES.scanDraw;
  return score;
}

/** A Barrage: each mech it hits in the lane, and what it shows. */
function scoreBarrage(view: BattleView, lane: Lane): number {
  const foe = view.sides[otherSide(view.me)];
  const damage = ORDER_RULES.barrageDamage;
  let score = 0;
  for (const slot of [frontOf(lane), backOf(lane)]) {
    const m = foe.board[slot];
    if (!m) {
      if (foe.turnsTaken > 0) score += UNSEEN_CHANCE * PROBE;
      continue;
    }
    const options = candidates(m, foe);
    const dealt = hitDamage(foe.faction, slot, damage);
    for (const c of options) {
      const theirs = worth(c.value, c.hull, c.maxHull);
      const destroyed = !UNITS[c.unit].pattern || c.hull <= dealt;
      score +=
        (destroyed ? theirs : (theirs * PARTIAL * dealt) / c.maxHull) * c.share;
    }
    if (isHidden(m)) score += infoWorth(view, m.cost);
  }
  return score;
}

/**
 * An EMP on their mech at `slot`: the shots it can't take on its next turn,
 * and the free hits ours get on it now (it can't hit back).
 */
function scoreEmp(view: BattleView, slot: SlotIndex): number {
  const me = view.sides[view.me];
  const target = view.sides[otherSide(view.me)].board[slot];
  if (!target || isHidden(target)) return -Infinity;
  const pattern = UNITS[target.unit].pattern;
  const lane = laneOf(slot);
  const threats = reachableSlots(pattern, lane, me.board).length;
  const threat =
    canBombard(pattern, lane, me.board) || threats > 0
      ? target.atk * (canBombard(pattern, lane, me.board) ? WALKER_POINT : 0.6)
      : 0;
  const jammed = withMech(view, "foe", slot, { jammed: true });
  return threat + attackPotential(jammed) - attackPotential(view);
}

/** A Field Repair: the hull it mends, more when that saves the mech. */
function scoreRepair(view: BattleView, target: OrderTarget): number {
  const me = view.sides[view.me];
  if (target.kind === "walker") {
    const amount = Math.min(ORDER_RULES.repairWalker, me.walkerMax - me.walker);
    const urgency = me.walker <= 8 ? 1.5 : 1;
    return amount * WALKER_POINT * 0.6 * urgency;
  }
  if (target.kind !== "mech") return -Infinity;
  const mech = me.board[target.slot];
  if (!mech || isHidden(mech)) return -Infinity;
  const amount = Math.min(ORDER_RULES.repairMech, mech.maxHull - mech.hull);
  const value = valueOf(mech.unit);
  let score =
    worth(value, mech.hull + amount, mech.maxHull) -
    worth(value, mech.hull, mech.maxHull);
  const incoming = isUnseen(mech) ? 0 : incomingAt(view, me.board, target.slot);
  if (incoming >= mech.hull && incoming < mech.hull + amount) {
    score += 0.5 * value;
  }
  return score;
}

/**
 * A Flare on their slot: what it names, or the chance an empty-looking
 * slot hides a Stalker.
 */
function scoreFlare(view: BattleView, slot: SlotIndex): number {
  const foe = view.sides[otherSide(view.me)];
  const m = foe.board[slot];
  if (m && isHidden(m)) return SPOTTER_INFO * infoWorth(view, m.cost);
  return !m && foe.turnsTaken > 0 ? UNSEEN_CHANCE * PROBE : 0;
}

/** An Overcharge: how much better that mech's best shot gets. */
function scoreOvercharge(view: BattleView, slot: SlotIndex): number {
  const boosted = withMech(view, "me", slot, {
    boost: ORDER_RULES.overchargeAtk,
  });
  return bestAttack(boosted, slot) - bestAttack(view, slot);
}

/**
 * A Getaway for our mech at `slot`: the hull it gets back, the wreck it
 * avoids and (with the power to land it again as the turn's Hot Start) the
 * second shot, against its place on the board and a shot not yet taken.
 */
function scoreGetaway(view: BattleView, slot: SlotIndex): number {
  const me = view.sides[view.me];
  const mech = me.board[slot];
  if (!mech || isHidden(mech)) return -Infinity;
  const value = valueOf(mech.unit);
  const now = worth(value, mech.hull, mech.maxHull);
  let score = worth(value, mech.maxHull, mech.maxHull) - now;
  if (incomingAt(view, me.board, slot) >= mech.hull) score += 0.5 * now;
  score -= bestAttack(view, slot);
  const cost = playCost(me, mech.unit);
  if (me.power - ORDERS.getaway.cost < cost) return score - 0.6 - cost * 0.35;
  score -= cost * ORDER_POWER * 0.6;
  if (isHotStart(me.faction, me.hotStartUsed, UNITS[mech.unit].cost)) {
    score += HOT_SHOT * bestAttackFrom(view, mech.unit, slot);
  }
  return score;
}

/** A Ranging Shot: the shot it helps most, now or next turn. */
function scoreRangingShot(view: BattleView, slot: SlotIndex): number {
  const marked = withMech(view, "foe", slot, { marked: 2 });
  let gain = 0;
  for (const from of SLOTS) {
    gain = Math.max(gain, bestAttack(marked, from) - bestAttack(view, from));
  }
  return gain;
}

/** Rigged: the likelier they are to destroy it, the better. */
function scoreRigged(view: BattleView, slot: SlotIndex): number {
  const me = view.sides[view.me];
  const mech = me.board[slot];
  if (!mech || isHidden(mech)) return -Infinity;
  const incoming = isUnseen(mech) ? 0 : incomingAt(view, me.board, slot);
  const falls = Math.min(1, incoming / mech.hull);
  return falls * COMBO_RULES.rigDamage * WALKER_POINT * 0.6;
}

/** A Turncoat: their jammed mech's shot at its neighbour or its Walker. */
function scoreTurncoat(view: BattleView, slot: SlotIndex): number {
  const foeSide = otherSide(view.me);
  const foe = view.sides[foeSide];
  const mech = foe.board[slot];
  if (!mech || isHidden(mech)) return -Infinity;
  const damage = attackNow(view, foeSide, mech);
  const lane = laneOf(slot);
  const mate = isFront(slot) ? backOf(lane) : frontOf(lane);
  const other = foe.board[mate];
  if (!other) {
    if (foe.walker <= damage) return LETHAL;
    return damage * WALKER_POINT * (foe.walker <= 8 ? 1.5 : 1);
  }
  const dealt = landedDamage(foe.faction, mate, other, damage);
  return candidates(other, foe).reduce((sum, c) => {
    const theirs = worth(c.value, c.hull, c.maxHull);
    const falls = !UNITS[c.unit].pattern || c.hull <= dealt;
    return (
      sum + (falls ? theirs : (theirs * PARTIAL * dealt) / c.maxHull) * c.share
    );
  }, 0);
}

/** A Tripwire: what it does to whoever is likeliest to fire down there. */
function scoreTripwire(view: BattleView, lane: Lane): number {
  const foe = view.sides[otherSide(view.me)];
  let best = 0.2;
  for (const slot of [frontOf(lane), backOf(lane)]) {
    const mech = foe.board[slot];
    if (!mech || (!isHidden(mech) && mech.jammed)) continue;
    const dealt = landedDamage(foe.faction, slot, mech, COMBO_RULES.wireDamage);
    const score = candidates(mech, foe).reduce((sum, c) => {
      if (c.atk <= 0 || !UNITS[c.unit].pattern) return sum;
      const theirs = worth(c.value, c.hull, c.maxHull);
      // Destroyed, it never fires either.
      const hit =
        c.hull <= dealt
          ? theirs + c.atk * 0.4
          : (theirs * PARTIAL * dealt) / c.maxHull;
      return sum + hit * c.share;
    }, 0);
    best = Math.max(best, score * 0.75);
  }
  return best;
}

/** A Rerun: the order it brings back, more when there is power for it now. */
function scoreRerun(view: BattleView): number {
  const me = view.sides[view.me];
  const last = lastOrder(me.discard);
  if (!last) return -Infinity;
  const left = me.power - ORDERS.rerun.cost;
  return valueOf(last.unit) * (left >= playCost(me, last.unit) ? 0.55 : 0.35);
}

/** Hold the Line: the danger it takes off each front mech of ours. */
function scoreHoldTheLine(view: BattleView): number {
  const me = view.sides[view.me];
  let score = 0;
  for (const slot of SLOTS) {
    const mech = me.board[slot];
    if (!isFront(slot) || !mech || isHidden(mech) || mech.shielded) continue;
    if (isUnseen(mech)) continue;
    const incoming = incomingAt(view, me.board, slot);
    if (incoming <= 0) continue;
    const value = worth(valueOf(mech.unit), mech.hull, mech.maxHull);
    // One hit only: most of the danger when one shot would destroy it.
    score +=
      incoming >= mech.hull
        ? 0.45 * value
        : (0.3 * value * Math.min(incoming, mech.hull)) / mech.maxHull;
  }
  return score;
}

/** All-In: how much better every ready mech's best shot gets. */
function scoreAllIn(view: BattleView): number {
  let boosted = view;
  for (const slot of SLOTS) {
    const mech = view.sides[view.me].board[slot];
    if (mech && !isHidden(mech) && isReady(mech)) {
      boosted = withMech(boosted, "me", slot, {
        boost: mech.boost + ORDER_RULES.allInAtk,
      });
    }
  }
  return attackPotential(boosted) - attackPotential(view);
}

/**
 * Blackout on their `lane`: the shots its mechs can't take next turn
 * (face-down ones guessed), and the free hits ours get now.
 */
function scoreBlackout(view: BattleView, lane: Lane): number {
  const foe = view.sides[otherSide(view.me)];
  let score = 0;
  for (const slot of [frontOf(lane), backOf(lane)]) {
    const m = foe.board[slot];
    if (!m) {
      if (foe.turnsTaken > 0) score += UNSEEN_CHANCE * PROBE;
      continue;
    }
    if (isHidden(m)) {
      const options = candidates(m, foe);
      score += 0.6 * options.reduce((sum, c) => sum + c.atk * c.share, 0);
      continue;
    }
    if (m.jammed || !UNITS[m.unit].pattern) continue;
    score += scoreEmp(view, slot);
  }
  return score;
}

/**
 * An Orbital Lance at their `slot`: what it would do to the mech there
 * (a face-down card guessed), or the chance an empty-looking slot hides
 * an unseen one.
 */
function scoreOrbitalLance(view: BattleView, slot: SlotIndex): number {
  const foe = view.sides[otherSide(view.me)];
  const m = foe.board[slot];
  if (!m) return foe.turnsTaken > 0 ? UNSEEN_CHANCE * 3 : -Infinity;
  if (isHidden(m)) {
    const dealt = hitDamage(foe.faction, slot, ORDER_RULES.orbitalDamage);
    const options = candidates(m, foe);
    return options.reduce((sum, c) => {
      const theirs = worth(c.value, c.hull, c.maxHull);
      const hit =
        c.hull <= dealt ? theirs : (theirs * PARTIAL * dealt) / c.maxHull;
      return sum + hit * c.share;
    }, 0);
  }
  if (m.shielded) return 0;
  const dealt = hitDamage(foe.faction, slot, ORDER_RULES.orbitalDamage);
  const theirs = worth(valueOf(m.unit), m.hull, m.maxHull);
  return m.hull <= dealt ? theirs : (theirs * PARTIAL * dealt) / m.maxHull;
}

/** How much the AI likes playing order `id` at `target`, power counted. */
function scoreOrder(
  view: BattleView,
  id: OrderId,
  target: OrderTarget
): number {
  const cost = ORDERS[id].cost * ORDER_POWER;
  switch (id) {
    case "scan":
      return target.kind === "lane" ? scoreScan(view, target.lane) - cost : 0;
    case "barrage":
      return target.kind === "lane"
        ? scoreBarrage(view, target.lane) - cost
        : 0;
    case "emp":
      return target.kind === "mech" ? scoreEmp(view, target.slot) - cost : 0;
    case "fieldRepair":
      return scoreRepair(view, target) - cost;
    case "overcharge":
      return target.kind === "mech"
        ? scoreOvercharge(view, target.slot) - cost
        : 0;
    case "flare":
      return target.kind === "mech" ? scoreFlare(view, target.slot) - cost : 0;
    case "rangingShot":
      return target.kind === "mech"
        ? scoreRangingShot(view, target.slot) - cost
        : 0;
    case "rigged":
      return target.kind === "mech" ? scoreRigged(view, target.slot) - cost : 0;
    case "turncoat":
      return target.kind === "mech"
        ? scoreTurncoat(view, target.slot) - cost
        : 0;
    case "tripwire":
      return target.kind === "lane"
        ? scoreTripwire(view, target.lane) - cost
        : 0;
    case "rerun":
      return scoreRerun(view) - cost;
    case "getaway":
      return target.kind === "mech"
        ? scoreGetaway(view, target.slot) - cost
        : 0;
    case "holdTheLine":
      return scoreHoldTheLine(view) - cost;
    case "allIn":
      return scoreAllIn(view) - cost;
    case "blackout":
      return target.kind === "lane"
        ? scoreBlackout(view, target.lane) - cost
        : 0;
    case "orbitalLance":
      return target.kind === "mech"
        ? scoreOrbitalLance(view, target.slot) - cost
        : 0;
    case "entrench":
      return target.kind === "mech"
        ? scoreEntrench(view, target.slot) - cost
        : 0;
    case "counterfire":
      return target.kind === "mech"
        ? scoreCounterfire(view, target.slot) - cost
        : 0;
    case "nitro":
      return scoreNitro(view) - cost;
    case "smoke":
      return target.kind === "mech" ? scoreSmoke(view, target.slot) - cost : 0;
    case "reload":
      return scoreReload(view) - cost;
    case "resupply":
      return scoreResupply(view) - cost;
  }
}

/** Entrench: the hull it adds, more when that saves the mech, less a secret given up. */
function scoreEntrench(view: BattleView, slot: SlotIndex): number {
  const me = view.sides[view.me];
  const mech = me.board[slot];
  if (!mech || isHidden(mech)) return -Infinity;
  const value = valueOf(mech.unit);
  const add = KIT_RULES.entrenchHull;
  let score = 0.3 * add + 0.08 * value;
  const incoming = isUnseen(mech) ? 0 : incomingAt(view, me.board, slot);
  if (incoming >= mech.hull && incoming < mech.hull + add) score += 0.5 * value;
  if (!mech.revealed) score -= UNITS[mech.unit].stealth ? 2 : 0.4;
  return score;
}

/** Counterfire: their mech hit by its own attack. */
function scoreCounterfire(view: BattleView, slot: SlotIndex): number {
  const foeSide = otherSide(view.me);
  const foe = view.sides[foeSide];
  const m = foe.board[slot];
  if (!m || isHidden(m) || m.shielded) return m ? 0 : -Infinity;
  const dealt = landedDamage(foe.faction, slot, m, attackNow(view, foeSide, m));
  const theirs = worth(valueOf(m.unit), m.hull, m.maxHull);
  return m.hull <= dealt ? theirs : (theirs * PARTIAL * dealt) / m.maxHull;
}

/** What the hand could put down with `power`, dearest first. */
function spendable(hand: readonly Card[], power: number): number {
  let left = power;
  for (const cost of hand.map((c) => costOf(c.unit)).sort((a, b) => b - a)) {
    if (cost > 0 && cost <= left) left -= cost;
  }
  return power - left;
}

/**
 * Nitro: the power the hand could use only with it, against the hull it
 * costs; dropping to half hull arms a Berserker (and Redline) too.
 */
function scoreNitro(view: BattleView): number {
  const me = view.sides[view.me];
  const hand = (me.hand ?? []).filter((c) => c.unit !== "nitro");
  const gain =
    spendable(hand, me.power + KIT_RULES.nitroPower) -
    spendable(hand, me.power);
  if (gain <= 0) return -Infinity;
  const after = me.walker - KIT_RULES.nitroHull;
  const urgency = after <= 8 ? 1.6 : 1;
  let score =
    gain * ORDER_POWER * 1.3 -
    KIT_RULES.nitroHull * WALKER_POINT * 0.6 * urgency;
  const berserkers = me.board.filter(
    (m) => m && !isHidden(m) && UNITS[m.unit].redlineAtk > 0
  ).length;
  if (
    berserkers > 0 &&
    !isOverdriveHull(me.walker, me.walkerMax) &&
    isOverdriveHull(after, me.walkerMax)
  ) {
    score += 0.8 * berserkers;
  }
  return score;
}

/** Smoke: the danger it takes off one mech they can see. */
function scoreSmoke(view: BattleView, slot: SlotIndex): number {
  const me = view.sides[view.me];
  const mech = me.board[slot];
  if (!mech || isHidden(mech) || isUnseen(mech)) return -Infinity;
  const incoming = incomingAt(view, me.board, slot);
  const value = worth(valueOf(mech.unit), mech.hull, mech.maxHull);
  return incoming >= mech.hull
    ? 0.6 * value
    : (0.4 * value * incoming) / mech.maxHull;
}

/** Reload: the gun's best shot, again. */
function scoreReload(view: BattleView): number {
  const foe = view.sides[otherSide(view.me)];
  let best = -Infinity;
  for (const slot of SLOTS) {
    const m = foe.board[slot];
    if (!m || isHidden(m)) continue;
    best = Math.max(best, scoreAttack(view, "walker", { kind: "mech", slot }));
  }
  return best;
}

/** Resupply: the cards it draws, as far as there is room and a deck. */
function scoreResupply(view: BattleView): number {
  const me = view.sides[view.me];
  const room = RULES.handMax - ((me.hand?.length ?? 1) - 1);
  const left = me.deckCount + me.discard.length;
  return DRAW_WORTH * Math.min(KIT_RULES.resupplyDraw, room, left);
}

/**
 * What an Overdrive must be worth to be spent now rather than kept: it
 * comes once a battle, so early on only a good one will do, and less and
 * less as the Walker runs out of time to use it.
 */
const OVERDRIVE_HOLD: Readonly<Record<FactionId, number>> = {
  brass: 4,
  rattlers: 1,
  quiet: 1,
  overwatch: 1,
};

function overdriveHold(view: BattleView, faction: FactionId): number {
  const { walker, walkerMax } = view.sides[view.me];
  const left = walker / (walkerMax * OVERDRIVE_RULES.readyShare);
  return OVERDRIVE_HOLD[faction] * Math.min(1, left);
}

/**
 * Hammerfall on their `lane`: what it does to each mech there, and the hit
 * on the Walker as far as the lane is likely to end up empty.
 */
function scoreHammerfall(view: BattleView, lane: Lane): number {
  const foe = view.sides[otherSide(view.me)];
  let score = 0;
  let clear = 1;
  for (const slot of [frontOf(lane), backOf(lane)]) {
    const m = foe.board[slot];
    if (!m) continue;
    if (!isHidden(m) && m.shielded) {
      clear = 0;
      continue;
    }
    const dealt = hitDamage(foe.faction, slot, OVERDRIVE_RULES.hammerDamage);
    let falls = 0;
    for (const c of candidates(m, foe)) {
      const theirs = worth(c.value, c.hull, c.maxHull);
      const destroyed = !UNITS[c.unit].pattern || c.hull <= dealt;
      if (destroyed) falls += c.share;
      score +=
        (destroyed ? theirs : (theirs * PARTIAL * dealt) / c.maxHull) * c.share;
    }
    clear *= falls;
    if (isHidden(m)) score += infoWorth(view, m.cost);
  }
  const damage = OVERDRIVE_RULES.hammerWalker;
  if (clear === 1 && foe.walker <= damage) return LETHAL;
  const urgency = foe.walker <= 8 ? 1.5 : 1;
  return score + clear * damage * WALKER_POINT * urgency;
}

/**
 * Redline: the shots our mechs could take again, as if the first ones were
 * done. `chooseAction` fires everything else first, so this counts what is
 * still standing to be shot at.
 */
function scoreRedline(view: BattleView): number {
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  const board = me.board.map((m) =>
    m && !isHidden(m)
      ? { ...m, hasAttacked: false, deployedThisTurn: false }
      : m
  );
  const rearmed: BattleView = {
    ...view,
    sides: { ...view.sides, [view.me]: { ...me, board } },
  };
  // Enough guns on an open Walker to end it.
  let onWalker = 0;
  for (const slot of SLOTS) {
    const m = board[slot];
    if (!m || isHidden(m) || !isReady(m)) continue;
    const def = UNITS[m.unit];
    if (canBombard(def.pattern, laneOf(slot), foe.board)) {
      onWalker += shotDamage(view, view.me, m) + def.bombardBonus;
    }
  }
  if (onWalker >= foe.walker) return LETHAL;
  return attackPotential(rearmed) - attackPotential(view);
}

/**
 * Lights Out: the danger it takes off each mech they can see, and the
 * shots they will waste on lanes that look open.
 */
function scoreLightsOut(view: BattleView): number {
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  let score = 0;
  for (const slot of SLOTS) {
    const mech = me.board[slot];
    if (!mech || isHidden(mech) || isUnseen(mech)) continue;
    const incoming = incomingAt(view, me.board, slot);
    const value = worth(valueOf(mech.unit), mech.hull, mech.maxHull);
    score +=
      incoming >= mech.hull
        ? 0.6 * value
        : (0.4 * value * incoming) / mech.maxHull;
  }
  const guns = foe.board.filter((m) => m && (isHidden(m) || !m.jammed)).length;
  return score + 0.35 * guns;
}

/** All Eyes: every free shot it buys this turn, and what it names. */
function scoreAllEyes(view: BattleView): number {
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  const safe: BattleView = {
    ...view,
    sides: { ...view.sides, [view.me]: { ...me, allEyes: true } },
  };
  let score = attackPotential(safe) - attackPotential(view);
  for (const m of foe.board) {
    if (m && isHidden(m)) score += SPOTTER_INFO * infoWorth(view, m.cost);
    else if (!m && foe.turnsTaken > 0) score += UNSEEN_CHANCE * PROBE;
  }
  return score;
}

/** How much the AI likes using its Overdrive now, over keeping it. */
function scoreOverdrive(
  view: BattleView,
  action: Extract<Action, { type: "overdrive" }>
): number {
  const { faction } = view.sides[view.me];
  if (!faction) return -Infinity;
  const hold = overdriveHold(view, faction);
  switch (faction) {
    case "brass":
      return action.lane === undefined
        ? -Infinity
        : scoreHammerfall(view, action.lane) - hold;
    case "rattlers":
      return scoreRedline(view) - hold;
    case "quiet":
      return scoreLightsOut(view) - hold;
    case "overwatch":
      return scoreAllEyes(view) - hold;
  }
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
    case "move":
      return scoreMove(view, action.from, action.to);
    case "order": {
      const card = view.sides[view.me].hand?.find((c) => c.uid === action.card);
      return card && isOrder(card.unit)
        ? scoreOrder(view, card.unit, action.target)
        : -Infinity;
    }
    case "overdrive":
      return scoreOverdrive(view, action);
  }
}

/**
 * How sharp a commander plays (0.14.0). `noise` blurs each action's score
 * by up to that much either way, so a lower commander misjudges trades
 * and wastes moves; `random` drives it (seeded, so a battle replays).
 */
export interface Sharpness {
  noise: number;
  random: () => number;
}

/**
 * The greedy commander: the best-scoring action, or `end` when nothing
 * scores above zero. Sees only `view`, so it can't cheat; `sharpness`
 * blurs its judgement (a perfectly sharp one when left out).
 */
export function chooseAction(view: BattleView, sharpness?: Sharpness): Action {
  let best: Action = { type: "end" };
  let bestScore = 0.05;
  /** An All-In worth playing: it goes before any shot it would boost. */
  let setup: Action | null = null;
  /** The best shot that costs nothing to take first (0.38.0). */
  let early: Action | null = null;
  let earlyScore = 0.05;
  /** Redline and Lights Out wait until everything else is done. */
  let last: Action | null = null;
  const { faction } = view.sides[view.me];
  for (const action of viewActions(view)) {
    const blur =
      sharpness && sharpness.noise > 0 && action.type !== "end"
        ? (sharpness.random() * 2 - 1) * sharpness.noise
        : 0;
    const plain = scoreAction(view, action);
    const score = plain + blur;
    // An Overdrive comes once: the sloppiest commander may miss the moment
    // or mistake the lane, but never throws it away on nothing.
    if (action.type === "overdrive" && plain < LETHAL) {
      if (plain <= 0) continue;
      if (faction === "rattlers" || faction === "quiet") {
        if (score > 0.05) last = action;
        continue;
      }
      // All Eyes goes before any shot it would make safe.
      if (faction === "overwatch" && score > 0.05) setup = action;
    }
    if (score > bestScore) {
      best = action;
      bestScore = score;
    }
    if (score > 0.05 && isAllIn(view, action)) setup = action;
    const isShot = action.type === "attack" || action.type === "gun";
    if (isShot && score > earlyScore && !isBetterLate(view, action)) {
      early = action;
      earlyScore = score;
    }
  }
  // The right order: a Chain Gun after the other guns, a Scavenger after
  // the wreck that pays for it.
  if (early && bestScore < LETHAL && isBetterLate(view, best)) best = early;
  if (best.type === "end" && last) return last;
  if (setup && best.type === "attack") return setup;
  return lightFirst(view, best) ?? best;
}

/** With a Fire Control up, the gun lights a target before a mech fires. */
function lightFirst(view: BattleView, best: Action): Action | null {
  if (best.type !== "attack" || best.target.kind !== "mech") return null;
  const me = view.sides[view.me];
  const hasLight = me.board.some(
    (m) => m && !isHidden(m) && UNITS[m.unit].lights
  );
  const { slot } = best.target;
  const target = view.sides[otherSide(view.me)].board[slot];
  if (me.gunUsed || !hasLight || !target || isHidden(target)) return null;
  return { type: "gun", slot };
}

/** Would this move be worth more after another shot? */
function isBetterLate(view: BattleView, action: Action): boolean {
  const me = view.sides[view.me];
  if (action.type === "attack") {
    const mech = me.board[action.from];
    return !!mech && !isHidden(mech) && UNITS[mech.unit].revsUp;
  }
  if (action.type !== "deploy") return false;
  const card = me.hand?.find((c) => c.uid === action.card);
  return (
    !!card &&
    !isOrder(card.unit) &&
    UNITS[card.unit].salvages &&
    !isFreeNow(me, card.unit)
  );
}

function isAllIn(view: BattleView, action: Action): boolean {
  if (action.type !== "order") return false;
  const card = view.sides[view.me].hand?.find((c) => c.uid === action.card);
  return card?.unit === "allIn" || card?.unit === "rangingShot";
}
