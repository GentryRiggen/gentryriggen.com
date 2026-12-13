import {
  RULES,
  SLOTS,
  STARTER_DECK,
  UNITS,
  canBombard,
  emptyBoard,
  laneOf,
  reachableSlots,
} from "./cards";
import { mulberry32, shuffle } from "./rng";
import type {
  Action,
  ApplyResult,
  BattleEvent,
  BattleState,
  Card,
  Mech,
  Side,
  SideState,
  SlotIndex,
  UnitId,
} from "./types";
import { type BattleView, isHidden, otherSide, publicView } from "./view";

export interface NewBattleOptions {
  decks?: Partial<Record<Side, readonly UnitId[]>>;
}

function newSide(deck: Card[]): SideState {
  return {
    walker: RULES.walkerHull,
    power: 0,
    maxPower: 0,
    turnsTaken: 0,
    deck,
    hand: [],
    board: emptyBoard(),
    fatigue: RULES.fatigueStart,
    gunUsed: false,
  };
}

/**
 * A new battle, the player to move. Card uids are dealt after the shuffle,
 * so a face-down card's uid says nothing about what it is.
 */
export function newBattle(
  seed: number,
  options: NewBattleOptions = {}
): BattleState {
  const random = mulberry32(seed);
  let nextUid = 1;
  const deal = (units: readonly UnitId[]): Card[] =>
    shuffle(units, random).map((unit) => ({ uid: nextUid++, unit }));
  const state: BattleState = {
    seed,
    round: 1,
    active: "player",
    winner: null,
    sides: {
      player: newSide(deal(options.decks?.player ?? STARTER_DECK)),
      enemy: newSide(deal(options.decks?.enemy ?? STARTER_DECK)),
    },
  };
  const ignored: BattleEvent[] = [];
  for (let i = 0; i < RULES.openingHand; i += 1) {
    draw(state, "player", ignored);
  }
  for (let i = 0; i < RULES.openingHand + RULES.secondSideExtra; i += 1) {
    draw(state, "enemy", ignored);
  }
  startTurn(state, "player", ignored, false);
  return state;
}

function clone(state: BattleState): BattleState {
  return JSON.parse(JSON.stringify(state)) as BattleState;
}

function damageWalker(
  state: BattleState,
  side: Side,
  damage: number,
  events: BattleEvent[]
): void {
  const s = state.sides[side];
  s.walker = Math.max(0, s.walker - damage);
  events.push({ type: "walkerHit", side, damage, hull: s.walker });
  if (s.walker <= 0 && !state.winner) {
    state.winner = otherSide(side);
    events.push({ type: "win", side: state.winner });
  }
}

function draw(state: BattleState, side: Side, events: BattleEvent[]): void {
  const s = state.sides[side];
  const card = s.deck.shift();
  if (!card) {
    const damage = s.fatigue;
    s.fatigue += 1;
    events.push({ type: "fatigue", side, damage });
    damageWalker(state, side, damage, events);
    return;
  }
  if (s.hand.length >= RULES.handMax) {
    events.push({ type: "burn", side, card });
    return;
  }
  s.hand.push(card);
  events.push({ type: "draw", side, card });
}

function startTurn(
  state: BattleState,
  side: Side,
  events: BattleEvent[],
  shouldDraw: boolean
): void {
  const s = state.sides[side];
  state.active = side;
  s.turnsTaken += 1;
  s.maxPower = Math.min(RULES.maxPower, RULES.startPower + (s.turnsTaken - 1));
  s.power = s.maxPower;
  s.gunUsed = false;
  for (const mech of s.board) {
    if (mech) {
      mech.deployedThisTurn = false;
      mech.hasAttacked = false;
    }
  }
  events.push({ type: "turnStart", side, round: state.round, power: s.power });
  if (shouldDraw) draw(state, side, events);
}

/** A mech that may attack now. */
export function isReady(mech: Mech): boolean {
  return (
    !mech.deployedThisTurn &&
    !mech.hasAttacked &&
    UNITS[mech.unit].pattern !== null
  );
}

/** Every legal action for the side shown in `view`, `end` last. */
export function viewActions(view: BattleView): Action[] {
  if (view.winner || view.active !== view.me) return [];
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  const actions: Action[] = [];
  const seenCards = new Set<UnitId>();
  for (const card of me.hand ?? []) {
    if (UNITS[card.unit].cost > me.power) continue;
    // Two copies of a card make the same moves; offer the first only.
    if (seenCards.has(card.unit)) continue;
    seenCards.add(card.unit);
    for (const slot of SLOTS) {
      if (!me.board[slot])
        actions.push({ type: "deploy", card: card.uid, slot });
    }
  }
  for (const from of SLOTS) {
    const mech = me.board[from];
    if (!mech || isHidden(mech) || !isReady(mech)) continue;
    const pattern = UNITS[mech.unit].pattern;
    for (const slot of reachableSlots(pattern, laneOf(from), foe.board)) {
      actions.push({ type: "attack", from, target: { kind: "mech", slot } });
    }
    if (canBombard(pattern, laneOf(from), foe.board)) {
      actions.push({ type: "attack", from, target: { kind: "walker" } });
    }
  }
  if (!me.gunUsed) {
    for (const slot of SLOTS) {
      const mech = foe.board[slot];
      if (mech && !isHidden(mech)) actions.push({ type: "gun", slot });
    }
  }
  actions.push({ type: "end" });
  return actions;
}

/** Every legal action for the side to move. Uses public information only. */
export function legalActions(state: BattleState): Action[] {
  return viewActions(publicView(state, state.active));
}

function sameAction(a: Action, b: Action): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** Is `action` legal for the side to move? (Any copy of a card may deploy.) */
export function isLegal(state: BattleState, action: Action): boolean {
  if (action.type === "deploy") {
    const me = state.sides[state.active];
    const card = me.hand.find((c) => c.uid === action.card);
    if (!card || state.winner) return false;
    return UNITS[card.unit].cost <= me.power && !me.board[action.slot];
  }
  return legalActions(state).some((a) => sameAction(a, action));
}

function reveal(
  side: Side,
  slot: SlotIndex,
  mech: Mech,
  events: BattleEvent[]
): void {
  if (mech.revealed) return;
  mech.revealed = true;
  events.push({ type: "reveal", side, slot, unit: mech.unit });
}

function hitMech(
  state: BattleState,
  side: Side,
  slot: SlotIndex,
  damage: number,
  events: BattleEvent[]
): boolean {
  const mech = state.sides[side].board[slot];
  if (!mech) return false;
  reveal(side, slot, mech, events);
  // A Decoy is a hologram: any hit pops it.
  mech.hull = UNITS[mech.unit].pattern ? mech.hull - damage : 0;
  events.push({
    type: "hit",
    side,
    slot,
    damage,
    hull: Math.max(0, mech.hull),
  });
  if (mech.hull > 0) return false;
  state.sides[side].board[slot] = null;
  events.push({ type: "destroy", side, slot, unit: mech.unit });
  return true;
}

function resolveAttack(
  state: BattleState,
  action: Extract<Action, { type: "attack" }>,
  events: BattleEvent[]
): void {
  const side = state.active;
  const foe = otherSide(side);
  const attacker = state.sides[side].board[action.from] as Mech;
  const atk = UNITS[attacker.unit].atk;
  attacker.hasAttacked = true;
  reveal(side, action.from, attacker, events);
  events.push({
    type: "attack",
    side,
    from: action.from,
    target: action.target,
    damage: atk,
  });
  if (action.target.kind === "walker") {
    damageWalker(state, foe, atk, events);
    return;
  }
  const to = action.target.slot;
  const destroyed = hitMech(state, foe, to, atk, events);
  if (destroyed) return;
  const defender = state.sides[foe].board[to] as Mech;
  const def = UNITS[defender.unit];
  const canAnswer = reachableSlots(
    def.pattern,
    laneOf(to),
    state.sides[side].board
  ).includes(action.from);
  if (!canAnswer || def.atk <= 0) return;
  events.push({
    type: "returnFire",
    side: foe,
    from: to,
    to: action.from,
    damage: def.atk,
  });
  hitMech(state, side, action.from, def.atk, events);
}

/**
 * Plays `action` for the side to move. Pure: returns a new state and the
 * events to animate. Throws on an illegal action.
 */
export function apply(state: BattleState, action: Action): ApplyResult {
  if (!isLegal(state, action)) {
    throw new Error(`Illegal action: ${JSON.stringify(action)}`);
  }
  const next = clone(state);
  const events: BattleEvent[] = [];
  const side = next.active;
  const me = next.sides[side];

  switch (action.type) {
    case "deploy": {
      const index = me.hand.findIndex((c) => c.uid === action.card);
      const [card] = me.hand.splice(index, 1);
      me.power -= UNITS[card.unit].cost;
      me.board[action.slot] = {
        uid: card.uid,
        unit: card.unit,
        hull: UNITS[card.unit].hull,
        revealed: false,
        deployedThisTurn: true,
        hasAttacked: false,
      };
      events.push({ type: "deploy", side, slot: action.slot, uid: card.uid });
      break;
    }
    case "attack":
      resolveAttack(next, action, events);
      break;
    case "gun": {
      me.gunUsed = true;
      events.push({
        type: "attack",
        side,
        from: "walker",
        target: { kind: "mech", slot: action.slot },
        damage: RULES.gunDamage,
      });
      hitMech(next, otherSide(side), action.slot, RULES.gunDamage, events);
      break;
    }
    case "end": {
      const foe = otherSide(side);
      if (foe === "player") next.round += 1;
      startTurn(next, foe, events, true);
      break;
    }
  }
  return { state: next, events };
}
