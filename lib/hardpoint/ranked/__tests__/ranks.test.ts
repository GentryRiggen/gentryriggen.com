import { FACTION_IDS } from "../../battle/factions";
import { COMMANDER_IDS, commanderById } from "../../commander/commanders";
import { PRESET_DECKS } from "../../deck/presets";
import { isDeckValid } from "../../deck/rules";
import {
  LIEUTENANTS,
  RANK,
  RANKS,
  RANK_TIERS,
  SHARPNESS,
  TOP_RANK,
  type RankHistory,
  type RankedState,
  applyResult,
  floorOf,
  newRanked,
  RANKED_FOES,
  opponentFor,
  rankName,
  rankedAt,
  sharpnessAt,
  starsFor,
  startingRanked,
  tierOf,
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

  it("take 3 stars from Recruit to Corporal, 4 to Captain, 5 above", () => {
    expect(RANKS.map((r) => r.stars)).toEqual([3, 3, 3, 4, 4, 4, 5, 5, 5, 5]);
    expect(starsFor(RANK.corporal)).toBe(3);
    expect(starsFor(RANK.sergeant)).toBe(4);
    expect(starsFor(RANK.captain)).toBe(4);
    expect(starsFor(RANK.major)).toBe(5);
    expect(starsFor(RANK.general)).toBe(5);
  });

  it("meet one of two of a faction's commanders in each band (0.86.0)", () => {
    for (const f of FACTION_IDS) {
      const { below, above } = RANKED_FOES[f];
      expect(below).toHaveLength(2);
      expect(above).toHaveLength(2);
      expect(below).toContain(LIEUTENANTS[f]);
      expect(above.some((id) => commanderById(id).isLeader)).toBe(true);
      for (let r = 0; r <= TOP_RANK; r += 1) {
        const foe = commanderById(opponentFor(f, r));
        expect(foe.faction).toBe(f);
        expect((r >= RANK.captain ? above : below)[0]).toBe(foe.id);
      }
    }
    // Every ladder commander and leader fights in ranked somewhere.
    const all = FACTION_IDS.flatMap((f) => [
      ...RANKED_FOES[f].below,
      ...RANKED_FOES[f].above,
    ]);
    expect([...all].sort()).toEqual([...COMMANDER_IDS].sort());
    expect(opponentFor("rattlers", RANK.recruit)).toBe("ratchet");
    expect(opponentFor("brass", RANK.captain)).toBe("kessra");
  });

  it("take turns by your wins over them: a loss brings the same one back", () => {
    const won = (n: number) => ({ won: n, lost: 0 });
    expect(opponentFor("quiet", RANK.private, { teller: won(1) })).toBe(
      "okoro"
    );
    expect(
      opponentFor("quiet", RANK.private, { teller: won(1), okoro: won(1) })
    ).toBe("teller");
    // Losses change nothing: the rematch.
    expect(
      opponentFor("quiet", RANK.private, { teller: { won: 0, lost: 3 } })
    ).toBe("teller");
    // Twenty old wins over Brix still let the new face in every other win.
    expect(opponentFor("rattlers", RANK.private, { brix: won(20) })).toBe(
      "ratchet"
    );
    expect(opponentFor("rattlers", RANK.private, { brix: won(21) })).toBe(
      "brix"
    );
  });

  it("play sloppy at Recruit and sharper at every rank after", () => {
    expect(SHARPNESS).toHaveLength(RANKS.length);
    for (let r = 1; r <= TOP_RANK; r += 1) {
      expect(sharpnessAt(r).noise).toBeLessThan(sharpnessAt(r - 1).noise);
      expect(sharpnessAt(r).walkerHull).toBeGreaterThanOrEqual(
        sharpnessAt(r - 1).walkerHull
      );
      expect(sharpnessAt(r).pips).toBeGreaterThanOrEqual(
        sharpnessAt(r - 1).pips
      );
    }
    expect(sharpnessAt(RANK.recruit).label).toBe("Sloppy");
    expect(sharpnessAt(RANK.warlord)).toMatchObject({
      noise: 0,
      walkerHull: 16,
    });
  });

  it("look a move ahead from General up, and only there (0.23.0)", () => {
    const sharp = SHARPNESS.flatMap((s, rank) => (s.isSharp ? [rank] : []));
    expect(sharp).toEqual([RANK.general, RANK.warlord]);
    expect(sharpnessAt(RANK.warlord).label).toBe("Ruthless");
    expect(sharpnessAt(RANK.colonel).label).not.toBe("Ruthless");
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

  it("fills four stars at Sergeant before promoting", () => {
    expect(win(at(RANK.sergeant, 3)).after).toMatchObject({
      rank: RANK.sergeant,
      stars: 4,
    });
    expect(win(at(RANK.sergeant, 4)).after).toMatchObject({
      rank: RANK.lieutenant,
      stars: 0,
    });
  });

  it("fills five stars from Major", () => {
    expect(win(at(RANK.major, 4)).after).toMatchObject({
      rank: RANK.major,
      stars: 5,
    });
    expect(win(at(RANK.major, 5)).isPromoted).toBe(true);
  });

  it("earns no bonus star from Captain up", () => {
    expect(win(at(RANK.lieutenant, 0, 5)).isBonus).toBe(true);
    const out = win(at(RANK.captain, 0, 5));
    expect(out.isBonus).toBe(false);
    expect(out.after.stars).toBe(1);
    expect(win(at(RANK.major, 0, 5)).isBonus).toBe(false);
  });

  it("as Warlord counts a Warlord victory, and stars stop at five", () => {
    const out = win(at(RANK.warlord, 5, 4));
    expect(out.after).toMatchObject({
      rank: RANK.warlord,
      stars: 5,
      warlordWins: 1,
    });
    expect(out.isPromoted).toBe(false);
    expect(win(out.after).after.warlordWins).toBe(2);
  });

  it("promotes General to Warlord, no victory counted yet", () => {
    const out = win(at(RANK.general, 5));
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

  it("on no stars drops a rank, one star short of full there", () => {
    const out = lose(at(RANK.corporal, 0));
    expect(out.after).toMatchObject({ rank: RANK.private, stars: 2 });
    expect(out.isDemoted).toBe(true);
    expect(out.after.bestRank).toBe(RANK.corporal);
    expect(lose(at(RANK.lieutenant, 0)).after.stars).toBe(3);
    expect(lose(at(RANK.colonel, 0)).after.stars).toBe(4);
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
      stars: 4,
      warlordWins: 5,
    });
  });
});

describe("factions on the ladder (0.14.0)", () => {
  it("are all open from the start: nothing unlocks as you climb", () => {
    expect(newRanked()).not.toHaveProperty("doctrines");
    const out = win(at(RANK.corporal, 3));
    expect(out.isPromoted).toBe(true);
    expect(out).not.toHaveProperty("unlocked");
    expect(out.after).not.toHaveProperty("doctrines");
  });

  it("let a new player play every starter deck", () => {
    for (const preset of PRESET_DECKS) {
      expect(isDeckValid(preset.cards, preset.faction)).toBe(true);
    }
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
  it("with nothing played starts like a new player", () => {
    expect(startingRanked(none)).toEqual(newRanked());
  });

  it("who played but never won is a Recruit", () => {
    const s = startingRanked({ ...none, losses: 3 });
    expect(s).toEqual(newRanked());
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
    expect(reached).toMatchObject({
      rank: RANK.lieutenant,
      bestRank: RANK.lieutenant,
    });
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

describe("rank tiers", () => {
  it("cover every rank once, lowest first, each starting at a floor", () => {
    const covered = RANK_TIERS.flatMap((t) =>
      Array.from({ length: t.to - t.from + 1 }, (_, i) => t.from + i)
    );
    expect(covered).toEqual(RANKS.map((_, i) => i));
    for (const tier of RANK_TIERS) {
      expect(RANKS[tier.from].isFloor).toBe(true);
    }
  });

  it("finds the band a rank sits in", () => {
    expect(tierOf(RANK.recruit).id).toBe("enlisted");
    expect(tierOf(RANK.lieutenant).id).toBe("lance");
    expect(tierOf(RANK.colonel).id).toBe("field");
    expect(tierOf(TOP_RANK).id).toBe("high");
    expect(tierOf(99).id).toBe("high");
  });
});
