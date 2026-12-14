import { findsFor } from "../../dive/finds";
import { CHALLENGES } from "../../ram/challenges";
import {
  MAX_STICKERS,
  SAVE_KEY,
  emptySave,
  loadSaveResult,
  persistSave,
  stickersOf,
  withBackfilledStickers,
  withProvenStickers,
  withStickers,
  withStoredStickers,
  withSunk,
  type StorageLike,
} from "../../save";
import { SHIP_IDS, defaultWreckOf, getShip } from "../../ships";
import { walkMapFor } from "../../walk/registry";
import {
  ALL_STICKERS,
  BOOK_STICKERS,
  ERAS_IN_GAME,
  STICKER_PAGES,
  SUNK_GOAL,
  earnedCount,
  eraOf,
  provenStickers,
  stickerOf,
  stickersForRun,
  stickersOfShip,
  storySurvives,
  walkSticker,
} from "..";

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}

describe("the sticker book's pages", () => {
  it("has one page per ship, in the title's order", () => {
    expect(STICKER_PAGES.map((p) => p.ship)).toEqual([...SHIP_IDS]);
  });

  it("offers each sticker only where the ship can earn it", () => {
    for (const ship of SHIP_IDS) {
      const kinds = stickersOfShip(ship).map((s) => s.kind);
      expect(kinds).toContain("story");
      expect(kinds).toContain("movie");
      expect(kinds).toContain("whatif");
      expect(kinds).toContain("name");
      expect(kinds.includes("finds")).toBe(findsFor(ship).length > 0);
      expect(kinds.includes("walk")).toBe(walkMapFor(ship) !== null);
      expect(kinds.includes("stars")).toBe(
        CHALLENGES.some((c) => c.target === ship || c.rammer === ship)
      );
    }
  });

  it("gives every sticker a unique id, a short label and a one-line hint", () => {
    const ids = ALL_STICKERS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const s of ALL_STICKERS) {
      expect(s.label.length).toBeGreaterThan(0);
      expect(s.label.length).toBeLessThanOrEqual(14);
      expect(s.hint.length).toBeLessThanOrEqual(32);
      expect(s.id).toMatch(/^[a-z0-9-]{1,32}:[a-z0-9-]{1,32}$/);
      expect(stickerOf(s.id)).toBe(s);
    }
    expect(BOOK_STICKERS.every((s) => s.ship === null)).toBe(true);
  });

  it("has well over a hundred stickers", () => {
    expect(ALL_STICKERS.length).toBeGreaterThan(100);
    expect(ALL_STICKERS.length).toBeLessThan(MAX_STICKERS);
  });

  it("every era in the game has a ship", () => {
    expect(ERAS_IN_GAME.length).toBeGreaterThanOrEqual(2);
    for (const era of ERAS_IN_GAME)
      expect(SHIP_IDS.some((id) => eraOf(getShip(id).year) === era)).toBe(true);
  });

  it("counts only this build's stickers, each once", () => {
    expect(
      earnedCount(["titanic:story", "titanic:story", "newship:story", "x:y"])
    ).toBe(1);
  });
});

describe("earning stickers from a run", () => {
  const run = {
    ship: "titanic" as const,
    wreck: "titanic" as const,
    mode: "real" as const,
    movie: false,
    ram: false,
    outcome: "broke-in-two" as const,
  };

  it("her story to the end, and the movie", () => {
    expect(stickersForRun(run)).toEqual(["titanic:story"]);
    expect(stickersForRun({ ...run, movie: true })).toEqual([
      "titanic:story",
      "titanic:movie",
    ]);
  });

  it("only in her own story (her Play button's)", () => {
    expect(stickersForRun({ ...run, wreck: "lusitania" })).toEqual([]);
    // A ship with no wreck of her own plays her default story.
    expect(
      stickersForRun({ ...run, ship: "icon", wreck: defaultWreckOf("icon") })
    ).toEqual(["icon:story"]);
  });

  it("a What if saves her, or for a ship whose story she survives, any What if", () => {
    const whatIf = { ...run, mode: "whatif" as const };
    expect(stickersForRun(whatIf)).toEqual([]);
    expect(stickersForRun({ ...whatIf, outcome: "floated" })).toEqual([
      "titanic:whatif",
    ]);
    expect(storySurvives("olympic")).toBe(true);
    expect(
      stickersForRun({ ...whatIf, ship: "olympic", wreck: "olympic" })
    ).toEqual(["olympic:whatif"]);
  });

  it("any ship crash to the end earns the crash sticker", () => {
    expect(stickersForRun({ ...run, ram: true, wreck: "olympic" })).toEqual([
      "book:crash",
    ]);
  });

  it("walking her decks, only where she has decks to walk", () => {
    expect(walkSticker("titanic")).toBe("titanic:walk");
    const noWalk = SHIP_IDS.find((id) => walkMapFor(id) === null)!;
    expect(walkSticker(noWalk)).toBeNull();
  });
});

describe("stickers the save proves", () => {
  it("all her finds, three stars, her own name", () => {
    const save = {
      ...emptySave(),
      found: { titanic: findsFor("titanic").map((f) => f.id) },
      stars: { "fitz-float": 3 as const, "empress-fast": 2 as const },
      styleByShip: {
        vasa: {
          name: { text: "Big Ben", font: "hers", color: "hers", big: false },
        },
        mary: {
          name: { text: "  ", font: "hers", color: "hers", big: false },
        },
      },
    } as Parameters<typeof provenStickers>[0];
    expect(provenStickers(save).sort()).toEqual(
      ["titanic:finds", "fitzgerald:stars", "lusitania:stars", "vasa:name"]
        .slice()
        .sort()
    );
  });

  it("the book-wide counts", () => {
    const sunk = SHIP_IDS.slice(0, SUNK_GOAL);
    const proven = provenStickers({
      seen: {
        endings: ["sank", "floated", "broke-in-two", "aground", "capsized"],
      },
      found: {
        titanic: findsFor("titanic").map((f) => f.id),
        lusitania: findsFor("lusitania").map((f) => f.id),
      },
      sunk,
    });
    expect(proven).toContain("book:ten-finds");
    expect(proven).toContain("book:ten-sunk");
    expect(proven).toContain("book:every-ending");
    const eras = new Set(sunk.map((s) => eraOf(getShip(s).year)));
    expect(proven.includes("book:every-era")).toBe(
      ERAS_IN_GAME.every((e) => eras.has(e))
    );
    const everyEra = ERAS_IN_GAME.map((e) =>
      SHIP_IDS.find((id) => eraOf(getShip(id).year) === e)!
    );
    expect(provenStickers({ seen: { endings: [] }, sunk: everyEra })).toContain(
      "book:every-era"
    );
  });
});

describe("save v4: the sticker book (1.58)", () => {
  it("adds stickers once, in order, never past the cap", () => {
    const a = withStickers(emptySave(), ["titanic:story", "titanic:story"]);
    expect(stickersOf(a)).toEqual(["titanic:story"]);
    expect(withStickers(a, ["titanic:story"])).toBe(a);
    expect(withStickers(a, ["Not An Id", "x"])).toBe(a);
    const many = Array.from({ length: MAX_STICKERS + 5 }, (_, i) => `s:${i}`);
    expect(stickersOf(withStickers(a, many))).toHaveLength(MAX_STICKERS);
  });

  it("keeps the ships sunk once each", () => {
    const a = withSunk(withSunk(emptySave(), "titanic"), "titanic");
    expect(a.sunk).toEqual(["titanic"]);
  });

  it("back-fills a v3 save from what it proves", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        v: 3,
        settings: { sound: true, speed: 30, camera: "orbit" },
        seen: { realNight: true, endings: ["sank"], rammed: true },
        lastWhatIf: [],
        found: {
          vasa: findsFor("vasa").map((f) => f.id),
          titanic: ["boilers"],
        },
        stars: { "carpathia-break": 3 },
      })
    );
    const r = loadSaveResult(0, storage);
    expect(r.writable).toBe(true);
    expect(r.save.v).toBe(4);
    expect(r.save.sunk).toEqual(["titanic", "vasa"]);
    expect([...stickersOf(r.save)].sort()).toEqual(
      ["book:crash", "vasa:finds", "carpathia:stars", "mary:stars"].sort()
    );
    // Nothing else changed.
    expect(r.save.stars).toEqual({ "carpathia-break": 3 });
    expect(withBackfilledStickers(r.save)).toBe(r.save);
  });

  it("a v4 save gets any proven sticker it lacks, never the crash back-fill", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        ...emptySave(),
        seen: { realNight: false, endings: [], rammed: true },
        stars: { "fitz-float": 3 },
      })
    );
    const r = loadSaveResult(0, storage);
    expect([...stickersOf(r.save)].sort()).toEqual(
      ["fitzgerald:stars", "lusitania:stars"].sort()
    );
    expect(withProvenStickers(r.save)).toBe(r.save);
  });

  it("drops junk stickers and sunk ships one by one", () => {
    const storage = new MemoryStorage();
    storage.setItem(
      SAVE_KEY,
      JSON.stringify({
        ...emptySave(),
        stickers: ["titanic:story", 3, "BAD", "titanic:story", "future:ship"],
        sunk: ["titanic", "a-newer-ship", "titanic", 7, "Not One"],
      })
    );
    const r = loadSaveResult(0, storage);
    expect(r.save.stickers).toEqual(["titanic:story", "future:ship"]);
    // A newer build's ship is kept, but only this build's ships count.
    expect(r.save.sunk).toEqual(["titanic", "a-newer-ship"]);
  });

  it("merges two tabs' stickers and ships sunk as a union", () => {
    const storage = new MemoryStorage();
    const tabA = withSunk(withStickers(emptySave(), ["titanic:story"]), "vasa");
    const tabB = withSunk(
      withStickers(emptySave(), ["vasa:movie", "titanic:story"]),
      "titanic"
    );
    expect(persistSave(tabA, storage).ok).toBe(true);
    const w = persistSave(tabB, storage);
    expect(w.ok).toBe(true);
    expect(w.save.stickers).toEqual(["vasa:movie", "titanic:story"]);
    expect(w.save.sunk).toEqual(["titanic", "vasa"]);
    const again = persistSave(tabA, storage);
    expect([...stickersOf(again.save)].sort()).toEqual(
      ["titanic:story", "vasa:movie"].sort()
    );
    expect(withStoredStickers(again.save, w.save)).toBe(again.save);
  });

  it("never writes over a newer build's save", () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, JSON.stringify({ v: 5 }));
    const w = persistSave(
      withStickers(emptySave(), ["titanic:story"]),
      storage
    );
    expect(w.newer).toBe(true);
    expect(storage.getItem(SAVE_KEY)).toBe('{"v":5}');
  });
});
