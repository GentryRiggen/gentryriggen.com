import { LEADERS } from "../../commander/commanders";
import { LEADER_DECKS } from "../../deck/presets";
import { commanderMove } from "../../match";
import { CARD_IDS, FIELD_KIT, UNITS, canBeFaceDown, cardDef } from "../cards";
import { apply, newBattle, viewActions } from "../engine";
import { chooseSharpAction, guessState } from "../lookahead";
import { mulberry32 } from "../rng";
import { aiBot } from "../testing/bots";
import type {
  BattleState,
  Card,
  CardId,
  FactionId,
  Side,
  UnitId,
} from "../types";
import { isUnseen, otherSide, publicView } from "../view";

/** A leader's deck with its first cards swapped for its field kit's. */
function withKit(faction: FactionId): CardId[] {
  const kit = FIELD_KIT.filter((id) => cardDef(id).faction === faction);
  const pairs = kit.flatMap((id) => [id, id]);
  return [...pairs, ...LEADER_DECKS[faction].slice(pairs.length)];
}

/**
 * Positions from greedy games, Quiet against Brass and Overwatch against
 * the Rattlers, where the side to move faces face-down cards and a hand.
 */
function positions(): BattleState[] {
  const out: BattleState[] = [];
  const pairs = [
    [LEADER_DECKS.quiet, LEADER_DECKS.brass],
    [LEADER_DECKS.overwatch, LEADER_DECKS.rattlers],
    // Field kit cards on both sides, shown as the battle goes (0.97.0).
    [withKit("quiet"), withKit("brass")],
  ];
  for (const [player, enemy] of pairs) {
    for (let seed = 1; seed <= 3; seed += 1) {
      let s = newBattle(seed, { decks: { player, enemy } });
      for (let step = 0; step < 400 && !s.winner; step += 1) {
        const foe = s.sides[otherSide(s.active)];
        const faceDown = foe.board.filter(
          (m) => m && !m.revealed && !isUnseen(m)
        ).length;
        if (faceDown > 0 && foe.hand.length > 0 && step % 3 === 0) {
          out.push(s);
        }
        s = apply(s, aiBot(s)).state;
      }
    }
  }
  return out;
}

/** Another card in place of `card`: never the same one. */
function other(card: Card, i: number): Card {
  const choices = CARD_IDS.filter((id) => id !== card.unit);
  return { uid: card.uid, unit: choices[(i * 7) % choices.length] };
}

/**
 * The same battle with everything `side` can't see changed: the
 * opponent's hand, deck and face-down cards (each another unit of the
 * same cost), and `side`'s own deck order.
 */
function disguise(state: BattleState, side: Side): BattleState {
  const next = JSON.parse(JSON.stringify(state)) as BattleState;
  const foe = next.sides[otherSide(side)];
  foe.hand = foe.hand.map(other);
  foe.deck = foe.deck.map(other).reverse();
  foe.board = foe.board.map((mech) => {
    if (!mech || mech.revealed || isUnseen(mech)) return mech;
    const cost = UNITS[mech.unit].cost;
    const swap = (Object.keys(UNITS) as UnitId[]).find(
      (id) => id !== mech.unit && UNITS[id].cost === cost && canBeFaceDown(id)
    );
    if (!swap) return mech;
    const def = UNITS[swap];
    return { ...mech, unit: swap, atk: def.atk, hull: def.hull };
  });
  next.sides[side].deck.reverse();
  return next;
}

describe("the sharp commander (look-ahead)", () => {
  const found = positions();

  it("has positions with hidden cards to test", () => {
    expect(found.length).toBeGreaterThanOrEqual(10);
    // Some of them facing a side that has shown field kit cards.
    const shown = found.filter((s) => s.sides[otherSide(s.active)].shown);
    expect(shown.length).toBeGreaterThanOrEqual(10);
  });

  // The honest answer to "does the AI cheat?" must stay no: what it can't
  // see can't change its move.
  it("never peeks: the same view gives the same move, whatever is hidden", () => {
    let changed = 0;
    for (const real of found) {
      const side = real.active;
      const fake = disguise(real, side);
      // The disguise changed the battle but not what the mover sees.
      expect(JSON.stringify(fake)).not.toBe(JSON.stringify(real));
      expect(publicView(fake, side)).toEqual(publicView(real, side));
      const seed = real.round * 31 + real.sides[side].power;
      expect(chooseSharpAction(publicView(fake, side), { seed })).toEqual(
        chooseSharpAction(publicView(real, side), { seed })
      );
      const leader = { ...LEADERS[0], isSharp: true };
      expect(commanderMove(fake, leader)).toEqual(commanderMove(real, leader));
      if (
        JSON.stringify(fake.sides[otherSide(side)].board) !==
        JSON.stringify(real.sides[otherSide(side)].board)
      ) {
        changed += 1;
      }
    }
    // Most positions had a face-down card swapped, not just the hand.
    expect(changed).toBeGreaterThan(found.length / 2);
  });

  it("is deterministic and plays only legal moves", () => {
    for (const s of found.slice(0, 8)) {
      const view = publicView(s, s.active);
      const action = chooseSharpAction(view, { seed: 42 });
      expect(chooseSharpAction(view, { seed: 42 })).toEqual(action);
      expect(viewActions(view)).toContainEqual(action);
    }
  });

  it("guesses only from the view: face-up cards as seen, unseen slots empty", () => {
    for (const s of found.slice(0, 8)) {
      const side = s.active;
      const view = publicView(s, side);
      const world = guessState(view, 1, mulberry32(7));
      // From the mover's seat, the guessed world looks exactly like the real.
      expect(publicView(world, side)).toEqual(view);
    }
  });
});
