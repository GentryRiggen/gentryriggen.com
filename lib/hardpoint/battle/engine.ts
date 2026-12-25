import {
  COMBO_RULES,
  FIELD_KIT,
  KIT_RULES,
  LANES,
  ORDERS,
  ORDER_RULES,
  RULES,
  SLOTS,
  UNITS,
  backOf,
  canBombard,
  cardDef,
  canDeployAt,
  emptyBoard,
  frontOf,
  isFront,
  isOrder,
  laneOf,
  moveSlots,
  reachableSlots,
} from "./cards";
import {
  answerNow,
  attackNow,
  gunNow,
  landedDamage,
  playCost,
  shotDamage,
} from "./combo";
import { RATTLE_RUSH } from "../deck/presets";
import { hasTrait, isHotStart, majorityFaction } from "./factions";
import {
  OVERDRIVES,
  OVERDRIVE_RULES,
  isOverdriveHull,
  overdriveStatus,
} from "./overdrive";
import { mixSeed, mulberry32, shuffle } from "./rng";
import type {
  Action,
  ApplyResult,
  BattleEvent,
  BattleState,
  Card,
  CardId,
  FactionId,
  Lane,
  Mech,
  OrderId,
  OrderTarget,
  Side,
  SideState,
  SlotIndex,
  Target,
  UnitId,
} from "./types";
import {
  type BattleView,
  type SeenMech,
  isHidden,
  isUnseen,
  otherSide,
  publicView,
} from "./view";

export interface NewBattleOptions {
  /** Each side's deck; the Rattle Rush preset when left out. */
  decks?: Partial<Record<Side, readonly CardId[]>>;
  /**
   * Each side's faction, for its trait (null: none). Left out, it is the
   * faction most of the side's deck belongs to.
   */
  factions?: Partial<Record<Side, FactionId | null>>;
  /**
   * Each side's Walker hull, `RULES.walkerHull` when left out: a
   * commander's visible handicap or edge (0.14.0), shown on its hull bar.
   */
  walkerHull?: Partial<Record<Side, number>>;
  /**
   * Deal these sides' decks in the order given, top first (a training
   * drill's script, 0.16.0), instead of shuffled.
   */
  ordered?: Partial<Record<Side, boolean>>;
  /**
   * These sides' opening hands hold a mech they can afford on turn one, if
   * the deck has one (0.43.1): yours, so no battle opens with nothing to do.
   */
  steady?: Partial<Record<Side, boolean>>;
  /** Mechs already standing when the battle begins (a drill's setup). */
  boards?: Partial<Record<Side, readonly PresetMech[]>>;
  /** No Overdrive for either side (the drills; 0.30.0). */
  noOverdrive?: boolean;
  /**
   * The enemy gets nothing extra for going second (training, 0.52.0): the
   * same opening hand and the same power each turn as you.
   */
  evenStart?: boolean;
}

/** A mech on the board from the start: ready to fire on its first turn. */
export interface PresetMech {
  slot: SlotIndex;
  unit: UnitId;
  /** Face-up from the start (a Stalker stays unseen without it). */
  revealed?: boolean;
  /** Already damaged: its hull now (full without it). */
  hull?: number;
}

/** The faction most of a deck's cards come from (Neutral left out). */
export function deckFaction(cards: readonly CardId[]): FactionId | null {
  return majorityFaction(cards.map((id) => cardDef(id).faction));
}

function newSide(
  deck: Card[],
  faction: FactionId | null,
  hull: number
): SideState {
  return {
    faction,
    hotStartUsed: false,
    walker: hull,
    walkerMax: hull,
    power: 0,
    maxPower: 0,
    turnsTaken: 0,
    deck,
    hand: [],
    board: emptyBoard(),
    gunUsed: false,
    lost: 0,
    discard: [],
  };
}

/** Salt for the uid stream, so dealing uids never moves the deck shuffle. */
const UID_SALT = 0x5bd1e995;
/** Salt for the used cards' shuffle. */
const RESHUFFLE_SALT = 0x2545f491;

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
  const playerDeck = options.decks?.player ?? RATTLE_RUSH.cards;
  const enemyDeck = options.decks?.enemy ?? RATTLE_RUSH.cards;
  const factionFor = (side: Side, deck: readonly CardId[]) => {
    const chosen = options.factions?.[side];
    return chosen === undefined ? deckFaction(deck) : chosen;
  };
  const presets = (side: Side) => options.boards?.[side] ?? [];
  const uids = shuffle(
    Array.from(
      {
        length:
          playerDeck.length +
          enemyDeck.length +
          presets("player").length +
          presets("enemy").length,
      },
      (_, i) => i + 1
    ),
    mulberry32((seed ^ UID_SALT) >>> 0)
  );
  let nextUid = 0;
  const deal = (cards: readonly CardId[], side: Side): Card[] =>
    (options.ordered?.[side] ? [...cards] : shuffle(cards, random)).map(
      (unit) => ({ uid: uids[nextUid++], unit })
    );
  const state: BattleState = {
    seed,
    round: 1,
    active: "player",
    winner: null,
    sides: {
      player: newSide(
        deal(playerDeck, "player"),
        factionFor("player", playerDeck),
        options.walkerHull?.player ?? RULES.walkerHull
      ),
      enemy: newSide(
        deal(enemyDeck, "enemy"),
        factionFor("enemy", enemyDeck),
        options.walkerHull?.enemy ?? RULES.walkerHull
      ),
    },
  };
  for (const side of ["player", "enemy"] as const) {
    if (options.noOverdrive) state.sides[side].overdriveOff = true;
    for (const preset of presets(side)) {
      state.sides[side].board[preset.slot] = presetMech(
        preset,
        uids[nextUid++]
      );
    }
  }
  const ignored: BattleEvent[] = [];
  for (let i = 0; i < RULES.openingHand; i += 1) draw(state, "player", ignored);
  if (options.evenStart) state.sides.enemy.evenStart = true;
  const second =
    RULES.openingHand + (options.evenStart ? 0 : RULES.secondSideExtra);
  for (let i = 0; i < second; i += 1) draw(state, "enemy", ignored);
  for (const side of ["player", "enemy"] as const)
    if (options.steady?.[side]) steadyHand(state.sides[side]);
  startTurn(state, "player", ignored, false);
  return state;
}

/**
 * Swaps the last card of an opening hand that has no mech to play on turn
 * one for the first one in the deck. The swapped card takes its place.
 */
function steadyHand(s: SideState): void {
  const opens = (card: Card) =>
    !isOrder(card.unit) && cardDef(card.unit).cost <= RULES.startPower;
  if (s.hand.length === 0 || s.hand.some(opens)) return;
  const at = s.deck.findIndex(opens);
  if (at < 0) return;
  const last = s.hand.length - 1;
  [s.hand[last], s.deck[at]] = [s.deck[at], s.hand[last]];
}

function presetMech(preset: PresetMech, uid: number): Mech {
  const def = UNITS[preset.unit];
  return {
    uid,
    unit: preset.unit,
    atk: def.atk,
    maxHull: def.hull,
    hull: Math.max(1, Math.min(def.hull, preset.hull ?? def.hull)),
    revealed: preset.revealed === true || def.landsFaceUp,
    deployedThisTurn: false,
    hasAttacked: false,
    hasMoved: false,
    jammed: false,
    boost: 0,
    hitThisTurn: false,
  };
}

/**
 * Notes the field kit cards that just showed themselves, from the events
 * both sides see: a mech turning face-up or destroyed, an order played.
 * Only those cards: a battle without any keeps no list.
 */
function noteShown(state: BattleState, events: readonly BattleEvent[]): void {
  for (const event of events) {
    let id: CardId;
    if (event.type === "reveal" || event.type === "destroy") id = event.unit;
    else if (event.type === "order") id = event.card.unit;
    else continue;
    if (!FIELD_KIT.includes(id)) continue;
    const s = state.sides[event.side];
    if (s.shown?.includes(id)) continue;
    s.shown = FIELD_KIT.filter((kit) => kit === id || s.shown?.includes(kit));
  }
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
  const wasAbove = !isOverdriveHull(s.walker, s.walkerMax);
  s.walker = Math.max(0, s.walker - damage);
  events.push({ type: "walkerHit", side, damage, hull: s.walker });
  if (s.walker <= 0 && !state.winner) {
    state.winner = otherSide(side);
    events.push({ type: "win", side: state.winner });
  }
  // The first time it falls to half hull, both sides hear of it. (A repair
  // can lift it out of reach again; that and the way back are no news.)
  if (
    wasAbove &&
    s.faction &&
    !s.overdriveSeen &&
    !state.winner &&
    overdriveStatus(s) === "ready"
  ) {
    s.overdriveSeen = true;
    events.push({ type: "overdriveReady", side, faction: s.faction });
  }
}

/**
 * An empty deck is the used cards again, shuffled: orders played and mechs
 * lost. Each takes the uid of another, so a uid seen before says nothing
 * about the card that carries it now. (A puzzle is one turn with no deck,
 * and what it uses stays used.)
 */
function reshuffle(state: BattleState, side: Side, events: BattleEvent[]) {
  const s = state.sides[side];
  if (s.deck.length > 0 || s.discard.length === 0 || s.turnsTaken < 2) return;
  const random = mulberry32(
    mixSeed(state.seed, RESHUFFLE_SALT, state.round, side === "player" ? 1 : 2)
  );
  const uids = shuffle(
    s.discard.map((card) => card.uid),
    random
  );
  s.deck = shuffle(
    s.discard.map((card) => card.unit),
    random
  ).map((unit, i) => ({ uid: uids[i], unit }));
  s.discard = [];
  events.push({ type: "reshuffle", side, count: s.deck.length });
}

/** The top card into the hand; nothing when there is none left anywhere. */
function draw(state: BattleState, side: Side, events: BattleEvent[]): void {
  const s = state.sides[side];
  reshuffle(state, side, events);
  const card = s.deck.shift();
  if (!card) return;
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
    s.turnsTaken === 1 && side === "enemy" && !s.evenStart
      ? RULES.secondSidePower
      : 0;
  s.maxPower = Math.min(
    RULES.maxPower,
    RULES.startPower + (s.turnsTaken - 1) + catchUp
  );
  s.power = s.maxPower;
  s.gunUsed = false;
  s.hotStartUsed = false;
  for (const mech of s.board) {
    if (mech) {
      mech.deployedThisTurn = false;
      // A Sleeper that waited, unseen for what it is, winds up.
      if (UNITS[mech.unit].sleeps && !mech.revealed && !mech.hasAttacked) {
        mech.charge = Math.min(
          COMBO_RULES.sleeperMax,
          (mech.charge ?? 0) + COMBO_RULES.sleeperStep
        );
      }
      mech.hasAttacked = false;
      mech.hasMoved = false;
      mech.hitThisTurn = false;
      // Hold the Line lasts until its owner's next turn.
      delete mech.shielded;
      // Lights Out too: a plain mech is a face-down card again.
      delete mech.dark;
    }
  }
  events.push({ type: "turnStart", side, round: state.round, power: s.power });
  mend(s, side, events);
  // No draw on a side's first turn: it has its opening hand.
  if (!shouldDraw || s.turnsTaken < 2) return;
  // Up to a full hand, and always a new card: a hand of orders with no mech
  // to use them on would otherwise never change.
  if (s.hand.length >= RULES.handMax) return;
  const count = Math.max(1, RULES.openingHand - s.hand.length);
  for (let n = 0; n < count; n += 1) draw(state, side, events);
}

/**
 * Field Medics (0.92.0): as their side's turn starts, each that isn't
 * jammed mends the face-up mech in front of it. Only a face-up one: a
 * mended face-down card would say how much hull it has. A Medic lands
 * face-up, so whether one mends says nothing about a hidden card.
 */
function mend(s: SideState, side: Side, events: BattleEvent[]): void {
  for (const lane of LANES) {
    const medic = s.board[backOf(lane)];
    const front = s.board[frontOf(lane)];
    if (!medic || !UNITS[medic.unit].mends || medic.jammed) continue;
    if (!front || !front.revealed || front.hull >= front.maxHull) continue;
    const amount = Math.min(KIT_RULES.mend, front.maxHull - front.hull);
    front.hull += amount;
    events.push({
      type: "repair",
      side,
      target: { kind: "mech", slot: frontOf(lane) },
      amount,
      hull: front.hull,
    });
  }
}

/** A mech that may attack now (never one with no attack, a Bulwark). */
export function isReady(mech: Mech): boolean {
  return (
    !mech.deployedThisTurn &&
    !mech.hasAttacked &&
    !mech.jammed &&
    UNITS[mech.unit].pattern !== null &&
    mech.atk > 0
  );
}

/**
 * A mech that may take its Legs step now: it has Legs (a Strider), wasn't
 * deployed this turn and hasn't moved yet (firing first is fine).
 */
export function canMove(mech: Mech): boolean {
  return (
    UNITS[mech.unit].legs &&
    !mech.deployedThisTurn &&
    !mech.hasMoved &&
    !mech.jammed
  );
}

/** A face-up mech in a view (never a face-down card or an empty slot). */
function faceUp(seen: SeenMech | null): Mech | null {
  return seen && !isHidden(seen) ? seen : null;
}

/** The order a Rerun would bring back: the last one that isn't a Rerun. */
export function lastOrder(discard: readonly Card[]): Card | null {
  for (let i = discard.length - 1; i >= 0; i -= 1) {
    const { unit } = discard[i];
    if (isOrder(unit) && unit !== "rerun") return discard[i];
  }
  return null;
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
 * - Flare: an enemy slot that isn't face-up.
 * - Getaway: any mech of yours (playing it leaves room in the hand).
 * - Ranging Shot: a revealed enemy mech not marked already.
 * - Rigged: a mech of yours not rigged already.
 * - Turncoat: a jammed enemy mech with something to fire.
 * - Tripwire: an enemy lane you haven't wired.
 * - Rerun: your Walker, once you have played another order.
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
  const all: OrderTarget[] = [{ kind: "all" }];
  switch (ORDERS[id].aim) {
    case "enemyLane":
      if (id === "tripwire") {
        return lanes((lane) => !me.wires.includes(lane));
      }
      return id === "scan"
        ? lanes(
            (lane) => !faceUp(foe[frontOf(lane)]) || !faceUp(foe[backOf(lane)])
          )
        : lanes((lane) => !!foe[frontOf(lane)] || !!foe[backOf(lane)]);
    case "enemyMech":
      return mechs(foe, (mech) => {
        if (id === "rangingShot") return !mech.marked;
        const canFire = UNITS[mech.unit].pattern !== null;
        if (id === "counterfire") return canFire && mech.atk > 0;
        return id === "turncoat"
          ? mech.jammed && canFire && mech.atk > 0
          : !mech.jammed && canFire;
      });
    case "ownMech":
      return mechs(me.board, (mech) => isReady(mech) && mech.boost === 0);
    case "ownAnyMech":
      // Smoke hides what they can see (a face-down card is hidden enough).
      if (id === "smoke") {
        return mechs(me.board, (mech) => mech.revealed && canVanish(mech));
      }
      return mechs(me.board, (mech) => id !== "rigged" || !mech.rigged);
    case "ownMechOrWalker":
      return [
        ...mechs(me.board, damaged),
        ...(me.walker < me.walkerMax ? [{ kind: "walker" as const }] : []),
      ];
    case "enemySlot":
      // A face-down card, or a slot that looks empty (an unseen Stalker
      // may stand there).
      return SLOTS.filter((slot) => !faceUp(foe[slot])).map((slot) => ({
        kind: "mech" as const,
        slot,
      }));
    case "enemyAnySlot":
      // Any of the six: a face-up mech, a face-down card, or a slot that
      // looks empty (an unseen mech may stand there).
      return SLOTS.map((slot) => ({ kind: "mech" as const, slot }));
    case "ownWalker": {
      const can =
        id === "nitro"
          ? me.walker > KIT_RULES.nitroHull
          : id === "reload"
            ? me.gunUsed
            : id === "resupply"
              ? me.deckCount + me.discard.length > 0
              : lastOrder(me.discard) !== null;
      return can ? [{ kind: "walker" }] : [];
    }
    case "ownSide":
      // Never a wasted play: something of yours it would change.
      return SLOTS.some((slot) => {
        const mech = faceUp(me.board[slot]);
        if (!mech) return false;
        return id === "holdTheLine"
          ? isFront(slot) && !mech.shielded
          : isReady(mech);
      })
        ? all
        : [];
  }
}

/**
 * May the mech at `from` hit the enemy Walker now, from what its side can
 * see? Through a clear lane, or (a Wraith) past anything while unseen.
 */
function canHitWalker(
  mech: Mech,
  from: SlotIndex,
  enemy: readonly (object | null)[]
): boolean {
  const def = UNITS[mech.unit];
  if (def.slipsPast && def.pattern && isUnseen(mech)) return true;
  return canBombard(def.pattern, laneOf(from), enemy);
}

/** Can this mech fire at all (Redline is for nothing else)? */
function canRearm(mech: Mech): boolean {
  return (
    UNITS[mech.unit].pattern !== null &&
    mech.atk > 0 &&
    !mech.jammed &&
    (mech.hasAttacked || mech.deployedThisTurn)
  );
}

/** Would Lights Out hide this mech? Nothing the size of a Cathedral hides. */
function canVanish(mech: Mech): boolean {
  return !UNITS[mech.unit].landsFaceUp && !isUnseen(mech);
}

/**
 * The side's Overdrive, when it may use it now: one action per lane for
 * Hammerfall, one for the rest. From public information only: Hammerfall
 * may fall on a lane that looks empty and All Eyes may find nothing.
 * Redline and Lights Out need a mech of yours they would change.
 */
export function overdriveActions(view: BattleView): Action[] {
  const me = view.sides[view.me];
  if (me.overdrive !== "ready" || !me.faction) return [];
  if (OVERDRIVES[me.faction].aim === "enemyLane") {
    return LANES.map((lane) => ({ type: "overdrive", lane }));
  }
  const mine = (keep: (mech: Mech) => boolean) =>
    me.board.some((m) => m !== null && !isHidden(m) && keep(m));
  if (me.faction === "rattlers" && !mine(canRearm)) return [];
  if (me.faction === "quiet" && !mine(canVanish)) return [];
  return [{ type: "overdrive" }];
}

/** Every legal action for the side shown in `view`, `end` last. */
export function viewActions(view: BattleView): Action[] {
  if (view.winner || view.active !== view.me) return [];
  const me = view.sides[view.me];
  const foe = view.sides[otherSide(view.me)];
  const actions: Action[] = [];
  const seenCards = new Set<CardId>();
  for (const card of me.hand ?? []) {
    if (playCost(me, card.unit) > me.power) continue;
    // Two identical cards make the same moves; offer the first only.
    if (seenCards.has(card.unit)) continue;
    seenCards.add(card.unit);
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
    if (canHitWalker(mech, from, foe.board)) {
      actions.push({ type: "attack", from, target: { kind: "walker" } });
    }
  }
  if (!me.gunUsed) {
    for (const slot of SLOTS) {
      const mech = foe.board[slot];
      if (mech && !isHidden(mech)) actions.push({ type: "gun", slot });
    }
  }
  actions.push(...overdriveActions(view), { type: "end" });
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
      playCost(me, card.unit) <= me.power &&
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
  // Lights Out is over for a mech that has shown itself.
  delete mech.dark;
  events.push({ type: "reveal", side, slot, unit: mech.unit });
}

function hitMech(
  state: BattleState,
  side: Side,
  slot: SlotIndex,
  damage: number,
  events: BattleEvent[],
  /** The mech that did it, if one did: what a rigged one takes along. */
  by: { side: Side; slot: SlotIndex } | null = null
): boolean {
  const mech = state.sides[side].board[slot];
  if (!mech) return false;
  reveal(side, slot, mech, events);
  mech.hitThisTurn = true;
  // Hold the Line: this hit does nothing, and the shield is spent.
  if (mech.shielded) {
    delete mech.shielded;
    events.push({ type: "hit", side, slot, damage: 0, hull: mech.hull });
    return false;
  }
  // A Ranging Shot adds, Dug In (Brass, the front row) takes a little off.
  const dealt = landedDamage(state.sides[side].faction, slot, mech, damage);
  delete mech.marked;
  // A Decoy is a hologram: any hit pops it.
  mech.hull = UNITS[mech.unit].pattern ? mech.hull - dealt : 0;
  events.push({
    type: "hit",
    side,
    slot,
    damage: dealt,
    hull: Math.max(0, mech.hull),
  });
  if (mech.hull > 0) {
    if (UNITS[mech.unit].holdsGrudge && dealt > 0) mech.atk += 1;
    return false;
  }
  state.sides[side].board[slot] = null;
  state.sides[side].lost += 1;
  state.sides[side].discard.push({ uid: mech.uid, unit: mech.unit });
  // A wreck of the other side's on your own turn counts for a Scavenger.
  const active = state.sides[state.active];
  if (side !== state.active) active.kills = (active.kills ?? 0) + 1;
  events.push({ type: "destroy", side, slot, unit: mech.unit });
  if (mech.rigged) {
    events.push({ type: "rigBlast", side, slot });
    if (by && state.sides[by.side].board[by.slot]) {
      hitMech(state, by.side, by.slot, COMBO_RULES.rigDamage, events);
    } else {
      damageWalker(state, otherSide(side), COMBO_RULES.rigDamage, events);
    }
  }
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
    return canHitWalker(attacker, action.from, real)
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
  // A Tripwire across this lane goes off before the shot does.
  const { wires } = state.sides[foe];
  const firesFrom = laneOf(action.from);
  if (wires?.includes(firesFrom)) {
    state.sides[foe].wires = wires.filter((lane) => lane !== firesFrom);
    if (wires.length === 1) delete state.sides[foe].wires;
    events.push({
      type: "tripwire",
      side: foe,
      lane: firesFrom,
      slot: action.from,
    });
    const { wireDamage } = COMBO_RULES;
    if (hitMech(state, side, action.from, wireDamage, events)) return;
  }
  const target =
    action.target.kind === "mech"
      ? state.sides[foe].board[action.target.slot]
      : null;
  const damageNow = shotDamage(state, side, attacker, target);
  // Every shot counts for a Chain Gun, one spent on a bump too.
  state.sides[side].shots = (state.sides[side].shots ?? 0) + 1;
  // Bumped into an unseen Stalker: it shows itself and the shot is spent
  // (the mech stays put). A free bump would be a free scan.
  const blocked = blockers(state, action);
  if (blocked.length > 0) {
    attacker.hasAttacked = true;
    attacker.boost = 0;
    delete attacker.charge;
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
  // An Overcharge adds to this shot only.
  const damage =
    damageNow + (action.target.kind === "walker" ? def.bombardBonus : 0);
  attacker.boost = 0;
  attacker.hasAttacked = true;
  // A Sleeper is awake, and starts over.
  delete attacker.charge;
  // A Stalker fires from the shadows: firing doesn't give it away.
  if (!def.stealth) reveal(side, action.from, attacker, events);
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
  const destroyed = hitMech(state, foe, to, damage, events, {
    side,
    slot: action.from,
  });
  // A Ripsaw that brings one down is ready for the next.
  if (destroyed && def.rampages && state.sides[side].board[action.from]) {
    attacker.hasAttacked = false;
    events.push({ type: "rearm", side, slot: action.from });
  }
  // What it destroyed was rigged, and took it along.
  if (!state.sides[side].board[action.from]) return;
  // Drones aren't the bay: nothing can shoot back at them.
  if (destroyed || def.pattern?.remote) return;
  const defender = state.sides[foe].board[to] as Mech;
  // A jammed mech can't hit back, nor can any under All Eyes.
  if (defender.jammed || state.sides[side].allEyes) return;
  const canAnswer = reachableSlots(
    UNITS[defender.unit].pattern,
    laneOf(to),
    answerBoard(state.sides[side].board, action.from)
  ).includes(action.from);
  // A Bastion hits back harder.
  const answer = answerNow(state, foe, defender);
  if (!canAnswer || defender.atk <= 0) return;
  events.push({
    type: "returnFire",
    side: foe,
    from: to,
    to: action.from,
    damage: answer,
  });
  // Being hit reveals the attacker, a Stalker too.
  hitMech(state, side, action.from, answer, events, { side: foe, slot: to });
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
      for (const slot of laneSlots(target.lane)) {
        const mech = theirs[slot];
        if (mech) reveal(foe, slot, mech, events);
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
    case "flare": {
      // Lights the slot: a face-down card there, or an unseen Stalker.
      if (target.kind !== "mech") return;
      const mech = theirs[target.slot];
      if (mech) reveal(foe, target.slot, mech, events);
      return;
    }
    case "overcharge": {
      if (target.kind !== "mech") return;
      const mech = me.board[target.slot];
      if (mech) mech.boost += ORDER_RULES.overchargeAtk;
      return;
    }
    case "holdTheLine": {
      for (const slot of SLOTS) {
        const mech = me.board[slot];
        if (mech && isFront(slot)) mech.shielded = true;
      }
      return;
    }
    case "allIn": {
      for (const mech of me.board) {
        if (mech && isReady(mech)) mech.boost += ORDER_RULES.allInAtk;
      }
      return;
    }
    case "blackout": {
      // Hidden ones too: the whole lane goes dark.
      if (target.kind !== "lane") return;
      for (const slot of laneSlots(target.lane)) {
        const mech = theirs[slot];
        if (mech) mech.jammed = true;
      }
      return;
    }
    case "orbitalLance": {
      if (target.kind !== "mech") return;
      hitMech(state, foe, target.slot, ORDER_RULES.orbitalDamage, events);
      return;
    }
    case "rangingShot": {
      if (target.kind !== "mech") return;
      const mech = theirs[target.slot];
      // Gone as our next turn ends.
      if (mech) mech.marked = 2;
      return;
    }
    case "rigged": {
      if (target.kind !== "mech") return;
      const mech = me.board[target.slot];
      if (mech) mech.rigged = true;
      return;
    }
    case "turncoat": {
      if (target.kind !== "mech") return;
      const from = target.slot;
      const mech = theirs[from];
      if (!mech) return;
      const mate = isFront(from) ? backOf(laneOf(from)) : frontOf(laneOf(from));
      const to = theirs[mate] ? mate : "walker";
      const damage = attackNow(state, foe, mech);
      events.push({ type: "turncoat", side: foe, from, to, damage });
      if (to === "walker") damageWalker(state, foe, damage, events);
      else hitMech(state, foe, to, damage, events, { side: foe, slot: from });
      return;
    }
    case "tripwire": {
      if (target.kind !== "lane") return;
      me.wires = [...(me.wires ?? []), target.lane];
      return;
    }
    case "rerun": {
      const last = lastOrder(me.discard);
      if (!last) return;
      me.discard = me.discard.filter((c) => c.uid !== last.uid);
      me.hand.push(last);
      events.push({ type: "recover", side, card: { ...last } });
      return;
    }
    case "getaway": {
      if (target.kind !== "mech") return;
      const mech = me.board[target.slot];
      if (!mech) return;
      me.board[target.slot] = null;
      me.hand.push({ uid: mech.uid, unit: mech.unit });
      events.push({ type: "recall", side, slot: target.slot, uid: mech.uid });
      return;
    }
    case "entrench": {
      // Dug in where everyone can see: a hidden card's new hull would
      // say what it is.
      if (target.kind !== "mech") return;
      const mech = me.board[target.slot];
      if (!mech) return;
      reveal(side, target.slot, mech, events);
      const amount = KIT_RULES.entrenchHull;
      mech.maxHull += amount;
      mech.hull += amount;
      events.push({ type: "repair", side, target, amount, hull: mech.hull });
      return;
    }
    case "counterfire": {
      if (target.kind !== "mech") return;
      const mech = theirs[target.slot];
      if (!mech) return;
      hitMech(state, foe, target.slot, attackNow(state, foe, mech), events);
      return;
    }
    case "nitro": {
      me.power += KIT_RULES.nitroPower;
      damageWalker(state, side, KIT_RULES.nitroHull, events);
      return;
    }
    case "smoke": {
      if (target.kind !== "mech") return;
      const mech = me.board[target.slot];
      if (!mech || !mech.revealed || !canVanish(mech)) return;
      mech.revealed = false;
      mech.dark = true;
      events.push({ type: "vanish", side, slot: target.slot, uid: mech.uid });
      return;
    }
    case "reload": {
      me.gunUsed = false;
      return;
    }
    case "resupply": {
      for (let i = 0; i < KIT_RULES.resupplyDraw; i += 1) {
        draw(state, side, events);
      }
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

/** The side to move uses its faction's Overdrive. */
function playOverdrive(
  state: BattleState,
  action: Extract<Action, { type: "overdrive" }>,
  events: BattleEvent[]
): void {
  const side = state.active;
  const foe = otherSide(side);
  const me = state.sides[side];
  const { faction } = me;
  if (!faction) return;
  me.overdriveUsed = true;
  const { lane } = action;
  events.push({
    type: "overdrive",
    side,
    faction,
    ...(lane === undefined ? {} : { lane }),
  });
  switch (faction) {
    case "brass": {
      if (lane === undefined) return;
      const slots = [frontOf(lane), backOf(lane)];
      for (const slot of slots) {
        hitMech(state, foe, slot, OVERDRIVE_RULES.hammerDamage, events);
      }
      if (slots.every((slot) => !state.sides[foe].board[slot])) {
        damageWalker(state, foe, OVERDRIVE_RULES.hammerWalker, events);
      }
      return;
    }
    case "rattlers": {
      for (const slot of SLOTS) {
        const mech = me.board[slot];
        if (!mech || !canRearm(mech)) continue;
        // Fire only: a fresh Strider still can't step till its next turn.
        if (mech.deployedThisTurn) mech.hasMoved = true;
        mech.deployedThisTurn = false;
        mech.hasAttacked = false;
        events.push({ type: "rearm", side, slot });
      }
      return;
    }
    case "quiet": {
      for (const slot of SLOTS) {
        const mech = me.board[slot];
        if (!mech || !canVanish(mech)) continue;
        mech.revealed = false;
        mech.dark = true;
        events.push({ type: "vanish", side, slot, uid: mech.uid });
      }
      return;
    }
    case "overwatch": {
      me.allEyes = true;
      for (const slot of SLOTS) {
        const mech = state.sides[foe].board[slot];
        if (mech) reveal(foe, slot, mech, events);
      }
      return;
    }
  }
}

/**
 * Fade (the Quiet): as `side`'s turn ends, each of its face-up mechs that
 * wasn't hit this turn goes face-down again (a Stalker or a Shade unseen).
 * Only mechs the opponent has seen flip, so the events tell them nothing
 * new.
 */
function fade(state: BattleState, side: Side, events: BattleEvent[]): void {
  state.sides[side].board.forEach((mech, i) => {
    if (!mech || !mech.revealed || mech.hitThisTurn) return;
    // A Cathedral, a Relay or a Field Medic stands face-up for good: what it
    // does every turn would give it away.
    if (UNITS[mech.unit].landsFaceUp) return;
    mech.revealed = false;
    events.push({ type: "fade", side, slot: i as SlotIndex, uid: mech.uid });
  });
}

/**
 * Plays `action` for the side to move. Pure: returns a new state and the
 * events to animate. Throws on an illegal action.
 */
export function apply(state: BattleState, action: Action): ApplyResult {
  if (!isLegal(state, action)) {
    throw new Error(`Illegal action: ${JSON.stringify(action)}`);
  }
  return applyTrusted(state, action);
}

/**
 * `apply` without the legality check, for the AI's look-ahead (0.23.0),
 * which only ever plays actions `viewActions` offered for the side to move
 * and plays thousands of them a decision. Anything else goes through
 * `apply`.
 */
export function applyTrusted(state: BattleState, action: Action): ApplyResult {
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
      const def = UNITS[unit];
      me.power -= playCost(me, unit);
      // Hot Start (Rattlers): the turn's first cheap mech may attack at
      // once. It still can't take a Legs step till its next turn.
      const isHot = isHotStart(me.faction, me.hotStartUsed, def.cost);
      if (isHot) me.hotStartUsed = true;
      // A Hotrod fires the turn it lands, and steps from the next.
      const isQuick = isHot || def.charges;
      me.board[action.slot] = {
        uid: card.uid,
        unit,
        atk: def.atk,
        maxHull: def.hull,
        hull: def.hull,
        // A Cathedral can't hide: it lands face-up.
        revealed: def.landsFaceUp,
        deployedThisTurn: !isQuick,
        hasAttacked: false,
        hasMoved: isQuick,
        jammed: false,
        boost: 0,
        hitThisTurn: false,
      };
      events.push({ type: "deploy", side, slot: action.slot, uid: card.uid });
      if (def.landsFaceUp) {
        events.push({ type: "reveal", side, slot: action.slot, unit });
      }
      scanLane(next, side, action.slot, events);
      break;
    }
    case "attack":
      resolveAttack(next, action, events);
      break;
    case "move": {
      // Stepping costs nothing but shows the card: a face-down 2 that steps
      // is a Strider, so it turns face up rather than hide what the slide
      // gives away (0.13.1).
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
      reveal(side, action.to, mech, events);
      break;
    }
    case "gun": {
      me.gunUsed = true;
      me.shots = (me.shots ?? 0) + 1;
      // Watchtower (Overwatch) and a Relay: the gun hits harder.
      const damage = gunNow(next, side);
      events.push({
        type: "attack",
        side,
        from: "walker",
        target: { kind: "mech", slot: action.slot },
        damage,
      });
      const foe = otherSide(side);
      hitMech(next, foe, action.slot, damage, events);
      // Fire Control: what the gun hit is lit up for the rest of the turn.
      const struck = next.sides[foe].board[action.slot];
      if (struck && me.board.some((m) => m && UNITS[m.unit].lights)) {
        struck.lit = true;
      }
      break;
    }
    case "order":
      playOrder(next, action, events);
      break;
    case "overdrive":
      playOverdrive(next, action, events);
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
      for (const mech of next.sides[foe].board) {
        if (!mech) continue;
        delete mech.lit;
        if (mech.marked) mech.marked -= 1;
        if (!mech.marked) delete mech.marked;
      }
      delete me.allEyes;
      delete me.shots;
      delete me.kills;
      if (hasTrait(me.faction, "fade")) fade(next, side, events);
      if (foe === "player") next.round += 1;
      startTurn(next, foe, events, true);
      break;
    }
  }
  noteShown(next, events);
  return { state: next, events };
}
