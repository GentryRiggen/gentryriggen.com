import {
  BACKUPS_KEPT,
  CORRUPT_PREFIX,
  LEGACY_WALK_SEEN_KEY,
  MAX_CHALLENGE_STARS,
  MAX_FOUND_PER_SHIP,
  SAVE_KEY,
  SAVE_VERSION,
  SAVE_SHIP_IDS,
  emptySave,
  foundOf,
  hasWalked,
  liveryOf,
  loadSave,
  loadSaveResult,
  parseSaveSalvaging,
  persistSave,
  ramAimOf,
  rammerOf,
  shipOf,
  starsOf,
  whatIfOf,
  withFound,
  withLivery,
  withRamAim,
  withRammer,
  withShip,
  withStars,
  withWalked,
  withStoredFound,
  withStoredStars,
  withWhatIf,
  peopleModeOf,
  withPeopleMode,
  writeSave,
  wreckOf,
} from "../save";
import { SHIP_IDS, getShip } from "../ships";
import { resolveLivery } from "../ships/types";
import { FINISHER_SPOT } from "../sim/run";

class MemoryStorage {
  data = new Map<string, string>();
  failWrites = false;
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    if (this.failWrites) throw new Error("quota");
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
  backups() {
    return [...this.data.keys()].filter(
      (k) => k.startsWith(CORRUPT_PREFIX) && !k.endsWith(":index")
    );
  }
}

const NOW = new Date(2026, 10, 20, 12).getTime();

describe("save", () => {
  it("round-trips a save", () => {
    const storage = new MemoryStorage();
    const save = {
      ...emptySave(),
      settings: { sound: false, camera: "bridge" as const },
      seen: { realNight: true, endings: ["sank" as const] },
      lastWhatIf: ["bow-1", "bow-2"],
    };
    expect(writeSave(save, storage)).toBe(true);
    expect(loadSave(NOW, storage)).toEqual(save);
  });

  it("keeps the bathroom's surprises, joined with another tab's", () => {
    const storage = new MemoryStorage();
    writeSave({ ...emptySave(), surprises: ["cat", "shark"] }, storage);
    const { save } = persistSave(
      { ...emptySave(), surprises: ["cat", "toilet"] },
      storage,
      0
    );
    expect([...(save.surprises ?? [])].sort()).toEqual([
      "cat",
      "shark",
      "toilet",
    ]);
    expect(loadSave(NOW, storage).surprises).toHaveLength(3);
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({ ...emptySave(), surprises: ["cat", 7, "cat", "<b>"] })
    );
    expect(loadSave(NOW, storage).surprises).toEqual(["cat"]);
  });

  it("keeps Bath time's plastic (1.70), and drops a broken one", () => {
    const storage = new MemoryStorage();
    writeSave({ ...emptySave(), filament: "gold" }, storage);
    expect(loadSave(NOW, storage).filament).toBe("gold");
    for (const bad of [7, "<b>", ""]) {
      storage.setItem(
        SAVE_KEY,
        JSON.stringify({ ...emptySave(), filament: bad })
      );
      expect(loadSave(NOW, storage)).toEqual(emptySave());
    }
  });

  it("keeps Bath time's 2D switch (1.95), and drops a broken one", () => {
    const storage = new MemoryStorage();
    const save = emptySave();
    save.settings.bathFlat = true;
    writeSave(save, storage);
    expect(loadSave(NOW, storage).settings.bathFlat).toBe(true);
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        ...emptySave(),
        settings: { ...emptySave().settings, bathFlat: "yes" },
      })
    );
    expect(loadSave(NOW, storage)).toEqual(emptySave());
  });

  it("starts fresh when nothing is saved or storage is missing", () => {
    expect(loadSaveResult(NOW, new MemoryStorage())).toEqual({
      save: emptySave(),
      writable: true,
      newer: false,
    });
    expect(loadSaveResult(NOW, null).writable).toBe(false);
    expect(writeSave(emptySave(), null)).toBe(false);
  });

  it("defaults unknown values and keeps the rest", () => {
    const parsed = parseSaveSalvaging({
      v: 1,
      settings: { sound: "yes", camera: "drone" },
      seen: { realNight: true, endings: ["sank", "exploded", "sank", 4] },
      lastWhatIf: ["a", "a", 3, "", "b"],
    });
    expect(parsed?.save).toEqual({
      v: 4,
      settings: { sound: true, camera: "orbit" },
      seen: { realNight: true, endings: ["sank"] },
      lastWhatIf: ["a", "b"],
    });
  });

  it("keeps the people choice, and an older save's", () => {
    const again = (save: object) =>
      parseSaveSalvaging(JSON.parse(JSON.stringify(save)))!.save;
    // Never chosen (every save before 1.77, and most since): everybody.
    const old = parseSaveSalvaging({ v: 4, settings: { sound: false } })!.save;
    expect(peopleModeOf(old)).toBe("everyone");
    // Turned off in 1.77: still off.
    const off77 = again({ v: 4, settings: { people: false } });
    expect(peopleModeOf(off77)).toBe("off");
    for (const mode of ["off", "boats", "splash", "everyone"] as const) {
      const chosen = withPeopleMode(old, mode);
      expect(chosen.settings.sound).toBe(false);
      const back = again(chosen);
      expect(peopleModeOf(back)).toBe(mode);
      expect(withPeopleMode(back, "everyone")).toEqual(old);
    }
    expect(withPeopleMode(old, "off").settings.people).toBe(false);
    // Anything else is no choice.
    const odd = parseSaveSalvaging({ v: 4, settings: { people: 0 } })!.save;
    expect(peopleModeOf(odd)).toBe("everyone");
  });

  it("shows nobody on a war grave until asked, and remembers", () => {
    const again = (save: object) =>
      parseSaveSalvaging(JSON.parse(JSON.stringify(save)))!.save;
    const save = emptySave();
    for (const id of ["arizona", "lexington", "fitzgerald"] as const)
      expect(peopleModeOf(save, id)).toBe("off");
    expect(peopleModeOf(save, "titanic")).toBe("everyone");
    const asked = again(withPeopleMode(save, "everyone", "arizona"));
    expect(peopleModeOf(asked, "arizona")).toBe("everyone");
    // The others' choice is their own, both ways.
    const off = withPeopleMode(asked, "off", "titanic");
    expect(peopleModeOf(off, "titanic")).toBe("off");
    expect(peopleModeOf(off, "arizona")).toBe("everyone");
    const back = withPeopleMode(off, "off", "arizona");
    expect(peopleModeOf(back, "arizona")).toBe("off");
    expect(peopleModeOf(back, "titanic")).toBe("off");
  });

  it("fills in missing sections", () => {
    expect(parseSaveSalvaging({ v: 1 })?.save).toEqual(emptySave());
  });

  it("rejects what is not a save at all", () => {
    expect(parseSaveSalvaging(null)).toBeNull();
    expect(parseSaveSalvaging([])).toBeNull();
    expect(parseSaveSalvaging({ v: "1" })).toBeNull();
    expect(parseSaveSalvaging({ settings: {} })).toBeNull();
  });

  it("copies an unreadable save aside and starts fresh", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, "{not json");
    const result = loadSaveResult(NOW, storage);
    expect(result.save).toEqual(emptySave());
    expect(result.writable).toBe(true);
    expect(storage.backups()).toHaveLength(1);
    expect(storage.getItem(SAVE_KEY)).toBe("{not json");
  });

  it("does not become writable when the backup fails", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, "{not json");
    storage.failWrites = true;
    const result = loadSaveResult(NOW, storage);
    expect(result.writable).toBe(false);
    expect(storage.getItem(SAVE_KEY)).toBe("{not json");
  });

  it("keeps only the last few backups and never repeats one", () => {
    const storage = new MemoryStorage();
    for (let i = 0; i < BACKUPS_KEPT + 2; i++) {
      storage.setItem(SAVE_KEY, `broken ${i}`);
      loadSaveResult(NOW + i, storage);
    }
    expect(storage.backups()).toHaveLength(BACKUPS_KEPT);
    loadSaveResult(NOW + 99, storage);
    expect(storage.backups()).toHaveLength(BACKUPS_KEPT);
  });

  it("plays a newer build's save without writing over it", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({ v: 5, settings: { sound: false }, extra: true })
    );
    const result = loadSaveResult(NOW, storage);
    expect(result.newer).toBe(true);
    expect(result.writable).toBe(false);
    expect(result.save.settings.sound).toBe(false);
    expect(storage.backups()).toHaveLength(0);
  });

  it("never throws when reading or writing throws", () => {
    const broken = {
      getItem() {
        throw new Error("denied");
      },
      setItem() {
        throw new Error("denied");
      },
    };
    expect(loadSaveResult(NOW, broken).writable).toBe(false);
    expect(writeSave(emptySave(), broken)).toBe(false);
  });
});

describe("save: ships (1.1)", () => {
  /** A save as 1.0 wrote it: no ship, the Titanic's ids in lastWhatIf. */
  const V1 = {
    v: 1,
    settings: { sound: true, camera: "orbit" },
    seen: { realNight: true, endings: ["broke-in-two"] },
    lastWhatIf: ["br6", "br5"],
  };

  it("reads a 1.0 save as the Titanic's, its What if? still hers", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, JSON.stringify(V1));
    const { save, writable } = loadSaveResult(NOW, storage);
    expect(writable).toBe(true);
    expect(save.ship).toBeUndefined();
    expect(shipOf(save)).toBe("titanic");
    expect(whatIfOf(save, "titanic")).toEqual({ ids: ["br6", "br5"] });
    // The Titanic's ids never reach the Lusitania's editor.
    expect(whatIfOf(save, "lusitania")).toEqual({ ids: [] });
  });

  it("keeps a Lusitania What if? under her own name", () => {
    const v1 = parseSaveSalvaging(V1)!.save;
    const next = withWhatIf({ ...v1, ship: "lusitania" }, "lusitania", {
      ids: ["turbine"],
      portholesOpen: false,
    });
    expect(next.lastWhatIf).toEqual(["br6", "br5"]);
    expect(next.whatIfByShip).toEqual({
      lusitania: { ids: ["turbine"], portholesOpen: false },
    });
    const storage = new MemoryStorage();
    writeSave(next, storage);
    const back = loadSave(NOW, storage);
    expect(back).toEqual(next);
    expect(shipOf(back)).toBe("lusitania");
    expect(whatIfOf(back, "lusitania")).toEqual({
      ids: ["turbine"],
      portholesOpen: false,
    });
    // The Titanic's What if? still goes where 1.0 kept it.
    expect(withWhatIf(back, "titanic", { ids: ["hold1"] }).lastWhatIf).toEqual([
      "hold1",
    ]);
  });

  it("drops unknown ships and bad entries", () => {
    const parsed = parseSaveSalvaging({
      ...V1,
      ship: "mary-rose",
      whatIfByShip: {
        "mary-rose": { ids: ["x"] },
        titanic: { ids: ["br6"] },
        lusitania: { ids: ["br1", 4, "br1"], portholesOpen: "no" },
      },
    })!.save;
    expect(parsed.ship).toBeUndefined();
    expect(parsed.whatIfByShip).toEqual({ lusitania: { ids: ["br1"] } });
    expect(
      parseSaveSalvaging({ ...V1, whatIfByShip: { "mary-rose": {} } })!.save
        .whatIfByShip
    ).toBeUndefined();
    expect(parseSaveSalvaging({ ...V1, ship: 7 })!.save.ship).toBeUndefined();
  });

  it("knows every ship the game does", () => {
    expect([...SAVE_SHIP_IDS]).toEqual([...SHIP_IDS]);
  });
});

describe("save: What if for every ship (1.3)", () => {
  const BASE = {
    v: 1,
    settings: { sound: true, camera: "orbit" },
    seen: { realNight: true, endings: [] },
    lastWhatIf: [],
  };

  it("still loads a 1.1 save holding one Lusitania spot", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        ...BASE,
        ship: "lusitania",
        whatIfByShip: { lusitania: { ids: ["br1"], portholesOpen: true } },
      })
    );
    const { save, writable } = loadSaveResult(NOW, storage);
    expect(writable).toBe(true);
    expect(whatIfOf(save, "lusitania")).toEqual({
      ids: ["br1"],
      portholesOpen: true,
    });
  });

  it("round-trips three Lusitania torpedo hits", () => {
    const save = withWhatIf(parseSaveSalvaging(BASE)!.save, "lusitania", {
      ids: ["br1", "br3", "turbine"],
      portholesOpen: false,
    });
    const storage = new MemoryStorage();
    writeSave(save, storage);
    expect(whatIfOf(loadSave(NOW, storage), "lusitania")).toEqual({
      ids: ["br1", "br3", "turbine"],
      portholesOpen: false,
    });
  });

  it("round-trips the Fitzgerald's spots and storm", () => {
    const save = withWhatIf(parseSaveSalvaging(BASE)!.save, "fitzgerald", {
      ids: ["hatch-1", "vents", "shoal-2"],
      storm: "calmer",
    });
    const storage = new MemoryStorage();
    writeSave(save, storage);
    const back = loadSave(NOW, storage);
    expect(back).toEqual(save);
    expect(whatIfOf(back, "fitzgerald")).toEqual({
      ids: ["hatch-1", "vents", "shoal-2"],
      storm: "calmer",
    });
  });

  it("defaults junk storm values (the real storm) and keeps her spots", () => {
    for (const storm of ["hurricane", 3, null, true, {}]) {
      const parsed = parseSaveSalvaging({
        ...BASE,
        whatIfByShip: { fitzgerald: { ids: ["hatch-2", 9], storm } },
      })!.save;
      expect(whatIfOf(parsed, "fitzgerald")).toEqual({ ids: ["hatch-2"] });
    }
    const worse = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: { fitzgerald: { ids: [], storm: "worse" } },
    })!.save;
    expect(whatIfOf(worse, "fitzgerald")).toEqual({ ids: [], storm: "worse" });
  });
});

describe("save: the Carpathia's What if (1.4)", () => {
  const V1 = {
    v: 1,
    settings: { sound: true, camera: "orbit" },
    seen: { realNight: true, endings: [] },
    lastWhatIf: ["br6"],
  };

  it("keeps her ids, the U-boat's return among them, and drops junk", () => {
    const v1 = parseSaveSalvaging(V1)!.save;
    const next = withWhatIf({ ...v1, ship: "carpathia" }, "carpathia", {
      ids: ["boiler", "hold3", FINISHER_SPOT],
    });
    const storage = new MemoryStorage();
    writeSave(next, storage);
    const back = loadSave(NOW, storage);
    expect(shipOf(back)).toBe("carpathia");
    expect(whatIfOf(back, "carpathia")).toEqual({
      ids: ["boiler", "hold3", "finisher"],
    });
    // Not strings, repeats and empty ids go; the editor drops ids she has
    // not got (WhatIfEditor.test).
    const junk = parseSaveSalvaging({
      ...V1,
      ship: "carpathia",
      whatIfByShip: {
        carpathia: {
          ids: [FINISHER_SPOT, 3, "", null, FINISHER_SPOT, "engine"],
        },
      },
    })!.save;
    expect(whatIfOf(junk, "carpathia")).toEqual({
      ids: ["finisher", "engine"],
    });
  });
});

describe("save: each ship's paint (1.4, liveryByShip)", () => {
  /** A save as 1.3 wrote it: no liveryByShip. */
  const V13 = {
    v: 1,
    settings: { sound: true, camera: "orbit" },
    seen: { realNight: true, endings: ["sank"] },
    lastWhatIf: ["br6"],
    ship: "lusitania",
    whatIfByShip: { lusitania: { ids: ["boiler1"], portholesOpen: true } },
  };

  it("loads an older save with every ship in her default paint, nothing reset", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, JSON.stringify(V13));
    const r = loadSaveResult(NOW, storage);
    expect(r.writable).toBe(true);
    expect(storage.backups()).toEqual([]);
    expect(r.save.liveryByShip).toBeUndefined();
    // Everything else as it was.
    expect(shipOf(r.save)).toBe("lusitania");
    expect(r.save.seen.endings).toEqual(["sank"]);
    expect(whatIfOf(r.save, "lusitania").ids).toEqual(["boiler1"]);
    for (const id of SHIP_IDS) {
      expect(liveryOf(r.save, id)).toBeNull();
      const spec = getShip(id);
      expect(resolveLivery(spec, liveryOf(r.save, id))).toBe(
        spec.liveries?.find((l) => l.default)?.id ?? null
      );
    }
  });

  it("remembers a ship's paint and reads it back", () => {
    const storage = new MemoryStorage();
    const v = withLivery(
      withLivery(parseSaveSalvaging(V13)!.save, "carpathia", "cunard-1912"),
      "lusitania",
      "cunard-1907"
    );
    writeSave(v, storage);
    const back = loadSave(NOW, storage);
    expect(liveryOf(back, "carpathia")).toBe("cunard-1912");
    expect(liveryOf(back, "lusitania")).toBe("cunard-1907");
    expect(
      resolveLivery(getShip("carpathia"), liveryOf(back, "carpathia"))
    ).toBe("cunard-1912");
  });

  it("falls back to her default for a junk or unknown id, keeping the rest", () => {
    const back = parseSaveSalvaging({
      ...V13,
      liveryByShip: {
        carpathia: "rainbow-2030",
        lusitania: 7,
        titanic: "<script>",
        britannic: "liner",
        fitzgerald: "x".repeat(80),
      },
    })!.save;
    // Shaped like an id: kept (the ship decides); others dropped.
    expect(back.liveryByShip).toEqual({
      carpathia: "rainbow-2030",
      britannic: "liner",
    });
    expect(
      resolveLivery(getShip("carpathia"), liveryOf(back, "carpathia"))
    ).toBe("dazzle-1918");
    expect(
      resolveLivery(getShip("lusitania"), liveryOf(back, "lusitania"))
    ).toBe("war-1915");
    expect(shipOf(back)).toBe("lusitania");
    // A liveryByShip that is not an object is ignored, not a reset.
    expect(
      parseSaveSalvaging({ ...V13, liveryByShip: "cunard" })!.save.ship
    ).toBe("lusitania");
  });
});

describe("save: the Britannic's What if (1.4)", () => {
  const BASE = {
    v: 1,
    settings: { sound: true, camera: "orbit" },
    seen: { realNight: true, endings: [] },
    lastWhatIf: [],
  };

  it("round-trips her mines, portholes, doors and engines", () => {
    const v1 = parseSaveSalvaging(BASE)!.save;
    const choice = {
      ids: ["hold3", "br4"],
      portholesOpen: false,
      doorsClosed: true,
      enginesStopped: true,
    };
    const next = withWhatIf({ ...v1, ship: "britannic" }, "britannic", choice);
    const storage = new MemoryStorage();
    writeSave(next, storage);
    const back = loadSave(NOW, storage);
    expect(back).toEqual(next);
    expect(shipOf(back)).toBe("britannic");
    expect(whatIfOf(back, "britannic")).toEqual(choice);
  });

  it("reads an older save without her toggles as the real morning", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        ...BASE,
        ship: "britannic",
        whatIfByShip: {
          britannic: { ids: ["hold3"] },
          lusitania: { ids: ["br1"], portholesOpen: false },
        },
      })
    );
    const { save, writable } = loadSaveResult(NOW, storage);
    expect(writable).toBe(true);
    const w = whatIfOf(save, "britannic");
    expect(w).toEqual({ ids: ["hold3"] });
    // Missing means the real morning: open, stuck, running for Kea.
    expect(w.portholesOpen ?? true).toBe(true);
    expect(w.doorsClosed ?? false).toBe(false);
    expect(w.enginesStopped ?? false).toBe(false);
    // Bad values are dropped, not guessed.
    const bad = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: {
        britannic: { ids: [], doorsClosed: "yes", enginesStopped: 1 },
        "mary-rose": { ids: ["hold3"], doorsClosed: true },
      },
    })!.save;
    expect(bad.whatIfByShip).toEqual({ britannic: { ids: [] } });
  });
});

describe("save: the Costa Concordia's What if (1.9)", () => {
  const BASE = {
    v: 1,
    settings: { sound: true, camera: "orbit" },
    seen: { realNight: true, endings: [] },
    lastWhatIf: [],
  };

  it("round-trips her spots and the wind out to sea", () => {
    const v1 = parseSaveSalvaging(BASE)!.save;
    const choice = { ids: ["wtc5", "wtc6"], toSea: true };
    const next = withWhatIf({ ...v1, ship: "concordia" }, "concordia", choice);
    const storage = new MemoryStorage();
    writeSave(next, storage);
    const back = loadSave(NOW, storage);
    expect(back).toEqual(next);
    expect(shipOf(back)).toBe("concordia");
    expect(whatIfOf(back, "concordia")).toEqual(choice);
  });

  it("reads an older save without it as the real night, drops bad values and unknown ships", () => {
    const old = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: { concordia: { ids: ["wtc5"] } },
    })!.save;
    const w = whatIfOf(old, "concordia");
    expect(w).toEqual({ ids: ["wtc5"] });
    expect(w.toSea ?? false).toBe(false);
    const bad = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: {
        concordia: { ids: [], toSea: "yes" },
        "mary-rose": { ids: ["wtc5"], toSea: true },
      },
    })!.save;
    expect(bad.whatIfByShip).toEqual({ concordia: { ids: [] } });
  });

  it("keeps the aground ending she can reach", () => {
    const save = parseSaveSalvaging({
      ...BASE,
      seen: { realNight: true, endings: ["aground", "sank", "upside-down"] },
    })!.save;
    expect(save.seen.endings).toEqual(["aground", "sank"]);
  });
});

describe("save: the Poseidon's What if (1.11)", () => {
  const BASE = {
    v: 1,
    settings: { sound: true, camera: "orbit" },
    seen: { realNight: true, endings: [] },
    lastWhatIf: [],
  };

  it("round-trips her spots and the wave, even none chosen", () => {
    const v1 = parseSaveSalvaging(BASE)!.save;
    for (const choice of [
      { ids: ["ballroom", "vents"], wave: "smaller" as const },
      { ids: [], wave: "ahead" as const },
      { ids: ["stern", "lobby"], wave: "real" as const },
    ]) {
      const next = withWhatIf({ ...v1, ship: "poseidon" }, "poseidon", choice);
      const storage = new MemoryStorage();
      writeSave(next, storage);
      const back = loadSave(NOW, storage);
      expect(back).toEqual(next);
      expect(shipOf(back)).toBe("poseidon");
      expect(whatIfOf(back, "poseidon")).toEqual(choice);
    }
  });

  it("reads an older save without her as the real wave, and drops a junk wave", () => {
    const old = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: { poseidon: { ids: ["vents"] } },
    })!.save;
    expect(whatIfOf(old, "poseidon")).toEqual({ ids: ["vents"] });
    expect(whatIfOf(old, "poseidon").wave ?? "real").toBe("real");
    // A save with no entry for her at all.
    expect(whatIfOf(parseSaveSalvaging(BASE)!.save, "poseidon")).toEqual({
      ids: [],
    });
    const bad = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: { poseidon: { ids: ["vents"], wave: "tsunami" } },
    })!.save;
    expect(bad.whatIfByShip).toEqual({ poseidon: { ids: ["vents"] } });
  });

  it("keeps the capsized ending she can reach", () => {
    const save = parseSaveSalvaging({
      ...BASE,
      seen: { realNight: true, endings: ["capsized", "sank", "upside-down"] },
    })!.save;
    expect(save.seen.endings).toEqual(["capsized", "sank"]);
  });
});

describe("the wreck chosen (any ship in any wreck, 1.14)", () => {
  it("keeps a known wreck and drops an unknown one", () => {
    const base = { ...emptySave(), ship: "titanic" };
    expect(
      parseSaveSalvaging({ ...base, wreck: "fitzgerald" })?.save.wreck
    ).toBe("fitzgerald");
    expect(
      parseSaveSalvaging({ ...base, wreck: "queen-mary" })?.save.wreck
    ).toBeUndefined();
  });

  it("is her own when none was chosen (an older save)", () => {
    expect(wreckOf(emptySave())).toBe("titanic");
    expect(wreckOf({ ...emptySave(), ship: "carpathia" })).toBe("carpathia");
    expect(
      wreckOf({ ...emptySave(), ship: "carpathia", wreck: "titanic" })
    ).toBe("titanic");
  });
});

describe("having walked (1.16: the Walk button stops pulsing)", () => {
  it("is false when missing (an older save), nothing else reset", () => {
    const older = {
      ...emptySave(),
      seen: { realNight: true, endings: ["sank" as const] },
      ship: "lusitania" as const,
    };
    const parsed = parseSaveSalvaging(older)!.save;
    expect(parsed.seen.walked).toBeUndefined();
    expect(hasWalked(parsed)).toBe(false);
    expect(parsed).toEqual(older);
    expect(hasWalked(emptySave())).toBe(false);
  });

  it("round-trips once walked", () => {
    const storage = new MemoryStorage();
    const save = withWalked(emptySave());
    expect(save.seen).toEqual({ realNight: false, endings: [], walked: true });
    expect(writeSave(save, storage)).toBe(true);
    const back = loadSave(NOW, storage);
    expect(back).toEqual(save);
    expect(hasWalked(back)).toBe(true);
  });

  it("keeps the rest of what was seen and drops a junk value", () => {
    const seen = { realNight: true, endings: ["sank" as const] };
    expect(withWalked({ ...emptySave(), seen }).seen).toEqual({
      ...seen,
      walked: true,
    });
    for (const junk of ["yes", 1, null, false])
      expect(
        parseSaveSalvaging({ ...emptySave(), seen: { ...seen, walked: junk } })!
          .save.seen
      ).toEqual(seen);
  });
});

describe("1.15's walk-seen key (read once into the save)", () => {
  it("folds a walked 1.15 player into seen.walked, with or without a save", () => {
    const fresh = new MemoryStorage();
    fresh.setItem(LEGACY_WALK_SEEN_KEY, "1");
    expect(hasWalked(loadSave(NOW, fresh))).toBe(true);

    const saved = new MemoryStorage();
    saved.setItem(SAVE_KEY, JSON.stringify(emptySave()));
    saved.setItem(LEGACY_WALK_SEEN_KEY, "1");
    const back = loadSave(NOW, saved);
    expect(hasWalked(back)).toBe(true);
    expect(back.seen.endings).toEqual([]);
  });

  it("ignores anything but 1 and a storage that throws", () => {
    const other = new MemoryStorage();
    other.setItem(LEGACY_WALK_SEEN_KEY, "yes");
    expect(hasWalked(loadSave(NOW, other))).toBe(false);
    const throws = {
      getItem: (k: string) => {
        if (k === LEGACY_WALK_SEEN_KEY) throw new Error("denied");
        return null;
      },
      setItem: () => {},
    };
    expect(hasWalked(loadSave(NOW, throws))).toBe(false);
  });

  it("is removed once the save holding the flag is written, and never written", () => {
    const storage = new MemoryStorage();
    storage.setItem(LEGACY_WALK_SEEN_KEY, "1");
    const save = loadSave(NOW, storage);
    expect(writeSave(save, storage)).toBe(true);
    expect(storage.getItem(LEGACY_WALK_SEEN_KEY)).toBeNull();
    expect(hasWalked(loadSave(NOW, storage))).toBe(true);
    // A save that has not walked leaves no key behind either.
    const plain = new MemoryStorage();
    writeSave(emptySave(), plain);
    expect(plain.getItem(LEGACY_WALK_SEEN_KEY)).toBeNull();
  });
});

describe("save: the Olympic (1.31)", () => {
  const BASE = {
    v: 1,
    settings: { sound: true, camera: "orbit" },
    seen: { realNight: true, endings: ["sank"] },
    lastWhatIf: ["br6"],
  };

  it("loads a v1 save with no Olympic keys unchanged", () => {
    const old = {
      ...BASE,
      ship: "britannic",
      wreck: "titanic",
      whatIfByShip: { lusitania: { ids: ["br1"], portholesOpen: false } },
      liveryByShip: { carpathia: "cunard-1912" },
    };
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, JSON.stringify(old));
    const back = loadSave(NOW, storage);
    expect(back).toEqual(parseSaveSalvaging(old)!.save);
    expect(back.ship).toBe("britannic");
    expect(back.wreck).toBe("titanic");
    expect(back.whatIfByShip).toEqual(old.whatIfByShip);
    expect(back.liveryByShip).toEqual(old.liveryByShip);
    expect(whatIfOf(back, "olympic")).toEqual({ ids: [] });
  });

  it("round-trips her as the ship, the wreck and her What if", () => {
    const v1 = parseSaveSalvaging(BASE)!.save;
    for (const choice of [
      { ids: ["aft-peak", "tunnel-2"] },
      { ids: ["engine"], doorsClosed: true },
      { ids: [] },
    ]) {
      const next = withWhatIf(
        { ...v1, ship: "olympic", wreck: "olympic" },
        "olympic",
        choice
      );
      const storage = new MemoryStorage();
      writeSave(next, storage);
      const back = loadSave(NOW, storage);
      expect(back).toEqual(next);
      expect(shipOf(back)).toBe("olympic");
      expect(wreckOf(back)).toBe("olympic");
      expect(whatIfOf(back, "olympic")).toEqual(choice);
    }
    // Another ship in her wreck.
    const raw = parseSaveSalvaging({
      ...BASE,
      ship: "titanic",
      wreck: "olympic",
    })!.save;
    expect(raw.wreck).toBe("olympic");
  });
});

describe("save v2: what each ship's dive found (R26)", () => {
  /** A save as 1.30 wrote it (v1), with every optional field set. */
  const V1_FULL = {
    v: 1,
    settings: { sound: false, camera: "bridge" },
    seen: { realNight: true, endings: ["sank", "broke-in-two"], walked: true },
    lastWhatIf: ["br6", "br5"],
    ship: "carpathia",
    wreck: "lusitania",
    likeStory: false,
    whatIfByShip: {
      lusitania: { ids: ["turbine"], portholesOpen: false },
      fitzgerald: { ids: ["hatch1"], storm: "worse" },
    },
    liveryByShip: { carpathia: "cunard-1912", lusitania: "war-1915" },
  };

  it("is version 2, still under the v1 key", () => {
    expect(SAVE_VERSION).toBe(4);
    expect(emptySave().v).toBe(4);
    expect(SAVE_KEY).toBe("shipwreck:v1");
    expect(MAX_FOUND_PER_SHIP).toBe(32);
  });

  it("migrates a v1 save to v4 with every field kept", () => {
    const parsed = parseSaveSalvaging(V1_FULL)!;
    expect(parsed.newer).toBe(false);
    expect(parsed.save).toEqual({ ...V1_FULL, v: 4 });
    expect(parsed.save.found).toBeUndefined();
    expect(foundOf(parsed.save, "titanic")).toEqual([]);
  });

  it("round-trips a v2 save with found items", () => {
    const save = {
      ...emptySave(),
      found: { titanic: ["telemotor", "bow-name"], lusitania: ["x"] },
    };
    const storage = new MemoryStorage();
    expect(writeSave(save, storage)).toBe(true);
    const r = loadSaveResult(NOW, storage);
    expect(r.writable).toBe(true);
    expect(r.newer).toBe(false);
    expect(r.save).toEqual(save);
    expect(foundOf(r.save, "titanic")).toEqual(["telemotor", "bow-name"]);
    expect(foundOf(r.save, "lusitania")).toEqual(["x"]);
    expect(foundOf(r.save, "poseidon")).toEqual([]);
  });

  it("drops junk in found per entry, never the rest of the save", () => {
    const many = Array.from({ length: 40 }, (_, i) => `find-${i}`);
    const parsed = parseSaveSalvaging({
      ...V1_FULL,
      v: 2,
      found: {
        titanic: [
          "telemotor",
          "telemotor",
          4,
          null,
          "",
          "Bow-Name",
          "has space",
          "a".repeat(49),
          "a".repeat(48),
          { id: "x" },
          "bow-name",
        ],
        lusitania: "turbine",
        fitzgerald: { 0: "bell" },
        carpathia: [],
        britannic: [7, "BAD"],
        concordia: many,
        "mary-rose": ["bell"],
        __proto__: ["bell"],
        constructor: ["bell"],
      },
    })!;
    expect(parsed.newer).toBe(false);
    expect(parsed.save).toEqual({
      ...V1_FULL,
      v: 4,
      found: {
        titanic: ["telemotor", "a".repeat(48), "bow-name"],
        concordia: many.slice(0, 32),
      },
    });
  });

  it("drops a found that is not a map, or holds an own __proto__ key", () => {
    for (const junk of [null, 3, "titanic", ["telemotor"], true]) {
      const parsed = parseSaveSalvaging({ ...V1_FULL, found: junk })!;
      expect(parsed.save).toEqual({ ...V1_FULL, v: 4 });
    }
    // JSON.parse makes "__proto__" an own key, unlike an object literal.
    const text = JSON.stringify({ ...V1_FULL, v: 2 }).replace(
      /}$/,
      ',"found":{"__proto__":["bell"],"titanic":["bell"]}}'
    );
    const parsed = parseSaveSalvaging(JSON.parse(text))!.save;
    expect(parsed.found).toEqual({ titanic: ["bell"] });
    expect(Object.getPrototypeOf(parsed.found)).toBe(Object.prototype);
    expect(foundOf(parsed, "titanic")).toEqual(["bell"]);
  });

  it("still rejects a version that is not a number, finite or at least 1", () => {
    for (const v of [0, -1, 0.5, NaN, Infinity, "2", null, undefined])
      expect(parseSaveSalvaging({ ...V1_FULL, v })).toBeNull();
  });

  it("reads a v5 save but never writes it", () => {
    const storage = new MemoryStorage();
    const text = JSON.stringify({
      ...V1_FULL,
      v: 5,
      found: { titanic: ["telemotor"] },
      somethingNew: { a: 1 },
    });
    storage.setItem(SAVE_KEY, text);
    const r = loadSaveResult(NOW, storage);
    expect(r.newer).toBe(true);
    expect(r.writable).toBe(false);
    expect(foundOf(r.save, "titanic")).toEqual(["telemotor"]);
    expect(storage.getItem(SAVE_KEY)).toBe(text);
    expect(storage.backups()).toHaveLength(0);
  });

  it("loads a stored v1 save as writable and writes it back as v4, intact", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, JSON.stringify(V1_FULL));
    const r = loadSaveResult(NOW, storage);
    expect(r.writable).toBe(true);
    expect(r.newer).toBe(false);
    expect(storage.backups()).toHaveLength(0);
    expect(writeSave(withFound(r.save, "titanic", "telemotor"), storage)).toBe(
      true
    );
    const written = JSON.parse(storage.getItem(SAVE_KEY)!);
    expect(written).toEqual({
      ...V1_FULL,
      v: 4,
      found: { titanic: ["telemotor"] },
    });
    expect(storage.getItem(SAVE_KEY)).toContain('"v":4');
  });

  it("still backs up unreadable text and starts a fresh v4 save", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, '{"v":2,"found":');
    const r = loadSaveResult(NOW, storage);
    expect(r.save).toEqual(emptySave());
    expect(r.save.v).toBe(4);
    expect(r.writable).toBe(true);
    expect(storage.backups()).toHaveLength(1);
    expect(storage.getItem(storage.backups()[0])).toBe('{"v":2,"found":');
    expect(storage.getItem(SAVE_KEY)).toBe('{"v":2,"found":');
  });

  it("withFound adds a find once and is the same save on repeat", () => {
    const base = emptySave();
    const once = withFound(base, "titanic", "telemotor");
    expect(once).not.toBe(base);
    expect(base.found).toBeUndefined();
    expect(foundOf(once, "titanic")).toEqual(["telemotor"]);
    expect(withFound(once, "titanic", "telemotor")).toBe(once);
    const twice = withFound(once, "lusitania", "telemotor");
    expect(twice.found).toEqual({
      titanic: ["telemotor"],
      lusitania: ["telemotor"],
    });
    // The earlier saves are untouched.
    expect(once.found).toEqual({ titanic: ["telemotor"] });
    const third = withFound(twice, "titanic", "bow-name");
    expect(foundOf(third, "titanic")).toEqual(["telemotor", "bow-name"]);
    expect(foundOf(twice, "titanic")).toEqual(["telemotor"]);
  });

  it("withFound ignores an invalid id, an unknown ship and a full ship", () => {
    const base = emptySave();
    for (const bad of ["", "Bow", "a b", "a".repeat(49), "x/y"])
      expect(withFound(base, "titanic", bad)).toBe(base);
    expect(withFound(base, "__proto__" as never, "bell")).toBe(base);
    expect(withFound(base, "mary-rose" as never, "bell")).toBe(base);
    let full = base;
    for (let i = 0; i < MAX_FOUND_PER_SHIP; i++)
      full = withFound(full, "titanic", `find-${i}`);
    expect(foundOf(full, "titanic")).toHaveLength(MAX_FOUND_PER_SHIP);
    expect(withFound(full, "titanic", "one-more")).toBe(full);
    // Another ship still has room.
    expect(foundOf(withFound(full, "poseidon", "bell"), "poseidon")).toEqual([
      "bell",
    ]);
  });
});

describe("persistSave: two tabs never lose each other's finds", () => {
  it("merges each tab's find into the stored save", () => {
    const storage = new MemoryStorage();
    // Both tabs loaded the same empty save, then each found one thing.
    const tabA = withFound(emptySave(), "titanic", "telemotor");
    const tabB = withFound(
      withFound(emptySave(), "titanic", "bow-name"),
      "lusitania",
      "whistle"
    );
    const a = persistSave(tabA, storage);
    expect(a.ok).toBe(true);
    expect(a.newer).toBe(false);
    expect(a.save).toBe(tabA);
    const b = persistSave(tabB, storage);
    expect(b.ok).toBe(true);
    // The stored find first, then the tab's own.
    expect(foundOf(b.save, "titanic")).toEqual(["telemotor", "bow-name"]);
    expect(foundOf(b.save, "lusitania")).toEqual(["whistle"]);
    const stored = JSON.parse(storage.getItem(SAVE_KEY)!);
    expect(stored.found).toEqual({
      titanic: ["telemotor", "bow-name"],
      lusitania: ["whistle"],
    });
    // Tab A persists again (its settings changed): B's finds stay.
    const again = persistSave(
      { ...tabA, settings: { ...tabA.settings, sound: false } },
      storage
    );
    expect(foundOf(again.save, "titanic")).toEqual(["telemotor", "bow-name"]);
    expect(foundOf(again.save, "lusitania")).toEqual(["whistle"]);
    expect(JSON.parse(storage.getItem(SAVE_KEY)!).settings.sound).toBe(false);
  });

  it("never writes over a newer build's stored save", () => {
    const storage = new MemoryStorage();
    const text = JSON.stringify({
      v: 5,
      settings: { sound: true, camera: "orbit" },
      seen: { realNight: false, endings: [] },
      lastWhatIf: [],
      found: { titanic: ["telemotor"] },
    });
    storage.setItem(SAVE_KEY, text);
    const mine = withFound(emptySave(), "titanic", "bow-name");
    const r = persistSave(mine, storage);
    expect(r).toEqual({ ok: false, save: mine, newer: true });
    expect(storage.getItem(SAVE_KEY)).toBe(text);
  });

  it("drops junk in the stored finds per entry, keeping the good ones", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        ...emptySave(),
        found: {
          titanic: ["telemotor", "BAD ID", 5, "telemotor", "bow-name"],
          lusitania: "whistle",
          "mary-rose": ["bell"],
        },
      })
    );
    const mine = withFound(emptySave(), "titanic", "rail");
    const r = persistSave(mine, storage);
    expect(r.ok).toBe(true);
    expect(r.save.found).toEqual({
      titanic: ["telemotor", "bow-name", "rail"],
    });
    expect(JSON.parse(storage.getItem(SAVE_KEY)!).found).toEqual({
      titanic: ["telemotor", "bow-name", "rail"],
    });
  });

  it("backs up unreadable stored text before writing over it", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, "{oops");
    const mine = withFound(emptySave(), "titanic", "rail");
    expect(persistSave(mine, storage, NOW)).toEqual({
      ok: true,
      save: mine,
      newer: false,
    });
    expect(JSON.parse(storage.getItem(SAVE_KEY)!).found).toEqual({
      titanic: ["rail"],
    });
    expect(storage.backups()).toEqual([`${CORRUPT_PREFIX}:${NOW}`]);
    expect(storage.getItem(`${CORRUPT_PREFIX}:${NOW}`)).toBe("{oops");
  });

  it("backs up a save that went bad after load on the next persist", () => {
    const storage = new MemoryStorage();
    const first = withFound(emptySave(), "titanic", "rail");
    writeSave(first, storage);
    const loaded = loadSaveResult(NOW, storage);
    expect(loaded.writable).toBe(true);
    expect(storage.backups()).toEqual([]);
    // Something else (another build, a broken extension) spoils it now.
    for (const bad of ["{oops", "null", '"text"', "[1,2]", '{"v":0}']) {
      storage.setItem(SAVE_KEY, bad);
      const r = persistSave(loaded.save, storage, NOW);
      expect(r.ok).toBe(true);
      expect(storage.backups().map((k) => storage.getItem(k))).toContain(bad);
      expect(JSON.parse(storage.getItem(SAVE_KEY)!).found).toEqual({
        titanic: ["rail"],
      });
    }
    // Only the last three backups are kept.
    expect(storage.backups()).toHaveLength(BACKUPS_KEPT);
  });

  it("writes nothing when the unreadable save cannot be backed up", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, "{oops");
    storage.failWrites = true;
    const mine = withFound(emptySave(), "titanic", "rail");
    expect(persistSave(mine, storage, NOW)).toEqual({
      ok: false,
      save: mine,
      newer: false,
    });
    storage.failWrites = false;
    expect(storage.getItem(SAVE_KEY)).toBe("{oops");
    expect(storage.backups()).toEqual([]);
  });

  it("writes nothing when only the backup slot refuses", () => {
    // The backup's own write fails but the main key would take it: the
    // unreadable save must still not be lost.
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, "{oops");
    const setItem = storage.setItem.bind(storage);
    storage.setItem = (k: string, v: string) => {
      if (k.startsWith(CORRUPT_PREFIX)) throw new Error("quota");
      setItem(k, v);
    };
    const mine = withFound(emptySave(), "titanic", "rail");
    expect(persistSave(mine, storage, NOW).ok).toBe(false);
    expect(storage.getItem(SAVE_KEY)).toBe("{oops");
  });

  it("backs up the same unreadable save once over two persists whose main write fails", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, "{oops");
    const setItem = storage.setItem.bind(storage);
    storage.setItem = (k: string, v: string) => {
      if (k === SAVE_KEY) throw new Error("quota");
      setItem(k, v);
    };
    const mine = withFound(emptySave(), "titanic", "rail");
    expect(persistSave(mine, storage, NOW).ok).toBe(false);
    expect(persistSave(mine, storage, NOW + 1000).ok).toBe(false);
    expect(storage.backups()).toEqual([`${CORRUPT_PREFIX}:${NOW}`]);
    expect(storage.getItem(SAVE_KEY)).toBe("{oops");
  });

  it("leaves no backup the index does not list when the index write fails", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, "{oops");
    const setItem = storage.setItem.bind(storage);
    storage.setItem = (k: string, v: string) => {
      if (k === SAVE_KEY || k.endsWith(":index")) throw new Error("quota");
      setItem(k, v);
    };
    const mine = withFound(emptySave(), "titanic", "rail");
    expect(persistSave(mine, storage, NOW).ok).toBe(false);
    expect(persistSave(mine, storage, NOW + 1000).ok).toBe(false);
    // Neither persist left an orphaned slot behind.
    expect(storage.backups()).toEqual([]);
    expect(storage.getItem(SAVE_KEY)).toBe("{oops");
  });

  it("does not back up a readable stored save", () => {
    const storage = new MemoryStorage();
    writeSave(withFound(emptySave(), "titanic", "rail"), storage);
    persistSave(withFound(emptySave(), "titanic", "bow-name"), storage, NOW);
    expect(storage.backups()).toEqual([]);
  });

  it("caps a ship at MAX_FOUND_PER_SHIP, the stored ones first", () => {
    const theirs = Array.from({ length: 30 }, (_, i) => `a-${i}`);
    const mine = Array.from({ length: 5 }, (_, i) => `b-${i}`).reduce(
      (s, id) => withFound(s, "titanic", id),
      emptySave()
    );
    const merged = withStoredFound(mine, { titanic: theirs });
    expect(foundOf(merged, "titanic")).toEqual([...theirs, "b-0", "b-1"]);
    expect(foundOf(merged, "titanic")).toHaveLength(MAX_FOUND_PER_SHIP);
    // Nothing new: the same save.
    const same = withFound(emptySave(), "titanic", "x");
    expect(withStoredFound(same, { titanic: ["x"] })).toBe(same);
    expect(withStoredFound(same, undefined)).toBe(same);
  });

  it("fails quietly without storage, or when storage refuses", () => {
    const save = emptySave();
    expect(persistSave(save, null)).toEqual({ ok: false, save, newer: false });
    const storage = new MemoryStorage();
    storage.failWrites = true;
    expect(persistSave(save, storage).ok).toBe(false);
  });
});

describe("ram mode's rammer (R20)", () => {
  const base = { v: 2, settings: {}, seen: {}, lastWhatIf: [] };

  it("defaults to HMS Hawke", () => {
    expect(rammerOf(emptySave())).toBe("hawke");
    expect(parseSaveSalvaging(base)!.save.rammer).toBeUndefined();
  });

  it("keeps HMS Hawke or a known ship", () => {
    for (const r of ["hawke", "fitzgerald", "poseidon"] as const) {
      const save = parseSaveSalvaging({
        ...base,
        ship: "titanic",
        rammer: r,
      })!.save;
      expect(save.rammer).toBe(r);
      expect(rammerOf(save)).toBe(r);
    }
  });

  it("drops an unknown rammer without touching the rest", () => {
    for (const r of ["u-boat", 7, null, { id: "titanic" }]) {
      const parsed = parseSaveSalvaging({
        ...base,
        ship: "lusitania",
        likeStory: false,
        rammer: r,
      })!;
      expect(parsed.save.rammer).toBeUndefined();
      expect(parsed.save.ship).toBe("lusitania");
      expect(parsed.save.likeStory).toBe(false);
      expect(rammerOf(parsed.save)).toBe("hawke");
    }
  });

  it("drops a rammer equal to her ship (she can't bump into herself)", () => {
    expect(
      parseSaveSalvaging({ ...base, ship: "carpathia", rammer: "carpathia" })!
        .save.rammer
    ).toBeUndefined();
    // No ship saved: the Titanic.
    expect(
      parseSaveSalvaging({ ...base, rammer: "titanic" })!.save.rammer
    ).toBeUndefined();
    // Even if one slipped in, it reads as HMS Hawke.
    expect(
      rammerOf({ ...emptySave(), ship: "olympic", rammer: "olympic" })
    ).toBe("hawke");
  });

  it("is chosen with withRammer: HMS Hawke and her own ship leave no field", () => {
    const save = { ...emptySave(), ship: "titanic" as const };
    const fitz = withRammer(save, "fitzgerald");
    expect(fitz.rammer).toBe("fitzgerald");
    expect(withRammer(fitz, "fitzgerald")).toBe(fitz);
    expect("rammer" in withRammer(fitz, "hawke")).toBe(false);
    expect("rammer" in withRammer(fitz, "titanic")).toBe(false);
    expect(withRammer(save, "hawke")).toBe(save);
  });

  it("is kept across ships, dropped when the new ship is the rammer", () => {
    const save = withRammer(
      { ...emptySave(), ship: "titanic", wreck: "olympic" },
      "fitzgerald"
    );
    const lusi = withShip(save, "lusitania");
    expect(lusi.ship).toBe("lusitania");
    expect(lusi.wreck).toBeUndefined();
    expect(lusi.rammer).toBe("fitzgerald");
    const fitz = withShip(save, "fitzgerald");
    expect(fitz.rammer).toBeUndefined();
    expect(rammerOf(fitz)).toBe("hawke");
  });

  it("round-trips on v2 with nothing else changed", () => {
    const save = withRammer(
      { ...emptySave(), ship: "olympic", found: { olympic: ["bell"] } },
      "poseidon"
    );
    const parsed = parseSaveSalvaging(JSON.parse(JSON.stringify(save)))!;
    expect(parsed.newer).toBe(false);
    expect(parsed.save).toEqual(save);
  });
});

describe("ram mode 2.0's aim (ramAim)", () => {
  const base = { v: 2, settings: {}, seen: {}, lastWhatIf: [] };

  it("reads an older save without it as square on at full speed", () => {
    const old = parseSaveSalvaging({ ...base, rammer: "fitzgerald" })!.save;
    expect(old.ramAim).toBeUndefined();
    expect(ramAimOf(old)).toEqual({
      angleDeg: 90,
      speed: "full",
      sea: "olympic",
    });
    expect(ramAimOf(emptySave())).toEqual({
      angleDeg: 90,
      speed: "full",
      sea: "olympic",
    });
  });

  it("round-trips through the stored save with nothing else changed", () => {
    const save = withRamAim(
      withRammer(
        { ...emptySave(), ship: "titanic", found: { titanic: ["bell"] } },
        "fitzgerald"
      ),
      { angleDeg: 35, speed: "half" }
    );
    expect(save.ramAim).toEqual({ angleDeg: 35, speed: "half" });
    const storage = new MemoryStorage();
    writeSave(save, storage);
    const back = loadSave(NOW, storage);
    expect(back).toEqual(save);
    expect(ramAimOf(back)).toEqual({
      angleDeg: 35,
      speed: "half",
      sea: "olympic",
    });
  });

  it("drops a bad part on its own, never the rest", () => {
    const badSpeed = parseSaveSalvaging({
      ...base,
      ship: "lusitania",
      rammer: "fitzgerald",
      ramAim: { angleDeg: 40, speed: "ludicrous" },
    })!.save;
    expect(badSpeed.ramAim).toEqual({ angleDeg: 40 });
    expect(badSpeed.ship).toBe("lusitania");
    expect(badSpeed.rammer).toBe("fitzgerald");
    expect(ramAimOf(badSpeed)).toEqual({
      angleDeg: 40,
      speed: "full",
      sea: "olympic",
    });
    for (const angleDeg of ["40", null, NaN, Infinity, { deg: 40 }]) {
      const parsed = parseSaveSalvaging({
        ...base,
        ramAim: { angleDeg, speed: "slow" },
      })!.save;
      expect(parsed.ramAim).toEqual({ speed: "slow" });
    }
    for (const ramAim of ["half", 7, null, [], { angleDeg: "x", speed: 1 }]) {
      const parsed = parseSaveSalvaging({ ...base, ramAim })!;
      expect(parsed.save.ramAim).toBeUndefined();
      expect(ramAimOf(parsed.save)).toEqual({
        angleDeg: 90,
        speed: "full",
        sea: "olympic",
      });
    }
  });

  it("clamps an angle out of range to whole degrees in 20..160", () => {
    const aimOf = (angleDeg: number) =>
      parseSaveSalvaging({ ...base, ramAim: { angleDeg } })!.save.ramAim;
    expect(aimOf(5)).toEqual({ angleDeg: 20 });
    expect(aimOf(-90)).toEqual({ angleDeg: 20 });
    expect(aimOf(400)).toEqual({ angleDeg: 160 });
    expect(aimOf(44.6)).toEqual({ angleDeg: 45 });
    expect(ramAimOf({ ...emptySave(), ramAim: { angleDeg: 900 } })).toEqual({
      angleDeg: 160,
      speed: "full",
      sea: "olympic",
    });
  });

  it("never stores the defaults", () => {
    expect(
      parseSaveSalvaging({ ...base, ramAim: { angleDeg: 90, speed: "full" } })!
        .save.ramAim
    ).toBeUndefined();
    expect(
      parseSaveSalvaging({ ...base, ramAim: { angleDeg: 90, speed: "half" } })!
        .save.ramAim
    ).toEqual({ speed: "half" });
  });

  it("is chosen with withRamAim: the same save when nothing changes", () => {
    const save = emptySave();
    expect(withRamAim(save, {})).toBe(save);
    expect(withRamAim(save, { angleDeg: 90, speed: "full" })).toBe(save);
    const aimed = withRamAim(save, { angleDeg: 30 });
    expect(aimed.ramAim).toEqual({ angleDeg: 30 });
    expect(withRamAim(aimed, { angleDeg: 30 })).toBe(aimed);
    expect(withRamAim(aimed, {})).toBe(aimed);
    // Each part given replaces only its own.
    const half = withRamAim(aimed, { speed: "half" });
    expect(half.ramAim).toEqual({ angleDeg: 30, speed: "half" });
    expect(withRamAim(half, { speed: "half", angleDeg: 30 })).toBe(half);
    // An angle out of range is clamped before it is kept.
    expect(withRamAim(save, { angleDeg: 10 }).ramAim).toEqual({
      angleDeg: 20,
    });
  });

  it("removes the field when both parts go back to the defaults", () => {
    const aimed = withRamAim(emptySave(), { angleDeg: 120, speed: "slow" });
    const square = withRamAim(aimed, { angleDeg: 90 });
    expect(square.ramAim).toEqual({ speed: "slow" });
    const back = withRamAim(square, { speed: "full" });
    expect("ramAim" in back).toBe(false);
    expect(ramAimOf(back)).toEqual({
      angleDeg: 90,
      speed: "full",
      sea: "olympic",
    });
  });

  it("is kept across ships and wrecks", () => {
    const save = withRamAim(
      { ...emptySave(), ship: "titanic", wreck: "olympic" },
      { angleDeg: 50, speed: "slow" }
    );
    const lusi = withShip(save, "lusitania");
    expect(lusi.ramAim).toEqual({ angleDeg: 50, speed: "slow" });
  });

  it("keeps the sea (2.0): the Hawke's left out, the Empress's fog stored", () => {
    const save = emptySave();
    expect(withRamAim(save, { sea: "olympic" })).toBe(save);
    const fog = withRamAim(save, { sea: "empress" });
    expect(fog.ramAim).toEqual({ sea: "empress" });
    expect(ramAimOf(fog)).toEqual({
      angleDeg: 90,
      speed: "full",
      sea: "empress",
    });
    expect(withRamAim(fog, { sea: "empress" })).toBe(fog);
    // Each part given replaces only its own; the sea stays.
    const aimed = withRamAim(fog, { angleDeg: 40, speed: "half" });
    expect(aimed.ramAim).toEqual({
      angleDeg: 40,
      speed: "half",
      sea: "empress",
    });
    // Back to the Hawke's sea at the defaults: no field.
    const back = withRamAim(aimed, {
      angleDeg: 90,
      speed: "full",
      sea: "olympic",
    });
    expect("ramAim" in back).toBe(false);
    // An unknown sea is ignored (the kept one stays).
    expect(withRamAim(fog, { sea: "atlantis" as unknown as "olympic" })).toBe(
      fog
    );
    // Round trip through storage, the rest kept.
    const storage = new MemoryStorage();
    const stored = withRamAim(
      withRammer({ ...emptySave(), ship: "titanic" }, "fitzgerald"),
      { sea: "empress", speed: "slow" }
    );
    writeSave(stored, storage);
    expect(loadSave(NOW, storage)).toEqual(stored);
  });

  it("drops a bad sea on load on its own, and never stores the Hawke's", () => {
    const bad = parseSaveSalvaging({
      ...base,
      ramAim: { angleDeg: 40, sea: "atlantis" },
    })!.save;
    expect(bad.ramAim).toEqual({ angleDeg: 40 });
    expect(ramAimOf(bad).sea).toBe("olympic");
    expect(
      parseSaveSalvaging({ ...base, ramAim: { sea: "olympic" } })!.save.ramAim
    ).toBeUndefined();
    expect(
      parseSaveSalvaging({ ...base, ramAim: { sea: "empress" } })!.save.ramAim
    ).toEqual({ sea: "empress" });
  });
});

describe("save: the Empress's What if (1.38)", () => {
  const BASE = {
    v: 1,
    settings: { sound: true, camera: "orbit" },
    seen: { realNight: true, endings: [] },
    lastWhatIf: [],
  };

  it("round-trips her spots, toggles and the Storstad's bow kept in", () => {
    const v1 = parseSaveSalvaging(BASE)!.save;
    const choice = {
      ids: ["br1", "br1-stbd"],
      portholesOpen: false,
      doorsClosed: true,
      bowStays: true,
    };
    const next = withWhatIf({ ...v1, ship: "empress" }, "empress", choice);
    const storage = new MemoryStorage();
    writeSave(next, storage);
    const back = loadSave(NOW, storage);
    expect(back).toEqual(next);
    expect(whatIfOf(back, "empress")).toEqual(choice);
  });

  it("reads a save without it as backing out, and drops bad values", () => {
    const old = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: { empress: { ids: ["br1"] } },
    })!.save;
    expect(whatIfOf(old, "empress").bowStays ?? false).toBe(false);
    const bad = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: { empress: { ids: ["br1"], bowStays: "yes" } },
    })!.save;
    expect(bad.whatIfByShip).toEqual({ empress: { ids: ["br1"] } });
  });
});

describe("save: the American Heritage's What if (1.39)", () => {
  const BASE = {
    v: 1,
    settings: { sound: true, camera: "orbit" },
    seen: { realNight: true, endings: [] },
    lastWhatIf: [],
  };

  it("round-trips her spots, toggles and the tanker's steering working", () => {
    const v1 = parseSaveSalvaging(BASE)!.save;
    const choice = {
      ids: ["crew3"],
      portholesOpen: false,
      doorsClosed: true,
      bowStays: true,
      steeringWorks: true,
    };
    const next = withWhatIf({ ...v1, ship: "heritage" }, "heritage", choice);
    const storage = new MemoryStorage();
    writeSave(next, storage);
    const back = loadSave(NOW, storage);
    expect(back).toEqual(next);
    expect(whatIfOf(back, "heritage")).toEqual(choice);
  });

  it("reads a save without it as the real afternoon, and drops bad values", () => {
    const old = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: { heritage: { ids: ["crew3"] } },
    })!.save;
    expect(whatIfOf(old, "heritage").steeringWorks ?? false).toBe(false);
    const bad = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: { heritage: { ids: ["crew3"], steeringWorks: 1 } },
    })!.save;
    expect(bad.whatIfByShip).toEqual({ heritage: { ids: ["crew3"] } });
  });
});

describe("save: the Carnival Triumph's What if (1.43)", () => {
  const BASE = {
    v: 1,
    settings: { sound: true, camera: "orbit" },
    seen: { realNight: true, endings: [] },
    lastWhatIf: [],
  };

  it("round-trips the fire never starting", () => {
    const v1 = parseSaveSalvaging(BASE)!.save;
    const choice = { ids: [], fireNeverStarts: true };
    const next = withWhatIf({ ...v1, ship: "triumph" }, "triumph", choice);
    const storage = new MemoryStorage();
    writeSave(next, storage);
    const back = loadSave(NOW, storage);
    expect(back).toEqual(next);
    expect(whatIfOf(back, "triumph")).toEqual(choice);
  });

  it("reads a save without it as the real days, and drops bad values", () => {
    const old = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: { triumph: { ids: [] } },
    })!.save;
    expect(whatIfOf(old, "triumph").fireNeverStarts ?? false).toBe(false);
    const bad = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: { triumph: { ids: [], fireNeverStarts: "yes" } },
    })!.save;
    expect(bad.whatIfByShip).toEqual({ triumph: { ids: [] } });
  });
});

describe("save: the Endurance's What if (1.44)", () => {
  const BASE = {
    v: 1,
    settings: { sound: true, camera: "orbit" },
    seen: { realNight: true, endings: [] },
    lastWhatIf: [],
  };

  it("round-trips the ice letting go", () => {
    const v1 = parseSaveSalvaging(BASE)!.save;
    const choice = { ids: [], iceLetsGo: true };
    const next = withWhatIf({ ...v1, ship: "endurance" }, "endurance", choice);
    const storage = new MemoryStorage();
    writeSave(next, storage);
    const back = loadSave(NOW, storage);
    expect(back).toEqual(next);
    expect(whatIfOf(back, "endurance")).toEqual(choice);
  });

  it("reads a save without it as the real month, and drops bad values", () => {
    const old = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: { endurance: { ids: [] } },
    })!.save;
    expect(whatIfOf(old, "endurance").iceLetsGo ?? false).toBe(false);
    const bad = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: { endurance: { ids: [], iceLetsGo: "yes" } },
    })!.save;
    expect(bad.whatIfByShip).toEqual({ endurance: { ids: [] } });
  });
});

describe("save: the Andrea Doria's What if (1.45)", () => {
  const BASE = {
    v: 1,
    settings: { sound: true, camera: "orbit" },
    seen: { realNight: true, endings: [] },
    lastWhatIf: [],
  };

  it("round-trips the tanks full and the ships passing", () => {
    const v1 = parseSaveSalvaging(BASE)!.save;
    const choice = {
      ids: ["deep"],
      portholesOpen: true,
      doorsClosed: false,
      bowStays: false,
      steeringWorks: true,
      tanksFull: true,
    };
    const next = withWhatIf({ ...v1, ship: "doria" }, "doria", choice);
    const storage = new MemoryStorage();
    writeSave(next, storage);
    const back = loadSave(NOW, storage);
    expect(back).toEqual(next);
    expect(whatIfOf(back, "doria")).toEqual(choice);
  });

  it("reads a save without them as the real night, and drops bad values", () => {
    const old = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: { doria: { ids: ["deep"] } },
    })!.save;
    expect(whatIfOf(old, "doria").tanksFull ?? false).toBe(false);
    expect(whatIfOf(old, "doria").steeringWorks ?? false).toBe(false);
    const bad = parseSaveSalvaging({
      ...BASE,
      whatIfByShip: { doria: { ids: [], tanksFull: "yes", steeringWorks: 1 } },
    })!.save;
    expect(bad.whatIfByShip).toEqual({ doria: { ids: [] } });
  });
});

describe("save v3: the challenges' stars (1.56)", () => {
  const V2 = {
    v: 2,
    settings: { sound: false, camera: "orbit" },
    seen: { realNight: true, endings: ["sank"], rammed: true },
    lastWhatIf: ["br6"],
    ship: "lusitania",
    rammer: "fitzgerald",
    ramAim: { angleDeg: 45, speed: "half", sea: "empress" },
    liveryByShip: { carpathia: "cunard-1912" },
    found: { titanic: ["telemotor"] },
  };

  it("migrates a v2 save to v4 with every field kept and no stars yet", () => {
    const parsed = parseSaveSalvaging(V2)!;
    expect(parsed.newer).toBe(false);
    expect(parsed.save).toEqual({ ...V2, v: 4 });
    expect(parsed.save.stars).toBeUndefined();
    expect(starsOf(parsed.save, "empress-fast")).toBe(0);
  });

  it("writes a stored v2 save back as v4, finds and all, with stars added", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, JSON.stringify(V2));
    const r = loadSaveResult(NOW, storage);
    expect(r.writable).toBe(true);
    const w = persistSave(withStars(r.save, "empress-fast", 2), storage);
    expect(w.ok).toBe(true);
    expect(JSON.parse(storage.getItem(SAVE_KEY)!)).toEqual({
      ...V2,
      v: 4,
      stars: { "empress-fast": 2 },
      // Back-filled on load (1.60): a crash played, and the Titanic was
      // on the bottom (she has a find).
      stickers: ["book:crash"],
      sunk: ["titanic"],
    });
  });

  it("round-trips stars, unknown challenge ids kept", () => {
    const save = {
      ...emptySave(),
      stars: { "empress-fast": 3, "a-newer-one": 1 } as const,
    };
    const storage = new MemoryStorage();
    expect(writeSave(save, storage)).toBe(true);
    const r = loadSaveResult(NOW, storage);
    // Three stars prove both ships' sticker (1.60).
    expect(r.save).toEqual({
      ...save,
      stickers: ["empress:stars", "storstad:stars"],
    });
    expect(starsOf(r.save, "empress-fast")).toBe(3);
    expect(starsOf(r.save, "a-newer-one")).toBe(1);
    expect(starsOf(r.save, "icon-float")).toBe(0);
  });

  it("drops junk in stars per entry, never the rest of the save", () => {
    const many: Record<string, number> = {};
    for (let i = 0; i < 70; i++) many[`c-${i}`] = 1;
    const parsed = parseSaveSalvaging({
      ...V2,
      v: 3,
      stars: {
        "empress-fast": 2,
        "icon-float": 0,
        "doria-filling": 4,
        "titanic-filling": "3",
        "wonder-sink": 2.5,
        "Has Space": 3,
        ["x".repeat(49)]: 3,
        "fitz-float": null,
      },
    })!;
    expect(parsed.save).toEqual({ ...V2, v: 4, stars: { "empress-fast": 2 } });
    for (const junk of [null, 3, "x", [1, 2], true, {}]) {
      const p = parseSaveSalvaging({ ...V2, v: 3, stars: junk })!;
      expect(p.save).toEqual({ ...V2, v: 4 });
    }
    const capped = parseSaveSalvaging({ ...V2, v: 3, stars: many })!.save;
    expect(Object.keys(capped.stars!)).toHaveLength(MAX_CHALLENGE_STARS);
    // JSON.parse makes "__proto__" an own key: dropped (not an id's shape).
    const text = JSON.stringify({ ...V2, v: 3 }).replace(
      /}$/,
      ',"stars":{"__proto__":3,"constructor":2,"icon-float":1}}'
    );
    const own = parseSaveSalvaging(JSON.parse(text))!.save;
    expect(Object.getPrototypeOf(own.stars)).toBe(Object.prototype);
    expect(starsOf(own, "icon-float")).toBe(1);
    expect(starsOf(own, "constructor")).toBe(2);
    expect(starsOf(emptySave(), "constructor")).toBe(0);
    expect(starsOf(emptySave(), "toString")).toBe(0);
  });

  it("withStars keeps only the best, and the same save otherwise", () => {
    const base = emptySave();
    const one = withStars(base, "empress-fast", 1);
    expect(base.stars).toBeUndefined();
    expect(starsOf(one, "empress-fast")).toBe(1);
    const three = withStars(one, "empress-fast", 3);
    expect(starsOf(three, "empress-fast")).toBe(3);
    expect(withStars(three, "empress-fast", 2)).toBe(three);
    expect(withStars(three, "empress-fast", 3)).toBe(three);
    for (const bad of [0, 4, 1.5, NaN])
      expect(withStars(base, "icon-float", bad)).toBe(base);
    expect(withStars(base, "Not An Id", 2)).toBe(base);
    let full = emptySave();
    for (let i = 0; i < MAX_CHALLENGE_STARS; i++)
      full = withStars(full, `c-${i}`, 1);
    expect(withStars(full, "one-more", 3)).toBe(full);
    // A better try on one it holds still counts.
    expect(starsOf(withStars(full, "c-0", 2), "c-0")).toBe(2);
  });

  it("withStoredStars takes the better of each, and the same save when nothing is better", () => {
    const mine = withStars(withStars(emptySave(), "a", 3), "b", 1);
    const merged = withStoredStars(mine, { a: 1, b: 2, c: 3 });
    expect(merged.stars).toEqual({ a: 3, b: 2, c: 3 });
    expect(withStoredStars(merged, { a: 2, b: 1 })).toBe(merged);
    expect(withStoredStars(merged, undefined)).toBe(merged);
  });

  it("persistSave merges two tabs' stars and finds", () => {
    const storage = new MemoryStorage();
    const tabA = withStars(
      withFound(emptySave(), "titanic", "telemotor"),
      "icon-float",
      3
    );
    const tabB = withStars(withStars(emptySave(), "icon-float", 1), "x", 2);
    persistSave(tabA, storage);
    const b = persistSave(tabB, storage);
    expect(b.save.stars).toEqual({ "icon-float": 3, x: 2 });
    expect(foundOf(b.save, "titanic")).toEqual(["telemotor"]);
    expect(JSON.parse(storage.getItem(SAVE_KEY)!).stars).toEqual({
      "icon-float": 3,
      x: 2,
    });
  });
});
