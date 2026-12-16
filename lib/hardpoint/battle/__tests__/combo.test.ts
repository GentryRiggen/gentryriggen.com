import { chooseAction } from "../ai";
import { CARD_IDS, RULES, isArsenal, isCombo } from "../cards";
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
  it("are open to every deck, and every starter carries some", () => {
    const combo = CARD_IDS.filter(isCombo);
    expect(combo).toEqual(
      expect.arrayContaining(["getaway", "scavenger", "chainGun", "ripsaw"])
    );
    expect(combo.some(isArsenal)).toBe(false);
    for (const deck of PRESET_DECKS) {
      expect(deck.cards.some(isCombo)).toBe(true);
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
    expect(attackNow(s, "player", gun())).toBe(2);
    s = apply(s, { type: "end" }).state;
    expect(attackNow(s, "player", gun())).toBe(1);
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
    expect(state.sides.enemy.walker).toBe(RULES.walkerHull - 3);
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
    expect(state.sides.enemy.walker).toBe(RULES.walkerHull - 6);
    expect(state.sides.player.board[0]!.hull).toBe(3);
    expect(state.sides.player.lost).toBe(0);
    expect(links[3]).toBe("Encore");
  });
});

const at = (slot: 0 | 1 | 2 | 3 | 4 | 5) => ({ kind: "mech", slot }) as const;
const order = (
  s: BattleState,
  id: CardId,
  target: Extract<Action, { type: "order" }>["target"]
): Action => ({ type: "order", card: cardOf(s, id), target });
const END: Action = { type: "end" };

describe("Ranging Shot", () => {
  const boards: NewBattleOptions["boards"] = {
    player: [{ slot: 0, unit: "scout" }],
    enemy: [{ slot: 0, unit: "bulwark", revealed: true }],
  };

  it("adds 3 to the next hit on it, once", () => {
    const start = setUp(["rangingShot"], boards);
    const { state, links } = play(start, [
      order(start, "rangingShot", at(0)),
      { type: "gun", slot: 0 },
    ]);
    expect(state.sides.enemy.board[0]!.hull).toBe(5 - 4);
    expect(state.sides.enemy.board[0]!.marked).toBeUndefined();
    expect(links[1]).toBe("Zeroed in");
  });

  it("lasts through your next turn, then is gone", () => {
    const start = setUp(["rangingShot"], boards);
    let s = apply(start, order(start, "rangingShot", at(0))).state;
    s = apply(apply(s, END).state, END).state;
    expect(s.sides.enemy.board[0]!.marked).toBe(1);
    s = apply(s, END).state;
    expect(s.sides.enemy.board[0]!.marked).toBeUndefined();
  });
});

describe("Breacher", () => {
  it("hits a damaged mech 2 harder", () => {
    const start = setUp([], {
      player: [{ slot: 0, unit: "breacher" }],
      enemy: [{ slot: 0, unit: "bulwark", revealed: true }],
    });
    const fresh = apply(start, shoot(0, 0)).state;
    expect(fresh.sides.enemy.board[0]!.hull).toBe(5 - 2);
    const { state, links } = play(start, [
      { type: "gun", slot: 0 },
      shoot(0, 0),
    ]);
    expect(state.sides.enemy.board[0]).toBeNull();
    expect(links[1]).toBe("Cracked open");
  });
});

describe("Loader", () => {
  const boards = (jammed: boolean): BattleState => {
    const s = setUp([], {
      player: [
        { slot: 0, unit: "scout" },
        { slot: 1, unit: "scout" },
        { slot: 3, unit: "loader" },
      ],
    });
    s.sides.player.board[3]!.jammed = jammed;
    return s;
  };

  it("makes the mech in front of it, and only that one, hit 2 harder", () => {
    const s = boards(false);
    const mech = (slot: number) => s.sides.player.board[slot]!;
    expect(attackNow(s, "player", mech(0))).toBe(mech(0).atk + 2);
    expect(attackNow(s, "player", mech(1))).toBe(mech(1).atk);
    expect(attackNow(s, "player", mech(3))).toBe(0);
  });

  it("does nothing while jammed, and stays secret face-down", () => {
    const s = boards(true);
    const scout = s.sides.player.board[0]!;
    expect(attackNow(s, "player", scout)).toBe(scout.atk);
    const hidden = boards(false);
    const seen = publicView(hidden, "enemy");
    expect(attackNow(seen, "player", scout)).toBe(scout.atk);
  });
});

describe("Grudge Engine", () => {
  it("gains 1 attack for good each time it is hit and stands", () => {
    const start = setUp([], {
      player: [{ slot: 0, unit: "grudge" }],
      enemy: [{ slot: 0, unit: "bulwark", revealed: true, hull: 5 }],
    });
    start.sides.enemy.board[0]!.atk = 2;
    let s = apply(start, shoot(0, 0)).state;
    expect(s.sides.player.board[0]).toMatchObject({ atk: 2, hull: 3 });
    s = apply(apply(s, END).state, END).state;
    expect(s.sides.player.board[0]!.atk).toBeGreaterThanOrEqual(2);
  });
});

describe("Sleeper", () => {
  it("gains 2 a turn face-down, up to 4, and firing uses it up", () => {
    const start = setUp([], { player: [{ slot: 0, unit: "sleeper" }] });
    const mech = (s: BattleState) => s.sides.player.board[0]!;
    const round = (s: BattleState) => apply(apply(s, END).state, END).state;
    // The battle's first turn has begun: it has waited once.
    expect(attackNow(start, "player", mech(start))).toBe(3);
    const s = round(round(start));
    expect(attackNow(s, "player", mech(s))).toBe(5);
    const { state } = play(s, [
      { type: "attack", from: 0, target: { kind: "walker" } },
    ]);
    expect(s.sides.enemy.walker - state.sides.enemy.walker).toBe(5);
    expect(attackNow(state, "player", mech(state))).toBe(1);
  });

  it("waits until it is wound in the AI's hands", () => {
    const start = setUp([], { player: [{ slot: 0, unit: "sleeper" }] });
    start.sides.player.faction = "quiet";
    delete start.sides.player.board[0]!.charge;
    expect(chooseAction(publicView(start, "player"))).toEqual(END);
    start.sides.player.board[0]!.charge = 4;
    expect(chooseAction(publicView(start, "player"))).toMatchObject({
      type: "attack",
      from: 0,
    });
  });
});

describe("Rigged", () => {
  const boards: NewBattleOptions["boards"] = {
    player: [{ slot: 0, unit: "scout", hull: 1, revealed: true }],
    enemy: [{ slot: 0, unit: "bulwark", revealed: true }],
  };

  it("takes the mech that destroys it along for 4", () => {
    const start = setUp(["rigged"], boards);
    start.sides.enemy.board[0]!.atk = 2;
    const s = apply(start, order(start, "rigged", at(0))).state;
    const enemy = publicView(s, "enemy").sides.player;
    expect(enemy.board[0]).not.toHaveProperty("rigged");
    expect(enemy.traps).toBe(1);
    const turn = apply(s, END).state;
    const { state, events } = apply(turn, shoot(0, 0));
    expect(events.map((e) => e.type)).toContain("rigBlast");
    expect(state.sides.player.board[0]).toBeNull();
    expect(state.sides.enemy.board[0]!.hull).toBe(5 - 4);
  });

  it("goes off when it falls to the answer to its own shot", () => {
    const start = setUp(["rigged"], boards);
    start.sides.enemy.board[0]!.atk = 2;
    const { state } = play(start, [order(start, "rigged", at(0)), shoot(0, 0)]);
    const shot = start.sides.player.board[0]!.atk;
    expect(state.sides.player.board[0]).toBeNull();
    expect(state.sides.enemy.board[0]?.hull ?? 0).toBe(
      Math.max(0, 5 - shot - 4)
    );
  });

  it("hits their Walker when no mech did it", () => {
    const start = setUp(["rigged"], boards);
    let s = apply(start, order(start, "rigged", at(0))).state;
    s = apply(s, END).state;
    const { state } = apply(s, { type: "gun", slot: 0 });
    expect(state.sides.enemy.walker).toBe(s.sides.enemy.walker - 4);
  });
});

describe("Knife", () => {
  it("hits a jammed mech 3 harder", () => {
    const start = setUp(["emp"], {
      player: [{ slot: 0, unit: "knife" }],
      enemy: [{ slot: 0, unit: "bulwark", revealed: true }],
    });
    start.sides.enemy.board[0]!.jammed = true;
    const { state, links } = play(start, [shoot(0, 0)]);
    expect(state.sides.enemy.board[0]).toBeNull();
    expect(links[0]).toBe("Shutdown");
  });
});

describe("Turncoat", () => {
  const start = (mate: boolean) => {
    const s = setUp(["turncoat"], {
      enemy: [
        { slot: 0, unit: "brawler", revealed: true },
        ...(mate ? [{ slot: 3 as const, unit: "scout" as const }] : []),
      ],
    });
    s.sides.enemy.board[0]!.jammed = true;
    return s;
  };

  it("needs a jammed mech", () => {
    const s = start(true);
    s.sides.enemy.board[0]!.jammed = false;
    expect(isLegal(s, order(s, "turncoat", at(0)))).toBe(false);
  });

  it("fires at the mech sharing its lane", () => {
    const s = start(true);
    const { state, links } = play(s, [order(s, "turncoat", at(0))]);
    const { atk } = s.sides.enemy.board[0]!;
    expect(state.sides.enemy.board[3]?.hull ?? 0).toBe(Math.max(0, 3 - atk));
    expect(state.sides.enemy.walker).toBe(s.sides.enemy.walker);
    expect(links[0]).toBe("Turncoat");
  });

  it("fires at its own Walker when it is alone", () => {
    const s = start(false);
    const { state } = play(s, [order(s, "turncoat", at(0))]);
    expect(state.sides.enemy.walker).toBe(
      s.sides.enemy.walker - s.sides.enemy.board[0]!.atk
    );
  });
});

describe("Tripwire", () => {
  it("hits the next enemy to fire from the lane for 3, before it fires", () => {
    const start = setUp(["tripwire"], {
      player: [{ slot: 0, unit: "bulwark", revealed: true }],
      enemy: [
        { slot: 0, unit: "scout", revealed: true, hull: 3 },
        { slot: 1, unit: "brawler", revealed: true },
      ],
    });
    const s = apply(
      start,
      order(start, "tripwire", { kind: "lane", lane: 0 })
    ).state;
    const theirs = publicView(s, "enemy").sides.player;
    expect(theirs.wires).toEqual([]);
    expect(theirs.traps).toBe(1);
    expect(publicView(s, "player").sides.player.wires).toEqual([0]);
    const turn = apply(s, END).state;
    const { state } = apply(turn, shoot(0, 0));
    // Destroyed, it never fires.
    expect(state.sides.enemy.board[0]).toBeNull();
    expect(state.sides.player.board[0]!.hull).toBe(
      turn.sides.player.board[0]!.hull
    );
    expect(state.sides.player.wires).toBeUndefined();
  });
});

describe("Fire Control", () => {
  const boards: NewBattleOptions["boards"] = {
    player: [
      { slot: 0, unit: "scout" },
      { slot: 1, unit: "fireControl" },
    ],
    enemy: [{ slot: 0, unit: "bulwark", revealed: true }],
  };

  it("makes your mechs hit what the gun hit 2 harder, this turn only", () => {
    const start = setUp([], boards);
    const { state, links } = play(start, [
      { type: "gun", slot: 0 },
      shoot(0, 0),
    ]);
    const { atk } = start.sides.player.board[0]!;
    expect(state.sides.enemy.board[0]?.hull ?? 0).toBe(
      Math.max(0, 5 - 1 - atk - 2)
    );
    expect(links[1]).toBe("On target");
    const later = apply(apply(start, { type: "gun", slot: 0 }).state, END);
    expect(later.state.sides.enemy.board[0]!.lit).toBeUndefined();
  });

  it("fires the gun first in the AI's hands", () => {
    const start = setUp([], boards);
    start.sides.player.board[1]!.hasAttacked = true;
    expect(chooseAction(publicView(start, "player"))).toEqual({
      type: "gun",
      slot: 0,
    });
  });
});

describe("Rail Gun", () => {
  it("gains 1 for each face-up enemy mech", () => {
    const start = setUp(["scan"], {
      player: [{ slot: 1, unit: "railGun" }],
      enemy: [
        { slot: 0, unit: "militia" },
        { slot: 3, unit: "scout" },
        { slot: 2, unit: "bulwark", revealed: true },
      ],
    });
    const gun = start.sides.player.board[1]!;
    expect(attackNow(start, "player", gun)).toBe(gun.atk + 1);
    const { state, links } = play(start, [
      order(start, "scan", { kind: "lane", lane: 0 }),
      { type: "attack", from: 1, target: { kind: "walker" } },
    ]);
    expect(state.sides.enemy.walker).toBe(RULES.walkerHull - gun.atk - 3);
    expect(links[1]).toBe("Clear shot");
  });
});

describe("Rerun", () => {
  it("puts your last order back in your hand, to play again", () => {
    const start = setUp(
      ["barrage", "rerun"],
      { enemy: [{ slot: 0, unit: "bulwark", revealed: true }] },
      10
    );
    expect(isLegal(start, order(start, "rerun", { kind: "walker" }))).toBe(
      false
    );
    const barrage = order(start, "barrage", { kind: "lane", lane: 0 });
    const { state, links } = play(start, [
      barrage,
      order(start, "rerun", { kind: "walker" }),
      barrage,
    ]);
    // 3, then 3 again, is more than its 5.
    expect(state.sides.enemy.board[0]).toBeNull();
    expect(links[2]).toBe("Encore");
  });
});
