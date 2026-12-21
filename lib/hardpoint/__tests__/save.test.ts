import { readyDeck } from "../active";
import type { BattleLog } from "../battle/battleLog";
import { NO_TALLY } from "../service/tally";
import { DECK_RULES, isInPool } from "../battle/cards";
import { apply, legalActions } from "../battle/engine";
import { aiBot } from "../battle/testing/bots";
import type { BattleState, CardId, FactionId, Mech } from "../battle/types";
import { COMMANDER_IDS } from "../commander/commanders";
import { STARTER_BY_FACTION, STARTER_DECKS } from "../deck/presets";
import { copiesOf, deckProblems, filledDeck } from "../deck/rules";
import { LESSON_COUNT, drillMatch } from "../drills/drills";
import {
  type DrillProgress,
  NO_DRILLS,
  SKIPPED_DRILLS,
  isGraduated,
  isTrainingOver,
} from "../drills/progress";
import { withBattle } from "../retry";
import { ORIGIN_REV, shouldRetellOrigin } from "../walker/origin";
import { startMatch } from "../match";
import { canEditDecks } from "../ranked/career";
import { RANK, newRanked, rankedAt } from "../ranked/ranks";
import { newTrees } from "../tree/tree";
import { newPrestige } from "../seasons/prestige";
import { SEASON_RULES, newSeasons, seasonStartMs } from "../seasons/seasons";
import { veteranSave } from "../testing/saves";
import {
  CORRUPT_PREFIX,
  DECK_NAME_MAX,
  SAVE_KEY,
  SAVE_SCHEMA,
  salvageScraps,
  cleanDeckName,
  emptySave,
  joinFaction,
  loadSave,
  parseSaveSalvaging,
  presetSlot,
  withFirstFaction,
  writeSave,
  type SaveData,
  type StorageLike,
} from "../save";
import save050 from "./fixtures/save-0.5.0.json";
import save060 from "./fixtures/save-0.6.0.json";
import save080 from "./fixtures/save-0.8.0.json";
import save090 from "./fixtures/save-0.9.0.json";
import save0100 from "./fixtures/save-0.10.0.json";
import save0110Battle from "./fixtures/save-0.11.0-battle.json";
import save0110Map from "./fixtures/save-0.11.0-map.json";
import save0120Battle from "./fixtures/save-0.12.0-battle.json";
import save0133Ranked from "./fixtures/save-0.13.3-ranked.json";
import save0140Ranked from "./fixtures/save-0.14.0-ranked.json";
import save0150Career from "./fixtures/save-0.15.0-career.json";
import save0150Picked from "./fixtures/save-0.15.0-picked.json";

function memory(initial: Record<string, string> = {}): StorageLike & {
  data: Record<string, string>;
} {
  const data = { ...initial };
  return {
    data,
    getItem: (k) => (k in data ? data[k] : null),
    setItem: (k, v) => {
      data[k] = v;
    },
    removeItem: (k) => {
      delete data[k];
    },
  };
}

const NO_WINS = { won: 0, lost: 0 };

/** The first faction's ladder: where a save from before 0.15.0 put its rank. */
function firstLadder(save: SaveData) {
  return save.career.ladders[save.career.first!];
}

/**
 * A battle stored before factions (0.14.0), as it loads now: both sides
 * without a faction (so no traits), and no mech hit this turn.
 */
function beforeFactions(stored: unknown): BattleState {
  const battle = JSON.parse(JSON.stringify(stored)) as BattleState;
  for (const side of [battle.sides.player, battle.sides.enemy]) {
    side.faction = null;
    // An empty deck no longer hurts (0.47.0).
    delete (side as { fatigue?: number }).fatigue;
    side.hotStartUsed = false;
    side.board = side.board.map((m: Mech | null) =>
      m ? { ...m, hitThisTurn: false } : null
    );
  }
  return battle;
}

/** The preset decks, as a new save holds them. */
const PRESET_SLOTS = STARTER_DECKS.map((p) => ({
  name: p.name,
  faction: p.faction,
  cards: [...p.cards],
  record: { won: 0, lost: 0 },
}));

/** Stored decks filled up to 20 cards, as a save from before 0.47.0 is. */
function grown<T extends { faction: FactionId; cards: readonly CardId[] }>(
  slots: T[]
): T[] {
  return slots.map((slot) => ({
    ...slot,
    cards: filledDeck(
      slot.cards,
      slot.faction,
      [],
      STARTER_BY_FACTION[slot.faction].cards
    ),
  }));
}

/** A save with a battle a few moves in: Iron Line against Okoro. */
function midBattle(): SaveData {
  const save = emptySave();
  const match = startMatch(
    77,
    "okoro",
    1,
    save.decks[1].cards,
    save.decks[1].faction
  );
  let battle = match.battle;
  for (let i = 0; i < 12 && !battle.winner; i += 1) {
    battle = apply(battle, aiBot(battle)).state;
  }
  return {
    ...save,
    selectedDeck: 1,
    stats: { ...save.stats, wins: 3, losses: 2 },
    match: { ...match, battle },
  };
}

describe("hardpoint save: runs retired (schema 5 and older)", () => {
  it("carries a 0.11.0 save mid-battle into decks, with one notice", () => {
    const text = JSON.stringify(save0110Battle);
    const storage = memory({ [SAVE_KEY]: text });
    const loaded = loadSave(42, storage);
    expect(loaded.notice).toBe("retired");
    expect(loaded.writable).toBe(true);
    expect(loaded.save).toEqual({
      ...emptySave(),
      settings: { isQuickEnemy: true, seenHowTo: true, isChatterOn: false },
      stats: { wins: 0, losses: 0, runsStarted: 4, runsWon: 0 },
      legacyBestRow: {
        won: false,
        rows: 3,
        battlesWon: 2,
        mechsDestroyed: 9,
      },
      // A player from before ranked: won a battle, so Private, on the
      // first preset's faction.
      career: expect.objectContaining({
        first: "rattlers",
        ladders: expect.objectContaining({
          rattlers: rankedAt(RANK.private),
        }),
      }),
      // A runs veteran skips the Proving Grounds.
      drills: SKIPPED_DRILLS,
      // A Private has contracts open: loading deals the first (0.80.0).
      contracts: expect.objectContaining({ lastDay: 0 }),
      // Season 1, peaking where the ladder starts (0.21.0).
      seasons: expect.objectContaining({
        current: 1,
        peaks: { brass: 0, rattlers: RANK.private, quiet: 0, overwatch: 0 },
      }),
      // From before the simple start (0.24.0): what it earned is not news.
      startedRev: 0,
      unlocksSeen: [
        "rank",
        "scrap",
        "contracts",
        "scrapyard",
        "decks",
        "puzzles",
        "factions",
      ],
    });
    // The run's battle is gone, the presets are in.
    expect(loaded.save.match).toBeNull();
    expect(loaded.save.decks).toEqual(PRESET_SLOTS);
    // The old save is kept, just in case.
    expect(storage.data[`${CORRUPT_PREFIX}:42`]).toBe(text);
  });

  it("carries a 0.11.0 save on the map into decks, its won run kept", () => {
    const loaded = loadSave(
      1,
      memory({ [SAVE_KEY]: JSON.stringify(save0110Map) })
    );
    expect(loaded.notice).toBe("retired");
    expect(loaded.save.stats).toEqual({
      wins: 0,
      losses: 0,
      runsStarted: 7,
      runsWon: 1,
    });
    expect(loaded.save.legacyBestRow).toEqual({
      won: true,
      rows: 6,
      battlesWon: 5,
      mechsDestroyed: 31,
    });
    expect(loaded.save.settings).toEqual(save0110Map.settings);
    // Won a whole run: Captain.
    expect(firstLadder(loaded.save).rank).toBe(RANK.captain);
  });

  it.each([
    ["0.5.0", save050],
    ["0.6.0", save060],
    ["0.8.0", save080],
    ["0.9.0", save090],
    ["0.10.0", save0100],
  ])("carries a %s save mid-battle into decks", (_, fixture) => {
    const loaded = loadSave(3, memory({ [SAVE_KEY]: JSON.stringify(fixture) }));
    expect(loaded.notice).toBe("retired");
    expect(loaded.writable).toBe(true);
    expect(loaded.save.schema).toBe(SAVE_SCHEMA);
    expect(loaded.save.match).toBeNull();
    expect(loaded.save.decks).toEqual(PRESET_SLOTS);
    expect(loaded.save.stats.runsStarted).toBe(fixture.runsStarted);
    expect(loaded.save.settings.isQuickEnemy).toBe(
      fixture.settings.isQuickEnemy
    );
    expect(loaded.save.settings.seenHowTo).toBe(fixture.settings.seenHowTo);
  });

  it("an old best run before the map counts its battles as rows", () => {
    const loaded = loadSave(0, memory({ [SAVE_KEY]: JSON.stringify(save060) }));
    expect(loaded.save.legacyBestRow).toEqual({
      won: false,
      rows: 3,
      battlesWon: 3,
      mechsDestroyed: 17,
    });
  });

  it("an old save that never played says nothing", () => {
    const old = { v: 1, schema: 5, settings: {}, runsStarted: 0, run: null };
    const storage = memory({ [SAVE_KEY]: JSON.stringify(old) });
    const loaded = loadSave(5, storage);
    expect(loaded.notice).toBeNull();
    // Started before 0.24.0, but never played: no fresh start to offer.
    expect(loaded.save).toEqual({ ...emptySave(), startedRev: 0 });
    expect(storage.data[`${CORRUPT_PREFIX}:5`]).toBeUndefined();
  });

  it("says it once: written back, the save reads clean", () => {
    const storage = memory({ [SAVE_KEY]: JSON.stringify(save0110Battle) });
    const first = loadSave(1, storage);
    expect(writeSave(first.save, storage)).toBe(true);
    const again = loadSave(2, storage);
    expect(again.notice).toBeNull();
    expect(again.save).toEqual(first.save);
  });

  it("still writes when the courtesy backup doesn't fit", () => {
    const full: StorageLike & { data: Record<string, string> } = {
      data: { [SAVE_KEY]: JSON.stringify(save0110Map) },
      getItem(k) {
        return k in this.data ? this.data[k] : null;
      },
      setItem(k, v) {
        if (k !== SAVE_KEY) throw new Error("QuotaExceededError");
        this.data[k] = v;
      },
    };
    expect(loadSave(0, full)).toMatchObject({
      writable: true,
      notice: "retired",
    });
  });
});

describe("hardpoint save: ranked arrives (schema 6)", () => {
  it("carries a 0.12.0 save mid-battle onto the ladder, battle and all", () => {
    const text = JSON.stringify(save0120Battle);
    const storage = memory({ [SAVE_KEY]: text });
    const loaded = loadSave(9, storage);
    // Its decks join factions (0.14.0): that is the one thing it says.
    expect(loaded.notice).toBe("factions");
    expect(loaded.writable).toBe(true);
    const save = loaded.save;
    expect(save.schema).toBe(SAVE_SCHEMA);
    // Reached Kessra in a run: Lieutenant.
    expect(firstLadder(save)).toEqual(rankedAt(RANK.lieutenant));
    // Everything else is as it was; the battle plays on, as practice.
    expect(save.decks).toEqual(
      grown(
        save0120Battle.decks.map((d, i) => ({
          ...d,
          ...joinFaction(d.cards as CardId[], presetSlot(i).faction),
        }))
      )
    );
    // The leaders (0.14.0) start with no record.
    expect(save.vs).toEqual({ ...emptySave().vs, ...save0120Battle.vs });
    expect(save.stats).toEqual(save0120Battle.stats);
    expect(save.selectedDeck).toBe(1);
    expect(save.match).toEqual({
      ...save0120Battle.match,
      mode: "practice",
      battle: beforeFactions(save0120Battle.match.battle),
    });
    const battle = save.match!.battle;
    expect(battle.winner).toBeNull();
    expect(apply(battle, legalActions(battle)[0]).state).toBeDefined();
    // Written back as the current schema, the ladder is kept, not worked
    // out again, and the decks stay as they joined.
    const first = save.career.first!;
    writeSave(
      {
        ...save,
        career: {
          ...save.career,
          ladders: {
            ...save.career.ladders,
            [first]: { ...firstLadder(save), stars: 2 },
          },
        },
      },
      storage
    );
    const again = loadSave(10, storage);
    expect(again.notice).toBeNull();
    expect(again.save.schema).toBe(SAVE_SCHEMA);
    expect(firstLadder(again.save).stars).toBe(2);
    expect(again.save.decks).toEqual(save.decks);
  });

  it("starts a schema 6 player who never fought as a new player", () => {
    const raw = { ...JSON.parse(JSON.stringify(emptySave())), schema: 6 };
    delete raw.ranked;
    const parsed = parseSaveSalvaging(raw)!;
    expect(parsed.skipped).toBe(0);
    expect(firstLadder(parsed.save)).toEqual(newRanked());
  });

  it("starts a schema 6 player with a win at Private", () => {
    const raw = { ...JSON.parse(JSON.stringify(emptySave())), schema: 6 };
    delete raw.ranked;
    raw.stats.wins = 1;
    expect(firstLadder(parseSaveSalvaging(raw)!.save)).toEqual(
      rankedAt(RANK.private)
    );
    raw.vs.kessra = { won: 1, lost: 0 };
    expect(firstLadder(parseSaveSalvaging(raw)!.save).rank).toBe(
      RANK.lieutenant
    );
  });
});

describe("hardpoint save: factions arrive (schema 8)", () => {
  /** The 0.13.3 save as it loads now. */
  function loaded133(nowMs = 21) {
    const text = JSON.stringify(save0133Ranked);
    const storage = memory({ [SAVE_KEY]: text });
    return { text, storage, loaded: loadSave(nowMs, storage) };
  }

  it("says so once, stays writable and keeps the old save", () => {
    const { text, storage, loaded } = loaded133();
    expect(save0133Ranked.schema).toBe(7);
    expect(loaded.notice).toBe("factions");
    expect(loaded.writable).toBe(true);
    expect(loaded.newer).toBe(false);
    expect(loaded.save.schema).toBe(SAVE_SCHEMA);
    // A courtesy backup: nothing was damaged.
    expect(storage.data[`${CORRUPT_PREFIX}:21`]).toBe(text);
    expect(storage.data[SAVE_KEY]).toBe(text);
  });

  it("moves each deck to its majority faction, legal, its name and record kept", () => {
    const { decks } = loaded133().loaded.save;
    // Vanguard was mostly Assault (now the Rattlers'); Ghost Ops had as
    // many Rattlers cards as Quiet ones, and the tie goes to the Quiet;
    // Long Guns was mostly Assault too.
    expect(decks.map((d) => [d.name, d.faction])).toEqual([
      ["Vanguard", "rattlers"],
      ["Ghost Ops", "quiet"],
      ["Long Guns", "rattlers"],
    ]);
    decks.forEach((deck, i) => {
      const old = save0133Ranked.decks[i];
      expect(deck.record).toEqual(old.record);
      expect(deck.cards).toHaveLength(DECK_RULES.size);
      expect(deckProblems(deck.cards, deck.faction)).toEqual([]);
      // Every card its faction may hold is still there.
      const kept = (old.cards as CardId[]).filter((id) =>
        isInPool(id, deck.faction)
      );
      for (const id of kept) {
        expect(copiesOf(deck.cards, id)).toBeGreaterThanOrEqual(
          copiesOf(kept, id)
        );
      }
    });
  });

  it("keeps the ladder as it was, its doctrines left behind", () => {
    const { save } = loaded133().loaded;
    const { doctrines, ...ladder } = save0133Ranked.ranked;
    expect(doctrines).toEqual(["assault", "shadow", "siege"]);
    expect(firstLadder(save)).toEqual(ladder);
    expect(firstLadder(save)).toMatchObject({
      rank: RANK.lieutenant,
      stars: 2,
      streak: 2,
      warlordWins: 0,
      bestRank: RANK.captain,
      record: { won: 12, lost: 7 },
    });
    expect(firstLadder(save)).not.toHaveProperty("doctrines");
    // And the rest of the save.
    expect(save.settings).toEqual(save0133Ranked.settings);
    expect(save.stats).toEqual(save0133Ranked.stats);
    expect(save.selectedDeck).toBe(save0133Ranked.selectedDeck);
    expect(save.legacyBestRow).toEqual(save0133Ranked.legacyBestRow);
    expect(save.vs).toEqual({ ...emptySave().vs, ...save0133Ranked.vs });
  });

  it("plays the ranked battle in progress on, with no traits", () => {
    const { match } = loaded133().loaded.save;
    expect(match).toEqual({
      ...save0133Ranked.match,
      // It counts on the first faction's ladder (0.15.0).
      ladder: "rattlers",
      battle: beforeFactions(save0133Ranked.match.battle),
    });
    expect(match!.mode).toBe("ranked");
    let battle = match!.battle;
    expect(battle.sides.player.faction).toBeNull();
    expect(battle.sides.enemy.faction).toBeNull();
    expect(battle.winner).toBeNull();
    let fades = 0;
    for (let i = 0; i < 1000 && !battle.winner; i += 1) {
      const r = apply(battle, aiBot(battle));
      fades += r.events.filter((e) => e.type === "fade").length;
      expect(r.state.sides.player.hotStartUsed).toBe(false);
      expect(r.state.sides.enemy.hotStartUsed).toBe(false);
      battle = r.state;
    }
    expect(battle.winner).not.toBeNull();
    expect(fades).toBe(0);
  });

  it("writes back at schema 8 and reloads with no notice", () => {
    const { storage, loaded } = loaded133();
    expect(writeSave(loaded.save, storage)).toBe(true);
    expect(storage.data[SAVE_KEY]).not.toContain("doctrines");
    const again = loadSave(22, storage);
    expect(again.notice).toBeNull();
    expect(again.writable).toBe(true);
    expect(again.save).toEqual(loaded.save);
    expect(again.save.schema).toBe(SAVE_SCHEMA);
    expect(storage.data[`${CORRUPT_PREFIX}:22`]).toBeUndefined();
  });
});

describe("hardpoint save: a ladder per faction (schema 9)", () => {
  /** The 0.14.0 save as it loads now. */
  function loaded140(nowMs = 31) {
    const text = JSON.stringify(save0140Ranked);
    const storage = memory({ [SAVE_KEY]: text });
    return { text, storage, loaded: loadSave(nowMs, storage) };
  }

  it("says so once, stays writable and keeps the old save", () => {
    const { text, storage, loaded } = loaded140();
    expect(save0140Ranked.schema).toBe(8);
    expect(loaded.notice).toBe("ladders");
    expect(loaded.writable).toBe(true);
    expect(loaded.save.schema).toBe(SAVE_SCHEMA);
    expect(storage.data[`${CORRUPT_PREFIX}:31`]).toBe(text);
    expect(storage.data[SAVE_KEY]).toBe(text);
  });

  it("makes the most-used deck's faction first, with the old rank", () => {
    const { career } = loaded140().loaded.save;
    // Vanguard (Rattlers) fought 13 battles, Ghost Ops (Quiet) 11.
    expect(career.first).toBe("rattlers");
    expect(career.ladders.rattlers).toEqual(save0140Ranked.ranked);
    for (const f of ["brass", "quiet", "overwatch"] as const) {
      expect(career.ladders[f]).toEqual(newRanked());
    }
  });

  it("unlocks every faction it has a deck of, decks still editable", () => {
    const { career, decks } = loaded140().loaded.save;
    expect(career.unlocked).toEqual(["rattlers", "quiet"]);
    expect(career.hasEarlyDecks).toBe(true);
    expect(career.recruits).toEqual([]);
    expect(career.bag).toHaveLength(4);
    expect(decks).toEqual(grown(save0140Ranked.decks as SaveData["decks"]));
  });

  it("keeps the rest, and the ranked battle counts on the first faction", () => {
    const { save } = loaded140().loaded;
    expect(save.selectedDeck).toBe(save0140Ranked.selectedDeck);
    expect(save.stats).toEqual(save0140Ranked.stats);
    // Commanders who came later (0.86.0) start with no record.
    expect(save.vs).toMatchObject(save0140Ranked.vs);
    expect(save.vs.ratchet).toEqual({ won: 0, lost: 0 });
    const { player, enemy } = save0140Ranked.match.battle.sides;
    // An empty deck no longer hurts (0.47.0): its count is gone.
    const { fatigue: mine, ...playerSide } = player;
    const { fatigue: theirs, ...enemySide } = enemy;
    expect([mine, theirs]).toEqual([2, 2]);
    expect(save.match).toEqual({
      ...save0140Ranked.match,
      ladder: "rattlers",
      battle: {
        ...save0140Ranked.match.battle,
        sides: { player: playerSide, enemy: enemySide },
      },
    });
    expect(save).not.toHaveProperty("ranked");
  });

  it("writes back at the current schema and reloads with no notice", () => {
    const { storage, loaded } = loaded140();
    expect(writeSave(loaded.save, storage)).toBe(true);
    const again = loadSave(32, storage);
    expect(again.notice).toBeNull();
    expect(again.save).toEqual(loaded.save);
    expect(again.save.schema).toBe(SAVE_SCHEMA);
  });

  it("a ranked veteran skips the Proving Grounds", () => {
    expect(loaded140().loaded.save.drills).toEqual(SKIPPED_DRILLS);
  });

  it("a new save has no faction yet: the pick comes first", () => {
    expect(emptySave().career.first).toBeNull();
    const picked = withFirstFaction(emptySave(), "quiet", () => 0.3);
    expect(picked.career.unlocked).toEqual(["quiet"]);
    expect(picked.selectedDeck).toBe("quiet");
    expect(picked.decks.every((d) => d.faction === "quiet")).toBe(true);
    const storage = memory();
    writeSave(picked, storage);
    expect(loadSave(0, storage).save).toEqual(picked);
  });
});

describe("hardpoint save: the Proving Grounds (schema 10)", () => {
  it("a 0.15.0 player with no ranked history starts training", () => {
    expect(save0150Picked.schema).toBe(9);
    const storage = memory({ [SAVE_KEY]: JSON.stringify(save0150Picked) });
    const loaded = loadSave(5, storage);
    expect(loaded.notice).toBeNull();
    expect(loaded.writable).toBe(true);
    expect(loaded.save.schema).toBe(SAVE_SCHEMA);
    expect(loaded.save.drills).toEqual(NO_DRILLS);
    // Everything else is as it was.
    expect(loaded.save.career.first).toBe("quiet");
    expect(loaded.save.stats).toEqual(save0150Picked.stats);
    expect(loaded.save.decks).toEqual(save0150Picked.decks);
  });

  it("a 0.15.0 player with any ranked battle skips it", () => {
    const veteran = JSON.parse(JSON.stringify(save0150Picked));
    veteran.career.ladders.quiet.record = { won: 0, lost: 1 };
    const storage = memory({ [SAVE_KEY]: JSON.stringify(veteran) });
    expect(loadSave(5, storage).save.drills).toEqual(SKIPPED_DRILLS);
  });

  it("a 0.17.0 save (schema 11) gets drills by its ranked history", () => {
    const at17 = (record: { won: number; lost: number }) => {
      const picked = withFirstFaction(emptySave(), "rattlers", () => 0.2);
      const save: Record<string, unknown> = {
        ...picked,
        schema: 11,
        career: {
          ...picked.career,
          ladders: {
            ...picked.career.ladders,
            rattlers: { ...picked.career.ladders.rattlers, record },
          },
        },
      };
      delete save.drills;
      return loadSave(0, memory({ [SAVE_KEY]: JSON.stringify(save) }));
    };
    const fresh = at17({ won: 0, lost: 0 });
    expect(fresh.notice).toBeNull();
    expect(fresh.save.schema).toBe(SAVE_SCHEMA);
    expect(fresh.save.drills).toEqual(NO_DRILLS);
    expect(at17({ won: 2, lost: 0 }).save.drills.skipped).toBe(true);
  });

  it("keeps training and a fight in progress across a reload", () => {
    const picked = withFirstFaction(emptySave(), "brass", () => 0.1);
    const drills: DrillProgress = {
      cleared: 2,
      skipped: false,
      stage: "rematch",
      isPicking: false,
      salvage: [["mortar"], ["flare", "barrage"], ["fieldRepair"]],
      losses: 1,
    };
    const fight = drillMatch(7, 2, "brass", drills);
    const match = withBattle(fight, fight.battle);
    const storage = memory();
    writeSave({ ...picked, drills, match }, storage);
    const again = loadSave(0, storage);
    expect(again.notice).toBeNull();
    expect(again.save.drills).toEqual(drills);
    expect(again.save.match).toEqual(match);
    expect(again.save.match).toMatchObject({ mode: "drill", stage: "rematch" });
  });

  describe("the old drills become lessons (schema 20)", () => {
    /** A 0.47.0 player with this much training, maybe in a drill. */
    const at47 = (
      drills: { cleared: number; skipped: boolean },
      isFighting = false
    ) => {
      const picked = withFirstFaction(emptySave(), "brass", () => 0.1);
      const fight = drillMatch(7, 1, "brass");
      const save = {
        ...picked,
        schema: 19,
        drills,
        match: isFighting ? { ...fight, drill: 4, stage: undefined } : null,
        stats: { ...picked.stats, wins: 3 },
        trees: {
          ...picked.trees,
          brass: { ...picked.trees.brass, scrap: 12 },
        },
      };
      return loadSave(0, memory({ [SAVE_KEY]: JSON.stringify(save) }));
    };

    it("a graduate stays one, with no notice", () => {
      const { save, notice } = at47({ cleared: 6, skipped: false });
      expect(notice).toBeNull();
      expect(isGraduated(save.drills)).toBe(true);
      expect(save.scrap).toBe(12);
    });

    it("skipped stays skipped", () => {
      const { save, notice } = at47({ cleared: 2, skipped: true });
      expect(notice).toBeNull();
      expect(isTrainingOver(save.drills)).toBe(true);
    });

    it("someone at Graduation goes to the new one", () => {
      const { save, notice } = at47({ cleared: 5, skipped: false });
      expect(notice).toBeNull();
      expect(save.drills).toEqual({ ...NO_DRILLS, cleared: LESSON_COUNT });
    });

    it("someone in the middle starts the lessons, and is told", () => {
      const { save, notice } = at47({ cleared: 3, skipped: false }, true);
      expect(notice).toBe("training");
      expect(save.drills).toEqual(NO_DRILLS);
      expect(save.match).toBeNull();
      expect(save.stats.wins).toBe(3);
      expect(save.career.first).toBe("brass");
    });
  });

  it("salvages each faction's rank from damaged text, on its own ladder", () => {
    const picked = withFirstFaction(emptySave(), "quiet", () => 0.1);
    const save: SaveData = {
      ...picked,
      career: {
        ...picked.career,
        unlocked: ["quiet", "overwatch"],
        ladders: {
          ...picked.career.ladders,
          quiet: { ...rankedAt(RANK.sergeant), stars: 2 },
          overwatch: rankedAt(RANK.corporal),
        },
      },
    };
    const storage = memory();
    writeSave(save, storage);
    // Cut short, so it is no longer JSON: only the raw text is left.
    const text = storage.getItem(SAVE_KEY) ?? "";
    const damaged = memory({ [SAVE_KEY]: text.slice(0, text.length - 40) });
    const { save: kept, notice } = loadSave(0, damaged);
    expect(notice).not.toBeNull();
    expect(kept.career.first).toBe("quiet");
    expect(kept.career.unlocked).toEqual(["quiet", "overwatch"]);
    expect(kept.career.ladders.brass.rank).toBe(RANK.recruit);
    expect(kept.career.ladders.quiet.rank).toBe(RANK.sergeant);
    expect(kept.career.ladders.quiet.stars).toBe(2);
    expect(kept.career.ladders.overwatch.rank).toBe(RANK.corporal);
    expect(kept.decks).toEqual(save.decks);
  });

  it("salvages damaged progress", () => {
    const picked = withFirstFaction(emptySave(), "brass", () => 0.1);
    const storage = memory({
      [SAVE_KEY]: JSON.stringify({
        ...picked,
        drills: { cleared: 99, skipped: "yes" },
      }),
    });
    expect(loadSave(0, storage).save.drills).toEqual({
      ...NO_DRILLS,
      cleared: 5,
    });
  });

  it("a new player starts training after the pick", () => {
    expect(emptySave().drills).toEqual(NO_DRILLS);
    const picked = withFirstFaction(emptySave(), "quiet", () => 0.3);
    expect(picked.drills).toEqual(NO_DRILLS);
  });
});

describe("joinFaction", () => {
  const two = (...ids: CardId[]) => ids.flatMap((id) => [id, id]);

  it("joins the faction most of the cards belong to", () => {
    const deck = [...two("scout", "strider"), "stalker", "brawler"] as CardId[];
    expect(joinFaction(deck, "brass").faction).toBe("rattlers");
  });

  it("breaks a tie Quiet, then Overwatch, then Brass, then Rattlers", () => {
    const quiet = two("stalker");
    const overwatch = two("spotter");
    const brass = two("barrage");
    const rattlers = two("scout");
    const pick = (cards: CardId[]) => joinFaction(cards, "rattlers").faction;
    expect(pick([...rattlers, ...brass, ...overwatch, ...quiet])).toBe("quiet");
    expect(pick([...rattlers, ...brass, ...overwatch])).toBe("overwatch");
    expect(pick([...rattlers, ...brass])).toBe("brass");
    expect(pick([...rattlers, "brawler"])).toBe("rattlers");
  });

  it("gives an all-Neutral deck the fallback, cards untouched", () => {
    const neutral = two("brawler", "fieldRepair", "militia");
    expect(joinFaction(neutral, "overwatch")).toEqual({
      faction: "overwatch",
      cards: neutral,
    });
    expect(joinFaction([], "quiet")).toEqual({ faction: "quiet", cards: [] });
  });

  it("swaps strangers for the starter's next cards that fit, size kept", () => {
    // The old Long Guns: 6 Assault cards, 5 Siege ones (3 Brass, 2
    // Overwatch) and 4 Neutral.
    const old = save0133Ranked.decks[2].cards as CardId[];
    const { faction, cards } = joinFaction(old, "brass");
    expect(faction).toBe("rattlers");
    expect(cards).toHaveLength(old.length);
    expect(deckProblems(cards, faction)).toEqual(["Add 5 more cards"]);
    // The five strangers made room for cards of the Rattlers' starter.
    expect(cards.slice(0, 10)).toEqual(
      old.filter((id) => isInPool(id, "rattlers"))
    );
    for (const id of cards.slice(10)) {
      expect(STARTER_BY_FACTION.rattlers.cards).toContain(id);
    }
  });

  it("leaves a deck already in one faction alone, unfinished ones too", () => {
    const deck = two("bulwark", "mortar", "brawler");
    expect(joinFaction(deck, "quiet")).toEqual({
      faction: "brass",
      cards: deck,
    });
  });
});

describe("hardpoint save (the ladder)", () => {
  it("round-trips the ladder and a ranked battle", () => {
    const base = withFirstFaction(midBattle(), "brass", () => 0.5);
    const save: SaveData = {
      ...base,
      career: {
        ...base.career,
        unlocked: ["brass", "quiet"],
        hasEarlyDecks: true,
        recruits: ["quiet"],
        starters: { ...base.career.starters, brass: { won: 2, lost: 1 } },
        ladders: {
          ...base.career.ladders,
          brass: {
            rank: RANK.major,
            stars: 2,
            streak: 4,
            warlordWins: 0,
            bestRank: RANK.colonel,
            record: { won: 30, lost: 12 },
          },
        },
      },
    };
    save.match = {
      ...midBattle().match!,
      slot: "brass",
      mode: "ranked",
      ladder: "brass",
      noise: 0.15,
      isSharp: true,
    };
    save.seasons = newSeasons(save.career.ladders);
    const storage = memory();
    writeSave(save, storage);
    expect(loadSave(0, storage)).toMatchObject({ save, notice: null });
  });

  it("repairs a damaged ladder from the history", () => {
    const raw = JSON.parse(JSON.stringify(midBattle()));
    raw.schema = 8;
    raw.ranked = "junk";
    const parsed = parseSaveSalvaging(raw)!;
    expect(parsed.skipped).toBe(1);
    // 3 wins in the stats: Private.
    expect(firstLadder(parsed.save).rank).toBe(RANK.private);
  });

  it("clamps the ladder's numbers and leaves its old doctrines behind", () => {
    const raw = JSON.parse(JSON.stringify(emptySave()));
    raw.schema = 8;
    raw.ranked = {
      rank: RANK.captain,
      stars: 9,
      streak: -2,
      bestRank: 1,
      doctrines: ["shadow", "dragons"],
    };
    const parsed = parseSaveSalvaging(raw)!;
    expect(parsed.skipped).toBe(0);
    expect(firstLadder(parsed.save)).toEqual({
      rank: RANK.captain,
      stars: 4,
      streak: 0,
      warlordWins: 0,
      bestRank: RANK.captain,
      record: { won: 0, lost: 0 },
    });
  });
});

describe("hardpoint save (decks and battles)", () => {
  it("starts fresh with the three presets when nothing is stored", () => {
    const loaded = loadSave(0, memory());
    expect(loaded.save).toEqual(emptySave());
    expect(loaded.save.decks).toEqual(PRESET_SLOTS);
    expect(Object.keys(loaded.save.vs)).toEqual([...COMMANDER_IDS]);
    expect(loaded.notice).toBeNull();
  });

  it("round-trips a battle in progress exactly, and plays on", () => {
    const save = midBattle();
    const storage = memory();
    writeSave(save, storage);
    const loaded = loadSave(0, storage);
    expect(loaded.notice).toBeNull();
    expect(loaded.save).toEqual(save);
    const battle = loaded.save.match!.battle;
    expect(battle.winner).toBeNull();
    const next = apply(battle, legalActions(battle)[0]);
    expect(next.state).toBeDefined();
    expect(loaded.save.match!.decks.enemy).toHaveLength(DECK_RULES.size);
  });

  it("round-trips decks, names, records and the selected deck", () => {
    const save = emptySave();
    const edited: SaveData = {
      ...save,
      decks: [
        { ...save.decks[0], name: "Zoom", record: { won: 4, lost: 1 } },
        // An unfinished deck is kept as it is.
        { ...save.decks[1], cards: save.decks[1].cards.slice(0, 9) },
        save.decks[2],
      ],
      selectedDeck: 2,
      vs: { ...save.vs, kessra: { won: 1, lost: 6 } },
    };
    const storage = memory();
    writeSave(edited, storage);
    expect(loadSave(0, storage)).toMatchObject({
      save: edited,
      notice: null,
    });
  });

  it("drops a damaged battle, keeping everything else", () => {
    const save = midBattle();
    const raw = JSON.parse(JSON.stringify(save));
    raw.match.battle.sides.enemy.board = "nope";
    const text = JSON.stringify(raw);
    const storage = memory({ [SAVE_KEY]: text });
    const loaded = loadSave(123, storage);
    expect(loaded.notice).toBe("repaired");
    expect(loaded.writable).toBe(true);
    expect(loaded.save).toEqual({ ...save, match: null });
    expect(storage.data[`${CORRUPT_PREFIX}:123`]).toBe(text);
  });

  it("drops a battle against an unknown commander", () => {
    const raw = JSON.parse(JSON.stringify(midBattle()));
    raw.match.commander = "skirmish";
    const parsed = parseSaveSalvaging(raw)!;
    expect(parsed.skipped).toBe(1);
    expect(parsed.save.match).toBeNull();
  });

  it("puts a damaged deck slot back to its preset", () => {
    const raw = JSON.parse(JSON.stringify(emptySave()));
    raw.decks[0] = { name: "Mine", cards: ["scout", "dragon"] };
    raw.decks[2] = "junk";
    const parsed = parseSaveSalvaging(raw)!;
    expect(parsed.skipped).toBe(2);
    expect(parsed.save.decks).toEqual(PRESET_SLOTS);
  });

  it("rebuilds a missing slot list", () => {
    const raw = JSON.parse(JSON.stringify(emptySave()));
    delete raw.decks;
    const parsed = parseSaveSalvaging(raw)!;
    expect(parsed.skipped).toBe(1);
    expect(parsed.save.decks).toEqual(PRESET_SLOTS);
  });

  it("keeps a deck's cover (0.82.0) only while it is a card in the deck", () => {
    const raw = JSON.parse(JSON.stringify(emptySave()));
    const [first] = raw.decks[0].cards;
    raw.decks[0].cover = first;
    raw.decks[1].cover = "dragon";
    // A real card, but not one of this deck's (a special card).
    raw.decks[2].cover = ["cathedral", "allIn", "blackout"].find(
      (id) => !raw.decks[2].cards.includes(id)
    );
    const parsed = parseSaveSalvaging(raw)!;
    expect(parsed.skipped).toBe(0);
    expect(parsed.save.decks[0].cover).toBe(first);
    expect("cover" in parsed.save.decks[1]).toBe(false);
    expect("cover" in parsed.save.decks[2]).toBe(false);
  });

  it("reads a deck with no cover as before: no key, no schema bump", () => {
    const raw = JSON.parse(JSON.stringify(emptySave()));
    const { save } = parseSaveSalvaging(raw)!;
    expect(save.schema).toBe(SAVE_SCHEMA);
    expect(save.decks).toEqual(PRESET_SLOTS);
    expect(save.decks.some((d) => "cover" in d)).toBe(false);
  });

  it("cleans deck names and clamps silly numbers", () => {
    const raw = JSON.parse(JSON.stringify(emptySave()));
    raw.decks[0].name = "   Very   long deck name indeed  ";
    raw.decks[1].name = "   ";
    raw.decks[2].record = { won: -4, lost: 2.6 };
    raw.selectedDeck = 9;
    raw.stats = { wins: "lots", losses: -1, runsStarted: 3 };
    raw.vs.brix = { won: 3 };
    const { save } = parseSaveSalvaging(raw)!;
    expect(save.decks[0].name).toBe("Very long deck n");
    expect(save.decks[0].name.length).toBe(DECK_NAME_MAX);
    expect(save.decks[1].name).toBe(presetSlot(1).name);
    expect(save.decks[2].record).toEqual({ won: 0, lost: 3 });
    expect(save.selectedDeck).toBe(2);
    expect(save.stats).toEqual({
      wins: 0,
      losses: 0,
      runsStarted: 3,
      runsWon: 0,
    });
    expect(save.vs.brix).toEqual({ won: 3, lost: 0 });
  });

  it("never overwrites a newer build's save, or unreadable text", () => {
    const newer = { ...midBattle(), schema: SAVE_SCHEMA + 1 };
    expect(
      loadSave(0, memory({ [SAVE_KEY]: JSON.stringify(newer) }))
    ).toMatchObject({ writable: false, newer: true, notice: "newer" });
    const junk = memory({ [SAVE_KEY]: "{not json" });
    const loaded = loadSave(5, junk);
    expect(loaded.save).toEqual({ ...emptySave(), startedRev: 0 });
    expect(loaded.writable).toBe(true);
    expect(loaded.notice).toBe("reset");
    expect(junk.data[`${CORRUPT_PREFIX}:5`]).toBe("{not json");
  });

  it("keeps the stats, settings and old best run from a save cut off mid-write", () => {
    const base = withFirstFaction(midBattle(), "brass", () => 0.5);
    const save: SaveData = {
      ...base,
      career: {
        ...base.career,
        ladders: {
          ...base.career.ladders,
          brass: { ...rankedAt(RANK.major), stars: 2 },
        },
      },
      settings: { isQuickEnemy: true, seenHowTo: true, isChatterOn: false },
      stats: { wins: 12, losses: 5, runsStarted: 9, runsWon: 2 },
      legacyBestRow: {
        won: false,
        rows: 4,
        battlesWon: 4,
        mechsDestroyed: 17,
      },
    };
    const text = JSON.stringify(save);
    // Truncated inside the battle: not JSON any more.
    const cut = text.slice(0, text.indexOf('"match"') + 40);
    const storage = memory({ [SAVE_KEY]: cut });
    const loaded = loadSave(7, storage);
    // Every deck slot was picked out, so it was repaired, not reset.
    expect(loaded.notice).toBe("repaired");
    expect(loaded.save).toMatchObject({
      settings: save.settings,
      stats: save.stats,
      legacyBestRow: save.legacyBestRow,
      decks: save.decks,
      match: null,
    });
    // The first faction and its ladder too (its streak and record lost).
    expect(loaded.save.career.first).toBe("brass");
    expect(loaded.save.career.ladders.brass).toEqual({
      ...rankedAt(RANK.major),
      stars: 2,
    });
    expect(storage.data[`${CORRUPT_PREFIX}:7`]).toBe(cut);
  });

  it("keeps custom decks from a save cut off mid-write", () => {
    const save: SaveData = {
      ...midBattle(),
      decks: [
        {
          name: 'Tin "Can"',
          faction: "rattlers",
          cards: ["scout", "scout"],
          record: NO_WINS,
        },
        { name: "Second", faction: "quiet", cards: ["decoy"], record: NO_WINS },
        { name: "Third", faction: "brass", cards: [], record: NO_WINS },
      ],
    };
    const text = JSON.stringify(save);
    const cut = text.slice(0, text.indexOf('"match"') + 40);
    const loaded = loadSave(7, memory({ [SAVE_KEY]: cut }));
    expect(loaded.notice).toBe("repaired");
    expect(loaded.save.decks.map((d) => [d.name, d.faction, d.cards])).toEqual([
      ['Tin "Can"', "rattlers", ["scout", "scout"]],
      ["Second", "quiet", ["decoy"]],
      ["Third", "brass", []],
    ]);
  });

  it("says the decks were reset when it can't pick them out", () => {
    const save: SaveData = {
      ...emptySave(),
      decks: [
        {
          name: "Mine",
          faction: "rattlers",
          cards: ["scout"],
          record: NO_WINS,
        },
        { name: "Lost", faction: "quiet", cards: ["decoy"], record: NO_WINS },
        presetSlot(2),
      ],
    };
    const text = JSON.stringify(save);
    // Cut inside the second slot: the first survives, the rest are presets.
    const cut = text.slice(0, text.indexOf('"Lost"') + 3);
    const loaded = loadSave(7, memory({ [SAVE_KEY]: cut }));
    expect(loaded.notice).toBe("reset");
    expect(loaded.save.decks[0]).toMatchObject({
      name: "Mine",
      faction: "rattlers",
      cards: ["scout"],
    });
    expect(loaded.save.decks.slice(1)).toEqual(PRESET_SLOTS.slice(1));
  });

  it("keeps custom decks from a JSON object that isn't a save", () => {
    const decks = [
      {
        name: "A",
        faction: "rattlers",
        cards: ["scout"],
        record: { won: 2, lost: 1 },
      },
      { name: "B", faction: "quiet", cards: ["decoy"], record: NO_WINS },
      { name: "C", faction: "overwatch", cards: [], record: NO_WINS },
    ];
    const loaded = loadSave(
      1,
      memory({ [SAVE_KEY]: JSON.stringify({ v: 9, decks }) })
    );
    expect(loaded.notice).toBe("repaired");
    expect(loaded.save.decks).toEqual(decks);
  });

  it("says the decks were reset when a parsed slot is damaged", () => {
    const raw = JSON.parse(JSON.stringify(emptySave()));
    raw.decks[1] = { name: 5, cards: "junk" };
    const loaded = loadSave(1, memory({ [SAVE_KEY]: JSON.stringify(raw) }));
    expect(loaded.notice).toBe("decksReset");
    expect(loaded.save.decks).toEqual(PRESET_SLOTS);
  });

  it("cuts a long deck name by characters, never through an emoji", () => {
    const name = "Mech squad 🤖🤖🤖🤖🤖🤖";
    const clean = cleanDeckName(name, "Fallback");
    expect(Array.from(clean)).toHaveLength(DECK_NAME_MAX);
    expect(clean).toBe("Mech squad 🤖🤖🤖🤖🤖");
    expect(clean).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])/);
    expect(cleanDeckName("   ", "Fallback")).toBe("Fallback");
  });

  it("keeps the old best run and counts from a runs-era JSON it can't read", () => {
    const storage = memory({
      [SAVE_KEY]: JSON.stringify({
        v: 7,
        best: { won: true, battlesWon: 6, mechsDestroyed: 30 },
        runsWon: 1,
      }),
    });
    const loaded = loadSave(1, storage);
    expect(loaded.notice).toBe("reset");
    expect(loaded.save.legacyBestRow).toEqual({
      won: true,
      rows: 6,
      battlesWon: 6,
      mechsDestroyed: 30,
    });
    expect(loaded.save.stats.runsWon).toBe(1);
  });

  it("says so when the save can't be written over safely", () => {
    const full: StorageLike = {
      getItem: (k) => (k === SAVE_KEY ? "{not json" : null),
      setItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(loadSave(0, full)).toMatchObject({
      writable: false,
      notice: "unsaved",
    });
  });

  it("never throws when storage does", () => {
    const broken: StorageLike = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("full");
      },
    };
    expect(loadSave(0, broken)).toMatchObject({ writable: false });
    expect(writeSave(emptySave(), broken)).toBe(false);
  });
});

describe("the How to play flag", () => {
  it("starts unseen", () => {
    expect(emptySave().settings.seenHowTo).toBe(false);
  });

  it("reads as unseen from a 0.4 save without it", () => {
    const old = JSON.parse(JSON.stringify(save050));
    old.settings = { isQuickEnemy: true };
    const loaded = loadSave(9, memory({ [SAVE_KEY]: JSON.stringify(old) }));
    expect(loaded.save.settings).toEqual({
      isQuickEnemy: true,
      seenHowTo: false,
      isChatterOn: true,
    });
  });

  it("keeps it once seen", () => {
    const storage = memory();
    const save = emptySave();
    writeSave(
      { ...save, settings: { ...save.settings, seenHowTo: true } },
      storage
    );
    expect(loadSave(0, storage).save.settings.seenHowTo).toBe(true);
  });
});

describe("the Commander chatter setting", () => {
  it("starts on", () => {
    expect(emptySave().settings.isChatterOn).toBe(true);
  });

  it("reads as on from a 0.7 save without it", () => {
    const old = JSON.parse(JSON.stringify(save060));
    old.settings = { isQuickEnemy: false, seenHowTo: true };
    const loaded = loadSave(3, memory({ [SAVE_KEY]: JSON.stringify(old) }));
    expect(loaded.save.settings.isChatterOn).toBe(true);
  });

  it("stays off once turned off", () => {
    const storage = memory();
    const save = emptySave();
    writeSave(
      { ...save, settings: { ...save.settings, isChatterOn: false } },
      storage
    );
    expect(loadSave(0, storage).save.settings.isChatterOn).toBe(false);
  });

  it("only a stored false turns it off", () => {
    const parsed = parseSaveSalvaging({
      ...emptySave(),
      settings: { isChatterOn: "no" },
    });
    expect(parsed?.save.settings.isChatterOn).toBe(true);
  });
});

describe("hardpoint save (Scrap and the trees, 0.17.0)", () => {
  function loaded150() {
    const text = JSON.stringify(save0150Career);
    const storage = memory({ [SAVE_KEY]: text });
    return { text, storage, loaded: loadSave(5, storage) };
  }

  it("loads a 0.15.0 save with no Scrap and nothing bought", () => {
    const { loaded } = loaded150();
    expect(save0150Career.schema).toBe(9);
    // The one thing it says: its own decks grew (0.47.0).
    expect(loaded.notice).toBe("biggerDecks");
    expect(loaded.writable).toBe(true);
    expect(loaded.save.schema).toBe(SAVE_SCHEMA);
    expect(loaded.save.trees).toEqual(newTrees());
    expect(loaded.save.career.ladders.rattlers).toEqual(
      save0150Career.career.ladders.rattlers
    );
  });

  it("whoever could build decks still can (0.61.0)", () => {
    const { career } = loaded150().loaded.save;
    expect(career.hasEarlyDecks).toBe(true);
    expect(career.unlocked.every((f) => canEditDecks(career, f))).toBe(true);
  });

  it("round-trips Scrap, Colours bought and Colours worn", () => {
    const base = withFirstFaction(emptySave(), "brass", () => 0.5);
    const save: SaveData = {
      ...base,
      career: { ...base.career, hasEarlyDecks: true },
      scrap: 41,
      trees: {
        ...base.trees,
        brass: {
          owned: ["brass-trim-gilt", "brass-paint-ivory"],
          equipped: {
            paint: "brass-paint-ivory",
            trim: null,
            banner: null,
          },
        },
      },
    };
    const storage = memory();
    writeSave(save, storage);
    expect(loadSave(0, storage)).toMatchObject({ save, notice: null });
  });

  it("salvages damaged trees one faction at a time", () => {
    const raw = JSON.parse(JSON.stringify(emptySave()));
    raw.scrap = 12.4;
    raw.trees = {
      brass: {
        owned: ["brass-paint-ivory", "rattlers-paint-lime", "junk"],
        equipped: { paint: "brass-paint-court", trim: "brass-paint-ivory" },
      },
      quiet: "junk",
      rattlers: { owned: ["rattlers-paint-lime"], equipped: {} },
    };
    const { scrap, trees } = parseSaveSalvaging(raw)!.save;
    expect(scrap).toBe(12);
    expect(trees.brass).toEqual({
      owned: ["brass-paint-ivory"],
      // Not owned, or in the wrong slot: worn as standard.
      equipped: { paint: null, trim: null, banner: null },
    });
    expect(trees.quiet).toEqual(newTrees().quiet);
    expect(trees.rattlers.owned).toEqual(["rattlers-paint-lime"]);
    expect(trees.overwatch).toEqual(newTrees().overwatch);
  });

  it("keeps the faction's own special cards in the owned list (0.22.0)", () => {
    const raw = JSON.parse(JSON.stringify(emptySave()));
    raw.trees = {
      quiet: {
        owned: ["wraith", "cathedral", "wraith", "blackout", "clearance-2"],
        equipped: {},
      },
    };
    const { trees } = parseSaveSalvaging(raw)!.save;
    expect(trees.quiet.owned).toEqual(["wraith", "blackout"]);
  });
});

describe("hardpoint save (seasons and prestige, 0.21.0)", () => {
  /** A schema 12 save (0.19): a Rattlers Captain, nothing about seasons. */
  function schema12(): Record<string, unknown> {
    const save = veteranSave();
    const raw = JSON.parse(
      JSON.stringify({
        ...save,
        schema: 12,
        career: {
          ...save.career,
          ladders: {
            ...save.career.ladders,
            rattlers: { ...rankedAt(RANK.captain), stars: 2, bestRank: 7 },
          },
        },
      })
    );
    delete raw.seasons;
    delete raw.prestige;
    return raw;
  }

  it("starts a 0.19 save in season 1, quietly, with no marks and its ladders", () => {
    const raw = schema12();
    const storage = memory({ [SAVE_KEY]: JSON.stringify(raw) });
    const loaded = loadSave(SEASON_RULES.firstStartMs, storage);
    expect(loaded.notice).toBeNull();
    expect(loaded.writable).toBe(true);
    expect(loaded.save.schema).toBe(SAVE_SCHEMA);
    expect(loaded.save.career.ladders.rattlers).toMatchObject({
      rank: RANK.captain,
      stars: 2,
      bestRank: 7,
    });
    expect(loaded.save.seasons).toEqual({
      current: 1,
      seen: 0,
      peaks: { brass: 0, rattlers: RANK.captain, quiet: 0, overwatch: 0 },
      history: [],
      marks: { brass: 0, rattlers: 0, quiet: 0, overwatch: 0 },
    });
    expect(loaded.save.prestige).toEqual(newPrestige());
    // Nothing was damaged: no backup.
    expect(Object.keys(storage.data)).toEqual([SAVE_KEY]);
  });

  it("ends season 1 for a 0.19 save first loaded after it", () => {
    const storage = memory({ [SAVE_KEY]: JSON.stringify(schema12()) });
    const loaded = loadSave(seasonStartMs(2) + 1, storage);
    expect(loaded.save.seasons.current).toBe(2);
    expect(loaded.save.career.ladders.rattlers.rank).toBe(RANK.corporal);
    expect(loaded.save.seasons.history[0].rows).toContainEqual(
      expect.objectContaining({ faction: "rattlers", final: RANK.captain })
    );
  });

  it("round-trips seasons, the Hall, marks and prestige Colours", () => {
    const base = veteranSave();
    const save: SaveData = {
      ...base,
      seasons: {
        current: 3,
        seen: 2,
        peaks: { brass: 4, rattlers: 9, quiet: 0, overwatch: 1 },
        history: [
          {
            season: 2,
            rows: [
              {
                faction: "rattlers",
                peak: 9,
                final: 9,
                next: 6,
                warlordWins: 7,
                isMarked: true,
                marks: 1,
              },
            ],
          },
        ],
        marks: { brass: 0, rattlers: 1, quiet: 0, overwatch: 0 },
      },
      career: {
        ...base.career,
        ladders: {
          ...base.career.ladders,
          brass: rankedAt(4),
          rattlers: rankedAt(9),
        },
      },
      prestige: {
        ...newPrestige(),
        rattlers: {
          owned: ["rattlers-prestige-flake"],
          worn: { trim: "rattlers-prestige-flake", paint: null },
        },
      },
    };
    const storage = memory();
    writeSave(save, storage);
    // Mid season 3: nothing to catch up (but the day's contracts, 0.80.0).
    const loaded = loadSave(seasonStartMs(3) + 1, storage);
    expect(loaded).toMatchObject({
      save: { ...save, contracts: expect.any(Object) },
      notice: null,
    });
  });

  it("salvages damaged seasons and prestige field by field", () => {
    const raw = JSON.parse(JSON.stringify(veteranSave()));
    raw.career.ladders.quiet = rankedAt(5);
    raw.seasons = {
      current: 4,
      seen: 9,
      peaks: { brass: 99, quiet: 2, rattlers: "x" },
      history: [
        { season: 2, rows: [{ faction: "brass", peak: 3, final: 3, next: 0 }] },
        { season: 2, rows: [] },
        { season: 7, rows: [] },
        { season: 1, rows: [{ faction: "nope", peak: 1, final: 1, next: 0 }] },
        "junk",
      ],
      marks: { brass: 2, quiet: -3 },
    };
    raw.prestige = {
      brass: {
        owned: ["brass-prestige-laurel", "quiet-prestige-silver", "x"],
        worn: {
          trim: "brass-prestige-laurel",
          paint: "brass-prestige-marshal",
        },
      },
      quiet: "junk",
    };
    const { save, skipped } = parseSaveSalvaging(raw)!;
    expect(skipped).toBe(0);
    expect(save.seasons.current).toBe(4);
    // A scene can't have been seen for a season not yet over.
    expect(save.seasons.seen).toBe(3);
    expect(save.seasons.peaks).toEqual({
      brass: 9,
      rattlers: 0,
      // Never below where the ladder stands.
      quiet: 5,
      overwatch: 0,
    });
    expect(save.seasons.history.map((r) => r.season)).toEqual([1, 2]);
    expect(save.seasons.history[0].rows).toEqual([]);
    expect(save.seasons.marks).toEqual({
      brass: 2,
      rattlers: 0,
      quiet: 0,
      overwatch: 0,
    });
    expect(save.prestige.brass).toEqual({
      owned: ["brass-prestige-laurel"],
      worn: { trim: "brass-prestige-laurel", paint: null },
    });
    expect(save.prestige.quiet).toEqual(newPrestige().quiet);
  });

  it("repairs unreadable seasons from the ladders, and says so", () => {
    const raw = JSON.parse(JSON.stringify(veteranSave()));
    raw.seasons = "junk";
    const parsed = parseSaveSalvaging(raw)!;
    expect(parsed.skipped).toBe(1);
    expect(parsed.save.seasons).toEqual(newSeasons(parsed.save.career.ladders));
  });
});

describe("hardpoint save (rivals, 0.27.0)", () => {
  const rivals: SaveData["rivals"] = {
    vane: { lastWinner: "player", streak: 2, blow: "militia", rounds: 9 },
    wren: {
      lastWinner: "enemy",
      streak: 4,
      blow: "gaveUp",
      rounds: 3,
      bestChain: 5,
    },
  };

  it("an older save loads quietly, and nobody remembers anything", () => {
    const old: Partial<SaveData> = { ...midBattle(), schema: 14 };
    delete old.rivals;
    const storage = memory({ [SAVE_KEY]: JSON.stringify(old) });
    const loaded = loadSave(42, storage);
    expect(loaded.notice).toBeNull();
    expect(loaded.writable).toBe(true);
    expect(loaded.save).toEqual({ ...old, schema: SAVE_SCHEMA, rivals: {} });
  });

  it("round-trips what they remember, and what ended a battle", () => {
    const save = midBattle();
    save.rivals = rivals;
    save.match = { ...save.match!, blow: "emptyDeck" };
    const storage = memory();
    writeSave(save, storage);
    expect(loadSave(42, storage).save).toEqual(save);
  });

  it("forgets only what it can't read", () => {
    const parsed = parseSaveSalvaging({
      ...emptySave(),
      rivals: {
        ...rivals,
        wren: { ...rivals.wren, blow: "a brick", streak: -2, bestChain: "x" },
        pell: { lastWinner: "nobody", streak: 3 },
        stranger: rivals.vane,
        brix: 7,
      },
    });
    expect(parsed?.skipped).toBe(0);
    expect(parsed?.save.rivals).toEqual({
      vane: rivals.vane,
      wren: { lastWinner: "enemy", streak: 1, blow: null, rounds: 3 },
    });
  });
});

describe("hardpoint save (puzzles, 0.35.0)", () => {
  it("an older save loads quietly, with none solved", () => {
    const old: Partial<SaveData> = { ...midBattle(), schema: 15 };
    delete old.puzzles;
    const storage = memory({ [SAVE_KEY]: JSON.stringify(old) });
    const loaded = loadSave(42, storage);
    expect(loaded.notice).toBeNull();
    expect(loaded.save).toEqual({ ...old, schema: SAVE_SCHEMA, puzzles: [] });
  });

  it("keeps the ones solved, and drops what it can't read", () => {
    const save = { ...emptySave(), puzzles: ["b1", "q2"] };
    const storage = memory();
    writeSave(save, storage);
    expect(loadSave(42, storage).save).toEqual(save);
    const parsed = parseSaveSalvaging({
      ...save,
      puzzles: ["b1", "b1", "nope", 4, "q2"],
    });
    expect(parsed?.save.puzzles).toEqual(["b1", "q2"]);
  });
});

describe("hardpoint save (your Walker's name, 0.42.0)", () => {
  it("an older save loads quietly, with no name", () => {
    const old: Partial<SaveData> = { ...midBattle(), schema: 16 };
    delete old.walkerName;
    const storage = memory({ [SAVE_KEY]: JSON.stringify(old) });
    const loaded = loadSave(42, storage);
    expect(loaded.notice).toBeNull();
    expect(loaded.save).toEqual({
      ...old,
      schema: SAVE_SCHEMA,
      walkerName: "",
    });
  });

  it("keeps the name, also out of damaged text", () => {
    const save = { ...emptySave(), walkerName: 'Big "B"' };
    const storage = memory();
    writeSave(save, storage);
    expect(loadSave(42, storage).save).toEqual(save);
    const text = JSON.stringify(save).slice(0, -1);
    expect(salvageScraps(null, text).save.walkerName).toBe('Big "B"');
  });
});

describe("hardpoint save (20-card decks, 0.47.0)", () => {
  /** A schema 18 save with these decks in its slots. */
  const before = (cards: CardId[][]): Partial<SaveData> => {
    const save = midBattle();
    return {
      ...save,
      career: veteranSave().career,
      schema: 18,
      decks: save.decks.map((deck, i) => ({
        ...deck,
        cards: cards[i] ?? deck.cards,
      })),
    };
  };

  it("fills a whole deck up, keeps every card in it, and says so once", () => {
    const save = midBattle();
    const old = before(save.decks.map((deck) => deck.cards.slice(0, 15)));
    const text = JSON.stringify(old);
    const storage = memory({ [SAVE_KEY]: text });
    const loaded = loadSave(42, storage);
    expect(loaded.notice).toBe("biggerDecks");
    loaded.save.decks.forEach((deck, i) => {
      expect(deck.cards.slice(0, 15)).toEqual(old.decks![i].cards);
      expect(deckProblems(deck.cards, deck.faction)).toEqual([]);
      expect(deck.record).toEqual(old.decks![i].record);
    });
    // The battle plays on as it was.
    expect(loaded.save.match).toEqual(old.match);
    expect(Object.values(storage.data)).toContain(text);
    writeSave(loaded.save, storage);
    expect(loadSave(42, storage).notice).toBeNull();
  });

  it("leaves a half-built deck as it was, quietly", () => {
    const half = midBattle().decks.map((deck) => deck.cards.slice(0, 9));
    const storage = memory({ [SAVE_KEY]: JSON.stringify(before(half)) });
    const loaded = loadSave(42, storage);
    expect(loaded.notice).toBeNull();
    expect(loaded.save.decks.map((deck) => deck.cards)).toEqual(half);
  });

  it("a 15-card deck of this version is just unfinished", () => {
    const short = midBattle().decks.map((deck) => deck.cards.slice(0, 15));
    const old = { ...before(short), schema: SAVE_SCHEMA };
    const storage = memory({ [SAVE_KEY]: JSON.stringify(old) });
    const loaded = loadSave(42, storage);
    expect(loaded.save.decks.map((deck) => deck.cards)).toEqual(short);
  });
});

describe("hardpoint save (nothing worn, no co-star, 0.80.0)", () => {
  it("drops the worn trophy and the co-star's visits, quietly", () => {
    const save = emptySave();
    const old = {
      ...save,
      schema: 24,
      vs: { ...save.vs, brix: { won: 1, lost: 0 } },
      trophy: "brix",
      costar: { wins: 3, story: 1 },
    };
    const loaded = loadSave(42, memory({ [SAVE_KEY]: JSON.stringify(old) }));
    expect(loaded.notice).toBeNull();
    expect(loaded.save).not.toHaveProperty("trophy");
    expect(loaded.save).not.toHaveProperty("costar");
    // What was won stays: the kill board reads it from the records.
    expect(loaded.save.vs.brix).toEqual({ won: 1, lost: 0 });
  });
});

describe("hardpoint save (what a battle remembers, 0.60.0)", () => {
  const log: BattleLog = {
    chain: { count: 3, id: "breach", round: 4 },
    hits: [
      {
        source: { kind: "mech", unit: "artillery", isReturnFire: false },
        victim: "walker",
        damage: 4,
        round: 3,
        lane: 1,
      },
      {
        source: { kind: "order", card: "barrage" },
        victim: "militia",
        damage: 1,
        round: 4,
        lane: null,
      },
    ],
    tally: {
      cards: { artillery: { p: 2, k: 1 }, barrage: { p: 1, k: 0 } },
      kills: 1,
      walker: 6,
    },
  };

  function reloaded(stored: unknown) {
    const save = midBattle();
    const raw = { ...save, match: { ...save.match, log: stored } };
    return parseSaveSalvaging(JSON.parse(JSON.stringify(raw)))?.save.match;
  }

  it("comes back whole after a reload", () => {
    expect(reloaded(log)?.log).toEqual(log);
  });

  it("never costs you the battle when it can't be read", () => {
    expect(reloaded("junk")).not.toBeNull();
    expect(reloaded("junk")).not.toHaveProperty("log");
    expect(
      reloaded({
        chain: { count: 3, id: "toString", round: 4 },
        hits: [log.hits[0], { ...log.hits[0], victim: "a brick" }, 7, null],
      })?.log
    ).toEqual({ chain: null, hits: [log.hits[0]], tally: NO_TALLY });
  });

  it("keeps what it can of the tally (0.80.0)", () => {
    const tally = reloaded({
      ...log,
      tally: {
        cards: {
          artillery: { p: 2.7, k: -4 },
          notACard: { p: 3, k: 3 },
          scan: { p: 0, k: 0 },
          lancer: "junk",
        },
        kills: 1e12,
        walker: "six",
      },
    })?.log?.tally;
    expect(tally).toEqual({
      cards: { artillery: { p: 2, k: 0 } },
      kills: 1e6,
      walker: 0,
    });
    // A battle saved before 0.80.0 has none yet.
    const old = { chain: log.chain, hits: log.hits };
    expect(reloaded(old)?.log?.tally).toEqual(NO_TALLY);
  });
});

describe("hardpoint save: one wallet (schema 22, 0.61.0)", () => {
  /**
   * A 0.58 save: Scrap in two factions, Workshops for both, Clearance to C4
   * in one and C2 in the other, a paint and a special card.
   */
  function at58(patch: object = {}): Record<string, unknown> {
    const base = veteranSave();
    const { hasEarlyDecks, ...career } = base.career;
    expect(hasEarlyDecks).toBe(true);
    const { scrap, ...rest } = base;
    expect(scrap).toBe(0);
    const tree = (held: number, ...owned: string[]) => ({
      scrap: held,
      owned,
      equipped: { paint: owned[0] ?? null, trim: null, banner: null },
    });
    return JSON.parse(
      JSON.stringify({
        ...rest,
        schema: 21,
        career: { ...career, workshop: ["rattlers", "quiet"] },
        trees: {
          brass: tree(0),
          rattlers: tree(
            11,
            "rattlers-paint-lime",
            "clearance-2",
            "clearance-3",
            "wrecker",
            "clearance-4"
          ),
          quiet: tree(7, "quiet-paint-bone", "clearance-2"),
          overwatch: tree(0),
        },
        ...patch,
      })
    );
  }
  const REFUND = 10 + 20 + 30 + 10 + 2 * 3;
  const stored = (raw: unknown) => memory({ [SAVE_KEY]: JSON.stringify(raw) });

  it("adds the Scrap up and pays Clearance and Workshops back, and says so", () => {
    const raw = at58();
    const storage = stored(raw);
    const { save, notice, refund, writable } = loadSave(9, storage);
    expect(writable).toBe(true);
    expect(notice).toBe("refund");
    expect(refund).toBe(REFUND);
    expect(save.schema).toBe(SAVE_SCHEMA);
    expect(save.scrap).toBe(11 + 7 + REFUND);
    // What it keeps.
    expect(save.trees.rattlers.owned).toEqual([
      "rattlers-paint-lime",
      "wrecker",
    ]);
    expect(save.trees.rattlers.equipped.paint).toBe("rattlers-paint-lime");
    expect(save.trees.quiet.owned).toEqual(["quiet-paint-bone"]);
    expect(save.career.hasEarlyDecks).toBe(true);
    expect(save.decks).toEqual(veteranSave().decks);
    // The old save is kept.
    expect(Object.values(storage.data)).toContain(JSON.stringify(raw));
  });

  it("pays once: migrating again, or the same old copy again, adds nothing", () => {
    const storage = stored(at58());
    const first = loadSave(9, storage).save;
    writeSave(first, storage);
    const again = loadSave(9, storage);
    expect(again).toMatchObject({ save: first, notice: null, refund: 0 });
    // Not written in between (a crash, a second tab): the same total.
    expect(loadSave(9, stored(at58())).save.scrap).toBe(first.scrap);
    // An old copy laid over the new one replaces it; it doesn't add to it.
    storage.setItem(SAVE_KEY, JSON.stringify(at58()));
    expect(loadSave(9, storage).save.scrap).toBe(first.scrap);
  });

  it("has nothing to say when nothing was bought", () => {
    const base = at58();
    const raw = {
      ...base,
      career: { ...(base.career as object), workshop: [] },
      trees: { rattlers: { scrap: 5, owned: ["wrecker"], equipped: {} } },
    };
    const { save, notice, refund } = loadSave(9, stored(raw));
    expect(notice).toBeNull();
    expect(refund).toBe(0);
    expect(save.scrap).toBe(5);
    expect(save.career.hasEarlyDecks).toBe(false);
    expect(save.trees.rattlers.owned).toEqual(["wrecker"]);
  });

  it("a Workshop bought early keeps decks open below Corporal", () => {
    const picked = withFirstFaction(emptySave(), "brass", () => 0.5);
    const { hasEarlyDecks, ...career } = picked.career;
    expect(hasEarlyDecks).toBe(false);
    const raw = {
      ...picked,
      schema: 21,
      career: { ...career, workshop: ["brass"] },
    };
    const { save, refund } = loadSave(9, stored(raw));
    expect(refund).toBe(3);
    expect(canEditDecks(save.career, "brass")).toBe(true);
    expect(canEditDecks(picked.career, "brass")).toBe(false);
  });

  it("a deck that can't play gives way once to the one really played", () => {
    const { decks } = veteranSave();
    const broken = decks.map((d, i) =>
      i === 0 ? { ...d, cards: d.cards.slice(0, 18) } : d
    );
    const raw = at58({ decks: broken, selectedDeck: 0 });
    const { save } = loadSave(9, stored(raw));
    expect(save.selectedDeck).toBe(save.career.unlocked[0]);
    expect(readyDeck(save)).not.toBeNull();
    // The deck itself is left as it was, to be finished.
    expect(save.decks[0].cards).toHaveLength(18);
    // A slot whose faction can't build decks yet gives way too.
    const picked = withFirstFaction(emptySave(), "brass", () => 0.5);
    const closed = { ...picked, schema: 21, selectedDeck: 0 };
    expect(loadSave(9, stored(closed)).save.selectedDeck).toBe("brass");
    // A deck that can play stays, and so does any pick made since.
    const fine = loadSave(9, stored(at58({ selectedDeck: 0 }))).save;
    expect(fine.selectedDeck).toBe(0);
    const now = { ...fine, decks: broken };
    expect(loadSave(9, stored(now)).save.selectedDeck).toBe(0);
  });

  it("a battle in progress plays on", () => {
    const { match } = midBattle();
    const { save } = loadSave(9, stored(at58({ match })));
    expect(save.match).toEqual(JSON.parse(JSON.stringify(match)));
  });

  it("reads hand-edited numbers and lists for what they can be", () => {
    const raw = at58({
      trees: {
        brass: "junk",
        rattlers: {
          scrap: -40,
          owned: ["clearance-2", "clearance-2", "clearance-11", 7, null],
        },
        quiet: { scrap: "lots", owned: "clearance-5" },
        overwatch: { scrap: 1e300, owned: [] },
      },
      career: { ...(at58().career as object), workshop: ["quiet", "quiet"] },
    });
    const { save, refund } = loadSave(9, stored(raw));
    expect(refund).toBe(10 + 3);
    expect(Number.isSafeInteger(save.scrap)).toBe(true);
    expect(save.scrap).toBeGreaterThanOrEqual(0);
  });

  it("a current save with old leftovers is paid nothing for them", () => {
    const raw = { ...at58(), schema: SAVE_SCHEMA, scrap: 30 };
    const { save, notice, refund } = loadSave(9, stored(raw));
    expect(refund).toBe(0);
    expect(notice).toBeNull();
    expect(save.scrap).toBe(30);
    expect(save.trees.rattlers.owned).not.toContain("clearance-2");
  });

  it("cut-short text still gives back Scrap, refund and special cards", () => {
    const text = JSON.stringify(at58());
    const old = memory({ [SAVE_KEY]: text.slice(0, text.length - 1) });
    const { save, notice, refund } = loadSave(9, old);
    expect(notice).not.toBeNull();
    expect(refund).toBe(REFUND);
    expect(save.scrap).toBe(11 + 7 + REFUND);
    expect(save.trees.rattlers.owned).toContain("wrecker");
    // And a current one: its Scrap, no refund.
    const now = JSON.stringify({ ...veteranSave(), scrap: 77 });
    const cut = memory({ [SAVE_KEY]: now.slice(0, now.length - 1) });
    expect(loadSave(9, cut)).toMatchObject({ refund: 0, save: { scrap: 77 } });
  });

  it("a newer build's save is played and never written over", () => {
    const raw = { ...veteranSave(), schema: SAVE_SCHEMA + 1, scrap: 5 };
    const loaded = loadSave(9, stored(raw));
    expect(loaded).toMatchObject({ newer: true, writable: false, refund: 0 });
    expect(loaded.save.scrap).toBe(5);
  });
});

describe("hardpoint save: the salt (schema 24, 0.69.0)", () => {
  it("an older save loads quietly, not yet told the salt", () => {
    const old: Partial<SaveData> = {
      ...withFirstFaction(emptySave(), "brass", () => 0.5),
      schema: 23,
    };
    delete old.origin;
    const storage = memory({ [SAVE_KEY]: JSON.stringify(old) });
    const loaded = loadSave(42, storage);
    expect(loaded.notice).toBeNull();
    expect(loaded.save.schema).toBe(SAVE_SCHEMA);
    expect(loaded.save.origin).toBe(0);
    // It found its Walker in the old field, so it is told the salt once.
    expect(shouldRetellOrigin(loaded.save)).toBe(true);
  });

  it("keeps the story told, also out of damaged text", () => {
    const save = {
      ...withFirstFaction(emptySave(), "quiet", () => 0.5),
      origin: ORIGIN_REV,
    };
    const storage = memory();
    writeSave(save, storage);
    expect(loadSave(42, storage).save).toEqual(save);
    expect(shouldRetellOrigin(loadSave(42, storage).save)).toBe(false);
    const text = JSON.stringify(save).slice(0, -1);
    expect(salvageScraps(null, text).save.origin).toBe(ORIGIN_REV);
  });

  it("reads a nonsense revision as never told", () => {
    const raw = { ...emptySave(), origin: "salt" };
    expect(parseSaveSalvaging(raw)?.save.origin).toBe(0);
  });
});

describe("hardpoint save: service (schema 25, 0.80.0)", () => {
  /** A Private with contracts dealt on a Thursday and some service. */
  function served(): SaveData {
    const save = veteranSave();
    const at = Date.UTC(2026, 11, 17, 15);
    const opened: SaveData = {
      ...save,
      career: {
        ...save.career,
        ladders: { ...save.career.ladders, rattlers: rankedAt(RANK.private) },
      },
      service: { lancer: { p: 12, k: 7 }, scan: { p: 3, k: 0 } },
    };
    return parseSaveSalvaging(
      JSON.parse(
        JSON.stringify(
          loadSave(
            at,
            memory({
              [SAVE_KEY]: JSON.stringify(opened),
            })
          ).save
        )
      )
    )!.save;
  }

  it("round-trips contracts and service", () => {
    const save = served();
    expect(save.schema).toBe(SAVE_SCHEMA);
    expect(save.contracts.daily).toHaveLength(3);
    expect(save.service.lancer).toEqual({ p: 12, k: 7 });
    const again = parseSaveSalvaging(JSON.parse(JSON.stringify(save)));
    expect(again?.skipped).toBe(0);
    expect(again?.save.contracts).toEqual(save.contracts);
    expect(again?.save.service).toEqual(save.service);
  });

  it("reads an older save's as empty, with no notice", () => {
    const { contracts, service, ...rest } = served();
    expect(contracts.daily.length + Object.keys(service).length).toBe(5);
    const text = JSON.stringify({ ...rest, schema: 24 });
    const parsed = parseSaveSalvaging(JSON.parse(text));
    expect(parsed?.save.contracts).toEqual(emptySave().contracts);
    expect(parsed?.save.service).toEqual({});
    expect(parsed?.skipped).toBe(0);
    // Loading deals the day's at once (contracts are open to a Private).
    const loaded = loadSave(
      Date.UTC(2026, 11, 18),
      memory({ [SAVE_KEY]: text })
    );
    expect(loaded.notice).toBeNull();
    expect(loaded.save.contracts.daily).toHaveLength(3);
  });

  it("drops what it can't read, never the save", () => {
    const save = served();
    const raw = JSON.parse(JSON.stringify(save));
    raw.contracts = "junk";
    raw.service = { lancer: { p: "lots" }, notACard: { p: 1, k: 1 } };
    const parsed = parseSaveSalvaging(raw);
    expect(parsed?.save.contracts).toEqual(emptySave().contracts);
    expect(parsed?.save.service).toEqual({});
    expect(parsed?.save.career).toEqual(save.career);
  });
});
