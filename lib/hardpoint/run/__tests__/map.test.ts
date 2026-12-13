import { EVENT_IDS } from "../events";
import {
  BOSS_ROW,
  FALLBACK_MAP,
  MAP,
  NODE_KINDS,
  type RunMap,
  generateMap,
  isFight,
  isPathOn,
  legacyMap,
  mapPaths,
  mapProblems,
  reachableNodes,
} from "../map";

const SEEDS = 600;
const maps = Array.from({ length: SEEDS }, (_, i) => generateMap(i * 7919 + 1));

/** Every path's node kinds before the boss. */
const pathKinds = (map: RunMap) =>
  mapPaths(map).map((path) =>
    path.slice(0, BOSS_ROW).map((index, row) => map.rows[row][index].kind)
  );

describe("map generation", () => {
  it("is seeded: the same seed draws the same map, and it saves as JSON", () => {
    expect(generateMap(42)).toEqual(generateMap(42));
    expect(generateMap(42)).not.toEqual(generateMap(43));
    const map = generateMap(42);
    expect(JSON.parse(JSON.stringify(map))).toEqual(map);
  });

  it("never needs the fallback, and the fallback passes the rules too", () => {
    expect(maps.filter((m) => m === FALLBACK_MAP)).toHaveLength(0);
    expect(mapProblems(FALLBACK_MAP)).toEqual([]);
    for (const map of maps) expect(mapProblems(map)).toEqual([]);
  });

  it("has six rows: 2 or 3 nodes in each, the boss alone at the top", () => {
    for (const map of maps) {
      expect(map.rows).toHaveLength(MAP.rows);
      for (const row of map.rows.slice(0, BOSS_ROW)) {
        expect(row.length).toBeGreaterThanOrEqual(2);
        expect(row.length).toBeLessThanOrEqual(3);
        expect(row.some((n) => n.kind === "boss")).toBe(false);
      }
      expect(map.rows[BOSS_ROW]).toEqual([{ kind: "boss", next: [] }]);
      expect(map.rows[0].every((n) => n.kind === "battle")).toBe(true);
    }
  });

  it("links every node to 1 or 2 in the next row, and every node can be reached", () => {
    for (const map of maps) {
      for (let r = 0; r < BOSS_ROW; r += 1) {
        const reached = new Set<number>();
        for (const node of map.rows[r]) {
          expect(node.next.length).toBeGreaterThanOrEqual(1);
          expect(node.next.length).toBeLessThanOrEqual(2);
          for (const j of node.next) {
            expect(j).toBeGreaterThanOrEqual(0);
            expect(j).toBeLessThan(map.rows[r + 1].length);
            reached.add(j);
          }
        }
        expect(reached.size).toBe(map.rows[r + 1].length);
      }
      // So every node is on some path from the first row to the boss.
      const onPath = new Set(
        mapPaths(map).flatMap((p) => p.map((i, row) => `${row}.${i}`))
      );
      const all = map.rows.flatMap((row, r) => row.map((_, i) => `${r}.${i}`));
      expect([...onPath].sort()).toEqual(all.sort());
    }
  });

  it("never crosses links: left stays left", () => {
    for (const map of maps) {
      for (let r = 0; r < BOSS_ROW; r += 1) {
        const links = map.rows[r].flatMap((node, i) =>
          node.next.map((j) => [i, j] as const)
        );
        for (const [a, b] of links) {
          for (const [c, d] of links) {
            if (a < c) expect(b).toBeLessThanOrEqual(d);
          }
        }
      }
    }
  });

  it("every path meets 3 or 4 fights before the boss, and at most 2 elites", () => {
    for (const map of maps) {
      for (const kinds of pathKinds(map)) {
        const fights = kinds.filter(isFight).length;
        expect(fights).toBeGreaterThanOrEqual(MAP.minFights);
        expect(fights).toBeLessThanOrEqual(MAP.maxFights);
        expect(kinds.filter((k) => k === "elite").length).toBeLessThanOrEqual(
          2
        );
      }
    }
  });

  it("some path meets an elite, and some path meets none before row 4", () => {
    for (const map of maps) {
      const paths = pathKinds(map);
      expect(paths.some((kinds) => kinds.includes("elite"))).toBe(true);
      expect(paths.some((kinds) => !kinds.slice(0, 3).includes("elite"))).toBe(
        true
      );
    }
  });

  it("gives every event node an event, and uses every kind and event", () => {
    const kinds = new Set<string>();
    const events = new Set<string>();
    const sizes = new Set<number>();
    for (const map of maps) {
      for (const row of map.rows) {
        sizes.add(row.length);
        for (const node of row) {
          kinds.add(node.kind);
          if (node.kind === "event") {
            expect(EVENT_IDS).toContain(node.event);
            events.add(node.event!);
          } else {
            expect(node.event).toBeUndefined();
          }
        }
      }
    }
    expect([...kinds].sort()).toEqual([...NODE_KINDS].sort());
    expect([...events].sort()).toEqual([...EVENT_IDS].sort());
    expect([...sizes].sort()).toEqual([1, 2, 3]);
  });
});

describe("the map rules catch a bad map", () => {
  const good = () => JSON.parse(JSON.stringify(FALLBACK_MAP)) as RunMap;

  it("a crossing", () => {
    const map = good();
    map.rows[0] = [
      { kind: "battle", next: [1] },
      { kind: "battle", next: [0] },
    ];
    expect(mapProblems(map)).toContain("links from row 1 cross");
  });

  it("a node nothing leads to", () => {
    const map = good();
    map.rows[1][1].next = [1];
    expect(mapProblems(map)).toContain("row 3 has a node nothing leads to");
  });

  it("too many fights on a path, or too few", () => {
    const map = good();
    for (const row of map.rows.slice(1, BOSS_ROW)) {
      for (const node of row) node.kind = "battle";
    }
    expect(mapProblems(map)).toContain("a path meets 5 fights");
    for (const row of map.rows.slice(1, BOSS_ROW)) {
      for (const node of row) node.kind = "cache";
    }
    expect(mapProblems(map)).toContain("a path meets 1 fights");
  });

  it("no elite anywhere, or elites on every early path", () => {
    const map = good();
    for (const row of map.rows) {
      for (const node of row) if (node.kind === "elite") node.kind = "battle";
    }
    expect(mapProblems(map)).toContain("no path meets an elite");
    const early = good();
    early.rows[1] = early.rows[1].map((n) => ({ ...n, kind: "elite" }));
    expect(mapProblems(early)).toContain("every path meets an elite early");
  });
});

describe("moving on the map", () => {
  const map = FALLBACK_MAP;

  it("any first-row node to start, then only where the last one leads", () => {
    expect(reachableNodes(map, [])).toEqual([0, 1]);
    expect(reachableNodes(map, [0])).toEqual([0, 1]);
    expect(reachableNodes(map, [1])).toEqual([1]);
    expect(reachableNodes(map, [0, 1, 2, 1, 1])).toEqual([0]);
    expect(reachableNodes(map, [0, 1, 2, 1, 1, 0])).toEqual([]);
  });

  it("knows a real path from a made-up one", () => {
    expect(isPathOn(map, [])).toBe(true);
    expect(isPathOn(map, [0, 1, 1])).toBe(true);
    expect(isPathOn(map, [1, 0])).toBe(false);
    expect(isPathOn(map, [2])).toBe(false);
  });

  it("the 0.10.0 ladder is one node a row, in the old order", () => {
    const ladder = legacyMap();
    expect(ladder.isLegacy).toBe(true);
    expect(ladder.rows.map((row) => row.map((n) => n.kind))).toEqual([
      ["battle"],
      ["elite"],
      ["battle"],
      ["elite"],
      ["battle"],
      ["boss"],
    ]);
    expect(mapPaths(ladder)).toEqual([[0, 0, 0, 0, 0, 0]]);
  });
});
