import { chooseAction } from "../ai";
import { CARD_IDS, isArsenal, isCombo } from "../cards";
import { LINK_NAMES, type Link, newChain, readAction } from "../chain";
import { attackNow, playCost } from "../combo";
import { apply, isLegal, newBattle, type NewBattleOptions } from "../engine";
import type { Action, BattleState, CardId, Mech } from "../types";
import { publicView } from "../view";
import { PRESET_DECKS } from "../../deck/presets";

/** A battle with your cards in hand and both boards set. */
function setUp(
  hand: CardId[],
  boards: NewBattleOptions["boards"],
  power = 6
): BattleState {
  const state = newBattle(7, {
    decks: { player: hand, enemy: Array<CardId>(9).fill("militia") },
    factions: { player: "rattlers", enemy: "brass" },
    ordered: { player: true },
    boards,
    noOverdrive: true,
  });
  const me = state.sides.player;
  me.hand.push(...me.deck.splice(0));
  me.power = power;
  // No trait in the way of the arithmetic.
  state.sides.enemy.faction = null;
  return state;
}

const cardOf = (s: BattleState, id: CardId) =>
  s.sides.player.hand.find((c) => c.unit === id)!.uid;

function play(state: BattleState, actions: Action[]) {
  let s = state;
  let chain = newChain("player");
  const links: (Link | null)[] = [];
  for (const action of actions) {
    const { state: next, events } = apply(s, action);
    const read = readAction(chain, s, action, events);
    chain = read.chain;
    links.push(read.link);
    s = next;
  }
  return { state: s, links: links.map((l) => l && LINK_NAMES[l.id]) };
}

const shoot = (from: 0 | 1 | 2 | 3 | 4 | 5, slot: 0 | 1 | 2 | 3 | 4 | 5) =>
  ({ type: "attack", from, target: { kind: "mech", slot } }) as const;

describe("the combo cards", () => {
  it("are open to every deck, and no starter carries one", () => {
    const combo = CARD_IDS.filter(isCombo);
    expect(combo).toEqual(
      expect.arrayContaining(["getaway", "scavenger", "chainGun", "ripsaw"])
    );
    expect(combo.some(isArsenal)).toBe(false);
    for (const deck of PRESET_DECKS) {
      expect(deck.cards.some(isCombo)).toBe(false);
    }
  });
});

describe("Chain Gun", () => {
  it("hits harder for each shot fired first, the Walker's gun too", () => {
    const start = setUp([], {
      player: [
        { slot: 0, unit: "scout" },
        { slot: 1, unit: "chainGun" },
      ],
      enemy: [
        { slot: 0, unit: "bulwark", revealed: true },
        { slot: 1, unit: "bulwark", revealed: true },
      ],
    });
    const { state, links } = play(start, [
      shoot(0, 0),
      { type: "gun", slot: 0 },
      shoot(1, 1),
    ]);
    // 1, and 2 shots before it.
    expect(state.sides.enemy.board[1]!.hull).toBe(5 - 3);
    expect(links[2]).toBe("Spun up");
  });

  it("is back to 1 when the turn ends, so it hits back for 1", () => {
    const start = setUp([], {
      player: [
        { slot: 0, unit: "scout" },
        { slot: 1, unit: "chainGun" },
      ],
      enemy: [{ slot: 0, unit: "bulwark", revealed: true }],
    });
    let s = apply(start, shoot(0, 0)).state;
    const gun = () => s.sides.player.board[1] as Mech;
    expect(attackNow(s.sides.player, gun())).toBe(2);
    s = apply(s, { type: "end" }).state;
    expect(attackNow(s.sides.player, gun())).toBe(1);
  });

  it("waits for the other guns in the AI's hands", () => {
    const start = setUp([], {
      player: [
        { slot: 0, unit: "scout" },
        { slot: 1, unit: "chainGun" },
      ],
    });
    const first = chooseAction(publicView(start, "player"));
    expect(first).toMatchObject({ type: "attack", from: 0 });
  });
});

describe("Scavenger", () => {
  const board: NewBattleOptions["boards"] = {
    player: [{ slot: 0, unit: "scout" }],
    enemy: [{ slot: 0, unit: "militia", revealed: true }],
  };

  it("is free once a mech has fallen this turn, and not before", () => {
    const start = setUp(["scavenger"], board, 0);
    const land: Action = {
      type: "deploy",
      card: cardOf(start, "scavenger"),
      slot: 1,
    };
    expect(isLegal(start, land)).toBe(false);
    const { state, links } = play(start, [shoot(0, 0), land]);
    expect(state.sides.player.board[1]!.unit).toBe("scavenger");
    expect(state.sides.player.power).toBe(0);
    expect(links[1]).toBe("Salvage");
  });

  it("costs its 2 again next turn", () => {
    const start = setUp(["scavenger"], board);
    let s = apply(start, shoot(0, 0)).state;
    expect(playCost(s.sides.player, "scavenger")).toBe(0);
    s = apply(s, { type: "end" }).state;
    expect(playCost(s.sides.player, "scavenger")).toBe(2);
  });
});

describe("Ripsaw", () => {
  it("fires again for each mech it destroys, down the lane to the Walker", () => {
    const start = setUp([], {
      player: [{ slot: 0, unit: "ripsaw" }],
      enemy: [
        { slot: 0, unit: "militia" },
        { slot: 3, unit: "scout" },
      ],
    });
    const { state, links } = play(start, [
      shoot(0, 0),
      shoot(0, 3),
      { type: "attack", from: 0, target: { kind: "walker" } },
    ]);
    expect(state.sides.enemy.walker).toBe(20 - 3);
    expect(links).toEqual([null, "Rampage", "Rampage"]);
    expect(
      isLegal(state, {
        type: "attack",
        from: 0,
        target: { kind: "walker" },
      })
    ).toBe(false);
  });

  it("is done when what it hit still stands", () => {
    const start = setUp([], {
      player: [{ slot: 0, unit: "ripsaw" }],
      enemy: [{ slot: 0, unit: "brawler" }],
    });
    const s = apply(start, shoot(0, 0)).state;
    expect(s.sides.player.board[0]).toBeNull();
    expect(s.sides.enemy.board[0]!.hull).toBe(1);
  });
});

describe("Getaway", () => {
  it("brings a mech back whole, to land and fire again as the Hot Start", () => {
    const start = setUp(
      ["getaway"],
      {
        player: [{ slot: 0, unit: "scout", hull: 1 }],
        enemy: [{ slot: 1, unit: "bulwark", revealed: true }],
      },
      2
    );
    const scout = start.sides.player.board[0]!.uid;
    const { state, links } = play(start, [
      { type: "attack", from: 0, target: { kind: "walker" } },
      {
        type: "order",
        card: cardOf(start, "getaway"),
        target: { kind: "mech", slot: 0 },
      },
      { type: "deploy", card: scout, slot: 0 },
      { type: "attack", from: 0, target: { kind: "walker" } },
    ]);
    expect(state.sides.enemy.walker).toBe(20 - 6);
    expect(state.sides.player.board[0]!.hull).toBe(3);
    expect(state.sides.player.lost).toBe(0);
    expect(links[3]).toBe("Encore");
  });
});
