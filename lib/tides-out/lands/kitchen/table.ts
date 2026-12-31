import type { Drive, Pad, Spout } from "../../drive";
import { makeGround } from "../../ground";
import { clamp, dice, smooth, TURN, type Dice } from "../../math";
import { SEAS } from "../../seas";
import type { Ramp, Solid } from "../../shapes";
import type { ToyPut, ToySet } from "../../toybox";
import { breakable, squares } from "../../world";
import { ARCH_HALF, DOOR_HALF } from "../place";
import type {
  Flag,
  LandDoor,
  LandRun,
  LandWorld,
  LevelArch,
  PuffKind,
} from "../types";
import type { Bits } from "./bits";

/**
 * What every place in the Giant's Kitchen is made of: pieces of table with
 * nothing at all past their edges, and things standing on them. Pure; the
 * pictures are in components/tides-out/engine/lands/kitchen.
 */

/** A piece of the table, with a cloth, a board or nothing on it. */
export interface Board {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  look: "cloth" | "board" | "wood";
}
/** The ground past the edge: only ever fallen towards. */
export const DROP = -120;
/** Lower than this and she is off the table. */
export const FLOOR = -26;

/** Something that happens, to see and to hear. */
export interface Happening {
  kind: "kitchen";
  what: What;
  x: number;
  y: number;
  z: number;
  hard: number;
}
export type What =
  | "rumble"
  | "boop"
  | "plug"
  | "crack"
  | "hop"
  | "hatch"
  | "click"
  | "ding"
  | "wait"
  | "toast"
  | "flop"
  | "chop"
  | "boing"
  | "reveal"
  | "slurp"
  | "sink"
  | "splash"
  | "mew"
  | "purr"
  | "eye"
  | "sniff"
  | "sneeze"
  | "paw"
  | "snore"
  | "blow"
  | "spoon"
  | "squelch";

/** What each is heard as (a sound's name), and what flies about. */
const HEARD: Readonly<
  Record<What, readonly [noise: string, puff?: PuffKind, n?: number]>
> = {
  rumble: ["k-rumble", "dust"],
  boop: ["k-boop", "star", 8],
  plug: ["k-plug", "star", 30],
  crack: ["k-crack", "crumb", 8],
  hop: ["k-boop"],
  hatch: ["k-hatch", "party", 30],
  click: ["k-click", "crumb", 10],
  ding: ["k-ding", "crumb", 26],
  wait: ["k-creak"],
  toast: ["k-fall"],
  flop: ["k-flop", "crumb", 10],
  chop: ["k-chop"],
  boing: ["k-boing", "star", 12],
  reveal: ["k-tada", "party", 70],
  slurp: ["k-slurp"],
  sink: ["k-gurgle", "splash", 20],
  splash: ["k-splash", "splash", 20],
  mew: ["k-mew", "star", 6],
  purr: ["k-purr", "star", 12],
  eye: ["k-eye"],
  sniff: ["k-sniff"],
  sneeze: ["k-sneeze", "splash", 60],
  paw: ["k-paw", "dust", 26],
  snore: ["k-snore", "zed", 3],
  blow: ["k-blow", "zed", 3],
  spoon: ["k-spoon", "star", 20],
  squelch: ["k-squelch", "splash", 8],
};

export interface Scene {
  r: LandRun;
  d: Drive;
  /** Seconds since she got here. */
  t: number;
  roll: Dice;
  /** Something happened there. */
  tell(what: What, at: Spot, hard?: number): void;
  /** One of the sentences in words.ts, said aloud. */
  say(line: string): void;
}
type Spot = { x: number; y?: number; z: number };

/** A place in the kitchen: a land's world, and what moves in it. */
export interface KitchenWorld extends LandWorld {
  boards: readonly Board[];
  /** The table itself, without what stands on it. */
  cloth(x: number, z: number): number;
  /** Everything that moves: the picture reads it. */
  bits: Bits;
  /** The last few things that happened, for the picture to take away. */
  told: Happening[];
  /** One step, after the car's own. */
  live?(s: Scene): void;
}
/** A land's or a level's `step`: whatever the place itself is up to. */
export function live(r: LandRun): void {
  const w = r.world as KitchenWorld;
  const { d } = r;
  w.live?.({
    r,
    d,
    t: r.q.t,
    roll: r.roll,
    say: (text) => r.say(text),
    tell(what, at, hard = 0.5) {
      const y = at.y ?? w.ground(at.x, at.z);
      if (w.told.length < 24)
        w.told.push({ kind: "kitchen", what, x: at.x, y, z: at.z, hard });
      const [noise, puff, n = 14] = HEARD[what];
      if (noise) r.noise(noise, hard);
      if (puff) r.puff(puff, at.x, y, at.z, Math.ceil(n * (0.4 + hard)));
    },
  });
}

export interface Plan {
  boards: readonly Board[];
  /** Bumps on top of the table, where there is any. */
  bumps?(x: number, z: number): number;
  /** The top of whatever stands on it with a picture of its own. */
  raised?(x: number, z: number): number | null;
  /** Ground that is there whatever the table does: a pea in a gap. */
  extra?(x: number, z: number): number | null;
  ice?(x: number, z: number): number;
  ramps?: readonly Ramp[];
  solids?: readonly (Solid & { foot?: number })[];
  /** Solids that come and go, or move. */
  loose?: (Solid & { foot: number })[];
  pads?: readonly Pad[];
  spouts?: readonly Spout[];
  sets?: readonly { x: number; z: number; yaw?: number; toys: ToyPut[] }[];
  arches?: readonly LevelArch[];
  doors?: readonly LandDoor[];
  plinth?: { x: number; z: number };
  start: { x: number; z: number; yaw: number };
  flag: Flag | null;
  /** Where the golden gnome may be: one of them. */
  hides: readonly (readonly [number, number])[];
  bits?: Bits;
  live?(s: Scene): void;
  maxUp?: number;
  floor?: number;
}

const inside = (b: Board, x: number, z: number, by = 0) =>
  x > b.x0 + by && x < b.x1 - by && z > b.z0 + by && z < b.z1 - by;

/** Only for whoever asks a world for its grid: nothing here is drawn by it. */
const NO_GRID = makeGround(
  { nx: 2, nz: 2, cell: 600, x0: -300, z0: -300 },
  () => 0
);

export function lay(plan: Plan, seed: number): KitchenWorld {
  const roll = dice(seed);
  const { boards } = plan;
  const floor = plan.floor ?? FLOOR;
  const isOn = (x: number, z: number, by = 0) =>
    boards.some((b) => inside(b, x, z, by));
  const ground = (x: number, z: number) => {
    const more = plan.extra?.(x, z);
    if (more !== null && more !== undefined) return more;
    if (!isOn(x, z)) return DROP;
    return plan.raised?.(x, z) ?? plan.bumps?.(x, z) ?? 0;
  };
  const solids = (plan.solids ?? []).map((s) => ({
    ...s,
    foot: s.foot ?? ground(s.x, s.z),
  }));
  const posts = (
    a: { x: number; z: number; yaw: number },
    half: number,
    h: number
  ) => {
    for (const side of [-half, half]) {
      const x = a.x - Math.sin(a.yaw) * side;
      const z = a.z + Math.cos(a.yaw) * side;
      solids.push({ x, z, r: 1.3, h, foot: ground(x, z) });
    }
  };
  for (const a of plan.arches ?? []) posts(a, ARCH_HALF, 10);
  for (const a of plan.doors ?? []) posts(a, DOOR_HALF, 18);
  const near = squares(solids);
  const { loose } = plan;
  const ramps = (plan.ramps ?? []).map((r) => ({
    ...r,
    foot: ground(
      r.x - Math.cos(r.yaw) * r.long * 0.45,
      r.z - Math.sin(r.yaw) * r.long * 0.45
    ),
  }));
  const box = {
    x0: Math.min(...boards.map((b) => b.x0)) - 45,
    x1: Math.max(...boards.map((b) => b.x1)) + 45,
    z0: Math.min(...boards.map((b) => b.z0)) - 45,
    z1: Math.max(...boards.map((b) => b.z1)) + 45,
  };
  // From the seed itself, so that near ones are far apart.
  const [gx, gz] =
    plan.hides[Math.floor(((seed * 337.1) % 1) * plan.hides.length)];
  const sets = (plan.sets ?? []).map((s): ToySet => {
    const { yaw = 0 } = s;
    const c = Math.cos(yaw);
    const k = Math.sin(yaw);
    return {
      kind: s.toys[0].toy === "domino" ? "dominoes" : "pile",
      x: s.x,
      z: s.z,
      r: 6 + Math.max(...s.toys.map((t) => Math.hypot(t.x, t.z))),
      yaw,
      toys: s.toys.map((t) => ({
        ...t,
        x: s.x + t.x * c - t.z * k,
        z: s.z + t.x * k + t.z * c,
        yaw: t.yaw + yaw,
      })),
    };
  });
  const w: KitchenWorld = {
    sea: SEAS.coral,
    isCanyon: false,
    land: NO_GRID,
    ground,
    slope(x, z, cx, cz) {
      if (!isOn(x + cx * 3, z + cz * 3) || !isOn(x - cx * 3, z - cz * 3))
        return 0;
      const up = ground(x + cx * 3, z + cz * 3);
      const down = ground(x - cx * 3, z - cz * 3);
      return clamp((up - down) / 6, -0.9, 0.9);
    },
    ice: plan.ice ?? (() => 0),
    ramps,
    ...breakable(
      loose
        ? (x, z) => {
            const far = loose.filter(
              (s) => Math.hypot(s.x - x, s.z - z) < s.r + 40
            );
            return far.length > 0 ? [...near(x, z), ...far] : near(x, z);
          }
        : near
    ),
    pads: plan.pads ?? [],
    spouts: plan.spouts ?? [],
    maxUp: plan.maxUp ?? 26,
    hole: null,
    edge(x, z) {
      const tx = clamp(x, box.x0, box.x1);
      const tz = clamp(z, box.z0, box.z1);
      return tx === x && tz === z ? null : { x: tx, z: tz };
    },
    marks: [],
    props: [],
    kickers: [],
    posts: [],
    secrets: [],
    home: { x: plan.start.x, z: plan.start.z, r: 20 },
    pool: null,
    start: plan.start,
    isFree: (x, z, d) =>
      isOn(x, z, d + 6) &&
      near(x, z).every((s) => Math.hypot(x - s.x, z - s.z) > s.r + d) &&
      ramps.every(
        (r) => Math.hypot(x - r.x, z - r.z) > r.long / 2 + r.wide / 2 + d
      ),
    flag: plan.flag,
    gnome: { x: gx, z: gz },
    floor,
    hasLand: false,
    decks: [],
    things: [],
    movers: [],
    arches: plan.arches ?? [],
    doors: plan.doors ?? [],
    plinth: plan.plinth ?? null,
    boards,
    cloth: plan.bumps ?? (() => 0),
    bits: plan.bits ?? {},
    told: [],
    sets,
    live: plan.live,
  };
  return w;
}

// ---- Things that stand on a table

/** A thing with a flat top, driven up onto at one end. */
export interface Deck {
  x: number;
  z: number;
  yaw: number;
  long: number;
  wide: number;
  high: number;
}
/** How far along it and across it a place is. */
export function onDeck(b: Deck, x: number, z: number): [number, number] {
  const c = Math.cos(b.yaw);
  const s = Math.sin(b.yaw);
  return [(x - b.x) * c + (z - b.z) * s, -(x - b.x) * s + (z - b.z) * c];
}
export function isOnDeck(b: Deck, x: number, z: number, by = 0): boolean {
  const [u, v] = onDeck(b, x, z);
  return Math.abs(u) < b.long / 2 - by && Math.abs(v) < b.wide / 2 - by;
}
/** Walls along both sides, and a slope up to the low end. */
export function deckParts(
  b: Deck,
  slope: number
): { ramp: Ramp; solids: Solid[] } {
  const c = Math.cos(b.yaw);
  const s = Math.sin(b.yaw);
  const at = (u: number, v: number) => ({
    x: b.x + u * c - v * s,
    z: b.z + u * s + v * c,
  });
  const R = 1.6;
  const solids: Solid[] = [];
  const put = (u: number, v: number) =>
    solids.push({ ...at(u, v), r: R, h: b.high - 1.5 });
  for (let u = b.long / 2 - R; u > -b.long / 2 + R; u -= 2.6)
    for (const side of [-1, 1]) put(u, side * (b.wide / 2 - R));
  return {
    ramp: {
      ...at(-b.long / 2 - slope / 2 + 0.5, 0),
      yaw: b.yaw,
      long: slope + 1,
      wide: b.wide - 5,
      high: b.high,
    },
    solids,
  };
}

/** A heap: `high` in the middle, nothing at `r`. */
export const heap = (
  x: number,
  z: number,
  at: { x: number; z: number },
  r: number,
  high: number
) => high * smooth(r, r * 0.12, Math.hypot(x - at.x, z - at.z));

export const row = (
  toy: ToyPut["toy"],
  n: number,
  gap: number,
  up = 0
): ToyPut[] =>
  Array.from({ length: n }, (_, i) => ({
    toy,
    x: 0,
    z: (i - (n - 1) / 2) * gap,
    up,
    yaw: 0,
  }));
/** Rows on rows, each one fewer. */
export const pyramid = (toy: ToyPut["toy"], n: number, size: number) =>
  Array.from({ length: n }, (_, j) =>
    row(toy, n - j, size * 1.04, j * size)
  ).flat();
export const ring = (toy: ToyPut["toy"], n: number, r: number): ToyPut[] =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TURN;
    return {
      toy,
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      up: 0,
      yaw: a + Math.PI,
    };
  });
export const stack = (toy: ToyPut["toy"], n: number, high: number) =>
  Array.from({ length: n }, (_, j) => ({
    toy,
    // It leans, and has for years.
    x: 0.028 * j * j,
    z: 0,
    up: j * high,
    yaw: j * 0.7,
  }));
export const line = (toy: ToyPut["toy"], n: number, gap: number, bend = 0) =>
  Array.from({ length: n }, (_, i) => {
    const u = i - (n - 1) / 2;
    return {
      toy,
      x: u * gap,
      z: bend * Math.sin(i * 0.45) * 6,
      up: 0,
      yaw: 0,
    };
  });
