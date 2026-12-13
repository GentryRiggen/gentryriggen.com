/**
 * The run map (0.11.0): six rows of nodes climbing to the boss, like a
 * Slay the Spire map but short. Pure and seeded: the same seed always makes
 * the same map, and the map is saved with the run.
 *
 * - Rows 1 to 5 (indices 0 to 4) have 2 or 3 nodes; row 6 is the boss.
 * - Each node links to 1 or 2 nodes in the next row, and links never cross
 *   (if a is left of b, everything a links to is left of or level with
 *   everything b links to). Every node can be reached.
 * - Row 1 is all battles. Rows 2 to 5 mix battles, elites, depots, caches
 *   and events.
 * - Every path meets 3 or 4 fights (battles and elites) before the boss.
 *   At least one path meets an elite, at most two on any path, and at least
 *   one path meets no elite before row 4.
 * - A fight in row n is that row's commander (lib/hardpoint/run/commanders.ts),
 *   their elite form on an elite node.
 *
 * Maps are made by rejection: draw a shape and kinds from the seed, keep
 * the first that passes `mapProblems`. A fixed map that passes is the
 * (never seen in practice) fallback.
 */

import { mulberry32, shuffle } from "../battle/rng";
import { EVENT_IDS, type EventId } from "./events";
import { mixSeed } from "./seed";

export type NodeKind =
  "battle" | "elite" | "depot" | "cache" | "event" | "boss";

export const NODE_KINDS: readonly NodeKind[] = [
  "battle",
  "elite",
  "depot",
  "cache",
  "event",
  "boss",
];

export interface MapNode {
  kind: NodeKind;
  /** The nodes it leads to in the next row (indices, ascending). */
  next: number[];
  /** The event at an event node. */
  event?: EventId;
}

export interface RunMap {
  /** Bottom up: rows[0] is the first row, the last is the boss. */
  rows: MapNode[][];
  /**
   * The 0.10.0 ladder, one node a row: a run carried over from before the
   * map plays the rest of it there (exempt from the shape rules).
   */
  isLegacy?: boolean;
}

/** The map's shape rules. */
export const MAP = {
  rows: 6,
  minNodes: 2,
  maxNodes: 3,
  maxLinks: 2,
  minFights: 3,
  maxFights: 4,
  maxElitesOnPath: 2,
  /** Some path meets no elite in rows before this one (0-based: row 4). */
  eliteFreeBelow: 3,
  /** How often a node in rows 2 to 5 is each kind (out of the sum). */
  weights: {
    battle: 40,
    elite: 16,
    depot: 14,
    cache: 13,
    event: 17,
  } as Record<Exclude<NodeKind, "boss">, number>,
  attempts: 400,
} as const;

export const BOSS_ROW = MAP.rows - 1;

export const isFight = (kind: NodeKind) =>
  kind === "battle" || kind === "elite" || kind === "boss";

function pickWeighted(random: () => number): Exclude<NodeKind, "boss"> {
  const entries = Object.entries(MAP.weights) as [
    Exclude<NodeKind, "boss">,
    number,
  ][];
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let roll = random() * total;
  for (const [kind, weight] of entries) {
    roll -= weight;
    if (roll < 0) return kind;
  }
  return "battle";
}

/**
 * Links from a row of `from` nodes to one of `to` nodes that never cross:
 * a staircase from the left pair to the right pair, each step moving the
 * left end, the right end or both. Null if a node would get too many links.
 */
function staircase(from: number, to: number, random: () => number) {
  const next: number[][] = Array.from({ length: from }, () => []);
  let i = 0;
  let j = 0;
  next[0].push(0);
  while (i < from - 1 || j < to - 1) {
    const moves: ("both" | "left" | "right")[] = [];
    if (i < from - 1 && j < to - 1) moves.push("both");
    // The last left node can only take one more link: don't leave it two.
    if (i < from - 1 && !(i + 1 === from - 1 && to - 1 - j > 1)) {
      moves.push("left");
    }
    if (j < to - 1 && next[i].length < MAP.maxLinks) moves.push("right");
    if (moves.length === 0) return null;
    const move = moves[Math.floor(random() * moves.length)];
    if (move !== "right") i += 1;
    if (move !== "left") j += 1;
    next[i].push(j);
    if (next[i].length > MAP.maxLinks) return null;
  }
  return next;
}

function drawMap(random: () => number): RunMap | null {
  const sizes = Array.from({ length: BOSS_ROW }, () =>
    random() < 0.5 ? MAP.minNodes : MAP.maxNodes
  );
  const events = shuffle(EVENT_IDS, random);
  let nextEvent = 0;
  const rows: MapNode[][] = [];
  for (let r = 0; r < BOSS_ROW; r += 1) {
    const to = r + 1 < BOSS_ROW ? sizes[r + 1] : 1;
    const links = staircase(sizes[r], to, random);
    if (!links) return null;
    rows.push(
      links.map((next) => {
        const kind = r === 0 ? "battle" : pickWeighted(random);
        if (kind !== "event") return { kind, next };
        const event = events[nextEvent % events.length];
        nextEvent += 1;
        return { kind, next, event };
      })
    );
  }
  rows.push([{ kind: "boss", next: [] }]);
  return { rows };
}

/**
 * The map if generation ever ran out of tries (it passes `mapProblems`;
 * a test checks).
 */
export const FALLBACK_MAP: RunMap = {
  rows: [
    [
      { kind: "battle", next: [0, 1] },
      { kind: "battle", next: [1] },
    ],
    [
      { kind: "elite", next: [0] },
      { kind: "cache", next: [1, 2] },
    ],
    [
      { kind: "battle", next: [0] },
      { kind: "elite", next: [0, 1] },
      { kind: "battle", next: [1] },
    ],
    [
      { kind: "depot", next: [0, 1] },
      { kind: "event", next: [1], event: "fieldCrew" },
    ],
    [
      { kind: "battle", next: [0] },
      { kind: "elite", next: [0] },
    ],
    [{ kind: "boss", next: [] }],
  ],
};

/** The run's map, from its seed. */
export function generateMap(seed: number): RunMap {
  // One stream for every try: seeds near each other never share a map.
  const random = mulberry32(mixSeed(seed, 7));
  for (let attempt = 0; attempt < MAP.attempts; attempt += 1) {
    const map = drawMap(random);
    if (map && mapProblems(map).length === 0) return map;
  }
  return FALLBACK_MAP;
}

/**
 * The 0.10.0 ladder as a map: Brix, elite Okoro, Rook, elite Harrow,
 * Varga, Kessra. A run saved before the map plays the rest of it here, so
 * nothing about it changes.
 */
export function legacyMap(): RunMap {
  const kinds: NodeKind[] = ["battle", "elite", "battle", "elite", "battle"];
  return {
    rows: [
      ...kinds.map((kind) => [{ kind, next: [0] }]),
      [{ kind: "boss" as const, next: [] }],
    ],
    isLegacy: true,
  };
}

/** Every path from the first row to the boss (node index per row). */
export function mapPaths(map: RunMap): number[][] {
  const out: number[][] = [];
  const walk = (row: number, index: number, path: number[]) => {
    const here = [...path, index];
    const node = map.rows[row]?.[index];
    if (!node) return;
    if (row === map.rows.length - 1) {
      out.push(here);
      return;
    }
    for (const next of node.next) walk(row + 1, next, here);
  };
  map.rows[0]?.forEach((_, i) => walk(0, i, []));
  return out;
}

const kindsOn = (map: RunMap, path: readonly number[]) =>
  path.map((index, row) => map.rows[row][index].kind);

/**
 * What's wrong with a map, against the rules at the top of this file (an
 * empty list for a good map). The generator and the tests use it.
 */
export function mapProblems(map: RunMap): string[] {
  const problems: string[] = [];
  const { rows } = map;
  if (rows.length !== MAP.rows) return [`${rows.length} rows`];
  const boss = rows[BOSS_ROW];
  if (boss.length !== 1 || boss[0].kind !== "boss") {
    problems.push("the last row isn't the boss");
  }
  for (let r = 0; r < BOSS_ROW; r += 1) {
    const row = rows[r];
    const below = rows[r + 1];
    if (row.length < MAP.minNodes || row.length > MAP.maxNodes) {
      problems.push(`row ${r + 1} has ${row.length} nodes`);
    }
    if (r === 0 && row.some((n) => n.kind !== "battle")) {
      problems.push("row 1 isn't all battles");
    }
    if (row.some((n) => n.kind === "boss")) {
      problems.push(`row ${r + 1} has a boss`);
    }
    if (row.some((n) => n.kind === "event" && !n.event)) {
      problems.push(`row ${r + 1} has an event with no event`);
    }
    const reached = new Set<number>();
    row.forEach((node, i) => {
      const n = node.next;
      if (n.length < 1 || n.length > MAP.maxLinks) {
        problems.push(`node ${r + 1}.${i + 1} has ${n.length} links`);
      }
      if (
        n.some((j, k) => j < 0 || j >= below.length || (k > 0 && j <= n[k - 1]))
      ) {
        problems.push(`node ${r + 1}.${i + 1} links are out of order`);
      }
      n.forEach((j) => reached.add(j));
      // No crossings: everything a later node links to is level or right.
      for (let i2 = i + 1; i2 < row.length; i2 += 1) {
        if (Math.min(...row[i2].next) < Math.max(...n)) {
          problems.push(`links from row ${r + 1} cross`);
        }
      }
    });
    if (reached.size !== below.length) {
      problems.push(`row ${r + 2} has a node nothing leads to`);
    }
  }
  if (problems.length > 0) return problems;
  const paths = mapPaths(map);
  let someElite = false;
  let someEliteFree = false;
  for (const path of paths) {
    const kinds = kindsOn(map, path).slice(0, BOSS_ROW);
    const fights = kinds.filter(isFight).length;
    if (fights < MAP.minFights || fights > MAP.maxFights) {
      problems.push(`a path meets ${fights} fights`);
    }
    const elites = kinds.filter((k) => k === "elite").length;
    if (elites > MAP.maxElitesOnPath) {
      problems.push(`a path meets ${elites} elites`);
    }
    if (elites > 0) someElite = true;
    if (!kinds.slice(0, MAP.eliteFreeBelow).includes("elite")) {
      someEliteFree = true;
    }
  }
  if (!someElite) problems.push("no path meets an elite");
  if (!someEliteFree) problems.push("every path meets an elite early");
  for (let r = 1; r < BOSS_ROW; r += 1) {
    if (new Set(rows[r].map((n) => n.kind)).size < 2) {
      problems.push(`row ${r + 1} is all one kind`);
    }
  }
  return problems;
}

/**
 * The nodes the player may pick next, as indices into row `path.length`:
 * any first-row node to start, then where the last node taken leads.
 */
export function reachableNodes(map: RunMap, path: readonly number[]): number[] {
  const row = path.length;
  if (row >= map.rows.length) return [];
  if (row === 0) return map.rows[0].map((_, i) => i);
  return map.rows[row - 1][path[row - 1]]?.next ?? [];
}

/** Is `path` a walk through `map` from the first row? */
export function isPathOn(map: RunMap, path: readonly number[]): boolean {
  if (path.length > map.rows.length) return false;
  return path.every((index, row) =>
    row === 0
      ? index >= 0 && index < map.rows[0].length
      : map.rows[row - 1][path[row - 1]].next.includes(index)
  );
}
