import { mulberry32 } from "../../battle/rng";
import { STARTER_BY_FACTION } from "../../deck/presets";
import { startMatch } from "../../match";
import { finishMatch } from "../../ranked/finish";
import { RANK, rankedAt, TOP_RANK } from "../../ranked/ranks";
import { emptySave, type SaveData, withFirstFaction } from "../../save";
import { veteranSave } from "../../testing/saves";
import { catchUpSeason } from "../catchUp";
import { hardpointNow, resetHardpointClock, setHardpointNow } from "../clock";
import {
  DAY_MS,
  SEASON_RULES,
  daysLeft,
  daysLeftLine,
  endSeason,
  markSeen,
  newSeasons,
  notePeak,
  resetLadder,
  resetRank,
  roman,
  seasonAt,
  seasonEndMs,
  seasonStartMs,
  unseenSeason,
} from "../seasons";

const START = SEASON_RULES.firstStartMs;

/** A moment `days` into season `n`. */
function inSeason(n: number, days = 1): number {
  return seasonStartMs(n) + days * DAY_MS;
}

/** A save with Rattlers and Brass on their ladders. */
function playing(rattlers: number, brass: number): SaveData {
  const save = veteranSave();
  const ladders = {
    ...save.career.ladders,
    rattlers: { ...rankedAt(rattlers), stars: 2, streak: 3 },
    brass: rankedAt(brass),
  };
  return {
    ...save,
    career: { ...save.career, unlocked: ["rattlers", "brass"], ladders },
    seasons: newSeasons(ladders),
  };
}

describe("the season clock", () => {
  it("starts season 1 on 14 December 2026 (UTC) and runs 42 days", () => {
    expect(new Date(START).toISOString()).toBe("2026-12-14T00:00:00.000Z");
    expect(SEASON_RULES.lengthDays).toBe(42);
    expect(seasonEndMs(1) - seasonStartMs(1)).toBe(42 * DAY_MS);
    expect(new Date(seasonEndMs(1)).toISOString()).toBe(
      "2027-01-25T00:00:00.000Z"
    );
  });

  it("counts a clock from before season 1 (and nonsense) as season 1", () => {
    expect(seasonAt(0)).toBe(1);
    expect(seasonAt(START - 1)).toBe(1);
    expect(seasonAt(Number.NaN)).toBe(1);
  });

  it("turns over on the boundary, to the millisecond", () => {
    expect(seasonAt(START)).toBe(1);
    expect(seasonAt(seasonEndMs(1) - 1)).toBe(1);
    expect(seasonAt(seasonEndMs(1))).toBe(2);
    expect(seasonAt(inSeason(5, 20))).toBe(5);
  });

  it("never shows more than a season's days when the clock goes back", () => {
    // Season 2 began, then the clock was set back into season 1.
    expect(daysLeft(2, START)).toBe(42);
    expect(daysLeft(2, START - 30 * DAY_MS)).toBe(42);
    expect(daysLeft(2, Number.NaN)).toBe(42);
  });

  it("counts days left, rounded up", () => {
    expect(daysLeft(1, START)).toBe(42);
    expect(daysLeft(1, START + 1)).toBe(42);
    expect(daysLeft(1, seasonEndMs(1) - DAY_MS)).toBe(1);
    expect(daysLeft(1, seasonEndMs(1) - 1)).toBe(1);
    expect(daysLeft(1, seasonEndMs(1))).toBe(0);
    // Before season 1 began, it reads as its first day.
    expect(daysLeft(1, START - DAY_MS)).toBe(42);
    expect(daysLeftLine(42)).toBe("42 days left");
    expect(daysLeftLine(2)).toBe("2 days left");
    expect(daysLeftLine(1)).toBe("Last day");
  });

  it("is the device clock, moved only when set", () => {
    resetHardpointClock();
    const from = Date.now();
    const now = hardpointNow();
    expect(now).toBeGreaterThanOrEqual(from);
    expect(now).toBeLessThanOrEqual(Date.now());
    setHardpointNow(inSeason(3));
    expect(seasonAt(hardpointNow())).toBe(3);
    resetHardpointClock();
  });
});

describe("the soft reset", () => {
  it("drops each ladder 3 ranks, never below Recruit", () => {
    expect(resetRank(RANK.warlord)).toBe(RANK.major);
    expect(resetRank(RANK.general)).toBe(RANK.captain);
    expect(resetRank(RANK.captain)).toBe(RANK.corporal);
    expect(resetRank(RANK.sergeant)).toBe(RANK.recruit);
    expect(resetRank(RANK.private)).toBe(RANK.recruit);
    expect(resetRank(RANK.recruit)).toBe(RANK.recruit);
  });

  it("clears stars, streak and Warlord victories; keeps best rank and record", () => {
    const ladder = {
      ...rankedAt(RANK.warlord),
      stars: 4,
      streak: 6,
      warlordWins: 12,
      record: { won: 300, lost: 250 },
    };
    expect(resetLadder(ladder)).toEqual({
      rank: RANK.major,
      stars: 0,
      streak: 0,
      warlordWins: 0,
      bestRank: RANK.warlord,
      record: { won: 300, lost: 250 },
    });
  });

  it("gives a mark only to a faction that finished at Warlord", () => {
    const save = playing(RANK.warlord, RANK.general);
    const end = endSeason(
      save.career.ladders,
      save.seasons,
      save.career.unlocked,
      2
    );
    expect(end.seasons.marks.rattlers).toBe(1);
    expect(end.seasons.marks.brass).toBe(0);
    expect(end.ladders.rattlers.rank).toBe(RANK.major);
    expect(end.ladders.brass.rank).toBe(RANK.captain);
  });

  it("adds a mark each season at Warlord: I, II, III", () => {
    let save = playing(RANK.warlord, RANK.recruit);
    for (let next = 2; next <= 4; next += 1) {
      const end = endSeason(
        { ...save.career.ladders, rattlers: rankedAt(RANK.warlord) },
        save.seasons,
        save.career.unlocked,
        next
      );
      save = {
        ...save,
        career: { ...save.career, ladders: end.ladders },
        seasons: end.seasons,
      };
    }
    expect(save.seasons.marks.rattlers).toBe(3);
    expect(save.seasons.history.map((r) => r.rows[0].marks)).toEqual([1, 2, 3]);
    expect(roman(save.seasons.marks.rattlers)).toBe("III");
  });

  it("records each faction's peak, final rank and drop in the Hall", () => {
    let save = playing(RANK.colonel, RANK.sergeant);
    // Rattlers peaked at Warlord mid-season, then slipped to Colonel.
    save = { ...save, seasons: notePeak(save.seasons, "rattlers", TOP_RANK) };
    const end = endSeason(
      save.career.ladders,
      save.seasons,
      save.career.unlocked,
      2
    );
    expect(end.seasons.history).toEqual([
      {
        season: 1,
        rows: [
          {
            faction: "rattlers",
            peak: RANK.warlord,
            final: RANK.colonel,
            next: RANK.lieutenant,
            warlordWins: 0,
            isMarked: false,
            marks: 0,
          },
          {
            faction: "brass",
            peak: RANK.sergeant,
            final: RANK.sergeant,
            next: RANK.recruit,
            warlordWins: 0,
            isMarked: false,
            marks: 0,
          },
        ],
      },
    ]);
    // The new season's peaks start where the reset put each ladder.
    expect(end.seasons.peaks.rattlers).toBe(RANK.lieutenant);
    expect(end.seasons.current).toBe(2);
  });

  it("records nothing when no faction had climbed", () => {
    const save = playing(RANK.recruit, RANK.recruit);
    const end = endSeason(
      save.career.ladders,
      save.seasons,
      save.career.unlocked,
      2
    );
    expect(end.seasons.history).toEqual([]);
    expect(end.seasons.current).toBe(2);
    expect(unseenSeason(end.seasons)).toBeNull();
  });

  it("never goes backwards", () => {
    const save = playing(RANK.warlord, RANK.recruit);
    const end = endSeason(
      save.career.ladders,
      { ...save.seasons, current: 3 },
      save.career.unlocked,
      2
    );
    expect(end.ladders.rattlers.rank).toBe(RANK.warlord);
    expect(end.seasons.current).toBe(3);
  });
});

describe("the season catching up with a save", () => {
  it("does nothing within the season", () => {
    const save = playing(RANK.warlord, RANK.captain);
    expect(catchUpSeason(save, inSeason(1, 41))).toBe(save);
    expect(catchUpSeason(save, 0)).toBe(save);
  });

  it("ends the season on the first look after it", () => {
    const save = playing(RANK.warlord, RANK.captain);
    const next = catchUpSeason(save, inSeason(2, 0.01));
    expect(next.seasons.current).toBe(2);
    expect(next.career.ladders.rattlers.rank).toBe(RANK.major);
    expect(next.career.ladders.brass.rank).toBe(RANK.corporal);
    expect(next.seasons.marks.rattlers).toBe(1);
    expect(unseenSeason(next.seasons)?.season).toBe(1);
    // Looking again changes nothing: it is applied once.
    expect(catchUpSeason(next, inSeason(2, 3))).toBe(next);
  });

  it("drops once however many seasons the clock skipped", () => {
    const save = playing(RANK.warlord, RANK.captain);
    const next = catchUpSeason(save, inSeason(5));
    expect(next.seasons.current).toBe(5);
    expect(next.career.ladders.rattlers.rank).toBe(RANK.major);
    expect(next.seasons.history.map((r) => r.season)).toEqual([1]);
  });

  it("keeps Scrap, purchases, unlocks, records and best ranks", () => {
    const save = playing(RANK.warlord, RANK.captain);
    const rich: SaveData = {
      ...save,
      scrap: 321,
      trees: {
        ...save.trees,
        rattlers: {
          owned: ["rattlers-trim-hazard", "wrecker"],
          equipped: { paint: null, trim: "rattlers-trim-hazard", banner: null },
        },
      },
      vs: { ...save.vs, brix: { won: 9, lost: 4 } },
    };
    const next = catchUpSeason(rich, inSeason(2));
    expect(next.scrap).toBe(321);
    expect(next.trees).toEqual(rich.trees);
    expect(next.prestige).toEqual(rich.prestige);
    expect(next.vs).toEqual(rich.vs);
    expect(next.decks).toEqual(rich.decks);
    expect(next.career.unlocked).toEqual(rich.career.unlocked);
    expect(next.career.hasEarlyDecks).toBe(rich.career.hasEarlyDecks);
    expect(next.career.ladders.rattlers.bestRank).toBe(RANK.warlord);
    expect(next.career.ladders.brass.bestRank).toBe(RANK.captain);
  });

  it("moves a new player's season along with no scene", () => {
    const next = catchUpSeason(emptySave(), inSeason(3));
    expect(next.seasons.current).toBe(3);
    expect(next.seasons.history).toEqual([]);
  });

  it("shows the end scene once", () => {
    const next = catchUpSeason(playing(RANK.major, 0), inSeason(2));
    expect(unseenSeason(next.seasons)?.season).toBe(1);
    const seen = markSeen(next.seasons);
    expect(seen.seen).toBe(1);
    expect(unseenSeason(seen)).toBeNull();
    expect(markSeen(seen)).toBe(seen);
  });
});

describe("season peaks", () => {
  it("rise with ranked wins, never fall with losses", () => {
    const picked = withFirstFaction(emptySave(), "rattlers", mulberry32(3));
    const ladders = {
      ...picked.career.ladders,
      rattlers: { ...rankedAt(RANK.private), stars: 3 },
    };
    const save: SaveData = {
      ...picked,
      career: { ...picked.career, ladders },
      seasons: newSeasons(ladders),
      match: startMatch(
        5,
        "brix",
        "rattlers",
        STARTER_BY_FACTION.rattlers.cards,
        "rattlers",
        "ranked"
      ),
    };
    const won = finishMatch(save, true).save;
    expect(won.career.ladders.rattlers.rank).toBe(RANK.corporal);
    expect(won.seasons.peaks.rattlers).toBe(RANK.corporal);
    const lost = finishMatch(
      {
        ...won,
        match: startMatch(
          6,
          "brix",
          "rattlers",
          STARTER_BY_FACTION.rattlers.cards,
          "rattlers",
          "ranked"
        ),
      },
      false
    ).save;
    expect(lost.career.ladders.rattlers.rank).toBe(RANK.private);
    expect(lost.seasons.peaks.rattlers).toBe(RANK.corporal);
  });
});

describe("roman numerals", () => {
  it("numbers marks", () => {
    expect([1, 2, 3, 4, 5, 9, 10, 14, 40].map(roman)).toEqual([
      "I",
      "II",
      "III",
      "IV",
      "V",
      "IX",
      "X",
      "XIV",
      "XL",
    ]);
  });
});
