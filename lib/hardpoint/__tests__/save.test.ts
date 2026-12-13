import { apply, legalActions } from "../battle/engine";
import save050 from "./fixtures/save-0.5.0.json";
import { newRun, startBattle } from "../run/run";
import {
  CORRUPT_PREFIX,
  SAVE_KEY,
  SAVE_SCHEMA,
  emptySave,
  loadSave,
  parseSaveSalvaging,
  writeSave,
  type SaveData,
  type StorageLike,
} from "../save";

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

/** A save mid-battle, a few moves in. */
function midBattle(): SaveData {
  let run = startBattle(newRun(5));
  let battle = run.battle!;
  for (let i = 0; i < 3; i += 1) {
    battle = apply(battle, legalActions(battle)[0]).state;
  }
  run = { ...run, battle };
  return { ...emptySave(), runsStarted: 1, run };
}

describe("hardpoint save", () => {
  it("loads a 0.5.0 save with a battle in progress, as stored, and plays on", () => {
    const text = JSON.stringify(save050);
    const storage = memory({ [SAVE_KEY]: text });
    const { save, writable, newer } = loadSave(0, storage);
    expect({ writable, newer }).toEqual({ writable: true, newer: false });
    expect(save).toEqual(save050);
    // Nothing was backed up: the save read cleanly.
    expect(Object.keys(storage.data)).toEqual([SAVE_KEY]);
    const battle = save.run!.battle!;
    expect(save.run!.phase).toBe("battle");
    const next = apply(battle, legalActions(battle)[0]);
    expect(next.state).not.toEqual(battle);
  });

  it("round-trips a run with its battle in progress exactly", () => {
    const storage = memory();
    const save = midBattle();
    expect(writeSave(save, storage)).toBe(true);
    const loaded = loadSave(0, storage);
    expect(loaded).toEqual({ save, writable: true, newer: false });
  });

  it("starts fresh when nothing is stored", () => {
    expect(loadSave(0, memory()).save).toEqual(emptySave());
  });

  it("a damaged battle drops back to the ladder and keeps the run", () => {
    const save = midBattle();
    const raw = JSON.parse(JSON.stringify(save));
    raw.run.battle.sides.enemy.board = "nope";
    const storage = memory({ [SAVE_KEY]: JSON.stringify(raw) });
    const { save: loaded, writable } = loadSave(123, storage);
    expect(loaded.run).toMatchObject({
      phase: "ladder",
      battle: null,
      deck: save.run!.deck,
      walker: save.run!.walker,
    });
    expect(writable).toBe(true);
    expect(storage.data[`${CORRUPT_PREFIX}:123`]).toBe(JSON.stringify(raw));
  });

  it("drops an unknown card but keeps the rest of the deck", () => {
    const raw = JSON.parse(JSON.stringify(midBattle()));
    raw.run.deck.push({ id: 99, unit: "dragon", guns: 0, plating: 0 });
    const parsed = parseSaveSalvaging(raw)!;
    expect(parsed.skipped).toBe(1);
    expect(parsed.save.run?.deck).toHaveLength(12);
  });

  it("re-offers rewards that can't be read", () => {
    const raw = JSON.parse(JSON.stringify(midBattle()));
    raw.run.phase = "reward";
    raw.run.battle = null;
    raw.run.rewards = [{ kind: "teleport" }];
    const parsed = parseSaveSalvaging(raw)!;
    expect(parsed.save.run?.phase).toBe("reward");
    expect(parsed.save.run?.rewards?.length).toBeGreaterThan(0);
  });

  it("clamps silly numbers instead of failing", () => {
    const raw = JSON.parse(JSON.stringify(midBattle()));
    raw.run.walker = 500;
    raw.run.deck[0].guns = 9;
    raw.best = { won: "yes", battlesWon: 40, mechsDestroyed: -3 };
    const { save } = parseSaveSalvaging(raw)!;
    expect(save.run?.walker).toBe(20);
    expect(save.run?.deck[0].guns).toBe(2);
    expect(save.best).toEqual({ won: false, battlesWon: 6, mechsDestroyed: 0 });
  });

  it("never overwrites a newer build's save, or unreadable text", () => {
    const newer = { ...midBattle(), schema: SAVE_SCHEMA + 1 };
    expect(
      loadSave(0, memory({ [SAVE_KEY]: JSON.stringify(newer) }))
    ).toMatchObject({ writable: false, newer: true });
    const junk = memory({ [SAVE_KEY]: "{not json" });
    const loaded = loadSave(5, junk);
    expect(loaded.save).toEqual(emptySave());
    expect(loaded.writable).toBe(true);
    expect(junk.data[`${CORRUPT_PREFIX}:5`]).toBe("{not json");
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

  it("reads as unseen from a 0.4 save without it, with nothing to back up", () => {
    const old = JSON.parse(JSON.stringify(midBattle()));
    old.settings = { isQuickEnemy: true };
    const storage = memory({ [SAVE_KEY]: JSON.stringify(old) });
    const loaded = loadSave(9, storage);
    expect(loaded.save.settings).toEqual({
      isQuickEnemy: true,
      seenHowTo: false,
    });
    expect(loaded.writable).toBe(true);
    expect(storage.data[`${CORRUPT_PREFIX}:9`]).toBeUndefined();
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
