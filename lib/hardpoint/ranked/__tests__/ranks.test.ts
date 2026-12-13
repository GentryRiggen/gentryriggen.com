import { COMMANDER_IDS } from "../../commander/commanders";
import { BLITZ, GHOST_OPS, VANGUARD } from "../../deck/presets";
import { canAdd, deckProblems, isDeckValid } from "../../deck/rules";
import {
  RANK,
  RANKS,
  TOP_RANK,
  type RankHistory,
  type RankedState,
  applyResult,
  doctrinesAt,
  floorOf,
  newRanked,
  opponentFor,
  rankName,
  rankedAt,
  startingRanked,
} from "../ranks";

/** A ladder at `rank` with `stars` and `streak`. */
function at(rank: number, stars = 0, streak = 0): RankedState {
  return { ...rankedAt(rank), stars, streak };
}

const win = (s: RankedState) => applyResult(s, true);
const lose = (s: RankedState) => applyResult(s, false);

describe("the ranks", () => {
  it("are ten, Recruit to Warlord, with four floors", () => {
    expect(RANKS.map((r) => r.name)).toEqual([
      "Recruit",
      "Private",
      "Corporal",
      "Sergeant",
      "Lieutenant",
      "Captain",
      "Major",
      "Colonel",
      "General",
      "Warlord",
    ]);
    expect(RANKS.filter((r) => r.isFloor).map((r) => r.name)).toEqual([
      "Recruit",
      "Sergeant",
      "Captain",
      "General",
    ]);
  });

  it("match easier commanders to lower ranks, every one of them", () => {
    const order = RANKS.map((r) => COMMANDER_IDS.indexOf(r.opponent));
    for (let i = 1; i < order.length; i += 1) {
      expect(order[i]).toBeGreaterThanOrEqual(order[i - 1]);
    }
    expect(new Set(RANKS.map((r) => r.opponent)).size).toBe(6);
    expect(opponentFor(RANK.recruit)).toBe("brix");
    expect(opponentFor(RANK.warlord)).toBe("kessra");
  });

  it("know each rank's floor", () => {
    expect(floorOf(RANK.recruit)).toBe(RANK.recruit);
    expect(floorOf(RANK.corporal)).toBe(RANK.recruit);
    expect(floorOf(RANK.sergeant)).toBe(RANK.sergeant);
    expect(floorOf(RANK.lieutenant)).toBe(RANK.sergeant);
    expect(floorOf(RANK.colonel)).toBe(RANK.captain);
    expect(floorOf(RANK.warlord)).toBe(RANK.general);
    expect(rankName(99)).toBe("Warlord");
  });
});

describe("a ranked win", () => {
  it("adds a star", () => {
    const out = win(at(RANK.private, 1));
    expect(out.after).toMatchObject({ rank: RANK.private, stars: 2 });
    expect(out.starsWon).toBe(1);
    expect(out.isPromoted).toBe(false);
    expect(out.after.record).toEqual({ won: 1, lost: 0 });
  });

  it("on three stars promotes, with no stars on the new rank", () => {
    const out = win(at(RANK.private, 3));
    expect(out.after).toMatchObject({ rank: RANK.corporal, stars: 0 });
    expect(out.isPromoted).toBe(true);
    expect(out.after.bestRank).toBe(RANK.corporal);
  });

  it("takes four wins to climb a rank without a streak", () => {
    let s = at(RANK.recruit);
    for (let i = 0; i < 4; i += 1) s = { ...win(s).after, streak: 0 };
    expect(s).toMatchObject({ rank: RANK.private, stars: 0 });
  });

  it("third in a row earns a bonus star, and every win after it", () => {
    let s = at(RANK.private);
    s = win(s).after;
    s = win(s).after;
    expect(s).toMatchObject({ stars: 2, streak: 2 });
    // Two stars: the win fills the rank, the bonus has no room left.
    const third = win(s);
    expect(third.isBonus).toBe(false);
    expect(third.starsWon).toBe(1);
    expect(third.after).toMatchObject({
      rank: RANK.private,
      stars: 3,
      streak: 3,
    });
    expect(third.isPromoted).toBe(false);
    const fourth = win(at(RANK.private, 0, 3));
    expect(fourth.isBonus).toBe(true);
    expect(fourth.starsWon).toBe(2);
    expect(fourth.after).toMatchObject({ rank: RANK.private, stars: 2 });
  });

  it("never promotes on the bonus star alone", () => {
    const out = win(at(RANK.private, 2, 4));
    expect(out.after).toMatchObject({ rank: RANK.private, stars: 3 });
    expect(out.isPromoted).toBe(false);
    expect(out.isBonus).toBe(false);
    expect(out.starsWon).toBe(1);
    // The next win, at three stars, is the one that promotes.
    const next = win(out.after);
    expect(next.isPromoted).toBe(true);
    expect(next.after.rank).toBe(RANK.corporal);
  });

  it("carries a bonus star past a promotion", () => {
    const out = win(at(RANK.corporal, 3, 2));
    expect(out.after).toMatchObject({ rank: RANK.sergeant, stars: 1 });
    expect(out.isPromoted).toBe(true);
    expect(out.isBonus).toBe(true);
  });

  it("earns no bonus star from Colonel up", () => {
    expect(win(at(RANK.major, 0, 5)).isBonus).toBe(true);
    const out = win(at(RANK.colonel, 0, 5));
    expect(out.isBonus).toBe(false);
    expect(out.after.stars).toBe(1);
    expect(win(at(RANK.general, 0, 5)).isBonus).toBe(false);
  });

  it("as Warlord counts a Warlord victory, and stars stop at three", () => {
    const out = win(at(RANK.warlord, 3, 4));
    expect(out.after).toMatchObject({
      rank: RANK.warlord,
      stars: 3,
      warlordWins: 1,
    });
    expect(out.isPromoted).toBe(false);
    expect(win(out.after).after.warlordWins).toBe(2);
  });

  it("promotes General to Warlord, no victory counted yet", () => {
    const out = win(at(RANK.general, 3));
    expect(out.after).toMatchObject({ rank: TOP_RANK, warlordWins: 0 });
  });
});

describe("a ranked loss", () => {
  it("costs a star and the streak", () => {
    const out = lose(at(RANK.corporal, 2, 4));
    expect(out.after).toMatchObject({
      rank: RANK.corporal,
      stars: 1,
      streak: 0,
    });
    expect(out.isStarLost).toBe(true);
    expect(out.after.record).toEqual({ won: 0, lost: 1 });
  });

  it("on no stars drops a rank, with two stars there", () => {
    const out = lose(at(RANK.corporal, 0));
    expect(out.after).toMatchObject({ rank: RANK.private, stars: 2 });
    expect(out.isDemoted).toBe(true);
    expect(out.after.bestRank).toBe(RANK.corporal);
  });

  it("never drops below a floor", () => {
    for (const floor of [
      RANK.recruit,
      RANK.sergeant,
      RANK.captain,
      RANK.general,
    ]) {
      const out = lose(at(floor, 0, 2));
      expect(out.after).toMatchObject({ rank: floor, stars: 0, streak: 0 });
      expect(out.isHeldByFloor).toBe(true);
      expect(out.isDemoted).toBe(false);
    }
  });

  it("drops onto a floor from the rank above", () => {
    expect(lose(at(RANK.lieutenant, 0)).after.rank).toBe(RANK.sergeant);
    expect(lose(at(RANK.major, 0)).after.rank).toBe(RANK.captain);
  });

  it("drops a Warlord with no stars to General", () => {
    const out = lose({ ...at(RANK.warlord, 0), warlordWins: 5 });
    expect(out.after).toMatchObject({
      rank: RANK.general,
      stars: 2,
      warlordWins: 5,
    });
  });
});

describe("doctrine unlocks", () => {
  it("start with Assault and Shadow; Siege opens at Sergeant", () => {
    expect(newRanked().doctrines).toEqual(["assault", "shadow"]);
    expect(doctrinesAt(RANK.corporal)).toEqual(["assault", "shadow"]);
    expect(doctrinesAt(RANK.sergeant)).toEqual(["assault", "shadow", "siege"]);
    const out = win(at(RANK.corporal, 3));
    expect(out.unlocked).toEqual(["siege"]);
    expect(out.after.doctrines).toEqual(["assault", "shadow", "siege"]);
    expect(win(out.after).unlocked).toEqual([]);
  });

  it("let a new player play the starter decks, and Blitz waits", () => {
    const open = newRanked().doctrines;
    expect(isDeckValid(VANGUARD.cards, open)).toBe(true);
    expect(isDeckValid(GHOST_OPS.cards, open)).toBe(true);
    expect(deckProblems(BLITZ.cards, open)).toEqual([
      "Siege unlocks at Sergeant",
    ]);
    expect(canAdd([], "artillery", open)).toBe(false);
    expect(canAdd([], "stalker", open)).toBe(true);
    expect(canAdd([], "brawler", open)).toBe(true);
  });
});

describe("a player from before ranked", () => {
  const none: RankHistory = {
    wins: 0,
    losses: 0,
    runsStarted: 0,
    runsWon: 0,
    hasBeatenKessra: false,
    legacyBestRow: null,
  };
  const ALL = ["assault", "shadow", "siege"];

  it("with nothing played starts like a new player", () => {
    expect(startingRanked(none)).toEqual(newRanked());
  });

  it("who played but never won is a Recruit with every doctrine", () => {
    const s = startingRanked({ ...none, losses: 3 });
    expect(s).toMatchObject({ rank: RANK.recruit, doctrines: ALL });
  });

  it("with any win starts at Private", () => {
    expect(startingRanked({ ...none, wins: 1 }).rank).toBe(RANK.private);
    expect(
      startingRanked({
        ...none,
        runsStarted: 2,
        legacyBestRow: { won: false, rows: 2, battlesWon: 2 },
      }).rank
    ).toBe(RANK.private);
  });

  it("who reached Kessra in a run, or beat her, starts at Lieutenant", () => {
    const reached = startingRanked({
      ...none,
      runsStarted: 5,
      legacyBestRow: { won: false, rows: 6, battlesWon: 5 },
    });
    expect(reached).toMatchObject({ rank: RANK.lieutenant, doctrines: ALL });
    expect(
      startingRanked({ ...none, wins: 4, hasBeatenKessra: true }).rank
    ).toBe(RANK.lieutenant);
  });

  it("who won a whole run starts at Captain", () => {
    const s = startingRanked({
      ...none,
      runsStarted: 9,
      runsWon: 1,
      legacyBestRow: { won: true, rows: 6, battlesWon: 6 },
    });
    expect(s).toMatchObject({ rank: RANK.captain, stars: 0, bestRank: 5 });
  });
});
