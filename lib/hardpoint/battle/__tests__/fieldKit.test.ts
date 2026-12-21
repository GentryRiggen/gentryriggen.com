import { chooseAction, predictAttack } from "../ai";
import { FIELD_KIT, KIT_RULES, isCombo } from "../cards";
import { attackNow, gunNow, shotDamage } from "../combo";
import {
  apply,
  isLegal,
  legalActions,
  newBattle,
  type NewBattleOptions,
} from "../engine";
import { gunDamage } from "../factions";
import type {
  Action,
  BattleState,
  CardId,
  FactionId,
  Mech,
  SlotIndex,
} from "../types";
import { publicView } from "../view";
import { PRESET_DECKS, STARTER_BY_FACTION } from "../../deck/presets";
import { fitDeck } from "../../deck/tiers";

/** A battle with your cards in hand and both boards set. */
function setUp(
  hand: CardId[],
  boards: NewBattleOptions["boards"],
  options: { power?: number; faction?: FactionId; deck?: CardId[] } = {}
): BattleState {
  const state = newBattle(7, {
    decks: {
      player: [...hand, ...(options.deck ?? [])],
      enemy: Array<CardId>(9).fill("militia"),
    },
    factions: { player: options.faction ?? "brass", enemy: "brass" },
    ordered: { player: true },
    boards,
    noOverdrive: true,
  });
  const me = state.sides.player;
  const all = [...me.hand, ...me.deck];
  me.hand = all.slice(0, hand.length);
  me.deck = all.slice(hand.length);
  me.power = options.power ?? 6;
  // No trait in the way of the arithmetic (but ours, where a test names it).
  state.sides.enemy.faction = null;
  if (!options.faction) me.faction = null;
  return state;
}

const cardOf = (s: BattleState, id: CardId) =>
  s.sides.player.hand.find((c) => c.unit === id)!.uid;

function play(state: BattleState, actions: Action[]) {
  let s = state;
  const events = [];
  for (const action of actions) {
    const result = apply(s, action);
    events.push(...result.events);
    s = result.state;
  }
  return { state: s, events };
}

const shoot = (from: SlotIndex, slot: SlotIndex) =>
  ({ type: "attack", from, target: { kind: "mech", slot } }) as const;
const mech = (s: BattleState, side: "player" | "enemy", slot: SlotIndex) =>
  s.sides[side].board[slot] as Mech;
const order = (s: BattleState, id: CardId, target: Action) =>
  ({ ...target, card: cardOf(s, id) }) as Action;

describe("the field kit", () => {
  it("is fourteen cards, open like combo cards, in no starter or filler", () => {
    expect(FIELD_KIT).toHaveLength(14);
    expect(FIELD_KIT.every(isCombo)).toBe(true);
    for (const deck of PRESET_DECKS) {
      expect(deck.cards.some((id) => FIELD_KIT.includes(id))).toBe(false);
    }
    for (const [faction, deck] of Object.entries(STARTER_BY_FACTION)) {
      // Trimmed to the lowest Clearance, nothing new comes in as filler.
      const fitted = fitDeck(deck.cards, faction as FactionId, 1);
      expect(fitted.some((id) => FIELD_KIT.includes(id))).toBe(false);
    }
  });
});

describe("Bastion", () => {
  it("hits back 2 harder", () => {
    const start = setUp([], {
      player: [{ slot: 0, unit: "brawler", revealed: true }],
      enemy: [{ slot: 0, unit: "bastion", revealed: true }],
    });
    const { state } = play(start, [shoot(0, 0)]);
    // 4 hull, hit back for 2 + 2.
    expect(mech(state, "player", 0)).toBeNull();
    const view = publicView(start, "player");
    const [outcome] = predictAttack(view, 0, { kind: "mech", slot: 0 });
    expect(outcome.back).toBe(2 + KIT_RULES.retort);
  });
});

describe("Entrench", () => {
  it("shows the mech and adds 2 hull for good", () => {
    const start = setUp(["entrench"], {
      player: [{ slot: 0, unit: "brawler" }],
    });
    const { state, events } = play(start, [
      order(start, "entrench", {
        type: "order",
        card: 0,
        target: { kind: "mech", slot: 0 },
      }),
    ]);
    const m = mech(state, "player", 0);
    expect(m.revealed).toBe(true);
    expect(m.maxHull).toBe(4 + KIT_RULES.entrenchHull);
    expect(m.hull).toBe(4 + KIT_RULES.entrenchHull);
    expect(events.map((e) => e.type)).toEqual(["order", "reveal", "repair"]);
  });
});

describe("Counterfire", () => {
  it("hits a revealed enemy for its own attack", () => {
    const start = setUp(["counterfire"], {
      enemy: [{ slot: 3, unit: "dronebay", revealed: true }],
    });
    const target = { kind: "mech", slot: 3 } as const;
    const action = order(start, "counterfire", {
      type: "order",
      card: 0,
      target,
    });
    expect(isLegal(start, action)).toBe(true);
    const { state } = play(start, [action]);
    // A Drone Bay's 5 on its own 4 hull.
    expect(mech(state, "enemy", 3)).toBeNull();
  });

  it("can't aim at a face-down card or a wall", () => {
    const start = setUp(["counterfire"], {
      enemy: [
        { slot: 0, unit: "brawler" },
        { slot: 1, unit: "bulwark", revealed: true },
      ],
    });
    expect(legalActions(start).filter((a) => a.type === "order")).toHaveLength(
      0
    );
  });
});

describe("Berserker", () => {
  it("hits 2 harder once its Walker is at half hull", () => {
    const start = setUp([], {
      player: [{ slot: 0, unit: "berserker", revealed: true }],
    });
    const berserker = mech(start, "player", 0);
    expect(attackNow(start, "player", berserker)).toBe(2);
    start.sides.player.walker = 8;
    expect(attackNow(start, "player", berserker)).toBe(
      2 + KIT_RULES.redlineAtk
    );
    // And the view the AI reads agrees.
    const view = publicView(start, "player");
    expect(attackNow(view, "player", berserker)).toBe(4);
  });
});

describe("Hotrod", () => {
  it("fires the turn it lands, but can't step", () => {
    const start = setUp(["hotrod"], {
      enemy: [{ slot: 0, unit: "militia", revealed: true }],
    });
    const { state } = play(start, [
      { type: "deploy", card: cardOf(start, "hotrod"), slot: 0 },
      shoot(0, 0),
    ]);
    expect(mech(state, "enemy", 0)).toBeNull();
    expect(mech(state, "player", 0).hasAttacked).toBe(true);
  });
});

describe("Nitro", () => {
  it("buys 2 power with 2 hull, and never the last of it", () => {
    const start = setUp(["nitro"], {}, { power: 1 });
    const target = { kind: "walker" } as const;
    const action = order(start, "nitro", { type: "order", card: 0, target });
    const { state } = play(start, [action]);
    expect(state.sides.player.power).toBe(1 + KIT_RULES.nitroPower);
    expect(state.sides.player.walker).toBe(16 - KIT_RULES.nitroHull);
    const low = setUp(["nitro"], {}, { power: 1 });
    low.sides.player.walker = KIT_RULES.nitroHull;
    expect(isLegal(low, action)).toBe(false);
  });

  it("is played by the AI to put down a card it couldn't afford", () => {
    const start = setUp(["nitro", "brawler"], {}, { power: 1 });
    const view = publicView(start, "player");
    const pick = chooseAction(view);
    expect(pick.type).toBe("order");
  });
});

describe("Ambusher", () => {
  it("hits 2 harder from face-down, then shows", () => {
    const start = setUp([], {
      player: [{ slot: 0, unit: "ambusher" }],
      enemy: [{ slot: 0, unit: "bulwark", revealed: true }],
    });
    const { state } = play(start, [shoot(0, 0)]);
    expect(mech(state, "enemy", 0).hull).toBe(5 - 2 - KIT_RULES.ambushAtk);
    const ambusher = mech(state, "player", 0);
    expect(ambusher.revealed).toBe(true);
    expect(shotDamage(state, "player", ambusher)).toBe(2);
  });
});

describe("Cutthroat", () => {
  it("is unseen, and hits a damaged mech 2 harder", () => {
    const start = setUp([], {
      player: [{ slot: 0, unit: "cutthroat" }],
      enemy: [{ slot: 0, unit: "cathedral", hull: 7 }],
    });
    expect(publicView(start, "enemy").sides.player.board[0]).toBeNull();
    const { state } = play(start, [shoot(0, 0)]);
    expect(mech(state, "enemy", 0).hull).toBe(7 - 3 - KIT_RULES.cutthroatAtk);
  });
});

describe("Smoke", () => {
  it("makes a mech of yours unseen till your next turn", () => {
    const start = setUp(["smoke"], {
      player: [{ slot: 0, unit: "brawler", revealed: true, hull: 1 }],
    });
    const { state, events } = play(start, [
      order(start, "smoke", {
        type: "order",
        card: 0,
        target: { kind: "mech", slot: 0 },
      }),
    ]);
    expect(events.some((e) => e.type === "vanish")).toBe(true);
    expect(publicView(state, "enemy").sides.player.board[0]).toBeNull();
    const back = play(state, [{ type: "end" }]).state;
    // Their turn: still unseen.
    expect(publicView(back, "enemy").sides.player.board[0]).toBeNull();
  });

  it("can't aim at a mech that is unseen already, or face-down", () => {
    const start = setUp(["smoke"], {
      player: [
        { slot: 0, unit: "stalker" },
        { slot: 1, unit: "brawler" },
      ],
    });
    expect(legalActions(start).filter((a) => a.type === "order")).toHaveLength(
      0
    );
  });
});

describe("Marksman", () => {
  it("hits a revealed mech 2 harder, a face-down one plainly", () => {
    const start = setUp([], {
      player: [{ slot: 0, unit: "marksman", revealed: true }],
      enemy: [
        { slot: 0, unit: "bulwark", revealed: true },
        { slot: 1, unit: "bulwark" },
      ],
    });
    const marksman = mech(start, "player", 0);
    expect(shotDamage(start, "player", marksman, mech(start, "enemy", 0))).toBe(
      2 + KIT_RULES.seenAtk
    );
    expect(shotDamage(start, "player", marksman, mech(start, "enemy", 1))).toBe(
      2
    );
  });
});

describe("Relay", () => {
  it("lands face-up and adds 1 to the gun, however many stand", () => {
    const start = setUp(
      ["relay", "relay"],
      { enemy: [{ slot: 0, unit: "bulwark", revealed: true }] },
      { faction: "overwatch" }
    );
    const one = play(start, [
      { type: "deploy", card: cardOf(start, "relay"), slot: 1 },
    ]).state;
    expect(mech(one, "player", 1).revealed).toBe(true);
    expect(gunNow(one, "player")).toBe(
      gunDamage("overwatch") + KIT_RULES.relayGun
    );
    const two = play(one, [
      { type: "deploy", card: cardOf(one, "relay"), slot: 2 },
      { type: "gun", slot: 0 },
    ]).state;
    expect(mech(two, "enemy", 0).hull).toBe(
      5 - gunDamage("overwatch") - KIT_RULES.relayGun
    );
  });
});

describe("Reload", () => {
  it("lets the gun fire again, only once it has", () => {
    const start = setUp(["reload"], {
      enemy: [{ slot: 0, unit: "bulwark", revealed: true }],
    });
    const reload = order(start, "reload", {
      type: "order",
      card: 0,
      target: { kind: "walker" },
    });
    expect(isLegal(start, reload)).toBe(false);
    const { state } = play(start, [
      { type: "gun", slot: 0 },
      reload,
      { type: "gun", slot: 0 },
    ]);
    expect(mech(state, "enemy", 0).hull).toBe(3);
  });
});

describe("Field Medic", () => {
  it("mends the face-up mech in front of it as its turn starts", () => {
    const start = setUp([], {
      player: [
        { slot: 0, unit: "brawler", revealed: true, hull: 1 },
        { slot: 3, unit: "medic" },
        { slot: 1, unit: "brawler", hull: 1 },
        { slot: 4, unit: "medic" },
      ],
    });
    // Hurt after the battle's first turn began (it mends as one starts).
    mech(start, "player", 0).hull = 1;
    const enemyTurn = play(start, [{ type: "end" }]).state;
    const { state, events } = play(enemyTurn, [{ type: "end" }]);
    expect(mech(state, "player", 0).hull).toBe(1 + KIT_RULES.mend);
    // It lands face-up, so mending or not names nothing hidden.
    expect(mech(state, "player", 3).revealed).toBe(true);
    // A face-down one isn't mended: its hull would give it away.
    expect(mech(state, "player", 1).hull).toBe(1);
    expect(events.filter((e) => e.type === "repair")).toHaveLength(1);
  });
});

describe("Fade", () => {
  it("never turns a Relay or a Field Medic face-down", () => {
    const start = setUp(
      [],
      {
        player: [
          { slot: 0, unit: "relay" },
          { slot: 3, unit: "medic" },
          { slot: 1, unit: "brawler", revealed: true },
        ],
      },
      { faction: "quiet" }
    );
    const { state, events } = play(start, [{ type: "end" }]);
    expect(mech(state, "player", 0).revealed).toBe(true);
    expect(mech(state, "player", 3).revealed).toBe(true);
    // Anything else of the Quiet's still fades.
    expect(mech(state, "player", 1).revealed).toBe(false);
    expect(events.filter((e) => e.type === "fade")).toHaveLength(1);
  });
});

describe("Resupply", () => {
  it("draws 2", () => {
    const start = setUp(["resupply"], {}, { deck: ["militia", "militia"] });
    const before = start.sides.player.hand.length;
    const { state } = play(start, [
      order(start, "resupply", {
        type: "order",
        card: 0,
        target: { kind: "walker" },
      }),
    ]);
    expect(state.sides.player.hand.length).toBe(before - 1 + 2);
  });
});
