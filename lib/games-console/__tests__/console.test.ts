import { markOf, orderShelf } from "../order";
import { notePlayed, parsePlayed, PLAYED_KEY } from "../played";
import { hasSave, PROGRESS, progressOf } from "../progress";
import { findGames, findReleases } from "../search";
import type { ShelfGame } from "../shelf";
import { buildReleases, buildShelf } from "../shelf";
import { MAX_WEEKS, releaseWeeks, shadeOf } from "../weeks";

const store = (data: Record<string, string> = {}) => ({
  data,
  getItem: (key: string) => data[key] ?? null,
  setItem: (key: string, value: string) => {
    data[key] = value;
  },
});

const game = (over: Partial<ShelfGame>): ShelfGame => ({
  id: "a",
  name: "A",
  tagline: "",
  description: "",
  href: "/a",
  version: "1.4.0",
  firstDay: "2026-12-01",
  latestDay: "2026-12-30",
  news: "",
  releases: 1,
  ...over,
});
const day = (iso: string) => Date.parse(`${iso}T12:00:00Z`);

describe("what was played", () => {
  it("is kept per game, the newest opening winning", () => {
    const s = store();
    notePlayed("shipwreck", "1.2.0", 100, s);
    notePlayed("hardpoint", "0.9.0", 200, s);
    notePlayed("shipwreck", "1.3.0", 300, s);
    expect(parsePlayed(s.data[PLAYED_KEY])).toEqual({
      shipwreck: { at: 300, version: "1.3.0" },
      hardpoint: { at: 200, version: "0.9.0" },
    });
  });

  it("starts again from nonsense, and never throws", () => {
    for (const text of ["", "{", "[]", "null", '{"a":3,"b":{"at":"x"}}'])
      expect(parsePlayed(text)).toEqual({});
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new Error("full");
      },
    };
    expect(() => notePlayed("a", "1.0.0", 1, full)).not.toThrow();
  });

  it("puts the last game played first and leaves the rest as they were", () => {
    const shelf = ["a", "b", "c", "d"].map((id) => game({ id }));
    const played = {
      c: { at: 50, version: null },
      d: { at: 90, version: null },
    };
    expect(orderShelf(shelf, played).map((g) => g.id)).toEqual([
      "d",
      "c",
      "a",
      "b",
    ]);
  });
});

describe("the marks", () => {
  it("says Updated for a real release since, never for a patch", () => {
    const now = day("2026-12-31");
    const since = (version: string | null) =>
      markOf(game({ version: "1.4.2" }), { at: 1, version }, now);
    expect(since("1.3.9")).toBe("Updated");
    expect(since("1.4.0")).toBeNull();
    expect(since(null)).toBeNull();
  });

  it("says New for two weeks, until it is played", () => {
    const fresh = game({ firstDay: "2026-12-25" });
    expect(markOf(fresh, undefined, day("2026-12-31"))).toBe("New");
    expect(markOf(fresh, undefined, day("2027-01-20"))).toBeNull();
    expect(
      markOf(fresh, { at: 1, version: "1.4.0" }, day("2026-12-31"))
    ).toBeNull();
  });
});

describe("finding things", () => {
  const shelf = buildShelf();
  const names = (query: string) =>
    findGames(shelf, query, null).map((g) => g.id);

  it("finds games by what people call them", () => {
    expect(names("ladybug")).toEqual(["bug-safari"]);
    expect(names("ROBOT cards")).toEqual(["hardpoint"]);
    expect(names("")).toHaveLength(shelf.length);
    expect(findGames(shelf, "", "battle").map((g) => g.id)).toEqual([
      "hardpoint",
    ]);
  });

  it("finds what is inside them from the release notes", () => {
    const found = findReleases(buildReleases(), "kraken");
    expect(found.length).toBeGreaterThan(0);
    expect(found[0].g).toBe("shipwreck");
    expect(findReleases(buildReleases(), "k")).toEqual([]);
  });
});

describe("the release grid", () => {
  const line = (g: string, d: string) => ({ g, d, v: "1.0.0", t: "" });

  it("counts releases in their week, Monday first", () => {
    const { starts, counts } = releaseWeeks([
      line("a", "2026-12-21"),
      line("a", "2026-12-27"),
      line("b", "2026-12-28"),
    ]);
    expect(starts.map((ms) => new Date(ms).toISOString().slice(0, 10))).toEqual(
      ["2026-12-21", "2026-12-28"]
    );
    expect(counts).toEqual({ a: [2, 0], b: [0, 1] });
  });

  it("keeps to the last half year, and has nothing to say about nothing", () => {
    const long = releaseWeeks([
      line("a", "2025-01-01"),
      line("a", "2026-12-28"),
    ]);
    expect(long.starts).toHaveLength(MAX_WEEKS);
    expect(releaseWeeks([]).starts).toEqual([]);
  });

  it("shades by fixed steps", () => {
    expect([0, 1, 3, 4, 10, 25, 111].map(shadeOf)).toEqual([
      0, 1, 1, 2, 3, 4, 4,
    ]);
  });
});

describe("your numbers", () => {
  it("come from the games' own saves", async () => {
    const s = store({
      "bug-safari:v2": "{broken",
      "floodgate:v1": "null",
    });
    expect(hasSave("bug-safari", s)).toBe(true);
    expect(hasSave("shipwreck", s)).toBe(false);
    await expect(progressOf("shipwreck", s)).resolves.toEqual([]);
  });

  it.each(Object.keys(PROGRESS))(
    "%s: a damaged save shows nothing and breaks nothing",
    async (id) => {
      for (const text of ["", "{", "null", "[]", '{"v":1}', "7"]) {
        const s = store(
          Object.fromEntries(PROGRESS[id].keys.map((key) => [key, text]))
        );
        const figures = await progressOf(id, s);
        for (const f of figures) expect(f.value).not.toBeNaN();
        // Only read, never written.
        expect(Object.values(s.data).every((v) => v === text)).toBe(true);
      }
    }
  );

  it("reads real progress", async () => {
    const { saveText } = await import("@/lib/bug-safari/save");
    const { newProgress } = await import("@/lib/bug-safari/progress");
    const { ALL_BUGS } = await import("@/lib/bug-safari/bugs");
    const met = { [ALL_BUGS[0].id]: 2, [ALL_BUGS[1].id]: 1 };
    const s = store({ "bug-safari:v2": saveText({ ...newProgress(), met }) });
    await expect(progressOf("bug-safari", s)).resolves.toEqual([
      { value: 2, of: ALL_BUGS.length, label: "bugs met" },
    ]);

    const hp = await import("@/lib/hardpoint/save");
    const save = hp.emptySave();
    save.stats.wins = 3;
    save.stats.losses = 1;
    const figures = await progressOf(
      "hardpoint",
      store({ [hp.SAVE_KEY]: JSON.stringify(save) })
    );
    expect(figures[0]).toEqual({ value: 3, of: 4, label: "battles won" });
    expect(typeof figures[1].value).toBe("string");
  });
});
