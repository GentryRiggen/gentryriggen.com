import fs from "fs";
import path from "path";
import {
  type Bundle,
  bundleText,
  isSameGame,
  isUntouched,
  progressOf,
} from "@/lib/account/cloudGame";
import { MAX_DATA } from "@/lib/account/cloudSave";
import { adoptOnDevice } from "@/lib/account/deviceSave";
import { AUTH_STORAGE_KEY } from "@/lib/leaderboard/auth";
import {
  SHIP_BUILDER_CLOUD,
  joinedChallenges,
  mergeShipBuilder,
  resetShipBuilderAdoptedForTests,
} from "../cloudSave";
import { MAX_DESIGNS } from "../challenges/progress";
import { CHALLENGES_KEY } from "../persist/challenges";
import {
  AUTOSAVE_KEY,
  SHIPS_KEY,
  listShips,
  loadAutosave,
} from "../persist/local";
import { parseShip } from "../persist/schema";
import { TEMPLATES } from "../templates";
import { gridPart, testShip } from "../testing";

const LEGACY = JSON.parse(
  fs.readFileSync(
    path.join(__dirname, "../persist/__fixtures__/legacy/v5-olympic.json"),
    "utf8"
  )
) as unknown;

const migrated = () => {
  const result = parseShip(LEGACY);
  if (!result.ok) throw new Error("fixture no longer loads");
  return result.ship;
};

const ship = testShip([gridPart("a", "deck-1x1", 0, 0, 0)]);
const entry = (id: string, savedAt = 1) => ({
  id,
  name: ship.name,
  savedAt,
  ship,
});
const challenges = (designs: object, nickname: string | null = null) =>
  JSON.stringify({
    v: 3,
    designs,
    nickname,
    season: { number: 2, designs: {} },
  });

beforeEach(() => {
  localStorage.clear();
  resetShipBuilderAdoptedForTests();
});

describe("SHIP_BUILDER_CLOUD keys", () => {
  it("bundles the ship, My Ships and the stars, and nothing of the device", () => {
    expect(SHIP_BUILDER_CLOUD.keys).toEqual([
      AUTOSAVE_KEY,
      SHIPS_KEY,
      CHALLENGES_KEY,
    ]);
  });

  it("leaves the board's account to Plane Builder's bundle", () => {
    expect(SHIP_BUILDER_CLOUD.keys).not.toContain(AUTH_STORAGE_KEY);
  });
});

describe("normalize", () => {
  it("takes an old ship and the same ship migrated as the same game", () => {
    const old: Bundle = {
      [AUTOSAVE_KEY]: JSON.stringify({ ship: LEGACY, savedId: "s1" }),
      [SHIPS_KEY]: JSON.stringify([{ ...entry("s1"), ship: LEGACY }]),
    };
    const resaved: Bundle = {
      [AUTOSAVE_KEY]: JSON.stringify({ ship: migrated(), savedId: "s1" }),
      [SHIPS_KEY]: JSON.stringify([{ ...entry("s1"), ship: migrated() }]),
    };
    expect(isSameGame(SHIP_BUILDER_CLOUD, old, resaved)).toBe(true);
  });

  it("sees a renamed, added or newer-build ship as a change", () => {
    const base: Bundle = { [SHIPS_KEY]: JSON.stringify([entry("s1")]) };
    const renamed: Bundle = {
      [SHIPS_KEY]: JSON.stringify([
        { ...entry("s1"), ship: { ...ship, name: "Mine" } },
      ]),
    };
    const added: Bundle = {
      [SHIPS_KEY]: JSON.stringify([entry("s1"), entry("s2", 2)]),
    };
    const withHidden: Bundle = {
      [SHIPS_KEY]: JSON.stringify([entry("s1"), { id: "x", ship: { v: 99 } }]),
    };
    for (const other of [renamed, added, withHidden]) {
      expect(isSameGame(SHIP_BUILDER_CLOUD, base, other)).toBe(false);
    }
  });

  it("ignores how the ship list happens to be ordered and duplicated", () => {
    const a: Bundle = {
      [SHIPS_KEY]: JSON.stringify([entry("s2", 2), entry("s1", 1)]),
    };
    const b: Bundle = {
      [SHIPS_KEY]: JSON.stringify([
        entry("s1", 1),
        entry("s2", 0),
        entry("s2", 2),
      ]),
    };
    expect(isSameGame(SHIP_BUILDER_CLOUD, a, b)).toBe(true);
  });
});

describe("isUntouched", () => {
  it("is true for a fresh game", () => {
    expect(isUntouched(SHIP_BUILDER_CLOUD, {})).toBe(true);
  });

  it("is true for an empty hull and a season read from the board", () => {
    const bundle: Bundle = {
      [AUTOSAVE_KEY]: JSON.stringify({ ship: testShip([]), savedId: null }),
      [SHIPS_KEY]: "[]",
      [CHALLENGES_KEY]: challenges({}),
    };
    expect(isUntouched(SHIP_BUILDER_CLOUD, bundle)).toBe(true);
  });

  it.each<[string, Bundle]>([
    [
      "a ship under way",
      { [AUTOSAVE_KEY]: JSON.stringify({ ship, savedId: null }) },
    ],
    ["a saved ship", { [SHIPS_KEY]: JSON.stringify([entry("s1")]) }],
    [
      "stars",
      { [CHALLENGES_KEY]: challenges({ unsaved: { evacuation: 100 } }) },
    ],
    ["an unreadable autosave", { [AUTOSAVE_KEY]: "{not json" }],
  ])("is false with %s", (_, bundle) => {
    expect(isUntouched(SHIP_BUILDER_CLOUD, bundle)).toBe(false);
  });
});

describe("progressOf", () => {
  it("ranks ships saved above stars above a ship under way", () => {
    const building: Bundle = {
      [AUTOSAVE_KEY]: JSON.stringify({ ship, savedId: null }),
    };
    const stars: Bundle = {
      [CHALLENGES_KEY]: challenges({ unsaved: { evacuation: 100 } }),
    };
    const oneShip: Bundle = { [SHIPS_KEY]: JSON.stringify([entry("s1")]) };
    const twoShips: Bundle = {
      [SHIPS_KEY]: JSON.stringify([entry("s1"), entry("s2", 2)]),
    };
    const order = [{}, building, stars, oneShip, twoShips].map((b) =>
      progressOf(SHIP_BUILDER_CLOUD, b)
    );
    expect(order).toEqual([...order].sort((a, b) => a - b));
    expect(new Set(order).size).toBe(order.length);
  });
});

describe("isNewer", () => {
  it("spots a newer build's ship or stars", () => {
    const newer = (bundle: Bundle) => SHIP_BUILDER_CLOUD.isNewer?.(bundle);
    expect(newer({ [SHIPS_KEY]: JSON.stringify([entry("s1")]) })).toBe(false);
    expect(
      newer({ [SHIPS_KEY]: JSON.stringify([{ id: "x", ship: { v: 99 } }]) })
    ).toBe(true);
    expect(newer({ [AUTOSAVE_KEY]: JSON.stringify({ ship: { v: 99 } }) })).toBe(
      true
    );
    expect(newer({ [CHALLENGES_KEY]: JSON.stringify({ v: 99 }) })).toBe(true);
  });
});

describe("a game taken from the account", () => {
  const theirs: Bundle = {
    [AUTOSAVE_KEY]: JSON.stringify({ ship, savedId: "s9" }),
    [SHIPS_KEY]: JSON.stringify([entry("s9")]),
  };

  it("is written before the first load, over what the old page saved", () => {
    expect(adoptOnDevice(SHIP_BUILDER_CLOUD, theirs, Date.now())).toBe(true);
    // The old page saves its own ship as it unloads.
    localStorage.setItem(
      AUTOSAVE_KEY,
      JSON.stringify({ ship: testShip([]), savedId: null })
    );
    localStorage.setItem(SHIPS_KEY, "[]");

    const loaded = loadAutosave();
    expect(loaded.kind === "ok" && loaded.savedId).toBe("s9");
    expect(listShips().map((s) => s.id)).toEqual(["s9"]);
  });

  it("is written once a page, never over what is played later", () => {
    expect(listShips()).toEqual([]);
    adoptOnDevice(SHIP_BUILDER_CLOUD, theirs, Date.now());
    localStorage.setItem(SHIPS_KEY, "[]");
    expect(listShips()).toEqual([]);
  });
});

describe("size", () => {
  it("fits a shelf of every template under the account's limit", () => {
    const ships = Object.values(TEMPLATES)
      .flat()
      .map((template, i) => ({
        id: `ship-${i}`,
        name: template.name,
        savedAt: i,
        ship: template.build(),
      }));
    const text = bundleText(SHIP_BUILDER_CLOUD, {
      [AUTOSAVE_KEY]: JSON.stringify({ ship: ships[0].ship, savedId: null }),
      [SHIPS_KEY]: JSON.stringify(ships),
    });
    expect(ships.length).toBeGreaterThanOrEqual(15);
    expect(text.length).toBeLessThan(MAX_DATA);
  });
});

describe("two shelves joined", () => {
  const shelf = (...entries: object[]) => ({
    [SHIPS_KEY]: JSON.stringify(entries),
  });
  const idsIn = (bundle: Record<string, string> | null) =>
    (JSON.parse(bundle![SHIPS_KEY]) as { id: string; savedAt: number }[])
      .map((e) => `${e.id}@${e.savedAt}`)
      .sort();

  it("keeps every ship from both, the newest save of one both have", () => {
    const merged = mergeShipBuilder(
      shelf(entry("a", 5), entry("b", 2)),
      shelf(entry("a", 9), entry("c", 1))
    );
    expect(idsIn(merged)).toEqual(["a@9", "b@2", "c@1"]);
    expect(SHIP_BUILDER_CLOUD.merge).toBe(mergeShipBuilder);
  });

  it("keeps an entry it can't read as it was", () => {
    const odd = { id: "x", savedAt: 3, ship: { nope: true } };
    const merged = mergeShipBuilder(shelf(entry("a")), shelf(odd));
    expect(JSON.parse(merged![SHIPS_KEY])).toContainEqual(odd);
  });

  it("keeps the best star of each challenge on each ship from both", () => {
    const here = JSON.stringify({
      v: 3,
      designs: { s1: { evacuation: 100 }, s2: { evacuation: 10 } },
      nickname: null,
      season: { number: 2, designs: { s1: { evacuation: 100 } } },
    });
    const there = JSON.stringify({
      v: 3,
      designs: { s2: { evacuation: 90 }, s3: { evacuation: 50 } },
      nickname: null,
      season: { number: 2, designs: { s3: { evacuation: 50 } } },
    });
    const merged = mergeShipBuilder(
      { ...shelf(entry("s1")), [CHALLENGES_KEY]: here },
      { ...shelf(entry("s2")), [CHALLENGES_KEY]: there }
    );
    const stars = JSON.parse(merged![CHALLENGES_KEY]);
    expect(stars.designs).toEqual({
      s1: { evacuation: 100 },
      s2: { evacuation: 90 },
      s3: { evacuation: 50 },
    });
    expect(stars.season.designs).toEqual({
      s1: { evacuation: 100 },
      s3: { evacuation: 50 },
    });
  });

  it("leaves the other device's unsaved ship out, and never goes past the cap", () => {
    const many = (prefix: string, n: number) =>
      Object.fromEntries(
        Array.from({ length: n }, (_, i) => [
          `${prefix}${i}`,
          { evacuation: 1 },
        ])
      );
    const here = JSON.stringify({
      v: 3,
      designs: { ...many("h", MAX_DESIGNS - 1), unsaved: { evacuation: 5 } },
      nickname: null,
      season: { number: 2, designs: {} },
    });
    const there = JSON.stringify({
      v: 3,
      designs: {
        h0: { evacuation: 9 },
        unsaved: { evacuation: 80 },
        ...many("t", 3),
      },
      nickname: null,
      season: { number: 2, designs: { unsaved: { evacuation: 80 } } },
    });
    const stars = JSON.parse(joinedChallenges(here, there)!);
    expect(Object.keys(stars.designs)).toHaveLength(MAX_DESIGNS);
    expect(stars.designs.unsaved).toEqual({ evacuation: 5 });
    expect(stars.designs.h0).toEqual({ evacuation: 9 });
    expect(stars.season.designs).toEqual({});
  });

  it("keeps the ship being built here", () => {
    const building = (name: string) =>
      JSON.stringify({ ship: { ...ship, name }, savedId: null });
    const merged = mergeShipBuilder(
      { [AUTOSAVE_KEY]: building("Mine") },
      { [AUTOSAVE_KEY]: building("Theirs") }
    );
    expect(merged![AUTOSAVE_KEY]).toBe(building("Mine"));
  });
});
