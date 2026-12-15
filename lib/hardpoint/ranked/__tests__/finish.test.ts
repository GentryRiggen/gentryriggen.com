import { mulberry32 } from "../../battle/rng";
import { STARTER_BY_FACTION } from "../../deck/presets";
import { drillMatch } from "../../drills/drills";
import { finishDrill } from "../../drills/finish";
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
    expect(finishMatch(save, true)).toEqual({
      save,
      outcome: null,
      scrap: null,
    });
  });
});

describe("Scrap from a battle (0.17.0)", () => {
  it("a ranked win pays 3, plus the new rank's number on a promotion", () => {
    // Private on 3 stars: the win promotes to Corporal, rank number 3.
    const { save, scrap } = finishMatch(inBattle("ranked"), true);
    expect(scrap).toEqual({ faction: "rattlers", base: 3, bonus: 3, total: 6 });
    expect(save.trees.rattlers.scrap).toBe(6);
    expect(save.trees.brass.scrap).toBe(0);
  });

  it("a ranked loss pays 1 into the faction that fought", () => {
    const before = inBattle("ranked");
    const withScrap = {
      ...before,
      trees: {
        ...before.trees,
        rattlers: { ...before.trees.rattlers, scrap: 10 },
      },
    };
    const { save, scrap } = finishMatch(withScrap, false);
    expect(scrap).toEqual({
      faction: "rattlers",
      base: 1,
      bonus: 0,
      total: 11,
    });
    expect(save.trees.rattlers.scrap).toBe(11);
  });

  it("a promotion back to a rank reached before pays no bonus", () => {
    const before = inBattle("ranked");
    const ladder = before.career.ladders.rattlers;
    const demotedOnce = {
      ...before,
      career: {
        ...before.career,
        ladders: {
          ...before.career.ladders,
          rattlers: { ...ladder, bestRank: RANK.corporal },
        },
      },
    };
    expect(finishMatch(demotedOnce, true).scrap).toMatchObject({
      base: 3,
      bonus: 0,
    });
  });

  it("a battle given up counts as a loss but pays no Scrap (0.23.2)", () => {
    const before = inBattle("ranked");
    const given = finishMatch(before, false, { isGivenUp: true });
    const played = finishMatch(before, false);
    expect(given.scrap).toEqual({
      faction: "rattlers",
      base: 0,
      bonus: 0,
      total: 0,
    });
    expect(given.save.trees.rattlers.scrap).toBe(0);
    // Everything else is a loss, exactly as one played to the end.
    expect(given.outcome).toEqual(played.outcome);
    expect(given.save.career).toEqual(played.save.career);
    expect(given.save.stats).toEqual(played.save.stats);
    expect(given.save.match).toBeNull();
  });

  it("practice pays nothing", () => {
    const before = inBattle("practice", 1);
    const { save, scrap } = finishMatch(before, true);
    expect(scrap).toBeNull();
    expect(save.trees).toEqual(before.trees);
  });
});

describe("the commander remembers (0.27.0)", () => {
  it.each(["ranked", "practice"] as const)("a %s battle", (mode) => {
    const before = inBattle(mode);
    const match = { ...before.match!, blow: "scout" as const };
    const { save } = finishMatch({ ...before, match }, true);
    expect(save.rivals).toEqual({
      brix: { lastWinner: "player", streak: 1, blow: "scout", rounds: 1 },
    });
    const given = finishMatch({ ...save, match }, false, { isGivenUp: true });
    expect(given.save.rivals.brix).toMatchObject({
      lastWinner: "enemy",
      streak: 1,
      blow: "gaveUp",
    });
  });

  it("never a drill", () => {
    const before = inBattle("practice");
    const drill = { ...before, match: drillMatch(1, 0, "rattlers") };
    expect(finishDrill(drill, true).save.rivals).toEqual({});
  });
});
