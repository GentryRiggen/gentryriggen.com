import { type ChainState, type Link, newChain, readAction } from "../chain";
import { apply } from "../engine";
import { battle, card, mech } from "../testing/fixtures";
import type {
  Action,
  BattleState,
  CardId,
  FactionId,
  Side,
  SlotIndex,
} from "../types";

const shot = (from: SlotIndex, to: SlotIndex | "walker"): Action => ({
  type: "attack",
  from,
  target: to === "walker" ? { kind: "walker" } : { kind: "mech", slot: to },
});

/** Plays actions in order and returns the links they made. */
function run(state: BattleState, actions: Action[], side: Side = "player") {
  let chain: ChainState = newChain(side);
  let now = state;
  const links: (Link | null)[] = [];
  for (const action of actions) {
    const result = apply(now, action);
    const read = readAction(chain, now, action, result.events);
    links.push(read.link);
    chain = read.chain;
    now = result.state;
  }
  return { links, names: links.map((l) => l?.id ?? null), chain, state: now };
}

function holding(state: BattleState, ids: CardId[]): BattleState {
  state.sides.player.hand = ids.map((id, i) => card(900 + i, id));
  return state;
}

describe("chains", () => {
  it("names nothing for a plain shot", () => {
    const { names } = run(
      battle(
        { 0: mech("scout", { revealed: true }) },
        { 0: mech("brawler", { revealed: true }) }
      ),
      [shot(0, 0)]
    );
    expect(names).toEqual([null]);
  });

  it("SPOTTED: a scan, then a hit on what it showed", () => {
    const state = holding(
      battle({ 0: mech("brawler") }, { 0: mech("brawler") }),
      ["scan"]
    );
    const { names } = run(state, [
      { type: "order", card: 900, target: { kind: "lane", lane: 0 } },
      shot(0, 0),
    ]);
    expect(names).toEqual([null, "spotted"]);
  });

  it("builds: the guard, then what it guarded, then the Walker", () => {
    const state = battle(
      {
        0: mech("brawler", { revealed: true }),
        3: mech("lancer", { revealed: true }),
        4: mech("artillery", { revealed: true }),
      },
      {
        0: mech("militia", { revealed: true }),
        3: mech("militia", { revealed: true }),
      }
    );
    const { links, chain } = run(state, [
      shot(4, 0),
      shot(0, 3),
      shot(3, "walker"),
    ]);
    expect(links.map((l) => l?.id ?? null)).toEqual([
      null,
      "opening",
      "breach",
    ]);
    expect(links.map((l) => l?.count ?? 0)).toEqual([0, 1, 2]);
    expect(chain.best).toEqual({ count: 2, id: "breach" });
  });

  it("SHUTDOWN: jam it, then hit it", () => {
    const state = holding(
      battle(
        { 0: mech("scout", { revealed: true }) },
        { 0: mech("brawler", { revealed: true }) }
      ),
      ["emp"]
    );
    const { names } = run(state, [
      { type: "order", card: 900, target: { kind: "mech", slot: 0 } },
      shot(0, 0),
    ]);
    expect(names).toEqual([null, "shutdown"]);
  });

  it("CHARGED only when the extra hit counts", () => {
    const play = (unit: "militia" | "bulwark") =>
      run(
        holding(
          battle(
            { 0: mech("militia", { revealed: true }) },
            { 0: mech(unit, { revealed: true }) }
          ),
          ["overcharge"]
        ),
        [
          { type: "order", card: 900, target: { kind: "mech", slot: 0 } },
          shot(0, 0),
        ]
      ).names;
    expect(play("militia")).toEqual([null, "charged"]);
    expect(play("bulwark")).toEqual([null, null]);
  });

  it("SOFTENED needs two different pieces", () => {
    const { names } = run(
      battle(
        {
          0: mech("scout", { revealed: true }),
          4: mech("artillery", { revealed: true }),
        },
        { 0: mech("brawler", { revealed: true }) }
      ),
      [shot(0, 0), shot(4, 0)]
    );
    expect(names).toEqual([null, "softened"]);
  });

  it("AMBUSH: planted on an earlier turn, on its first shot only", () => {
    const state = holding(battle(), ["stalker"]);
    const { names } = run(state, [
      { type: "deploy", card: 900, slot: 0 },
      { type: "end" },
      { type: "end" },
      shot(0, "walker"),
      { type: "end" },
      { type: "end" },
      shot(0, "walker"),
    ]);
    expect(names).toEqual([null, null, null, "ambush", null, null, null]);
  });

  /** Your Walker at half, so `faction`'s Overdrive is ready. */
  function overdriven(
    faction: FactionId,
    player: Parameters<typeof battle>[0] = {},
    enemy: Parameters<typeof battle>[1] = {}
  ): BattleState {
    const state = battle(player, enemy, "player", {
      player: faction,
      enemy: null,
    });
    state.sides.player.walker = state.sides.player.walkerMax / 2;
    return state;
  }

  it("REDLINE: only a mech that had already fired counts", () => {
    const state = () =>
      overdriven("rattlers", { 0: mech("scout", { revealed: true }) });
    expect(
      run(state(), [
        shot(0, "walker"),
        { type: "overdrive" },
        shot(0, "walker"),
      ]).names
    ).toEqual([null, null, "redline"]);
    const fresh = holding(state(), ["brawler"]);
    fresh.sides.player.board[0] = null;
    expect(
      run(fresh, [
        { type: "deploy", card: 900, slot: 0 },
        { type: "overdrive" },
        shot(0, "walker"),
      ]).names
    ).toEqual([null, null, null]);
  });

  it("BREACH: Hammerfall through a lane you opened first", () => {
    const board = () =>
      overdriven(
        "brass",
        { 4: mech("artillery", { revealed: true }) },
        { 0: mech("militia", { revealed: true }) }
      );
    const hammer: Action = { type: "overdrive", lane: 0 };
    expect(run(board(), [shot(4, 0), hammer]).names).toEqual([null, "breach"]);
    expect(run(board(), [hammer]).names).toEqual([null]);
  });

  it("AMBUSH: a mech Lights Out hid, on your next turn", () => {
    const state = overdriven("quiet", {
      0: mech("scout", { revealed: true }),
    });
    expect(
      run(state, [
        shot(0, "walker"),
        { type: "overdrive" },
        { type: "end" },
        { type: "end" },
        shot(0, "walker"),
      ]).names
    ).toEqual([null, null, null, null, "ambush"]);
  });

  it("SPOTTED: All Eyes, then a hit on what it showed", () => {
    const state = overdriven(
      "overwatch",
      { 0: mech("brawler", { revealed: true }) },
      { 0: mech("brawler") }
    );
    expect(run(state, [{ type: "overdrive" }, shot(0, 0)]).names).toEqual([
      null,
      "spotted",
    ]);
  });

  it("starts over each turn but keeps the battle's best", () => {
    const state = battle(
      {
        0: mech("brawler", { revealed: true }),
        4: mech("artillery", { revealed: true }),
      },
      {
        0: mech("militia", { revealed: true }),
        3: mech("militia", { revealed: true }),
      }
    );
    const { chain } = run(state, [shot(4, 0), shot(0, 3), { type: "end" }]);
    expect(chain.count).toBe(0);
    expect(chain.opened).toEqual([]);
    expect(chain.best).toEqual({ count: 1, id: "opening" });
  });

  it("ignores the other side's turn", () => {
    const state = battle({}, { 0: mech("scout", { revealed: true }) }, "enemy");
    const chain = newChain("player");
    const action = shot(0, "walker");
    const { events } = apply(state, action);
    expect(readAction(chain, state, action, events)).toEqual({
      chain,
      link: null,
    });
  });
});
