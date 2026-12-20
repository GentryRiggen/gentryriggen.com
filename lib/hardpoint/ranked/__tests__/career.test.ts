import { FACTION_IDS } from "../../battle/factions";
import { mulberry32 } from "../../battle/rng";
import type { FactionId } from "../../battle/types";
import { COMMANDER_IDS, type CommanderId } from "../../commander/commanders";
import { NO_RECORD, type WinLoss } from "../../match";
import {
  BEATS,
  COUNTERED_BY,
  type Career,
  EVEN_WITH,
  applyRanked,
  careerFromLegacy,
  drawFromBag,
  canEditDecks,
  hasDecks,
  lossesByFaction,
  newCareer,
  nextFoe,
  nextUnlock,
  pickFaction,
  unlockOrder,
} from "../career";
import { RANK, rankedAt } from "../ranks";

const random = () => mulberry32(7);

function noVs(): Record<CommanderId, WinLoss> {
  return Object.fromEntries(
    COMMANDER_IDS.map((id) => [id, { ...NO_RECORD }])
  ) as Record<CommanderId, WinLoss>;
}

/** A career that picked `first`, its ladder at `rank` with `stars`. */
function picked(first: FactionId, rank = 0, stars = 0): Career {
  const c = pickFaction(newCareer(), first, random());
  return {
    ...c,
    ladders: { ...c.ladders, [first]: { ...rankedAt(rank), stars } },
  };
}

describe("the faction pick", () => {
  it("starts with nothing picked and every faction locked", () => {
    const c = newCareer();
    expect(c.first).toBeNull();
    expect(c.unlocked).toEqual([]);
    for (const f of FACTION_IDS) expect(c.ladders[f].rank).toBe(RANK.recruit);
  });

  it("makes one faction yours and fills the opponent bag with all four", () => {
    const c = picked("quiet");
    expect(c.first).toBe("quiet");
    expect(c.unlocked).toEqual(["quiet"]);
    expect(c.hasEarlyDecks).toBe(false);
    expect([...c.bag].sort()).toEqual([...FACTION_IDS].sort());
  });
});

describe("the counters", () => {
  it("go round, with two even pairings", () => {
    expect(COUNTERED_BY.rattlers).toBe("brass");
    expect(BEATS.brass).toBe("rattlers");
    for (const f of FACTION_IDS) {
      expect(BEATS[COUNTERED_BY[f]]).toBe(f);
      expect(EVEN_WITH[EVEN_WITH[f]]).toBe(f);
    }
  });

  it("set the unlock order: counter, even, beaten (Rattlers → Brass → Overwatch → Quiet)", () => {
    expect(unlockOrder("rattlers")).toEqual(["brass", "overwatch", "quiet"]);
  });
});

describe("the nemesis", () => {
  it("is your counter when nobody has beaten you", () => {
    expect(nextUnlock(picked("rattlers"), noVs())).toBe("brass");
  });

  it("is the faction whose commanders beat you most", () => {
    const vs = {
      ...noVs(),
      okoro: { won: 0, lost: 3 },
      rook: { won: 4, lost: 2 },
    };
    expect(lossesByFaction(vs)).toMatchObject({ quiet: 3, brass: 2 });
    expect(nextUnlock(picked("rattlers"), vs)).toBe("quiet");
  });

  it("counts leaders' wins too, and a tie goes to your counter", () => {
    const vs = {
      ...noVs(),
      pell: { won: 0, lost: 2 },
      vane: { won: 0, lost: 2 },
    };
    expect(nextUnlock(picked("rattlers"), vs)).toBe("brass");
  });

  it("decides only the first unlock: the rest follow the order", () => {
    const vs = { ...noVs(), okoro: { won: 0, lost: 9 } };
    const c = {
      ...picked("rattlers"),
      unlocked: ["rattlers", "brass"] as FactionId[],
    };
    expect(nextUnlock(c, vs)).toBe("overwatch");
  });

  it("is nobody when all four are yours", () => {
    const c = { ...picked("brass"), unlocked: [...FACTION_IDS] };
    expect(nextUnlock(c, noVs())).toBeNull();
  });
});

describe("a ranked result on your career", () => {
  it("moves only the faction played", () => {
    const c = picked("brass", RANK.private, 1);
    const { career, outcome } = applyRanked(c, "brass", true, noVs(), random());
    expect(outcome.faction).toBe("brass");
    expect(career.ladders.brass.stars).toBe(2);
    expect(career.ladders.quiet).toEqual(c.ladders.quiet);
  });

  it("opens decks at Corporal, for every faction you have (0.61.0)", () => {
    const c: Career = {
      ...picked("brass", RANK.private, 3),
      unlocked: ["brass", "quiet"],
    };
    expect(hasDecks(c)).toBe(false);
    expect(canEditDecks(c, "brass")).toBe(false);
    const { career } = applyRanked(c, "brass", true, noVs(), random());
    expect(career.ladders.brass.rank).toBe(RANK.corporal);
    expect(canEditDecks(career, "brass")).toBe(true);
    expect(canEditDecks(career, "quiet")).toBe(true);
    expect(canEditDecks(career, "rattlers")).toBe(false);
  });

  it("unlocks your nemesis on reaching Sergeant, and queues its scene", () => {
    const c = {
      ...picked("rattlers", RANK.corporal, 3),
      workshop: ["rattlers"] as FactionId[],
    };
    const { career, outcome } = applyRanked(
      c,
      "rattlers",
      true,
      noVs(),
      random()
    );
    expect(outcome.isPromoted).toBe(true);
    expect(outcome.unlocked).toBe("brass");
    expect(career.unlocked).toEqual(["rattlers", "brass"]);
    expect(career.recruits).toEqual(["brass"]);
    expect(career.ladders.brass.rank).toBe(RANK.recruit);
  });

  it("unlocks once per milestone, with any faction", () => {
    let c: Career = {
      ...picked("rattlers", RANK.corporal, 3),
      unlocked: ["rattlers", "brass"],
      ladders: {
        ...picked("rattlers").ladders,
        rattlers: { ...rankedAt(RANK.sergeant), bestRank: RANK.sergeant },
        brass: { ...rankedAt(RANK.corporal), stars: 3 },
      },
    };
    // Brass reaching Sergeant again: that milestone is already passed.
    const brass = applyRanked(c, "brass", true, noVs(), random());
    expect(brass.outcome.isPromoted).toBe(true);
    expect(brass.outcome.unlocked).toBeNull();
    // Rattlers reaching Captain: a new milestone, the even pairing joins.
    c = {
      ...brass.career,
      ladders: {
        ...brass.career.ladders,
        rattlers: { ...rankedAt(RANK.lieutenant), stars: 4 },
      },
    };
    const capt = applyRanked(c, "rattlers", true, noVs(), random());
    expect(capt.outcome.unlocked).toBe("overwatch");
    expect(capt.career.unlocked).toEqual(["rattlers", "brass", "overwatch"]);
  });

  it("brings General's unlock, the last faction", () => {
    const c: Career = {
      ...picked("rattlers", RANK.colonel, 5),
      unlocked: ["rattlers", "brass", "overwatch"],
    };
    const out = applyRanked(c, "rattlers", true, noVs(), random());
    expect(out.outcome.unlocked).toBe("quiet");
    expect(out.career.unlocked).toHaveLength(4);
  });
});

describe("the opponent bag", () => {
  it("draws every faction, mirrors included, before any comes twice", () => {
    let bag = picked("brass").bag;
    const seen: FactionId[] = [];
    const rnd = random();
    for (let i = 0; i < 8; i += 1) {
      seen.push(bag[0]);
      bag = drawFromBag(bag, rnd);
    }
    expect([...seen.slice(0, 4)].sort()).toEqual([...FACTION_IDS].sort());
    expect([...seen.slice(4)].sort()).toEqual([...FACTION_IDS].sort());
  });

  it("draws after a win, and after a loss brings the same faction again", () => {
    const c = {
      ...picked("brass"),
      bag: ["rattlers", "quiet"] as FactionId[],
    };
    const lost = applyRanked(c, "brass", false, noVs(), random()).career;
    expect(lost.bag).toEqual(["rattlers", "quiet"]);
    expect(nextFoe(lost, "brass", noVs())).toBe(nextFoe(c, "brass", noVs()));
    const won = applyRanked(c, "brass", true, noVs(), random()).career;
    expect(won.bag).toEqual(["quiet"]);
  });

  it("names a lieutenant below Captain and a second from Captain up", () => {
    const c = { ...picked("quiet"), bag: ["overwatch"] as FactionId[] };
    expect(nextFoe(c, "quiet", noVs())).toBe("imre");
    expect(nextFoe(c, "quiet", { ...noVs(), imre: { won: 1, lost: 0 } })).toBe(
      "harrow"
    );
    const high = {
      ...c,
      ladders: { ...c.ladders, quiet: rankedAt(RANK.captain) },
    };
    expect(nextFoe(high, "quiet", noVs())).toBe("varga");
  });
});

describe("a player from before 0.15.0", () => {
  const ranked = {
    ...rankedAt(RANK.lieutenant),
    stars: 2,
    bestRank: RANK.captain,
  };

  it("gets the most-used deck's faction first, with its rank", () => {
    const c = careerFromLegacy(
      {
        ranked,
        decks: [
          { faction: "rattlers", battles: 13 },
          { faction: "quiet", battles: 11 },
          { faction: "rattlers", battles: 3 },
        ],
        selectedDeck: 1,
      },
      random()
    );
    expect(c.first).toBe("rattlers");
    expect(c.ladders.rattlers).toEqual(ranked);
    expect(c.ladders.quiet.rank).toBe(RANK.recruit);
    expect(c.unlocked).toEqual(["rattlers", "quiet"]);
    expect(c.hasEarlyDecks).toBe(true);
    expect(c.recruits).toEqual([]);
  });

  it("with no battles at all, takes the selected deck's faction", () => {
    const c = careerFromLegacy(
      {
        ranked,
        decks: [
          { faction: "rattlers", battles: 0 },
          { faction: "overwatch", battles: 0 },
          { faction: "brass", battles: 0 },
        ],
        selectedDeck: 2,
      },
      random()
    );
    expect(c.first).toBe("brass");
    // Unlocked in the order they'd join brass.
    expect(c.unlocked).toEqual(["brass", "overwatch", "rattlers"]);
  });
});
