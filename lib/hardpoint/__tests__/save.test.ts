import { apply, legalActions } from "../battle/engine";
import { aiBot } from "../battle/testing/bots";
import { COMMANDER_IDS } from "../commander/commanders";
import { STARTER_DECKS } from "../deck/presets";
import { startMatch } from "../match";
import {
  CORRUPT_PREFIX,
  DECK_NAME_MAX,
  SAVE_KEY,
  SAVE_SCHEMA,
  emptySave,
  loadSave,
  parseSaveSalvaging,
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

describe("hardpoint save (schema 6)", () => {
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
    expect(loaded.notice).toBe("reset");
    expect(loaded.save).toEqual({
      ...emptySave(),
      settings: save.settings,
      stats: save.stats,
      legacyBestRow: save.legacyBestRow,
    });
    expect(storage.data[`${CORRUPT_PREFIX}:7`]).toBe(cut);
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
