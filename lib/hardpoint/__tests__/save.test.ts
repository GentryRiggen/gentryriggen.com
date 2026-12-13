import { apply, legalActions } from "../battle/engine";
import { aiBot } from "../battle/testing/bots";
import { COMMANDER_IDS } from "../commander/commanders";
import { STARTER_DECKS } from "../deck/presets";
import { startMatch } from "../match";
import { RANK, newRanked, rankedAt } from "../ranked/ranks";
import {
  CORRUPT_PREFIX,
  DECK_NAME_MAX,
  SAVE_KEY,
  SAVE_SCHEMA,
  cleanDeckName,
  emptySave,
  loadSave,
  parseSaveSalvaging,
  presetSlot,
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

/** The preset decks, as a new save holds them. */
const PRESET_SLOTS = STARTER_DECKS.map((p) => ({
  name: p.name,
  cards: [...p.cards],
  record: { won: 0, lost: 0 },
}));

/** A save with a battle a few moves in: Ghost Ops against Okoro. */
function midBattle(): SaveData {
  const save = emptySave();
  const match = startMatch(77, "okoro", 1, save.decks[1].cards);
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
      // A player from before ranked: won a battle, so Private, with every
      // doctrine open.
      ranked: rankedAt(RANK.private, ["assault", "shadow", "siege"]),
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
    expect(loaded.save.ranked.rank).toBe(RANK.captain);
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
    expect(loaded.save).toEqual(emptySave());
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
    expect(loaded.notice).toBeNull();
    expect(loaded.writable).toBe(true);
    const save = loaded.save;
    expect(save.schema).toBe(SAVE_SCHEMA);
    // Reached Kessra in a run: Lieutenant, every doctrine open.
    expect(save.ranked).toEqual(
      rankedAt(RANK.lieutenant, ["assault", "shadow", "siege"])
    );
    // Everything else is as it was; the battle plays on, as practice.
    expect(save.decks).toEqual(save0120Battle.decks);
    expect(save.vs).toEqual(save0120Battle.vs);
    expect(save.stats).toEqual(save0120Battle.stats);
    expect(save.selectedDeck).toBe(1);
    expect(save.match).toEqual({ ...save0120Battle.match, mode: "practice" });
    const battle = save.match!.battle;
    expect(battle.winner).toBeNull();
    expect(apply(battle, legalActions(battle)[0]).state).toBeDefined();
    // Written back as schema 7, the ladder is kept, not worked out again.
    writeSave({ ...save, ranked: { ...save.ranked, stars: 2 } }, storage);
    const again = loadSave(10, storage).save;
    expect(again.schema).toBe(7);
    expect(again.ranked.stars).toBe(2);
  });

  it("starts a schema 6 player who never fought as a new player", () => {
    const raw = { ...JSON.parse(JSON.stringify(emptySave())), schema: 6 };
    delete raw.ranked;
    const parsed = parseSaveSalvaging(raw)!;
    expect(parsed.skipped).toBe(0);
    expect(parsed.save.ranked).toEqual(newRanked());
    expect(parsed.save.ranked.doctrines).toEqual(["assault", "shadow"]);
  });

  it("starts a schema 6 player with a win at Private, every doctrine open", () => {
    const raw = { ...JSON.parse(JSON.stringify(emptySave())), schema: 6 };
    delete raw.ranked;
    raw.stats.wins = 1;
    expect(parseSaveSalvaging(raw)!.save.ranked).toEqual(
      rankedAt(RANK.private, ["assault", "shadow", "siege"])
    );
    raw.vs.kessra = { won: 1, lost: 0 };
    expect(parseSaveSalvaging(raw)!.save.ranked.rank).toBe(RANK.lieutenant);
  });
});

describe("hardpoint save (schema 7)", () => {
  it("round-trips the ladder and a ranked battle", () => {
    const save: SaveData = {
      ...midBattle(),
      ranked: {
        rank: RANK.major,
        stars: 2,
        streak: 4,
        warlordWins: 0,
        bestRank: RANK.colonel,
        record: { won: 30, lost: 12 },
        doctrines: ["assault", "shadow", "siege"],
      },
    };
    save.match = { ...save.match!, mode: "ranked" };
    const storage = memory();
    writeSave(save, storage);
    expect(loadSave(0, storage)).toMatchObject({ save, notice: null });
  });

  it("repairs a damaged ladder from the history", () => {
    const raw = JSON.parse(JSON.stringify(midBattle()));
    raw.ranked = "junk";
    const parsed = parseSaveSalvaging(raw)!;
    expect(parsed.skipped).toBe(1);
    // 3 wins in the stats: Private.
    expect(parsed.save.ranked.rank).toBe(RANK.private);
  });

  it("clamps the ladder's numbers and keeps the doctrines its rank opens", () => {
    const raw = JSON.parse(JSON.stringify(emptySave()));
    raw.ranked = {
      rank: RANK.captain,
      stars: 9,
      streak: -2,
      bestRank: 1,
      doctrines: ["shadow", "dragons"],
    };
    const parsed = parseSaveSalvaging(raw)!;
    expect(parsed.skipped).toBe(0);
    expect(parsed.save.ranked).toEqual({
      rank: RANK.captain,
      stars: 3,
      streak: 0,
      warlordWins: 0,
      bestRank: RANK.captain,
      record: { won: 0, lost: 0 },
      doctrines: ["assault", "shadow", "siege"],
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
    expect(loaded.save.match!.decks.enemy).toHaveLength(15);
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
    expect(save.decks[1].name).toBe("Ghost Ops");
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
    expect(loaded.save).toEqual(emptySave());
    expect(loaded.writable).toBe(true);
    expect(loaded.notice).toBe("reset");
    expect(junk.data[`${CORRUPT_PREFIX}:5`]).toBe("{not json");
  });

  it("keeps the stats, settings and old best run from a save cut off mid-write", () => {
    const save: SaveData = {
      ...midBattle(),
      settings: { isQuickEnemy: true, seenHowTo: true, isChatterOn: false },
      stats: { wins: 12, losses: 5, runsStarted: 9, runsWon: 2 },
      ranked: { ...rankedAt(RANK.major, ["assault", "siege"]), stars: 2 },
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
    expect(loaded.save).toEqual({
      ...emptySave(),
      settings: save.settings,
      stats: save.stats,
      legacyBestRow: save.legacyBestRow,
      // The ladder too (its streak and record are lost).
      ranked: {
        ...rankedAt(RANK.major, ["assault", "shadow", "siege"]),
        stars: 2,
      },
    });
    expect(storage.data[`${CORRUPT_PREFIX}:7`]).toBe(cut);
  });

  it("keeps custom decks from a save cut off mid-write", () => {
    const save: SaveData = {
      ...midBattle(),
      decks: [
        { name: 'Tin "Can"', cards: ["scout", "scout"], record: NO_WINS },
        { name: "Second", cards: ["decoy"], record: NO_WINS },
        { name: "Third", cards: [], record: NO_WINS },
      ],
    };
    const text = JSON.stringify(save);
    const cut = text.slice(0, text.indexOf('"match"') + 40);
    const loaded = loadSave(7, memory({ [SAVE_KEY]: cut }));
    expect(loaded.notice).toBe("repaired");
    expect(loaded.save.decks.map((d) => [d.name, d.cards])).toEqual([
      ['Tin "Can"', ["scout", "scout"]],
      ["Second", ["decoy"]],
      ["Third", []],
    ]);
  });

  it("says the decks were reset when it can't pick them out", () => {
    const save: SaveData = {
      ...emptySave(),
      decks: [
        { name: "Mine", cards: ["scout"], record: NO_WINS },
        { name: "Lost", cards: ["decoy"], record: NO_WINS },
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
      cards: ["scout"],
    });
    expect(loaded.save.decks.slice(1)).toEqual(PRESET_SLOTS.slice(1));
  });

  it("keeps custom decks from a JSON object that isn't a save", () => {
    const decks = [
      { name: "A", cards: ["scout"], record: { won: 2, lost: 1 } },
      { name: "B", cards: ["decoy"], record: NO_WINS },
      { name: "C", cards: [], record: NO_WINS },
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
