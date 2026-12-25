/**
 * Test helper: battles that look just like this one to the player, made
 * from the public view alone (never from what is really there), so a claim
 * can be played out in many of them. Never imported by the game.
 */

import {
  SLOTS,
  UNITS,
  UNIT_IDS,
  isInPool,
  unitsCosting,
} from "../../battle/cards";
import { guessState } from "../../battle/lookahead";
import type { BattleState, Mech, UnitId } from "../../battle/types";
import { isHidden, publicView } from "../../battle/view";

/**
 * One such battle: every face-down mech any of its cost, hurt, grown or
 * wound up as it might be; as many unseen ones as the cards they are
 * missing allow, anywhere that looks empty; their hand and deck, and yours,
 * dealt again.
 */
export function sampleWorld(
  battle: BattleState,
  random: () => number,
  deckSize = 20
): BattleState {
  const view = publicView(battle, "player");
  const world = guessState(view, battle.seed, random);
  const foe = world.sides.enemy;
  const seen = view.sides.enemy;
  const roll = (n: number) => Math.floor(random() * n);
  const vary = (mech: Mech): Mech => {
    const def = UNITS[mech.unit];
    const maxHull = def.hull + (random() < 0.15 ? 2 : 0);
    return {
      ...mech,
      maxHull,
      hull: 1 + roll(maxHull),
      atk: def.atk + (def.holdsGrudge ? roll(4) : 0),
      ...(def.sleeps ? { charge: 2 * roll(3) } : {}),
    };
  };
  foe.board = foe.board.map((mech, slot) => {
    const was = seen.board[slot];
    if (!mech || !was || !isHidden(was)) return mech;
    const could = unitsCosting(was.cost, seen.faction);
    return vary({
      ...mech,
      unit: could[roll(could.length)],
    });
  });
  const standing = foe.board.filter((m) => m !== null).length;
  let missing =
    deckSize -
    (seen.deckCount + seen.handCount + seen.discard.length + standing);
  const stealth = UNIT_IDS.filter(
    (id) => UNITS[id].stealth && isInPool(id, seen.faction)
  );
  // Only the Quiet hide: by nature, or under Lights Out or Smoke.
  if (stealth.length === 0) missing = 0;
  const dark = UNIT_IDS.filter(
    (id) => !UNITS[id].landsFaceUp && isInPool(id, seen.faction)
  );
  const empty = SLOTS.filter((slot) => !foe.board[slot]);
  let uid = 900_000;
  while (missing > 0 && empty.length > 0) {
    missing -= 1;
    if (random() < 0.2) continue; // Burnt, not standing.
    const [slot] = empty.splice(roll(empty.length), 1);
    const pool: UnitId[] = random() < 0.5 ? stealth : dark;
    const unit = pool[roll(pool.length)];
    const def = UNITS[unit];
    foe.board[slot] = vary({
      uid: uid++,
      unit,
      atk: def.atk,
      maxHull: def.hull,
      hull: def.hull,
      revealed: false,
      deployedThisTurn: false,
      hasAttacked: false,
      hasMoved: false,
      jammed: false,
      boost: 0,
      hitThisTurn: false,
      dark: true,
    });
  }
  // `guessState` sets their traps where they could be.
  return world;
}

/** Nothing about `world` could tell the player it isn't `battle`. */
export function looksTheSame(a: BattleState, b: BattleState): boolean {
  const key = (s: BattleState) =>
    JSON.stringify(publicView(s, "player"), (k, v) => (k === "uid" ? 0 : v));
  return key(a) === key(b);
}
