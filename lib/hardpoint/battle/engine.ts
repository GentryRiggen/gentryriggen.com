import {
  LANES,
  ORDERS,
  ORDER_RULES,
  RULES,
  SLOTS,
  STARTER_DECK,
  UNITS,
  backOf,
  canBombard,
  canDeployAt,
  canTakeTrack,
  costOf,
  emptyBoard,
  frontOf,
  isOrder,
  laneOf,
  moveSlots,
  reachableSlots,
  specsOf,
  statsOf,
} from "./cards";
import { HEAVY_COST, NO_PERKS, type Perks } from "./perks";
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
  OrderId,
  OrderTarget,
  Side,
  SideState,
  SlotIndex,
  Target,
} from "./types";
import {
  type BattleView,
  type SeenMech,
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
  /** Each side's module hooks (0.10.0); none when left out. */
  perks?: Partial<Record<Side, Perks>>;
}

const FULL_WALKER: WalkerStart = {
  hull: RULES.walkerHull,
  max: RULES.walkerHull,
};

function newSide(
  deck: Card[],
  walker: WalkerStart,
  perks: Perks,
  watchLane: Lane | null
): SideState {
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
    discard: [],
    perks: { ...perks },
    shield: perks.walkerShield,
    hasFired: false,
    watchLane,
  };
}

/** Salt for the Intel Feed lane stream. */
const INTEL_SALT = 0x27d4eb2f;

/** Most cards this side may hold (Deep Hand adds to it). */
export function handMaxOf(side: SideState): number {
  return RULES.handMax + side.perks.handBonus;
}

/** The hull a mech of this cost gets from its side's perks on deploy. */
export function extraHull(perks: Perks, cost: number): number {
  return cost >= HEAVY_COST ? perks.heavyHull : 0;
}

/** Salt for the uid stream, so dealing uids never moves the deck shuffle. */
const UID_SALT = 0x5bd1e995;

/**
 * A new battle, the player to move. Card uids come from a shuffled pool of
 * their own (a second seeded stream, both sides drawing from it), so a
 * card's uid says nothing about what it is, whose deck it came from or
 * where it sat in that deck: draw order stays secret.
 */
export function newBattle(
  seed: number,
  options: NewBattleOptions = {}
): BattleState {
  const random = mulberry32(seed);
  const starter = specsOf(STARTER_DECK);
  const playerSpecs = options.decks?.player ?? starter;
  const enemySpecs = options.decks?.enemy ?? starter;
  const uids = shuffle(
    Array.from(
      { length: playerSpecs.length + enemySpecs.length },
      (_, i) => i + 1
    ),
    mulberry32((seed ^ UID_SALT) >>> 0)
  );
  let nextUid = 0;
  const playerPerks = options.perks?.player ?? NO_PERKS;
  const enemyPerks = options.perks?.enemy ?? NO_PERKS;
  // Intel Feed lanes come from their own stream too (the shuffle stays put).
  const intel = mulberry32((seed ^ INTEL_SALT) >>> 0);
  const watch = (perks: Perks): Lane | null =>
    perks.intel ? (Math.floor(intel() * LANES.length) as Lane) : null;
  const playerWatch = watch(playerPerks);
  const enemyWatch = watch(enemyPerks);
  const deal = (specs: readonly CardSpec[]): Card[] =>
    shuffle(specs, random).map((spec) => ({
      uid: uids[nextUid++],
      unit: spec.unit,
      guns: spec.guns,
      plating: spec.plating,
      legs: spec.legs,
    }));
  const state: BattleState = {
    seed,
    round: 1,
    active: "player",
    winner: null,
    sides: {
      player: newSide(
        deal(playerSpecs),
        options.walkers?.player ?? FULL_WALKER,
        playerPerks,
        playerWatch
      ),
      enemy: newSide(
        deal(enemySpecs),
        options.walkers?.enemy ?? FULL_WALKER,
        enemyPerks,
        enemyWatch
      ),
    },
  };
  const ignored: BattleEvent[] = [];
  const opening = RULES.openingHand + playerPerks.openingBonus;
  for (let i = 0; i < opening; i += 1) draw(state, "player", ignored);
  const second =
    RULES.openingHand + RULES.secondSideExtra + enemyPerks.openingBonus;
  for (let i = 0; i < second; i += 1) draw(state, "enemy", ignored);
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
  // Scrap Shield: the hit is stopped outright.
  if (damage > 0 && s.shield > 0) {
    s.shield -= 1;
    events.push({ type: "shield", side, prevented: damage });
    return;
  }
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
  if (s.hand.length >= handMaxOf(s)) {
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
  // Quick Deploy: more on the first turn only.
  const quick = s.turnsTaken === 1 ? s.perks.firstTurnPower : 0;
  s.maxPower = Math.min(
    RULES.maxPower,
    RULES.startPower + (s.turnsTaken - 1) + catchUp + quick
  );
  s.power = s.maxPower;
  s.gunUsed = false;
  s.hasFired = false;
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
    !mech.jammed &&
    UNITS[mech.unit].pattern !== null
  );
}

/**
 * A mech that may take its Legs step now: it has Legs, wasn't deployed this
 * turn and hasn't moved yet (firing first is fine).
 */
export function canMove(mech: Mech): boolean {
  return (
    mech.legs > 0 && !mech.deployedThisTurn && !mech.hasMoved && !mech.jammed
  );
}

/** A face-up mech in a view (never a face-down card or an empty slot). */
function faceUp(seen: SeenMech | null): Mech | null {
  return seen && !isHidden(seen) ? seen : null;
}

/**
 * Where an order may go, for the side shown in `view`. Public information
 * only, and never a wasted play:
 * - Scan: a lane that isn't already all face-up (a slot that looks empty
 *   may hold an unseen Stalker).
 * - Barrage: a lane with an enemy mech in sight (hidden Stalkers behind or
 *   in front of it are hit too).
 * - EMP: a revealed enemy mech that can fire and isn't jammed already.
 * - Field Repair: a damaged mech of yours, or your damaged Walker.
 * - Overcharge: a ready mech of yours not already overcharged.
 */
export function orderTargets(view: BattleView, id: OrderId): OrderTarget[] {
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)].board;
  const lanes = (keep: (lane: Lane) => boolean): OrderTarget[] =>
    LANES.filter(keep).map((lane) => ({ kind: "lane", lane }));
  const mechs = (
    board: readonly (SeenMech | null)[],
    keep: (mech: Mech) => boolean
  ): OrderTarget[] =>
    SLOTS.filter((slot) => {
      const mech = faceUp(board[slot]);
      return mech !== null && keep(mech);
    }).map((slot) => ({ kind: "mech", slot }));
  const damaged = (mech: Mech) => mech.hull < mech.maxHull;
  switch (ORDERS[id].aim) {
    case "enemyLane":
      return id === "scan"
        ? lanes(
            (lane) => !faceUp(foe[frontOf(lane)]) || !faceUp(foe[backOf(lane)])
          )
        : lanes((lane) => !!foe[frontOf(lane)] || !!foe[backOf(lane)]);
    case "enemyMech":
      return mechs(
        foe,
        (mech) => !mech.jammed && UNITS[mech.unit].pattern !== null
      );
    case "ownMech":
      return mechs(me.board, (mech) => isReady(mech) && mech.boost === 0);
    case "ownMechOrWalker":
      return [
        ...mechs(me.board, damaged),
        ...(me.walker < me.walkerMax ? [{ kind: "walker" as const }] : []),
      ];
  }
}

/** Every legal action for the side shown in `view`, `end` last. */
export function viewActions(view: BattleView): Action[] {
  if (view.winner || view.active !== view.me) return [];
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  const actions: Action[] = [];
  const seenCards = new Set<string>();
  for (const card of me.hand ?? []) {
    if (costOf(card.unit) > me.power) continue;
    // Two identical cards make the same moves; offer the first only.
    const kind = `${card.unit}:${card.guns}:${card.plating}:${card.legs}`;
    if (seenCards.has(kind)) continue;
    seenCards.add(kind);
    const id = card.unit;
    if (isOrder(id)) {
      for (const target of orderTargets(view, id)) {
        actions.push({ type: "order", card: card.uid, target });
      }
      continue;
    }
    for (const slot of SLOTS) {
      if (!me.board[slot] && canDeployAt(id, slot)) {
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

/**
 * Is `action` legal for the side to move? (Any copy of a card may deploy or
 * be played.)
 */
export function isLegal(state: BattleState, action: Action): boolean {
  if (action.type === "deploy") {
    const me = state.sides[state.active];
    const card = me.hand.find((c) => c.uid === action.card);
    if (!card || state.winner || isOrder(card.unit)) return false;
    return (
      UNITS[card.unit].cost <= me.power &&
      !me.board[action.slot] &&
      canDeployAt(card.unit, action.slot)
    );
  }
  if (action.type === "order") {
    const me = state.sides[state.active];
    const card = me.hand.find((c) => c.uid === action.card);
    if (!card || state.winner || !isOrder(card.unit)) return false;
    if (ORDERS[card.unit].cost > me.power) return false;
    const view = publicView(state, state.active);
    return orderTargets(view, card.unit).some(
      (t) => JSON.stringify(t) === JSON.stringify(action.target)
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
  // Salvage Rig: the side whose turn it is gains power for each enemy mech
  // destroyed.
  const active = state.sides[state.active];
  if (side !== state.active && active.perks.salvagePower > 0) {
    active.power += active.perks.salvagePower;
    events.push({
      type: "salvage",
      side: state.active,
      power: active.perks.salvagePower,
    });
  }
  return true;
}

/**
 * Intel Feed: a mech of `side` now standing at `slot` is revealed if that
 * lane is the one the other side watches.
 */
function watched(
  state: BattleState,
  side: Side,
  slot: SlotIndex,
  events: BattleEvent[]
): void {
  const mech = state.sides[side].board[slot];
  const watcher = otherSide(side);
  const lane = laneOf(slot);
  if (
    !mech ||
    mech.revealed ||
    state.sides[watcher].watchLane !== lane ||
    // Signal Jammer: the feed shows nothing.
    state.sides[side].perks.jammer
  ) {
    return;
  }
  events.push({ type: "intel", side: watcher, lane });
  reveal(side, slot, mech, events);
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

/**
 * The attacker's board as the defender sees it when deciding return fire:
 * the shooter shows (the shot came from there), and every other unseen
 * Stalker is an empty slot. So whether a shot is answered never depends on
 * a Stalker the defender can't see (one standing guard in front of the
 * shooter doesn't stop the answer, and so doesn't give itself away).
 */
export function answerBoard<T extends Mech | null>(
  board: readonly T[],
  from: SlotIndex
): (T | null)[] {
  return board.map((mech, slot) =>
    slot !== from && mech && isUnseen(mech) ? null : mech
  );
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
  // Bumped into an unseen Stalker: it shows itself and the shot is spent
  // (the mech stays put). A free bump would be a free scan.
  const blocked = blockers(state, action);
  if (blocked.length > 0) {
    attacker.hasAttacked = true;
    attacker.boost = 0;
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
  // An Overcharge adds to this shot only; Hot Barrels to the turn's first.
  const me = state.sides[side];
  const atk =
    attacker.atk + attacker.boost + (me.hasFired ? 0 : me.perks.firstShotBonus);
  attacker.boost = 0;
  attacker.hasAttacked = true;
  me.hasFired = true;
  // A Stalker fires from the shadows: firing doesn't give it away. With
  // Ghost Protocol, no mech's does.
  if (!def.stealth && !me.perks.ghost) {
    reveal(side, action.from, attacker, events);
  }
  // Targeting Uplink: shots at the Walker hit harder.
  const isBombard = action.target.kind === "walker";
  const damage = isBombard ? atk + me.perks.bombardBonus : atk;
  events.push({
    type: "attack",
    side,
    from: action.from,
    target: action.target,
    damage,
  });
  if (action.target.kind === "walker") {
    damageWalker(state, foe, damage, events);
    return;
  }
  const to = action.target.slot;
  const destroyed = hitMech(state, foe, to, atk, events);
  // Drones aren't the bay: nothing can shoot back at them.
  if (destroyed || def.pattern?.remote) return;
  const defender = state.sides[foe].board[to] as Mech;
  // A jammed mech can't hit back.
  if (defender.jammed) return;
  const canAnswer = reachableSlots(
    UNITS[defender.unit].pattern,
    laneOf(to),
    answerBoard(state.sides[side].board, action.from)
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
  // Signal Jammer: a Spotter's look shows nothing (a Scout's ping still
  // finds Stalkers).
  if (kind === "lane" && state.sides[foe].perks.jammer) return;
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
 * Resolves an order: it leaves the hand for the discard pile, face-up, and
 * does its one thing at once.
 */
function playOrder(
  state: BattleState,
  action: Extract<Action, { type: "order" }>,
  events: BattleEvent[]
): void {
  const side = state.active;
  const foe = otherSide(side);
  const me = state.sides[side];
  const index = me.hand.findIndex((c) => c.uid === action.card);
  const [card] = me.hand.splice(index, 1);
  const id = card.unit as OrderId;
  me.power -= ORDERS[id].cost;
  me.discard.push(card);
  const target = action.target;
  events.push({ type: "order", side, card: { ...card }, target });
  const theirs = state.sides[foe].board;
  const laneSlots = (lane: Lane): SlotIndex[] => [frontOf(lane), backOf(lane)];
  switch (id) {
    case "scan": {
      if (target.kind !== "lane") return;
      // Signal Jammer: the Scan shows nothing (the card is still drawn).
      const isJammed = state.sides[foe].perks.jammer;
      for (const slot of laneSlots(target.lane)) {
        const mech = theirs[slot];
        if (mech && !isJammed) reveal(foe, slot, mech, events);
      }
      for (let i = 0; i < ORDER_RULES.scanDraw; i += 1) {
        draw(state, side, events);
      }
      return;
    }
    case "barrage": {
      if (target.kind !== "lane") return;
      for (const slot of laneSlots(target.lane)) {
        hitMech(state, foe, slot, ORDER_RULES.barrageDamage, events);
      }
      return;
    }
    case "emp": {
      if (target.kind !== "mech") return;
      const mech = theirs[target.slot];
      if (mech) mech.jammed = true;
      return;
    }
    case "overcharge": {
      if (target.kind !== "mech") return;
      const mech = me.board[target.slot];
      if (mech) mech.boost += ORDER_RULES.overchargeAtk;
      return;
    }
    case "fieldRepair": {
      if (target.kind === "walker") {
        const amount = Math.min(
          ORDER_RULES.repairWalker,
          me.walkerMax - me.walker
        );
        me.walker += amount;
        events.push({ type: "repair", side, target, amount, hull: me.walker });
        return;
      }
      if (target.kind !== "mech") return;
      const mech = me.board[target.slot];
      if (!mech) return;
      const amount = Math.min(ORDER_RULES.repairMech, mech.maxHull - mech.hull);
      mech.hull += amount;
      events.push({ type: "repair", side, target, amount, hull: mech.hull });
      return;
    }
  }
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
      // isLegal refuses an order here.
      const unit = card.unit as Mech["unit"];
      me.power -= UNITS[unit].cost;
      const stats = statsOf({ ...card, unit });
      const hull = stats.hull + extraHull(me.perks, UNITS[unit].cost);
      // Servo Legs: every mech that can take Legs has them.
      // A Strider has Legs built in.
      const legs =
        UNITS[unit].legs || (me.perks.freeLegs && canTakeTrack(unit, "legs"))
          ? Math.max(1, card.legs)
          : card.legs;
      me.board[action.slot] = {
        uid: card.uid,
        unit,
        guns: card.guns,
        plating: card.plating,
        legs,
        atk: stats.atk,
        maxHull: hull,
        hull,
        revealed: false,
        deployedThisTurn: true,
        hasAttacked: false,
        hasMoved: false,
        jammed: false,
        boost: 0,
      };
      events.push({ type: "deploy", side, slot: action.slot, uid: card.uid });
      watched(next, side, action.slot, events);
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
      // Stepping into a watched lane is the one step that shows.
      watched(next, side, action.to, events);
      break;
    }
    case "gun": {
      me.gunUsed = true;
      const damage = RULES.gunDamage;
      events.push({
        type: "attack",
        side,
        from: "walker",
        target: { kind: "mech", slot: action.slot },
        damage,
      });
      hitMech(next, otherSide(side), action.slot, damage, events);
      break;
    }
    case "order":
      playOrder(next, action, events);
      break;
    case "end": {
      const foe = otherSide(side);
      // A jam lasts to the end of its owner's turn; an unused Overcharge
      // fades with the turn it was played in.
      for (const mech of me.board) {
        if (mech) {
          mech.jammed = false;
          mech.boost = 0;
        }
      }
      if (foe === "player") next.round += 1;
      startTurn(next, foe, events, true);
      break;
    }
  }
  return { state: next, events };
}
