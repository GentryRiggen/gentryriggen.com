import { enterFight, mapRun } from "../run/testing/runs";
import { apply, legalActions } from "../battle/engine";
import { aiBot, playGame } from "../battle/testing/bots";
import save050 from "./fixtures/save-0.5.0.json";
import save060 from "./fixtures/save-0.6.0.json";
import save080 from "./fixtures/save-0.8.0.json";
import save090 from "./fixtures/save-0.9.0.json";
import save0100 from "./fixtures/save-0.10.0.json";
import { NO_PERKS } from "../battle/perks";
import { COMMANDERS } from "../run/commanders";
import { legacyMap } from "../run/map";
import { perksOf } from "../run/modules";
import {
  finishBattle,
  foeAt,
  newRun,
  takeModule,
  takeReward,
  upgradeTracks,
} from "../run/run";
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

/**
 * What a schema 2 save (0.7.0 to 0.8.0) reads as: the same, with no mech
 * jammed or overcharged and empty discard piles.
 */
function migratedFrom2(stored: unknown): SaveData {
  const save = JSON.parse(JSON.stringify(stored));
  save.settings = { isChatterOn: true, ...save.settings };
  const battle = save.run.battle;
  for (const side of [battle.sides.player, battle.sides.enemy]) {
    side.board = side.board.map((m: object | null) =>
      m ? { ...m, jammed: false, boost: 0 } : null
    );
    side.discard = [];
  }
  return migratedFrom3(save);
}

/**
 * What a schema 3 save (0.9.0) reads as: no modules on the run; a battle in
 * progress gets the perks of its sides' modules (none for the player, the
 * commander's innate ones) and nothing fired yet. A Scrap Shield on a Walker
 * already hit is spent.
 */
function migratedFrom3(stored: unknown): SaveData {
  const save = JSON.parse(JSON.stringify(stored));
  save.schema = SAVE_SCHEMA;
  save.run.modules = [];
  save.run.moduleOffer = null;
  const battle = save.run.battle;
  const fill = {
    player: NO_PERKS,
    enemy: perksOf(COMMANDERS[save.run.stage].modules),
  };
  for (const side of ["player", "enemy"] as const) {
    const s = battle.sides[side];
    const perks = fill[side];
    s.perks = perks;
    s.shield = s.walker < s.walkerMax ? 0 : perks.walkerShield;
    s.hasFired = false;
    s.watchLane = perks.intel ? battle.seed % 3 : null;
  }
  return migratedFrom4(save);
}

/**
 * What a schema 4 save (0.10.0) reads as: the run carries on along the
 * 0.10.0 ladder as a map, at the same place (one node a row, the path so
 * far all 0s); a best run's rows are its battles won.
 */
function migratedFrom4(stored: unknown): SaveData {
  const save = JSON.parse(JSON.stringify(stored));
  save.schema = SAVE_SCHEMA;
  if (save.best) {
    save.best.rows = save.best.won ? 6 : save.best.battlesWon;
  }
  const run = save.run;
  if (run) {
    if (run.phase === "ladder") run.phase = "map";
    const length =
      run.phase === "battle"
        ? run.stage + 1
        : run.phase === "over"
          ? run.result === "won"
            ? 6
            : run.stage + 1
          : run.stage;
    run.map = legacyMap();
    run.path = Array.from({ length }, () => 0);
    run.event = null;
  }
  return save;
}

/**
 * What a schema 1 save (0.4.0 to 0.6.0) reads as: the same, with no Legs on
 * any card or mech and no mech moved (then on as schema 2).
 */
function migrated(stored: unknown): SaveData {
  const save = JSON.parse(JSON.stringify(stored));
  // Commander chatter came in 0.8.0: on unless turned off.
  save.settings = { ...save.settings, isChatterOn: true };
  const noLegs = (c: object) => ({ ...c, legs: 0 });
  save.run.deck = save.run.deck.map(noLegs);
  const battle = save.run.battle;
  for (const side of [battle.sides.player, battle.sides.enemy]) {
    side.deck = side.deck.map(noLegs);
    side.hand = side.hand.map(noLegs);
    side.board = side.board.map((m: object | null) =>
      m ? { ...m, legs: 0, hasMoved: false } : null
    );
  }
  return migratedFrom2(save);
}

/** A save mid-battle, a few moves in. */
function midBattle(): SaveData {
  let run = enterFight(mapRun(5));
  let battle = run.battle!;
  for (let i = 0; i < 3; i += 1) {
    battle = apply(battle, legalActions(battle)[0]).state;
  }
  run = { ...run, battle };
  return { ...emptySave(), runsStarted: 1, run };
}

/** A save on the reward pick, just after winning the first battle. */
function onReward(): SaveData {
  const run = enterFight(mapRun(8));
  const battle = JSON.parse(JSON.stringify(run.battle));
  battle.winner = "player";
  battle.sides.enemy.walker = 0;
  return {
    ...emptySave(),
    runsStarted: 1,
    run: finishBattle({ ...run, battle }),
  };
}

describe("hardpoint save", () => {
  it("rolls again a stored upgrade that can't be taken (a Decoy, a maxed track)", () => {
    const save = onReward();
    const raw = JSON.parse(JSON.stringify(save));
    const decoy = raw.run.deck.find(
      (c: { unit: string }) => c.unit === "decoy"
    );
    const brawler = raw.run.deck.find(
      (c: { unit: string }) => c.unit === "brawler"
    );
    brawler.guns = 2;
    raw.run.rewards = [
      { kind: "upgrade", cardId: decoy.id, track: "guns" },
      { kind: "upgrade", cardId: brawler.id, track: "guns" },
      { kind: "recruit", units: ["scout", "lancer", "spotter"] },
    ];
    const { save: loaded } = loadSave(
      0,
      memory({ [SAVE_KEY]: JSON.stringify(raw) })
    );
    const run = loaded.run!;
    expect(run.phase).toBe("reward");
    run.rewards!.forEach((r, index) => {
      if (r.kind === "upgrade") {
        const card = run.deck.find((c) => c.id === r.cardId)!;
        expect(upgradeTracks(card)).toContain(r.track);
      }
      const unit = r.kind === "recruit" ? r.units[0] : undefined;
      // Every offer can be taken: "Take it" always moves on.
      expect(takeReward(run, { index, unit }).phase).toBe("map");
    });
  });

  it("loads a 0.5.0 save with a battle in progress, as stored, and plays on", () => {
    const text = JSON.stringify(save050);
    const storage = memory({ [SAVE_KEY]: text });
    const { save, writable, newer } = loadSave(0, storage);
    expect({ writable, newer }).toEqual({ writable: true, newer: false });
    expect(save).toEqual(migrated(save050));
    // Nothing was backed up: the save read cleanly.
    expect(Object.keys(storage.data)).toEqual([SAVE_KEY]);
    const battle = save.run!.battle!;
    expect(save.run!.phase).toBe("battle");
    const next = apply(battle, legalActions(battle)[0]);
    expect(next.state).not.toEqual(battle);
  });

  it("migrates a 0.6.0 save with a run and a battle in progress, and plays on", () => {
    const text = JSON.stringify(save060);
    const storage = memory({ [SAVE_KEY]: text });
    const { save, writable, newer, notice } = loadSave(0, storage);
    expect({ writable, newer, notice }).toEqual({
      writable: true,
      newer: false,
      notice: null,
    });
    expect(save).toEqual(migrated(save060));
    // A clean migration backs nothing up.
    expect(Object.keys(storage.data)).toEqual([SAVE_KEY]);
    const run = save.run!;
    expect(run.phase).toBe("battle");
    expect(run.deck.some((c) => c.guns > 0)).toBe(true);
    const battle = run.battle!;
    expect(battle.sides.player.board.some(Boolean)).toBe(true);
    // Plays on to the end with the new rules.
    const { winner } = playGame(battle, { player: aiBot, enemy: aiBot });
    expect(winner).not.toBeNull();
    // Written back as the current schema, it reads back the same.
    expect(writeSave(save, storage)).toBe(true);
    expect(loadSave(0, storage).save).toEqual(save);
  });

  it("migrates a 0.8.0 (schema 2) save mid-battle, and plays on with orders", () => {
    const text = JSON.stringify(save080);
    const storage = memory({ [SAVE_KEY]: text });
    const { save, writable, newer, notice } = loadSave(0, storage);
    expect({ writable, newer, notice }).toEqual({
      writable: true,
      newer: false,
      notice: null,
    });
    expect(save).toEqual(migratedFrom2(save080));
    expect(Object.keys(storage.data)).toEqual([SAVE_KEY]);
    const run = save.run!;
    expect(run.phase).toBe("battle");
    expect(run.deck.some((c) => c.legs > 0)).toBe(true);
    // An order recruited now joins the old deck, and the battle plays on.
    const battle = run.battle!;
    battle.sides.player.hand.push({
      uid: 999,
      unit: "scan",
      guns: 0,
      plating: 0,
      legs: 0,
    });
    const scan = legalActions(battle).find((a) => a.type === "order");
    expect(scan).toBeDefined();
    const after = apply(battle, scan!).state;
    expect(after.sides.player.discard.map((c) => c.unit)).toEqual(["scan"]);
    const { winner } = playGame(after, { player: aiBot, enemy: aiBot });
    expect(winner).not.toBeNull();
  });

  it("migrates a 0.9.0 (schema 3) save mid-battle, and plays on with modules", () => {
    const text = JSON.stringify(save090);
    const storage = memory({ [SAVE_KEY]: text });
    const { save, writable, newer, notice } = loadSave(0, storage);
    expect({ writable, newer, notice }).toEqual({
      writable: true,
      newer: false,
      notice: null,
    });
    expect(save).toEqual(migratedFrom3(save090));
    expect(Object.keys(storage.data)).toEqual([SAVE_KEY]);
    const run = save.run!;
    expect(run.phase).toBe("battle");
    expect(run.modules).toEqual([]);
    // The Warlord's Scrap Shield comes with her, already spent: her Walker
    // was hit before the save.
    const enemy = run.battle!.sides.enemy;
    expect(enemy.walker).toBeLessThan(enemy.walkerMax);
    expect(enemy.perks.walkerShield).toBe(1);
    expect(enemy.shield).toBe(0);
    const { winner, state } = playGame(run.battle!, {
      player: aiBot,
      enemy: aiBot,
    });
    expect(winner).not.toBeNull();
    // Winning it goes on as a 0.10.0 run would.
    const done = finishBattle({ ...run, battle: state });
    expect(done.phase).toBe("over");
    // Written back as the current schema, it reads back the same.
    expect(writeSave(save, storage)).toBe(true);
    expect(loadSave(0, storage).save).toEqual(save);
  });

  it("migrates a 0.10.0 (schema 4) save mid-battle onto the ladder as a map, and plays on", () => {
    const text = JSON.stringify(save0100);
    const storage = memory({ [SAVE_KEY]: text });
    const { save, writable, newer, notice } = loadSave(0, storage);
    expect({ writable, newer, notice }).toEqual({
      writable: true,
      newer: false,
      notice: null,
    });
    expect(save).toEqual(migratedFrom4(save0100));
    expect(Object.keys(storage.data)).toEqual([SAVE_KEY]);
    const run = save.run!;
    // Battle 4 of the 0.10.0 ladder: Colonel Harrow, elite, on row 4.
    expect(run).toMatchObject({
      phase: "battle",
      stage: 3,
      path: [0, 0, 0, 0],
    });
    expect(run.map).toEqual(legacyMap());
    expect(run.modules).toEqual(save0100.run.modules);
    expect(run.deck).toEqual(save0100.run.deck);
    expect(run.walker).toBe(save0100.run.walker);
    const harrow = foeAt(run);
    expect(harrow).toMatchObject({ id: "harrow", isElite: true, walker: 17 });
    expect(run.battle!.sides.enemy.walkerMax).toBe(17);
    expect(run.battle).toEqual(save0100.run.battle);
    // It plays on: win this one, the elite module pick, then the rest of
    // the ladder, Varga and the Warlord.
    const { state } = playGame(run.battle!, { player: aiBot, enemy: aiBot });
    const done = finishBattle({
      ...run,
      battle: { ...state, winner: "player" },
    });
    expect(done).toMatchObject({ phase: "reward", stage: 4 });
    const picked = takeReward(done, { index: 0, unit: "scout" });
    expect(picked.phase).toBe("module");
    const onMap = takeModule(picked, picked.moduleOffer![0]);
    expect(onMap).toMatchObject({ phase: "map", stage: 4 });
    const varga = enterFight(onMap);
    expect(foeAt(varga).id).toBe("varga");
    // Written back as schema 5, it reads back the same.
    expect(writeSave(save, storage)).toBe(true);
    expect(loadSave(0, storage).save).toEqual(save);
  });

  it("carries a 0.10.0 run on from the ladder, a reward or a module pick", () => {
    for (const [phase, stage, length] of [
      ["ladder", 3, 3],
      ["reward", 2, 2],
      ["module", 2, 2],
      ["over", 3, 4],
    ] as const) {
      const stored = JSON.parse(JSON.stringify(save0100));
      stored.run.phase = phase;
      stored.run.stage = stage;
      stored.run.battle = null;
      if (phase === "over") stored.run.result = "lost";
      if (phase === "module") stored.run.moduleOffer = ["deepHand"];
      if (phase === "reward") {
        stored.run.rewards = [{ kind: "repair", amount: 8 }];
      }
      const { save, notice } = loadSave(
        0,
        memory({ [SAVE_KEY]: JSON.stringify(stored) })
      );
      expect({ phase, notice }).toEqual({ phase, notice: null });
      const run = save.run!;
      expect(run.phase).toBe(phase === "ladder" ? "map" : phase);
      expect(run.path).toEqual(Array.from({ length }, () => 0));
      expect(run.map.isLegacy).toBe(true);
    }
  });

  it("round-trips a map mid-run: an event's outcome and a depot", () => {
    const base = mapRun(606);
    const index = base.map.rows[0].length - 1;
    const rows = base.map.rows.map((row, r) =>
      r === 1
        ? row.map((n) => ({
            kind: "event" as const,
            next: n.next,
            event: "wreck" as const,
          }))
        : row
    );
    const event: SaveData = {
      ...emptySave(),
      run: {
        ...base,
        map: { rows },
        stage: 1,
        path: [index, rows[0][index].next[0]],
        phase: "event",
        event: {
          id: "wreck",
          outcome: {
            choice: 0,
            hullFrom: 20,
            hullTo: 20,
            maxHull: 0,
            added: [],
            removed: [],
            upgraded: { cardId: 6, track: "plating" },
            then: "map",
          },
        },
      },
    };
    const storage = memory();
    writeSave(event, storage);
    expect(loadSave(0, storage)).toMatchObject({ save: event, notice: null });
    const depot: SaveData = {
      ...emptySave(),
      run: { ...event.run!, phase: "depot", event: null },
    };
    writeSave(depot, storage);
    expect(loadSave(0, storage)).toMatchObject({ save: depot, notice: null });
  });

  it("a damaged map or path puts the run on the ladder, keeping everything else", () => {
    const save = midBattle();
    for (const damage of [
      (r: { map: { rows: unknown[] } }) => (r.map.rows[2] = "x" as unknown),
      (r: { path: number[] }) => (r.path = [7]),
      (r: { map: { rows: { kind: string }[][] } }) =>
        (r.map.rows[5][0].kind = "depot"),
    ]) {
      const raw = JSON.parse(JSON.stringify(save));
      damage(raw.run);
      const { save: loaded, notice } = loadSave(
        1,
        memory({ [SAVE_KEY]: JSON.stringify(raw) })
      );
      expect(notice).toBe("repaired");
      expect(loaded.run).toMatchObject({
        map: legacyMap(),
        path: [0],
        phase: "battle",
        deck: save.run!.deck,
      });
    }
  });

  it("an event whose choice can't be read moves on; one never chosen opens again", () => {
    const base = mapRun(17);
    const rows = base.map.rows.map((row, r) =>
      r === 0 || r === 5
        ? row
        : row.map((n) => ({
            kind: "event" as const,
            next: n.next,
            event: "distress" as const,
          }))
    );
    const run = {
      ...base,
      map: { rows },
      stage: 1,
      path: [0, rows[0][0].next[0]],
      phase: "event",
      event: { id: "distress", outcome: { choice: 9 } },
    };
    const chosen = parseSaveSalvaging({ ...emptySave(), run })!;
    expect(chosen.skipped).toBe(1);
    expect(chosen.save.run).toMatchObject({
      phase: "map",
      stage: 2,
      event: null,
    });
    const missing = parseSaveSalvaging({
      ...emptySave(),
      run: { ...run, event: null },
    })!;
    expect(missing.save.run).toMatchObject({
      phase: "event",
      stage: 1,
      event: { id: "distress", outcome: null },
    });
  });

  it("keeps the Warlord's Scrap Shield up when a 0.9.0 save has her Walker unhit", () => {
    const stored = JSON.parse(JSON.stringify(save090));
    const enemy = stored.run.battle.sides.enemy;
    enemy.walker = enemy.walkerMax;
    const { save } = loadSave(
      0,
      memory({ [SAVE_KEY]: JSON.stringify(stored) })
    );
    expect(save).toEqual(migratedFrom3(stored));
    const migratedEnemy = save.run!.battle!.sides.enemy;
    expect(migratedEnemy.perks.walkerShield).toBe(1);
    expect(migratedEnemy.shield).toBe(1);
  });

  it("round-trips modules and a module pick", () => {
    const run = newRun(31);
    expect(run.phase).toBe("module");
    const save: SaveData = { ...emptySave(), run };
    const storage = memory({});
    writeSave(save, storage);
    expect(loadSave(0, storage).save).toEqual(save);
    const fitted = takeModule(run, run.moduleOffer![0]);
    const battle = enterFight(fitted);
    const withBattle: SaveData = { ...emptySave(), run: battle };
    writeSave(withBattle, storage);
    expect(loadSave(0, storage).save).toEqual(withBattle);
  });

  it("drops unknown modules and re-offers a damaged module pick", () => {
    const run = newRun(31);
    const storage = memory({
      [SAVE_KEY]: JSON.stringify({
        ...emptySave(),
        run: {
          ...run,
          modules: ["hotBarrels", "laserSword", "hotBarrels"],
          moduleOffer: ["nope"],
        },
      }),
    });
    const { save, notice } = loadSave(0, storage);
    expect(notice).toBe("repaired");
    expect(save.run!.modules).toEqual(["hotBarrels"]);
    expect(save.run!.phase).toBe("module");
    expect(save.run!.moduleOffer!.length).toBeGreaterThan(0);
    expect(save.run!.moduleOffer).not.toContain("hotBarrels");
  });

  it("round-trips orders in the deck, the hand, the discard and a jam", () => {
    const save = midBattle();
    const run = save.run!;
    run.deck.push({ id: 99, unit: "barrage", guns: 0, plating: 0, legs: 0 });
    run.nextCardId = 100;
    const battle = run.battle!;
    battle.sides.player.hand.push({
      uid: 500,
      unit: "emp",
      guns: 0,
      plating: 0,
      legs: 0,
    });
    battle.sides.enemy.discard.push({
      uid: 501,
      unit: "overcharge",
      guns: 0,
      plating: 0,
      legs: 0,
    });
    const slot = battle.sides.player.board.findIndex(Boolean);
    const board = battle.sides.player.board;
    if (slot >= 0) board[slot] = { ...board[slot]!, jammed: true, boost: 2 };
    const storage = memory();
    writeSave(save, storage);
    expect(loadSave(0, storage)).toMatchObject({ save, notice: null });
  });

  it("drops upgrades stored on an order, and offers orders in a recruit", () => {
    const save = onReward();
    const raw = JSON.parse(JSON.stringify(save));
    raw.run.deck.push({ id: 77, unit: "emp", guns: 2, plating: 1, legs: 1 });
    raw.run.rewards = [{ kind: "recruit", units: ["scout", "barrage"] }];
    const { save: loaded } = loadSave(
      0,
      memory({ [SAVE_KEY]: JSON.stringify(raw) })
    );
    const emp = loaded.run!.deck.find((c) => c.id === 77)!;
    expect(emp).toEqual({ id: 77, unit: "emp", guns: 0, plating: 0, legs: 0 });
    expect(upgradeTracks(emp)).toEqual([]);
    expect(loaded.run!.rewards).toEqual([
      { kind: "recruit", units: ["scout", "barrage"] },
    ]);
  });

  it("round-trips a run with Legs and a mech that has moved", () => {
    const save = midBattle();
    const run = save.run!;
    run.deck[0] = { ...run.deck[0], legs: 1 };
    const board = run.battle!.sides.player.board;
    const slot = board.findIndex(Boolean);
    if (slot >= 0) board[slot] = { ...board[slot]!, legs: 1, hasMoved: true };
    const storage = memory();
    writeSave(save, storage);
    expect(loadSave(0, storage).save).toEqual(save);
  });

  it("round-trips a run with its battle in progress exactly", () => {
    const storage = memory();
    const save = midBattle();
    expect(writeSave(save, storage)).toBe(true);
    const loaded = loadSave(0, storage);
    expect(loaded).toEqual({
      save,
      writable: true,
      newer: false,
      notice: null,
    });
  });

  it("starts fresh when nothing is stored", () => {
    expect(loadSave(0, memory()).save).toEqual(emptySave());
  });

  it("a damaged battle starts again at the same stop and keeps the run", () => {
    const save = midBattle();
    const raw = JSON.parse(JSON.stringify(save));
    raw.run.battle.sides.enemy.board = "nope";
    const storage = memory({ [SAVE_KEY]: JSON.stringify(raw) });
    const { save: loaded, writable, notice } = loadSave(123, storage);
    expect(notice).toBe("repaired");
    expect(loaded.run).toMatchObject({
      phase: "battle",
      deck: save.run!.deck,
      walker: save.run!.walker,
      map: save.run!.map,
      path: save.run!.path,
    });
    expect(loaded.run!.battle!.round).toBe(1);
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
    raw.run.stage = 1;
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
    expect(save.best).toEqual({
      won: false,
      battlesWon: 6,
      mechsDestroyed: 0,
      rows: 6,
    });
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

  it("keeps the best run, counts and settings from a save cut off mid-write", () => {
    const save = {
      ...midBattle(),
      settings: { isQuickEnemy: true, seenHowTo: true, isChatterOn: false },
      best: { won: false, battlesWon: 4, mechsDestroyed: 17 },
      runsStarted: 9,
      runsWon: 2,
    };
    const text = JSON.stringify(save);
    // Truncated inside the run: not JSON any more.
    const cut = text.slice(0, text.indexOf('"run"') + 40);
    const storage = memory({ [SAVE_KEY]: cut });
    const loaded = loadSave(7, storage);
    expect(loaded.notice).toBe("reset");
    expect(loaded.save).toEqual({
      ...emptySave(),
      settings: { isQuickEnemy: true, seenHowTo: true, isChatterOn: false },
      best: { won: false, battlesWon: 4, mechsDestroyed: 17, rows: 4 },
      runsStarted: 9,
      runsWon: 2,
    });
    expect(storage.data[`${CORRUPT_PREFIX}:7`]).toBe(cut);
  });

  it("keeps the best run from a JSON save it can't read as one", () => {
    const storage = memory({
      [SAVE_KEY]: JSON.stringify({
        v: 7,
        best: { won: true, battlesWon: 6, mechsDestroyed: 30 },
        runsWon: 1,
      }),
    });
    const loaded = loadSave(1, storage);
    expect(loaded.notice).toBe("reset");
    expect(loaded.save.best).toEqual({
      won: true,
      battlesWon: 6,
      mechsDestroyed: 30,
      rows: 6,
    });
    expect(loaded.save.runsWon).toBe(1);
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

  it("reads as unseen from a 0.4 save without it, with nothing to back up", () => {
    const old = JSON.parse(JSON.stringify(midBattle()));
    old.settings = { isQuickEnemy: true };
    const storage = memory({ [SAVE_KEY]: JSON.stringify(old) });
    const loaded = loadSave(9, storage);
    expect(loaded.save.settings).toEqual({
      isQuickEnemy: true,
      seenHowTo: false,
      isChatterOn: true,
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

describe("the Commander chatter setting", () => {
  it("starts on", () => {
    expect(emptySave().settings.isChatterOn).toBe(true);
  });

  it("reads as on from a 0.7 save without it, with nothing to back up", () => {
    const old = JSON.parse(JSON.stringify(midBattle()));
    old.settings = { isQuickEnemy: false, seenHowTo: true };
    const storage = memory({ [SAVE_KEY]: JSON.stringify(old) });
    const loaded = loadSave(3, storage);
    expect(loaded.save.settings.isChatterOn).toBe(true);
    expect(loaded.notice).toBeNull();
    expect(storage.data[`${CORRUPT_PREFIX}:3`]).toBeUndefined();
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
