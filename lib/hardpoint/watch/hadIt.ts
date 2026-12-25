/**
 * You had it (0.99.0): was there a turn of yours in a finished battle that
 * wins for certain, from what you could see as it began, and that you
 * didn't win on? The search tries only moves that `isCertain` passes, on
 * the battle as you knew it, so a line it finds holds whatever was
 * face-down. It gives up rather than guess: past its limits it says no.
 *
 * It is a generator, a pause after every position, so the screen can run
 * it in slices no longer than it likes and drop it at any time. Pure.
 */

import {
  COMBO_RULES,
  ORDER_RULES,
  UNITS,
  isOrder,
  isUnit,
  laneOf,
} from "../battle/cards";
import { applyTrusted, isLegal, legalActions } from "../battle/engine";
import { isHotStart } from "../battle/factions";
import { OVERDRIVE_RULES, overdriveStatus } from "../battle/overdrive";
import type {
  Action,
  BattleState,
  CardId,
  Mech,
  SlotIndex,
  UnitId,
} from "../battle/types";
import { positionKey } from "../puzzles/position";
import { clearLanes, isCertain, type Known, knownAt } from "./certain";
import type { Watch } from "./watch";

export interface HadIt {
  /** The position in the replay where that turn begins. */
  at: number;
  round: number;
  /** The moves that win it, none to spare. */
  line: readonly Action[];
}

/** Positions tried in one turn, and in the whole battle, before giving up. */
export const LIMITS = { turn: 2500, battle: 9000 } as const;

const holds = (state: BattleState, id: CardId) =>
  state.sides.player.hand.filter((card) => card.unit === id).length;

/** May Redline still come this turn (Nitro can bring it on)? */
function mayRedline(state: BattleState): boolean {
  const me = state.sides.player;
  if (me.faction !== "rattlers") return false;
  const status = overdriveStatus(me);
  return (
    status === "ready" || (status === "waiting" && holds(state, "nitro") > 0)
  );
}

/** May this mech, still in the hand, fire this very turn? */
function mayFireNow(state: BattleState, unit: UnitId): boolean {
  const { faction, hotStartUsed } = state.sides.player;
  return (
    UNITS[unit].charges ||
    isHotStart(faction, hotStartUsed, UNITS[unit].cost) ||
    mayRedline(state)
  );
}

/**
 * No less than this turn can still do to their Walker, worked out without
 * trying it: a turn that falls short of their hull even so is skipped.
 */
export function mostPossible(
  state: BattleState,
  clear: readonly boolean[]
): number {
  const { player: me, enemy: foe } = state.sides;
  const isRedline = mayRedline(state);
  const theirs = foe.board.filter((m) => m !== null).length;
  const loader =
    holds(state, "loader") > 0 || me.board.some((m) => m && UNITS[m.unit].loads)
      ? COMBO_RULES.loaderAtk
      : 0;
  const allIn = holds(state, "allIn") * ORDER_RULES.allInAtk;
  /** One shot of it at their Walker, at its very best. */
  const best = (unit: UnitId, mech: Mech | null): number => {
    const def = UNITS[unit];
    if (!def.pattern?.bombards) return 0;
    const atk = mech ? mech.atk + mech.boost + (mech.charge ?? 0) : def.atk;
    if (atk <= 0) return 0;
    return (
      atk +
      loader +
      allIn +
      def.bombardBonus +
      def.ambushAtk +
      def.redlineAtk +
      (def.holdsGrudge ? 2 : 0) +
      (def.tracks ? theirs : 0) +
      (def.revsUp ? (me.shots ?? 0) + 8 : 0)
    );
  };
  const anyLane = clear.some(Boolean);
  let sum = 0;
  let isHotLeft = true;
  /** The best shot a mech back in the hand could take again. */
  let again = 0;
  me.board.forEach((mech, i) => {
    if (!mech) return;
    const def = UNITS[mech.unit];
    const shot = best(mech.unit, mech);
    const isOpen =
      clear[laneOf(i as SlotIndex)] || (def.legs && anyLane) || def.slipsPast;
    if (isOpen && !mech.jammed) {
      if (!mech.hasAttacked && !mech.deployedThisTurn) sum += shot;
      if (isRedline) sum += shot;
    }
    if (mayFireNow(state, mech.unit)) again = Math.max(again, shot);
  });
  if (anyLane) {
    const fresh = me.hand
      .map((card) => card.unit)
      .filter((id): id is UnitId => isUnit(id) && mayFireNow(state, id))
      .map((id) => ({ id, shot: best(id, null) }))
      .sort((a, b) => b.shot - a.shot);
    for (const { id, shot } of fresh) {
      if (UNITS[id].charges || isRedline) sum += shot;
      else if (isHotLeft) {
        // Hot Start is one mech a turn.
        isHotLeft = false;
        sum += shot;
      }
      if (isRedline) sum += shot;
    }
    sum += holds(state, "getaway") * Math.max(again, fresh[0]?.shot ?? 0);
  }
  sum += holds(state, "overcharge") * ORDER_RULES.overchargeAtk;
  const turncoats = holds(state, "turncoat");
  if (turncoats > 0) {
    const hardest = Math.max(
      0,
      ...foe.board.map((m) =>
        m ? m.atk + m.boost + (m.charge ?? 0) + COMBO_RULES.loaderAtk + 4 : 0
      )
    );
    sum += turncoats * hardest;
  }
  if (me.faction === "brass" && !me.overdriveUsed) {
    sum += OVERDRIVE_RULES.hammerWalker;
  }
  return sum;
}

/** Your own orders that could never help a turn that has to win now. */
const NO_HELP: ReadonlySet<string> = new Set<CardId>([
  "scan",
  "resupply",
  "flare",
  "tripwire",
  "fieldRepair",
  "holdTheLine",
  "entrench",
]);

/** Could this move be part of a win this turn? (Never a rule: a saving.) */
function mayHelp(state: BattleState, action: Action): boolean {
  if (action.type === "end") return false;
  const { hand } = state.sides.player;
  if (action.type === "order") {
    const id = hand.find((c) => c.uid === action.card)?.unit;
    return id !== undefined && !NO_HELP.has(id);
  }
  if (action.type !== "deploy") return true;
  const id = hand.find((c) => c.uid === action.card)?.unit;
  if (!id || isOrder(id)) return false;
  const def = UNITS[id as UnitId];
  // A mech that can't fire yet only stands there, but for what it does
  // standing.
  return (
    def.loads || def.boostsGun || def.lights || mayFireNow(state, id as UnitId)
  );
}

/** Walker shots first, then the rest in the order they mostly come. */
const ORDER_OF: Record<Action["type"], number> = {
  attack: 1,
  overdrive: 2,
  order: 3,
  gun: 4,
  deploy: 5,
  move: 6,
  end: 7,
};
const rank = (a: Action) =>
  a.type === "attack" && a.target.kind === "walker" ? 0 : ORDER_OF[a.type];

/** Something to count the positions tried with. */
interface Count {
  left: number;
}

/** The line that wins the turn `known` begins, or null. */
function* solve(
  known: Known,
  count: Count
): Generator<void, Action[] | null, void> {
  const clear = clearLanes(known);
  const dead = new Set<string>();
  function* search(state: BattleState): Generator<void, Action[] | null, void> {
    if (state.winner) return state.winner === "player" ? [] : null;
    if (mostPossible(state, clear) < state.sides.enemy.walker) return null;
    const key = positionKey(state);
    if (dead.has(key)) return null;
    dead.add(key);
    const moves = legalActions(state)
      .filter((a) => mayHelp(state, a) && isCertain(known, state, a))
      .sort((a, b) => rank(a) - rank(b));
    for (const move of moves) {
      if (count.left <= 0) return null;
      count.left -= 1;
      const { state: next } = applyTrusted(state, move);
      yield;
      const rest = yield* search(next);
      if (rest) return [move, ...rest];
    }
    return null;
  }
  return yield* search(known.battle);
}

/** Does `line` win from what you knew, every move of it certain? */
export function isProven(known: Known, line: readonly Action[]): boolean {
  let state = known.battle;
  for (const move of line) {
    if (state.winner) return false;
    if (!isLegal(state, move) || !isCertain(known, state, move)) return false;
    state = applyTrusted(state, move).state;
  }
  return state.winner === "player";
}

/** The line without the moves it can do without. */
function* tidied(
  known: Known,
  found: readonly Action[]
): Generator<void, readonly Action[], void> {
  let line = found;
  for (let i = line.length - 1; i >= 0; i -= 1) {
    const shorter = line.filter((_, n) => n !== i);
    if (isProven(known, shorter)) line = shorter;
    yield;
  }
  return line;
}

/**
 * The last turn of yours that was won and not taken, or null. The last,
 * because it is the one still in your mind, and because nothing after it
 * could have been a better answer than ending it there. Never the turn you
 * did win on. `deckSize` is their deck's.
 */
export function* findHadIt(
  watch: Watch,
  deckSize?: number,
  limits: { turn: number; battle: number } = LIMITS
): Generator<void, HadIt | null, void> {
  const { positions, turns } = watch;
  const won = positions[positions.length - 1].battle.winner === "player";
  let left = limits.battle;
  for (let i = turns.length - 1; i >= 0; i -= 1) {
    const at = turns[i];
    const { battle } = positions[at];
    if (battle.active !== "player") continue;
    if (won && i === turns.length - 1) continue;
    const known = knownAt(battle, deckSize);
    yield;
    if (!known) continue;
    const count = { left: Math.min(limits.turn, left) };
    const budget = count.left;
    const found = yield* solve(known, count);
    left -= budget - count.left;
    if (found) {
      const line = yield* tidied(known, found);
      // Said out loud only if it plays as it stands, on the board it was.
      if (isProven(known, line) && winsAt(battle, line)) {
        return { at, round: battle.round, line };
      }
    }
    if (left <= 0) return null;
  }
  return null;
}

/** `line` played by the rules from `battle` wins it. */
export function winsAt(battle: BattleState, line: readonly Action[]): boolean {
  let state = battle;
  for (const move of line) {
    if (state.winner || !isLegal(state, move)) return false;
    state = applyTrusted(state, move).state;
  }
  return state.winner === "player";
}

/** Runs it to its end at once (tests, and nothing on screen). */
export function hadIt(watch: Watch, deckSize?: number): HadIt | null {
  const search = findHadIt(watch, deckSize);
  for (;;) {
    const step = search.next();
    if (step.done) return step.value;
  }
}
