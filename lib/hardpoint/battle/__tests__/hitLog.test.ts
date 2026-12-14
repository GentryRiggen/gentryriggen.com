import { drillMatch } from "../../drills/drills";
import { commanderMove, matchCommander } from "../../match";
import { apply, newBattle } from "../engine";
import { type Hit, biggestHits, hitLine, hitsTaken } from "../hitLog";
import type { BattleState } from "../types";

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
    expect(lines[0]).toMatch(/^Their Artillery hit your Walker for 4, \w+/);
    expect(lines.length).toBeLessThanOrEqual(3);
  });

  it("names return fire, the gun, orders and fatigue", () => {
    const line = (hit: Hit, count = 1) => hitLine({ ...hit, count });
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
    };
    const gun: Hit = { source: { kind: "gun" }, victim: "militia", damage: 1 };
    const groups = biggestHits([gun, art, gun, art, gun]);
    expect(groups.map((g) => [g.damage, g.count])).toEqual([
      [4, 2],
      [1, 3],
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
