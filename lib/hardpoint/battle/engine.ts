import {
  RULES,
  SLOTS,
  STARTER_DECK,
  UNITS,
  backOf,
  canBombard,
  canDeployAt,
  emptyBoard,
  frontOf,
  laneOf,
  moveSlots,
  reachableSlots,
  specsOf,
  statsOf,
} from "./cards";
import { mulberry32, shuffle } from "./rng";
import type {
  Action,
  ApplyResult,
  BattleEvent,
  BattleState,
  Card,
  CardSpec,
  Lane,
  Mech,
  Side,
  SideState,
  SlotIndex,
  Target,
} from "./types";
import {
  type BattleView,
  isHidden,
  isUnseen,
  otherSide,
  publicView,
} from "./view";

/** A Walker's hull going into a battle (a run carries damage between them). */
export interface WalkerStart {
  hull: number;
  max: number;
}

export interface NewBattleOptions {
  /** Each side's deck; the starter deck when left out. */
  decks?: Partial<Record<Side, readonly CardSpec[]>>;
  /** Each side's Walker; full at `RULES.walkerHull` when left out. */
  walkers?: Partial<Record<Side, WalkerStart>>;
}

const FULL_WALKER: WalkerStart = {
  hull: RULES.walkerHull,
  max: RULES.walkerHull,
};

function newSide(deck: Card[], walker: WalkerStart): SideState {
  const max = Math.max(1, Math.round(walker.max));
  return {
    walker: Math.min(max, Math.max(1, Math.round(walker.hull))),
    walkerMax: max,
    power: 0,
    maxPower: 0,
    turnsTaken: 0,
    deck,
    hand: [],
    board: emptyBoard(),
    fatigue: RULES.fatigueStart,
    gunUsed: false,
    lost: 0,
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
  const deal = (specs: readonly CardSpec[]): Card[] =>
    shuffle(specs, random).map((spec) => ({
      uid: nextUid++,
      unit: spec.unit,
      guns: spec.guns,
      plating: spec.plating,
      legs: spec.legs,
    }));
  const starter = specsOf(STARTER_DECK);
  const state: BattleState = {
    seed,
    round: 1,
    active: "player",
    winner: null,
    sides: {
      player: newSide(
        deal(options.decks?.player ?? starter),
        options.walkers?.player ?? FULL_WALKER
      ),
      enemy: newSide(
        deal(options.decks?.enemy ?? starter),
        options.walkers?.enemy ?? FULL_WALKER
      ),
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
  // The player always moves first; the second side's first turn gets a
  // little extra power to make up for it (keeps AI vs AI near even).
  const catchUp =
    s.turnsTaken === 1 && side === "enemy" ? RULES.secondSidePower : 0;
  s.maxPower = Math.min(
    RULES.maxPower,
    RULES.startPower + (s.turnsTaken - 1) + catchUp
  );
  s.power = s.maxPower;
  s.gunUsed = false;
  for (const mech of s.board) {
    if (mech) {
      mech.deployedThisTurn = false;
      mech.hasAttacked = false;
      mech.hasMoved = false;
    }
  }
  events.push({ type: "turnStart", side, round: state.round, power: s.power });
  // No draw on a side's first turn: the second side's extra opening card
  // is its whole head start (exactly 4 cards on its first turn).
  if (shouldDraw && s.turnsTaken > 1) draw(state, side, events);
}

/** A mech that may attack now. */
export function isReady(mech: Mech): boolean {
  return (
    !mech.deployedThisTurn &&
    !mech.hasAttacked &&
    UNITS[mech.unit].pattern !== null
  );
}

/**
 * A mech that may take its Legs step now: it has Legs, wasn't deployed this
 * turn and hasn't moved yet (firing first is fine).
 */
export function canMove(mech: Mech): boolean {
  return mech.legs > 0 && !mech.deployedThisTurn && !mech.hasMoved;
}

/** Every legal action for the side shown in `view`, `end` last. */
export function viewActions(view: BattleView): Action[] {
  if (view.winner || view.active !== view.me) return [];
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  const actions: Action[] = [];
  const seenCards = new Set<string>();
  for (const card of me.hand ?? []) {
    if (UNITS[card.unit].cost > me.power) continue;
    // Two identical cards make the same moves; offer the first only.
    const kind = `${card.unit}:${card.guns}:${card.plating}:${card.legs}`;
    if (seenCards.has(kind)) continue;
    seenCards.add(kind);
    for (const slot of SLOTS) {
      if (!me.board[slot] && canDeployAt(card.unit, slot)) {
        actions.push({ type: "deploy", card: card.uid, slot });
      }
    }
  }
  for (const from of SLOTS) {
    const mech = me.board[from];
    if (!mech || isHidden(mech) || !canMove(mech)) continue;
    // Your own board holds no secrets from you: moves need no guessing.
    for (const to of moveSlots(mech.unit, from, me.board)) {
      actions.push({ type: "move", from, to });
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

/**
 * Every legal action for the side to move. Uses public information only, so
 * an attack may aim past (or bombard through) a Stalker the side can't see:
 * `apply` then bumps into it instead (see `blockers`).
 */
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
    return (
      UNITS[card.unit].cost <= me.power &&
      !me.board[action.slot] &&
      canDeployAt(card.unit, action.slot)
    );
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
  state.sides[side].lost += 1;
  events.push({ type: "destroy", side, slot, unit: mech.unit });
  return true;
}

/**
 * Unseen Stalkers that stop an attack the attacker could see no reason not
 * to make: one guarding the back slot it aimed at, or any in the lane it
 * tried to bombard through. Empty when the attack goes ahead.
 */
function blockers(
  state: BattleState,
  action: Extract<Action, { type: "attack" }>
): SlotIndex[] {
  const side = state.active;
  const real = state.sides[otherSide(side)].board;
  const attacker = state.sides[side].board[action.from] as Mech;
  const pattern = UNITS[attacker.unit].pattern;
  const lane = laneOf(action.from);
  const unseenIn = (slots: SlotIndex[]) =>
    slots.filter((slot) => {
      const mech = real[slot];
      return mech !== null && isUnseen(mech);
    });
  if (action.target.kind === "walker") {
    return canBombard(pattern, lane, real)
      ? []
      : unseenIn([frontOf(lane), backOf(lane)]);
  }
  const slot = action.target.slot;
  if (reachableSlots(pattern, lane, real).includes(slot)) return [];
  return unseenIn([frontOf(laneOf(slot))]);
}

function blockedLane(action: Extract<Action, { type: "attack" }>): Lane {
  const target: Target = action.target;
  return target.kind === "walker" ? laneOf(action.from) : laneOf(target.slot);
}

function resolveAttack(
  state: BattleState,
  action: Extract<Action, { type: "attack" }>,
  events: BattleEvent[]
): void {
  const side = state.active;
  const foe = otherSide(side);
  const attacker = state.sides[side].board[action.from] as Mech;
  const def = UNITS[attacker.unit];
  // Bumped into an unseen Stalker: it shows itself, nothing is spent and
  // the attacker may pick again (like a deploy refused by "Something is
  // already there").
  const blocked = blockers(state, action);
  if (blocked.length > 0) {
    events.push({
      type: "blocked",
      side,
      from: action.from,
      lane: blockedLane(action),
    });
    for (const slot of blocked) {
      reveal(foe, slot, state.sides[foe].board[slot] as Mech, events);
    }
    return;
  }
  const atk = attacker.atk;
  attacker.hasAttacked = true;
  // A Stalker fires from the shadows: firing doesn't give it away.
  if (!def.stealth) reveal(side, action.from, attacker, events);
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
  // Drones aren't the bay: nothing can shoot back at them.
  if (destroyed || def.pattern?.remote) return;
  const defender = state.sides[foe].board[to] as Mech;
  const canAnswer = reachableSlots(
    UNITS[defender.unit].pattern,
    laneOf(to),
    state.sides[side].board
  ).includes(action.from);
  if (!canAnswer || defender.atk <= 0) return;
  events.push({
    type: "returnFire",
    side: foe,
    from: to,
    to: action.from,
    damage: defender.atk,
  });
  // Being hit reveals the attacker, a Stalker too.
  hitMech(state, side, action.from, defender.atk, events);
}

/**
 * A just-deployed mech's look down its lane: a Spotter shows every enemy
 * mech there, a Scout's ping finds Stalkers.
 */
function scanLane(
  state: BattleState,
  side: Side,
  slot: SlotIndex,
  events: BattleEvent[]
): void {
  const mech = state.sides[side].board[slot] as Mech;
  const kind = UNITS[mech.unit].scan;
  if (!kind) return;
  const foe = otherSide(side);
  const board = state.sides[foe].board;
  const lane = laneOf(slot);
  const found = [frontOf(lane), backOf(lane)].filter((s) => {
    const m = board[s];
    return m !== null && !m.revealed && (kind === "lane" || isUnseen(m));
  });
  // A Scout's ping says nothing when it finds nothing.
  if (kind === "stealth" && found.length === 0) return;
  events.push({ type: "scan", side, slot, lane, kind });
  for (const s of found) reveal(foe, s, board[s] as Mech, events);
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
      const stats = statsOf(card);
      me.board[action.slot] = {
        uid: card.uid,
        unit: card.unit,
        guns: card.guns,
        plating: card.plating,
        legs: card.legs,
        atk: stats.atk,
        maxHull: stats.hull,
        hull: stats.hull,
        revealed: false,
        deployedThisTurn: true,
        hasAttacked: false,
        hasMoved: false,
      };
      events.push({ type: "deploy", side, slot: action.slot, uid: card.uid });
      scanLane(next, side, action.slot, events);
      break;
    }
    case "attack":
      resolveAttack(next, action, events);
      break;
    case "move": {
      // Stepping is quiet: it costs nothing and reveals nothing (an unseen
      // Stalker stays unseen; a face-down card stays face-down).
      const mech = me.board[action.from] as Mech;
      mech.hasMoved = true;
      me.board[action.to] = mech;
      me.board[action.from] = null;
      events.push({
        type: "move",
        side,
        from: action.from,
        to: action.to,
        uid: mech.uid,
      });
      break;
    }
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
