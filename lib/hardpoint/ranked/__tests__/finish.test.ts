import { mulberry32 } from "../../battle/rng";
import { STARTER_BY_FACTION } from "../../deck/presets";
import { startMatch } from "../../match";
import { emptySave, type SaveData, withFirstFaction } from "../../save";
import { finishMatch } from "../finish";
import { RANK, rankedAt } from "../ranks";

/**
 * A Rattlers player at Private (3 stars) in a battle against Brix, with
 * their starter (or deck slot 1 when their decks are open).
 */
function inBattle(
  mode: "ranked" | "practice",
  ref: number | "rattlers" = "rattlers"
): SaveData {
  const picked = withFirstFaction(emptySave(), "rattlers", mulberry32(3));
  const save: SaveData = {
    ...picked,
    // Their decks are open: slot 1 holds a Rattlers deck of their own.
    decks: picked.decks.map((d, i) =>
      i === 1 ? { ...d, cards: [...STARTER_BY_FACTION.rattlers.cards] } : d
    ),
    career: {
      ...picked.career,
      workshop: ["rattlers"],
      ladders: {
        ...picked.career.ladders,
        rattlers: { ...rankedAt(RANK.private), stars: 3 },
      },
    },
  };
  const cards =
    typeof ref === "number"
      ? save.decks[ref].cards
      : STARTER_BY_FACTION[ref].cards;
  return {
    ...save,
    match: startMatch(5, "brix", ref, cards, "rattlers", mode),
  };
}

describe("finishing a battle", () => {
  it("ranked: counts it everywhere and moves that faction's ladder", () => {
    const before = inBattle("ranked", 1);
    const { save, outcome } = finishMatch(before, true);
    expect(save.match).toBeNull();
    expect(save.stats).toMatchObject({ wins: 1, losses: 0 });
    expect(save.vs.brix).toEqual({ won: 1, lost: 0 });
    expect(save.decks[1].record).toEqual({ won: 1, lost: 0 });
    expect(save.decks[0].record).toEqual({ won: 0, lost: 0 });
    expect(outcome?.isPromoted).toBe(true);
    expect(outcome?.faction).toBe("rattlers");
    const ladder = save.career.ladders.rattlers;
    expect(ladder).toMatchObject({ rank: RANK.corporal, stars: 0 });
    expect(ladder.record).toEqual({ won: 1, lost: 0 });
    // The other ladders didn't move.
    expect(save.career.ladders.brass).toEqual(before.career.ladders.brass);
    // The next opponent's faction was drawn from the bag.
    expect(save.career.bag).toEqual(before.career.bag.slice(1));
  });

  it("with a starter: its record is kept per faction", () => {
    const { save } = finishMatch(inBattle("ranked"), true);
    expect(save.career.starters.rattlers).toEqual({ won: 1, lost: 0 });
    expect(save.decks.every((d) => d.record.won === 0)).toBe(true);
  });

  it("ranked loss: a star goes", () => {
    const { save, outcome } = finishMatch(inBattle("ranked"), false);
    expect(outcome?.isStarLost).toBe(true);
    expect(save.career.ladders.rattlers).toMatchObject({
      rank: RANK.private,
      stars: 2,
    });
    expect(save.vs.brix).toEqual({ won: 0, lost: 1 });
  });

  it("a ranked battle from before 0.15.0 counts on the first faction", () => {
    const before = inBattle("ranked");
    const old = { ...before.match! };
    delete old.ladder;
    const { save } = finishMatch({ ...before, match: old }, true);
    expect(save.career.ladders.rattlers.rank).toBe(RANK.corporal);
  });

  it("practice: counts it, but the ladders and the bag don't move", () => {
    const before = inBattle("practice", 1);
    const { save, outcome } = finishMatch(before, true);
    expect(outcome).toBeNull();
    expect(save.career.ladders).toEqual(before.career.ladders);
    expect(save.career.bag).toEqual(before.career.bag);
    expect(save.stats.wins).toBe(1);
    expect(save.decks[1].record).toEqual({ won: 1, lost: 0 });
  });

  it("with no battle in progress changes nothing", () => {
    const save = emptySave();
    expect(finishMatch(save, true)).toEqual({ save, outcome: null });
  });
});
