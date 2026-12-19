import { logMove, NO_LOG } from "../../battle/battleLog";
import { apply, legalActions } from "../../battle/engine";
import { battle, card, mech } from "../../battle/testing/fixtures";
import type { Action, BattleState } from "../../battle/types";
import { NO_TALLY, tallyMove } from "../tally";

/** `action` played on `state`, tallied. */
function tallied(state: BattleState, action: Action, tally = NO_TALLY) {
  const result = apply(state, action);
  return tallyMove(tally, { before: state, action, events: result.events });
}

describe("a battle's tally (0.80.0)", () => {
  it("counts a mech put down as a play of that card", () => {
    const state = battle();
    state.sides.player.hand = [card(1, "brawler")];
    const tally = tallied(state, { type: "deploy", card: 1, slot: 0 });
    expect(tally.cards).toEqual({ brawler: { p: 1, k: 0 } });
    expect(tally.kills).toBe(0);
  });

  it("counts an order played as a play of that order", () => {
    const state = battle({}, { 0: mech("brawler", { revealed: true }) });
    state.sides.player.hand = [card(1, "emp")];
    const order = legalActions(state).find((a) => a.type === "order");
    expect(order).toBeDefined();
    const tally = tallied(state, order as Action);
    expect(tally.cards.emp?.p).toBe(1);
  });

  it("credits a kill to the mech that fired, and Walker damage to the side", () => {
    const shot = battle(
      { 0: mech("lancer") },
      { 0: mech("scout", { hull: 1, revealed: true }) }
    );
    const killed = tallied(shot, {
      type: "attack",
      from: 0,
      target: { kind: "mech", slot: 0 },
    });
    expect(killed.cards).toEqual({ lancer: { p: 0, k: 1 } });
    expect(killed.kills).toBe(1);

    const open = battle({ 0: mech("lancer") });
    const hull = open.sides.enemy.walker;
    const result = apply(open, {
      type: "attack",
      from: 0,
      target: { kind: "walker" },
    });
    const tally = tallyMove(NO_TALLY, {
      before: open,
      action: { type: "attack", from: 0, target: { kind: "walker" } },
      events: result.events,
    });
    expect(tally.walker).toBe(hull - result.state.sides.enemy.walker);
    expect(tally.walker).toBeGreaterThan(0);
    // Damage alone is no play or kill for the card.
    expect(tally.cards).toEqual({});
  });

  it("gives the Walker's gun's kills to no card, but counts them", () => {
    const state = battle({}, { 0: mech("scout", { hull: 1, revealed: true }) });
    const tally = tallied(state, { type: "gun", slot: 0 });
    expect(tally.kills).toBe(1);
    expect(tally.cards).toEqual({});
  });

  it("ignores the enemy's turn, and a move that did nothing", () => {
    const theirs = battle({}, { 0: mech("lancer") }, "enemy");
    const action: Action = {
      type: "attack",
      from: 0,
      target: { kind: "walker" },
    };
    expect(tallied(theirs, action)).toBe(NO_TALLY);
    const quiet = battle();
    expect(tallied(quiet, { type: "end" })).toBe(NO_TALLY);
  });

  it("adds up over a battle, kept by the log", () => {
    const state = battle();
    state.sides.player.hand = [card(1, "brawler"), card(2, "brawler")];
    const first = apply(state, { type: "deploy", card: 1, slot: 0 });
    let log = logMove(NO_LOG, {
      best: null,
      hits: [],
      round: 1,
      played: {
        before: state,
        action: { type: "deploy", card: 1, slot: 0 },
        events: first.events,
      },
    });
    const second = apply(first.state, { type: "deploy", card: 2, slot: 1 });
    log = logMove(log, {
      best: null,
      hits: [],
      round: 1,
      played: {
        before: first.state,
        action: { type: "deploy", card: 2, slot: 1 },
        events: second.events,
      },
    });
    expect(log.tally.cards).toEqual({ brawler: { p: 2, k: 0 } });
    // Nothing new: the same log back.
    const quiet = { best: null, hits: [], round: 1 };
    expect(logMove(log, quiet)).toBe(log);
  });

  it("credits your side's kills on the enemy's turn to what made them", () => {
    const state = battle({ 1: mech("lancer", { revealed: true }) });
    state.active = "enemy";
    const action: Action = { type: "end" };
    const tally = tallyMove(NO_TALLY, {
      before: state,
      action,
      events: [
        { type: "returnFire", side: "player", from: 1, to: 1, damage: 3 },
        { type: "destroy", side: "enemy", slot: 1, unit: "scout" },
        { type: "tripwire", side: "player", lane: 0, slot: 2 },
        { type: "destroy", side: "enemy", slot: 2, unit: "brawler" },
        { type: "destroy", side: "player", slot: 1, unit: "lancer" },
      ],
    });
    expect(tally.cards).toEqual({
      lancer: { p: 0, k: 1 },
      tripwire: { p: 0, k: 1 },
    });
    expect(tally.kills).toBe(2);
    expect(tally.walker).toBe(0);
  });
});
