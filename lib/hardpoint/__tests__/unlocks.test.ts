import { NO_DRILLS } from "../drills/progress";
import { FACTION_IDS } from "../battle/factions";
import type { FactionId } from "../battle/types";
import { RANK, type RankedState, rankedAt } from "../ranked/ranks";
import {
  SAVE_KEY,
  SAVE_SCHEMA,
  emptySave,
  loadSave,
  parseSaveSalvaging,
  withFirstFaction,
  type SaveData,
  type StorageLike,
} from "../save";
import { endSeason, seasonStartMs, SEASON_RULES } from "../seasons/seasons";
import { veteranSave } from "../testing/saves";
import {
  UNLOCK_COPY,
  UNLOCK_ORDER,
  earnedUnlocks,
  hasUnlock,
  nextUnseenUnlock,
  shouldOfferFreshStart,
} from "../unlocks";
import { EARLY_GAME_REV } from "../version";

function memory(initial: Record<string, string> = {}): StorageLike {
  const data = { ...initial };
  return {
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v;
    },
    removeItem: (k) => {
      delete data[k];
    },
  };
}

/** A Brass player past training, its ladder as given. */
function brass(ladder: Partial<RankedState> = {}): SaveData {
  const save = withFirstFaction(emptySave(), "brass", () => 0.1);
  return {
    ...save,
    drills: { ...NO_DRILLS, cleared: 5, skipped: false },
    career: {
      ...save.career,
      ladders: {
        ...save.career.ladders,
        brass: { ...save.career.ladders.brass, ...ladder },
      },
    },
  };
}

describe("the unlock ladder (0.24.0)", () => {
  it("a brand-new save has nothing unlocked and no fresh-start offer", () => {
    const save = emptySave();
    expect(earnedUnlocks(save)).toEqual([]);
    expect(nextUnseenUnlock(save)).toBeNull();
    expect(shouldOfferFreshStart(save)).toBe(false);
    expect(save.startedRev).toBe(EARLY_GAME_REV);
    expect(save.unlocksSeen).toEqual([]);
  });

  it("training still to do unlocks nothing, even with a faction", () => {
    const save = withFirstFaction(emptySave(), "brass", () => 0.1);
    expect(
      earnedUnlocks({
        ...save,
        drills: { ...NO_DRILLS, cleared: 4, skipped: false },
      })
    ).toEqual([]);
  });

  it("graduating or skipping training gives rank only", () => {
    expect(earnedUnlocks(brass())).toEqual(["rank"]);
    expect(
      earnedUnlocks({
        ...brass(),
        drills: { ...NO_DRILLS, cleared: 0, skipped: true },
      })
    ).toEqual(["rank"]);
  });

  it("Private gives Scrap, contracts and the Scrapyard, Corporal decks, Sergeant seasons", () => {
    expect(earnedUnlocks(brass(rankedAt(RANK.private)))).toEqual([
      "rank",
      "scrap",
      "contracts",
      "scrapyard",
    ]);
    expect(earnedUnlocks(brass(rankedAt(RANK.corporal)))).toEqual([
      "rank",
      "scrap",
      "contracts",
      "scrapyard",
      "decks",
      "puzzles",
    ]);
    expect(earnedUnlocks(brass(rankedAt(RANK.sergeant)))).toEqual([
      "rank",
      "scrap",
      "contracts",
      "scrapyard",
      "decks",
      "puzzles",
      "seasons",
    ]);
  });

  it("a Workshop bought early opens decks", () => {
    const save = brass(rankedAt(RANK.private));
    expect(
      hasUnlock(
        { ...save, career: { ...save.career, hasEarlyDecks: true } },
        "decks"
      )
    ).toBe(true);
  });

  it("nothing but rank opens before training is over", () => {
    const save = brass(rankedAt(RANK.sergeant));
    const training = {
      ...save,
      drills: { ...NO_DRILLS, cleared: 2, skipped: false },
    };
    expect(earnedUnlocks(training)).toEqual([]);
  });

  it("a season's reset drops the rank but never an unlock", () => {
    const save = brass(rankedAt(RANK.sergeant));
    const ended = endSeason(
      save.career.ladders,
      save.seasons,
      save.career.unlocked,
      2
    );
    const after = {
      ...save,
      career: { ...save.career, ladders: ended.ladders },
    };
    expect(after.career.ladders.brass.rank).toBe(RANK.recruit);
    expect(after.career.ladders.brass.bestRank).toBe(RANK.sergeant);
    expect(earnedUnlocks(after)).toEqual(earnedUnlocks(save));
  });

  it("a season ending below Sergeant doesn't open seasons", () => {
    const save = brass(rankedAt(RANK.corporal));
    const ended = endSeason(
      save.career.ladders,
      save.seasons,
      save.career.unlocked,
      2
    );
    expect(ended.seasons.history).toHaveLength(1);
    expect(hasUnlock({ ...save, seasons: ended.seasons }, "seasons")).toBe(
      false
    );
  });

  it("the best rank of any faction counts", () => {
    const save = brass();
    const withQuiet: SaveData = {
      ...save,
      career: {
        ...save.career,
        unlocked: ["brass", "quiet"],
        ladders: { ...save.career.ladders, quiet: rankedAt(RANK.corporal) },
      },
    };
    expect(hasUnlock(withQuiet, "decks")).toBe(true);
  });

  it("a second faction gives factions", () => {
    const save = brass(rankedAt(RANK.sergeant));
    expect(hasUnlock(save, "factions")).toBe(false);
    const recruited: SaveData = {
      ...save,
      career: { ...save.career, unlocked: ["brass", "rattlers"] },
    };
    expect(hasUnlock(recruited, "factions")).toBe(true);
    expect(earnedUnlocks(recruited)).toEqual([...UNLOCK_ORDER]);
  });

  it("the next unseen unlock skips the ones already shown", () => {
    const save = brass(rankedAt(RANK.corporal));
    expect(nextUnseenUnlock(save)).toBe("rank");
    expect(nextUnseenUnlock({ ...save, unlocksSeen: ["rank"] })).toBe("scrap");
    expect(
      nextUnseenUnlock({
        ...save,
        unlocksSeen: ["rank", "scrap", "contracts", "scrapyard", "decks"],
      })
    ).toBe("puzzles");
  });

  it("each unlock has a plain title and line", () => {
    for (const id of UNLOCK_ORDER) {
      expect(UNLOCK_COPY[id].title).toMatch(/^Unlocked: /);
      expect(UNLOCK_COPY[id].line.length).toBeGreaterThan(10);
    }
  });
});

describe("the fresh-start offer (EARLY_GAME_REV)", () => {
  const played = (save: SaveData): SaveData => ({
    ...save,
    stats: { ...save.stats, wins: 1 },
  });

  it("is offered to a save from before the change that has played", () => {
    const save = { ...played(veteranSave()), startedRev: 0 };
    expect(shouldOfferFreshStart(save)).toBe(true);
  });

  it("counts a lesson done as having played", () => {
    const save = {
      ...withFirstFaction(emptySave(), "brass", () => 0.1),
      startedRev: 0,
      drills: { ...NO_DRILLS, cleared: 1, skipped: false },
    };
    expect(shouldOfferFreshStart(save)).toBe(true);
  });

  it("counts a run from before 0.12.0 as having played", () => {
    const parsed = parseSaveSalvaging({
      v: 1,
      schema: 5,
      runsStarted: 3,
      runsWon: 1,
    })!;
    expect(parsed.save.stats.wins + parsed.save.stats.losses).toBe(0);
    expect(shouldOfferFreshStart(parsed.save)).toBe(true);
  });

  it("isn't offered to an old save that never played", () => {
    expect(shouldOfferFreshStart({ ...veteranSave(), startedRev: 0 })).toBe(
      false
    );
  });

  it("isn't offered again once declined, nor to a save started since", () => {
    const old = { ...played(veteranSave()), startedRev: 0 };
    expect(shouldOfferFreshStart({ ...old, declinedRev: EARLY_GAME_REV })).toBe(
      false
    );
    expect(shouldOfferFreshStart(played(veteranSave()))).toBe(false);
  });
});

describe("save schema 14 (0.24.0)", () => {
  /** A schema 13 save: no revs, no unlocks seen. */
  function schema13(save: SaveData): Record<string, unknown> {
    const raw = JSON.parse(JSON.stringify({ ...save, schema: 13 }));
    delete raw.startedRev;
    delete raw.declinedRev;
    delete raw.unlocksSeen;
    return raw;
  }

  it("migrates a schema 13 veteran: every earned unlock seen, rev 0", () => {
    const save = {
      ...veteranSave(),
      stats: { wins: 30, losses: 12, runsStarted: 0, runsWon: 0 },
      career: {
        ...veteranSave().career,
        ladders: {
          ...veteranSave().career.ladders,
          rattlers: rankedAt(RANK.lieutenant),
        },
      },
    };
    const storage = memory({ [SAVE_KEY]: JSON.stringify(schema13(save)) });
    const loaded = loadSave(SEASON_RULES.firstStartMs, storage);
    expect(loaded.notice).toBeNull();
    expect(loaded.save.schema).toBe(SAVE_SCHEMA);
    expect(loaded.save.startedRev).toBe(0);
    expect(loaded.save.declinedRev).toBe(0);
    expect(loaded.save.unlocksSeen).toEqual([...UNLOCK_ORDER]);
    expect(nextUnseenUnlock(loaded.save)).toBeNull();
    expect(shouldOfferFreshStart(loaded.save)).toBe(true);
  });

  it("migrates a schema 13 trainee with nothing earned", () => {
    const save = {
      ...withFirstFaction(emptySave(), "quiet", () => 0.1),
      drills: { ...NO_DRILLS, cleared: 2, skipped: false },
    };
    const parsed = parseSaveSalvaging(schema13(save));
    expect(parsed?.save.unlocksSeen).toEqual([]);
    expect(parsed?.save.startedRev).toBe(0);
    // In the middle of the old drills: the lessons start from the first
    // anyway (schema 20), so there is nothing to start afresh.
    expect(parsed!.save.drills.cleared).toBe(0);
    expect(shouldOfferFreshStart(parsed!.save)).toBe(false);
  });

  it("round-trips schema 14", () => {
    const save: SaveData = {
      ...veteranSave(),
      startedRev: 1,
      declinedRev: 1,
      unlocksSeen: ["rank", "decks"],
    };
    const parsed = parseSaveSalvaging(JSON.parse(JSON.stringify(save)));
    expect(parsed?.skipped).toBe(0);
    expect(parsed?.save).toEqual(save);
  });

  it("drops unknown and repeated unlock ids, and bad revs", () => {
    const raw = {
      ...JSON.parse(JSON.stringify(veteranSave())),
      startedRev: -3,
      declinedRev: 1.5,
      unlocksSeen: ["rank", "rank", "jetpack", 7, "seasons"],
    };
    const save = parseSaveSalvaging(raw)!.save;
    expect(save.unlocksSeen).toEqual(["rank", "seasons"]);
    // An unreadable revision never brings the offer back.
    expect(save.startedRev).toBe(EARLY_GAME_REV);
    expect(save.declinedRev).toBe(EARLY_GAME_REV);
    expect(
      shouldOfferFreshStart({ ...save, stats: { ...save.stats, wins: 3 } })
    ).toBe(false);
  });

  it("keeps a declined offer declined through text that won't parse", () => {
    const save: SaveData = {
      ...veteranSave(),
      stats: { wins: 5, losses: 2, runsStarted: 0, runsWon: 0 },
      startedRev: 0,
      declinedRev: EARLY_GAME_REV,
      unlocksSeen: ["rank", "decks"],
    };
    const text = JSON.stringify(save);
    // Cut off mid-write, past the start fields.
    const storage = memory({ [SAVE_KEY]: text.slice(0, -6) });
    const loaded = loadSave(SEASON_RULES.firstStartMs, storage);
    expect(loaded.notice).not.toBeNull();
    expect(loaded.save.stats.wins).toBe(5);
    expect(loaded.save.startedRev).toBe(0);
    expect(loaded.save.declinedRev).toBe(EARLY_GAME_REV);
    expect(loaded.save.unlocksSeen).toEqual(["rank", "decks"]);
    expect(shouldOfferFreshStart(loaded.save)).toBe(false);
  });

  it("keeps a save that started over off the offer through damaged text", () => {
    const save: SaveData = {
      ...emptySave(),
      stats: { ...emptySave().stats, wins: 2 },
    };
    const text = JSON.stringify(save).replace('"decks":[', '"decks":[{]');
    const storage = memory({ [SAVE_KEY]: text });
    const loaded = loadSave(SEASON_RULES.firstStartMs, storage);
    expect(loaded.save.stats.wins).toBe(2);
    expect(loaded.save.startedRev).toBe(EARLY_GAME_REV);
    expect(shouldOfferFreshStart(loaded.save)).toBe(false);
  });

  it("an unreadable best rank falls back to the season's recorded peak", () => {
    const base = veteranSave();
    const raw = JSON.parse(
      JSON.stringify({
        ...base,
        career: {
          ...base.career,
          ladders: {
            ...base.career.ladders,
            brass: { ...rankedAt(RANK.recruit), bestRank: "?" },
            quiet: { ...rankedAt(RANK.private), bestRank: null },
          },
        },
        seasons: {
          ...base.seasons,
          current: 2,
          seen: 1,
          peaks: { ...base.seasons.peaks, brass: RANK.private },
          history: [
            {
              season: 1,
              rows: [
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
          ],
        },
      })
    );
    const save = parseSaveSalvaging(raw)!.save;
    expect(save.career.ladders.brass.bestRank).toBe(RANK.sergeant);
    expect(save.career.ladders.quiet.bestRank).toBe(RANK.private);
    expect(hasUnlock(save, "seasons")).toBe(true);
  });

  it("a schema 14 save with no list reads every earned unlock as seen", () => {
    const raw = JSON.parse(JSON.stringify(veteranSave()));
    delete raw.unlocksSeen;
    const save = parseSaveSalvaging(raw)!.save;
    expect(save.unlocksSeen).toEqual(earnedUnlocks(save));
  });

  it("a runs-era save is offered a fresh start with nothing to announce", () => {
    const parsed = parseSaveSalvaging({
      v: 1,
      schema: 5,
      runsStarted: 3,
      runsWon: 1,
    })!;
    expect(parsed.save.startedRev).toBe(0);
    expect(parsed.save.unlocksSeen).toEqual(earnedUnlocks(parsed.save));
  });

  it("every faction's ladder survives the season catch-up with its unlocks", () => {
    const base = veteranSave();
    const save: SaveData = {
      ...base,
      unlocksSeen: [...UNLOCK_ORDER],
      career: {
        ...base.career,
        ladders: Object.fromEntries(
          FACTION_IDS.map((f) => [f, rankedAt(RANK.sergeant)])
        ) as Record<FactionId, RankedState>,
      },
    };
    const storage = memory({ [SAVE_KEY]: JSON.stringify(save) });
    const loaded = loadSave(seasonStartMs(2) + 1, storage);
    expect(loaded.save.career.ladders.brass.rank).toBe(RANK.recruit);
    expect(earnedUnlocks(loaded.save)).toEqual([...UNLOCK_ORDER]);
  });
});
