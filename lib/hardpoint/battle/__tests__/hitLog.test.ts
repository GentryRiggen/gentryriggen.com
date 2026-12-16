import { drillMatch } from "../../drills/drills";
import { commanderMove, matchCommander } from "../../match";
import { apply, newBattle } from "../engine";
import { type Hit, biggestHits, hitLine, hitPlace, hitsTaken } from "../hitLog";
import { battle, mech } from "../testing/fixtures";
import type { BattleState, Target } from "../types";

describe("What hit you", () => {
  it("logs the hits your side takes, by what dealt them", () => {
    // The Wall, doing nothing: their Artillery and Bulwark bombard.
    const match = drillMatch(1, 2, "brass");
    const commander = matchCommander(match);
    let state: BattleState = match.battle;
    const hits: Hit[] = [];
    while (!state.winner && state.round < 20) {
      const action =
        state.active === "player"
          ? ({ type: "end" } as const)
          : commanderMove(state, commander);
      const result = apply(state, action);
      hits.push(...hitsTaken(state, result.events));
      state = result.state;
    }
    expect(state.winner).toBe("enemy");
    const total = hits.reduce((sum, h) => sum + h.damage, 0);
    // The last blow may be bigger than what was left.
    expect(total).toBeGreaterThanOrEqual(match.battle.sides.player.walkerMax);
    const lines = biggestHits(hits).map(hitLine);
    expect(lines[0]).toMatch(/^Their Artillery hit your Walker for 3, \w+/);
    expect(lines.length).toBeLessThanOrEqual(3);
  });

  it("names return fire, the gun, orders and fatigue", () => {
    const line = (hit: Omit<Hit, "round" | "lane">, count = 1) =>
      hitLine({ ...hit, count });
    expect(
      line({
        source: { kind: "mech", unit: "brawler", isReturnFire: true },
        victim: "militia",
        damage: 3,
      })
    ).toBe("Their Brawler hit back at your Militia for 3.");
    expect(
      line({ source: { kind: "gun" }, victim: "scout", damage: 1 }, 3)
    ).toBe("Their Walker's gun hit your Scout for 1, 3 times.");
    expect(
      line({
        source: { kind: "order", card: "barrage" },
        victim: "walker",
        damage: 3,
      })
    ).toBe("Their Barrage hit your Walker for 3.");
    expect(
      line({ source: { kind: "fatigue" }, victim: "walker", damage: 2 }, 2)
    ).toBe("Your empty deck hit your Walker for 2, twice.");
  });

  it("puts alike hits together, the most damage first", () => {
    const art: Hit = {
      source: { kind: "mech", unit: "artillery", isReturnFire: false },
      victim: "walker",
      damage: 4,
      round: 6,
      lane: 1,
    };
    const gun: Hit = {
      source: { kind: "gun" },
      victim: "militia",
      damage: 1,
      round: 2,
      lane: 0,
    };
    const groups = biggestHits([gun, art, gun, art, gun]);
    expect(groups.map((g) => [g.damage, g.count])).toEqual([
      [4, 2],
      [1, 3],
    ]);
  });

  it("says where and when they landed", () => {
    const hit: Hit = {
      source: { kind: "mech", unit: "brawler", isReturnFire: false },
      victim: "walker",
      damage: 3,
      round: 4,
      lane: 1,
    };
    const place = (...hits: Partial<Hit>[]) =>
      hitPlace(biggestHits(hits.map((h) => ({ ...hit, ...h })))[0]);
    expect(place({})).toBe("Middle lane, round 4.");
    expect(place({ round: 8 }, {}, {})).toBe("Middle lane, rounds 4 to 8.");
    expect(place({ lane: 2 }, { lane: 0 })).toBe(
      "Left and right lanes, round 4."
    );
    expect(place({ lane: 0 }, { lane: 1 }, { lane: 2 })).toBe(
      "Every lane, round 4."
    );
    expect(place({ lane: null })).toBe("Round 4.");
  });

  it("reads the lane from the mech that fired, or where yours stood", () => {
    const s = battle(
      { 0: mech("militia", { revealed: true }) },
      { 5: mech("brawler"), 4: mech("artillery") }
    );
    s.active = "enemy";
    s.round = 7;
    const took = (from: 4 | 5, target: Target) =>
      hitsTaken(s, apply(s, { type: "attack", from, target }).events).map(
        ({ victim, round, lane }) => ({ victim, round, lane })
      );
    expect(took(5, { kind: "walker" })).toEqual([
      { victim: "walker", round: 7, lane: 2 },
    ]);
    expect(took(4, { kind: "mech", slot: 0 })).toEqual([
      { victim: "militia", round: 7, lane: 0 },
    ]);
  });

  it("never counts the hits you deal", () => {
    const state = newBattle(4);
    expect(
      hitsTaken(state, [
        { type: "walkerHit", side: "enemy", damage: 3, hull: 17 },
      ])
    ).toEqual([]);
  });
});
