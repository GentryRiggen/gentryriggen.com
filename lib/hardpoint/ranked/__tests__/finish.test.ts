import { startMatch } from "../../match";
import { emptySave, type SaveData } from "../../save";
import { finishMatch } from "../finish";
import { RANK, rankedAt } from "../ranks";

/** A new save in a battle against Brix with deck slot 1. */
function inBattle(mode: "ranked" | "practice"): SaveData {
  const save = emptySave();
  return {
    ...save,
    ranked: { ...rankedAt(RANK.private), stars: 3 },
    match: startMatch(
      5,
      "brix",
      1,
      save.decks[1].cards,
      save.decks[1].faction,
      mode
    ),
  };
}

describe("finishing a battle", () => {
  it("ranked: counts it everywhere and moves you on the ladder", () => {
    const { save, outcome } = finishMatch(inBattle("ranked"), true);
    expect(save.match).toBeNull();
    expect(save.stats).toMatchObject({ wins: 1, losses: 0 });
    expect(save.vs.brix).toEqual({ won: 1, lost: 0 });
    expect(save.decks[1].record).toEqual({ won: 1, lost: 0 });
    expect(save.decks[0].record).toEqual({ won: 0, lost: 0 });
    expect(outcome?.isPromoted).toBe(true);
    expect(save.ranked).toMatchObject({ rank: RANK.corporal, stars: 0 });
    expect(save.ranked.record).toEqual({ won: 1, lost: 0 });
  });

  it("ranked loss: a star goes", () => {
    const { save, outcome } = finishMatch(inBattle("ranked"), false);
    expect(outcome?.isStarLost).toBe(true);
    expect(save.ranked).toMatchObject({ rank: RANK.private, stars: 2 });
    expect(save.vs.brix).toEqual({ won: 0, lost: 1 });
  });

  it("practice: counts it, but the ladder doesn't move", () => {
    const before = inBattle("practice");
    const { save, outcome } = finishMatch(before, true);
    expect(outcome).toBeNull();
    expect(save.ranked).toEqual(before.ranked);
    expect(save.stats.wins).toBe(1);
    expect(save.decks[1].record).toEqual({ won: 1, lost: 0 });
  });

  it("with no battle in progress changes nothing", () => {
    const save = emptySave();
    expect(finishMatch(save, true)).toEqual({ save, outcome: null });
  });
});
