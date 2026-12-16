import { apply } from "../battle/engine";
import { drillMatch } from "../drills/drills";
import { playMatch } from "../drills/testing/harness";
import {
  commanderMove,
  type Match,
  matchCommander,
  startMatch,
} from "../match";
import { STARTER_BY_FACTION } from "../deck/presets";
import { retryTurn, turnToRetry, withBattle } from "../retry";

/** Plays a match to its loss, ending every turn at once. */
function loseAll(match: Match): { match: Match; costs: number[] } {
  let at = withBattle(match, match.battle);
  const costs: number[] = [];
  let hull = at.battle.sides.player.walker;
  while (!at.battle.winner) {
    const { active } = at.battle;
    const action =
      active === "player"
        ? ({ type: "end" } as const)
        : commanderMove(at.battle, matchCommander(match));
    const { state } = apply(at.battle, action);
    at = withBattle(at, state);
    const isTurnOver =
      state.winner || (active === "enemy" && state.active === "player");
    if (isTurnOver) {
      costs.push(hull - state.sides.player.walker);
      hull = state.sides.player.walker;
    }
  }
  return { match: at, costs };
}

describe("try that turn again", () => {
  it("goes back to the start of the turn that cost the most", () => {
    const { match, costs } = loseAll(drillMatch(3, 0, "brass"));
    expect(match.battle.winner).toBe("enemy");
    const worst = Math.max(...costs);
    expect(match.turns?.cost).toBe(worst);
    const back = turnToRetry(match);
    expect(back?.active).toBe("player");
    expect(back?.sides.player.turnsTaken).toBe(costs.indexOf(worst) + 1);
    const again = retryTurn(match);
    expect(again?.battle).toEqual(back);
    expect(again?.battle.winner).toBeNull();
    // From there it can be played on, and lost and tried again.
    expect(again && playMatch(again, "passive").winner).toBe("enemy");
  });

  it("is never offered in ranked, or after a win", () => {
    const deck = STARTER_BY_FACTION.brass.cards;
    const ranked = loseAll(
      startMatch(1, "brix", "brass", deck, "brass", "ranked")
    ).match;
    expect(ranked.turns).toBeUndefined();
    expect(turnToRetry(ranked)).toBeNull();
    const lost = loseAll(drillMatch(3, 0, "brass")).match;
    const won = {
      ...lost,
      battle: { ...lost.battle, winner: "player" as const },
    };
    expect(retryTurn(won)).toBeNull();
  });
});
