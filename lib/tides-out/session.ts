import {
  G,
  newDrive,
  paceOf,
  STEP,
  stepDrive,
  type Drive,
  type DriveEvent,
  type DriveInput,
  type Stats,
} from "./drive";
import type { PiecePut } from "./far/pieces";
import type { EarnedId } from "./far/places";
import type { JobId, JobKind, SecretId } from "./ids";
import { jobOf, kindOf } from "./jobs";
import { clamp, dice, smooth, turnTo, TURN, type Dice } from "./math";
import {
  newPlay,
  onRides,
  statsNow,
  stepPlay,
  type Play,
  type PlayEvent,
} from "./openplay";
import { stepLand } from "./lands/play";
import type { LandEvent, LandPlay, LandWorld } from "./lands/types";
import { OPEN_EDGE } from "./regions";
import { FULL, HOLE_R } from "./seas";
import {
  pullStats,
  stepHunt,
  towPushers,
  type Hunt,
  type HuntEvent,
} from "./titanic/hunt";
import {
  shipPushers,
  shipStats,
  shipTrack,
  stepShip,
  tossCruisers,
} from "./titanic/ship";
import {
  endWonk,
  newWonk,
  stepWonk,
  WONK_S,
  type WonkEvent,
  type WonkId,
  type WonkStart,
  type WonkState,
} from "./wonk";
import { helm, wayOut } from "./helm";
import { CANYON_HALF, CANYON_L, canyonMid, DRIFT, type World } from "./world";

/**
 * Everything that happens on a sea bed: the buggy, what lies about, and the
 * job being done, if any. Pure and stepped by `STEP`; the scene draws it.
 */
export type ItemKind = "pearl" | "coin" | "goldbar" | "chest";
export const WORTH: Readonly<Record<ItemKind, number>> = {
  pearl: 1,
  coin: 3,
  goldbar: 6,
  chest: 15,
};
export interface Item {
  kind: ItemKind;
  x: number;
  y: number;
  z: number;
  isGot: boolean;
  /** Where it lay first: in the open sea it comes back. */
  home?: { x: number; y: number; z: number };
}
export interface Puddle {
  x: number;
  z: number;
  /** Which of the three fish, or -1: empty now. */
  fish: number;
}
export interface Buried {
  x: number;
  z: number;
  isDug: boolean;
  /** Bubbles until then (session seconds). */
  shownTo: number;
}
export interface Other {
  drive: Drive;
  /** Gates passed, counting laps. */
  passed: number;
  /** When it was home, or 0. */
  doneAt: number;
  stuck: number;
  top: number;
  aim: { x: number; z: number };
}

export interface RunEnd {
  stars: number;
  /** In the job's measure, or null when there is none (a time never set). */
  score: number | null;
  pearls: number;
  isWin: boolean;
  /** One true sentence about how it went. */
  how: string;
}

export interface Run {
  id: JobId;
  kind: JobKind;
  phase: "count" | "go" | "over";
  /** Seconds till go, then seconds since. */
  t: number;
  limit: number;
  /** For the purse at the end. */
  pearls: number;
  carried: number;
  banked: number;
  /** Gates passed, counting laps. */
  passed: number;
  place: number;
  rivals: Other[];
  puddles: Puddle[];
  tank: number[];
  saved: number;
  buried: Buried[];
  points: number;
  thief: Other | null;
  hits: number;
  /** Where the wave's front is, along the canyon. */
  waveX: number;
  homeFor: number;
  end: RunEnd | null;
}

export type SessionEvent =
  | DriveEvent
  | WonkEvent
  | HuntEvent
  | WonkStart
  | {
      kind: "pearl";
      worth: number;
      item: ItemKind;
      x: number;
      y: number;
      z: number;
      row: number;
    }
  | { kind: "ping" }
  | { kind: "echo"; x: number; z: number; near: number }
  | { kind: "secret"; id: SecretId; x: number; z: number }
  | { kind: "piece"; car: EarnedId; i: number; x: number; z: number }
  | { kind: "post"; id: JobId }
  | { kind: "count"; n: number }
  | { kind: "go" }
  | { kind: "horn" }
  | { kind: "bank"; worth: number }
  | { kind: "gate"; lap: number; isLast: boolean }
  | { kind: "place"; place: number }
  | { kind: "fish"; n: number }
  | { kind: "full" }
  | { kind: "slop" }
  | { kind: "tip"; n: number }
  | { kind: "dig"; x: number; z: number; left: number }
  | { kind: "points"; n: number }
  | { kind: "hit"; left: number; x: number; z: number }
  | { kind: "hurry" }
  | { kind: "over"; end: RunEnd }
  | PlayEvent
  | LandEvent;

export interface Session {
  world: World;
  drive: Drive;
  stats: Stats;
  items: Item[];
  level: number;
  secrets: readonly { id: SecretId; x: number; z: number }[];
  /** Of the cars to find, what still lies about (far/pieces.ts). */
  pieces: readonly PiecePut[];
  run: Run | null;
  /** Pearls in a row, and when the last was. */
  row: number;
  rowT: number;
  pingT: number;
  /** A ping on its way out: how far, or -1. */
  ping: { x: number; z: number; r: number };
  /** The post last driven up to: not again until she has left it. */
  atPost: JobKind | null;
  /** All that goes on in the open sea bed. */
  play: Play | null;
  /** What the car is instead of a car, for now. */
  wonk: WonkState | null;
  /** The Titanic's lost parts, and she herself (titanic/). */
  hunt: Hunt | null;
  /** Through the door: the land she is in, and its level (`lands/`). */
  land: LandPlay | null;
  /** She is by the door in the sand: not again until she has left it. */
  atDoor: boolean;
  /** She is helped round things (helm.ts). */
  isHelped: boolean;
  /** Seconds of pushing and getting nowhere. */
  stuckT: number;
  t: number;
  roll: Dice;
}

export interface SessionInput extends DriveInput {
  isPing?: boolean;
}

export const TANK = 4;
export const HITS = 3;
export const BURIED = 5;
export const PING_S = 1.8;
const PING_V = 190;
export const GATE_R = 13;
const DRY = -40;
/** A piece is hers from this near. */
const PIECE_R = 9;

export function newSession(
  world: World,
  stats: Stats,
  seed: number,
  found: readonly SecretId[]
): Session {
  const roll = dice(seed);
  for (const { solid } of [...world.broken]) world.restore(solid);
  const s: Session = {
    world,
    stats,
    drive: driveAt(world, world.start),
    items: [],
    level: DRY,
    secrets: world.secrets.filter((x) => !found.includes(x.id)),
    pieces: world.open?.pieces ?? [],
    run: null,
    row: 0,
    rowT: 0,
    pingT: 9,
    ping: { x: 0, z: 0, r: -1 },
    atPost: null,
    play: null,
    wonk: null,
    hunt: null,
    land: null,
    atDoor: false,
    isHelped: true,
    stuckT: 0,
    t: 0,
    roll,
  };
  if (world.open) {
    s.play = newPlay(world, world.open, roll);
    s.items = [
      ...strew(world, roll, 150, OPEN_EDGE - 110),
      ...onRides(world.open),
    ];
    for (const it of s.items) it.home = { x: it.x, y: it.y, z: it.z };
  } else if (!world.isCanyon) s.items = strew(world, roll, 30);
  return s;
}

export const driveAt = (w: World, p: { x: number; z: number; yaw: number }) =>
  newDrive(p.x, w.ground(p.x, p.z), p.z, p.yaw);

const itemAt = (
  w: World,
  kind: ItemKind,
  x: number,
  z: number,
  up = 2.6
): Item => ({ kind, x, y: w.ground(x, z) + up, z, isGot: false });

/** A free place between two distances from the plug hole. */
function spot(w: World, roll: Dice, from: number, to: number, d = 5) {
  let x = 0;
  let z = 0;
  for (let i = 0; i < 90; i += 1) {
    const a = roll() * TURN;
    const r = Math.sqrt(from * from + (to * to - from * from) * roll());
    x = Math.cos(a) * r;
    z = Math.sin(a) * r;
    if (w.isFree(x, z, d)) break;
  }
  return { x, z };
}

/** Pearls to find: over every ramp, and in short rows. */
export function strew(w: World, roll: Dice, rows: number, to = 400): Item[] {
  const items: Item[] = [];
  for (const k of w.kickers)
    for (let i = 0; i < 3; i += 1) {
      const far = DRIFT.long / 2 + 7 + i * 10;
      items.push(
        itemAt(
          w,
          "pearl",
          k.x + Math.cos(k.yaw) * far,
          k.z + Math.sin(k.yaw) * far,
          12 - i * 1.6
        )
      );
    }
  for (const p of w.spouts) items.push(itemAt(w, "coin", p.x, p.z, 21));
  // And in rows along the sand road.
  for (const p of w.open?.roadPearls ?? [])
    items.push(itemAt(w, "pearl", p.x, p.z));
  for (let i = 0; i < rows; i += 1) {
    const at = spot(w, roll, 40, to, 8);
    const a = roll() * TURN;
    for (let k = 0; k < 3; k += 1)
      items.push(
        itemAt(
          w,
          "pearl",
          at.x + Math.cos(a) * 10 * k,
          at.z + Math.sin(a) * 10 * k
        )
      );
  }
  return items;
}

/** The race's line: where a gate stands and which way through it. */
export function gateAt(w: World, i: number) {
  const { gates } = w.sea.race;
  const n = gates.length;
  const [x, z] = gates[((i % n) + n) % n];
  const [ax, az] = gates[(((i - 1) % n) + n) % n];
  const [bx, bz] = gates[(((i + 1) % n) + n) % n];
  return { x, z, yaw: Math.atan2(bz - az, bx - ax) };
}

/** Starts a job. The world must be its own: the canyon for a wave. */
export function startRun(s: Session, id: JobId): void {
  const w = s.world;
  const { roll } = s;
  const job = jobOf(id);
  const kind = kindOf(id);
  const run: Run = {
    id,
    kind,
    phase: "count",
    t: 3,
    limit: job.limit,
    pearls: 0,
    carried: 0,
    banked: 0,
    passed: 0,
    place: 1,
    rivals: [],
    puddles: [],
    tank: [],
    saved: 0,
    buried: [],
    points: 0,
    thief: null,
    hits: 0,
    waveX: -95,
    homeFor: 0,
    end: null,
  };
  s.run = run;
  s.level = DRY;
  s.row = 0;
  s.atPost = null;
  s.ping.r = -1;
  const post = w.posts.find((p) => p.kind === kind);
  let start = post
    ? { x: post.x, z: post.z, yaw: Math.atan2(-post.z, -post.x) }
    : w.start;
  const other = (x: number, z: number, yaw: number, top: number): Other => ({
    drive: driveAt(w, { x, z, yaw }),
    passed: 0,
    doneAt: 0,
    stuck: 0,
    top,
    aim: { x, z },
  });
  s.items = [];
  switch (kind) {
    case "treasure": {
      start = w.start;
      const lots: [ItemKind, number, number, number][] = [
        ["chest", 4, HOLE_R + 14, 75],
        ["goldbar", 7, 70, 150],
        ["coin", 12, 120, 260],
      ];
      for (const [what, n, from, to] of lots)
        for (let i = 0; i < n; i += 1) {
          const at = spot(w, roll, from, to, 6);
          s.items.push(itemAt(w, what, at.x, at.z));
        }
      s.items.push(...strew(w, roll, 9));
      break;
    }
    case "race": {
      const n = w.sea.race.gates.length;
      const last = gateAt(w, n - 1);
      const g = gateAt(w, 0);
      const yaw = Math.atan2(g.z - last.z, g.x - last.x);
      const c = Math.cos(yaw);
      const si = Math.sin(yaw);
      const at = (back: number, side: number) => ({
        x: last.x - c * back - si * side,
        z: last.z - si * back + c * side,
        yaw,
      });
      start = at(14, 6);
      run.rivals = job.tops!.map((top, i) => {
        const p = at(i === 0 ? 2 : 2 + 12 * i, i % 2 ? 6 : -6);
        if (i === 1) Object.assign(p, at(2, 6));
        if (i === 2) Object.assign(p, at(14, -6));
        return other(p.x, p.z, yaw, top);
      });
      s.items = strew(w, roll, 0);
      break;
    }
    case "rescue":
      for (let i = 0; i < 12; i += 1) {
        const at = spot(w, roll, 60, 330, 11);
        run.puddles.push({ ...at, fish: Math.floor(roll() * 3) });
      }
      break;
    case "hunt":
      for (let i = 0; i < BURIED; i += 1) {
        let at = spot(w, roll, 60, 350, 9);
        for (let k = 0; k < 20; k += 1) {
          if (run.buried.every((b) => Math.hypot(b.x - at.x, b.z - at.z) > 120))
            break;
          at = spot(w, roll, 60, 350, 9);
        }
        run.buried.push({ ...at, isDug: false, shownTo: -1 });
      }
      break;
    case "air":
      s.items = strew(w, roll, 0);
      break;
    case "chase": {
      const yaw = start.yaw + 0.3;
      const x = start.x + Math.cos(yaw) * 75;
      const z = start.z + Math.sin(yaw) * 75;
      run.thief = other(x, z, yaw, job.tops![0]);
      break;
    }
    case "wave":
      start = w.start;
      s.items = layCanyon(w, roll);
  }
  s.drive = driveAt(w, start);
}

function layCanyon(w: World, roll: Dice): Item[] {
  const items: Item[] = [];
  for (const k of w.kickers)
    for (let i = 0; i < 3; i += 1) {
      const far = 18 + i * 9;
      items.push(
        itemAt(
          w,
          i === 1 ? "goldbar" : "coin",
          k.x + Math.cos(k.yaw) * far,
          k.z + Math.sin(k.yaw) * far,
          k.isSteep ? 14 - i * 2 : 12.5 - i * 1.5
        )
      );
    }
  let off = 0;
  for (let x = 130; x < CANYON_L - 120; x += 13) {
    if (x % 5 < 1) off = (roll() - 0.5) * 34;
    off += (roll() - 0.5) * 12;
    off = clamp(off, -20, 20);
    const z = canyonMid(w.sea, x) + off;
    if (w.isFree(x, z, 4)) items.push(itemAt(w, "pearl", x, z));
    if (roll() < 0.16) {
      // By the wall, where it takes longer.
      const side = roll() < 0.5 ? -1 : 1;
      const gz = canyonMid(w.sea, x) + side * (CANYON_HALF - 5);
      if (w.isFree(x, gz, 2)) items.push(itemAt(w, "coin", x, gz));
    }
  }
  return items;
}

/** Where a driver who isn't the player points: at a place, round things. */
export function steerTo(
  d: Drive,
  w: World,
  x: number,
  z: number,
  clear = 6
): number {
  const want = Math.atan2(z - d.z, x - d.x);
  const far = Math.hypot(x - d.x, z - d.z);
  const isOk = (yaw: number) => {
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    for (let k = 8; k <= Math.min(46, far); k += 9) {
      const px = d.x + c * k;
      const pz = d.z + s * k;
      if (w.hole && Math.hypot(px - w.hole.x, pz - w.hole.z) < w.hole.r + 7)
        return false;
      for (const b of w.solidsNear(px, pz))
        if (Math.hypot(px - b.x, pz - b.z) < b.r + clear && b.foot + b.h > d.y)
          return false;
      for (const r of w.rampsNear?.(px, pz) ?? w.ramps) {
        // Its tall end is a wall.
        const cr = Math.cos(r.yaw);
        const sr = Math.sin(r.yaw);
        const u = (px - r.x) * cr + (pz - r.z) * sr;
        const v = -(px - r.x) * sr + (pz - r.z) * cr;
        if (Math.abs(u) > r.long / 2 + 2 || Math.abs(v) > r.wide / 2 + 3)
          continue;
        if (c * cr + s * sr < 0.55) return false;
      }
    }
    return true;
  };
  for (let i = 0; i < 9; i += 1) {
    const by = i * 0.24;
    if (isOk(want + by)) return want + by;
    if (isOk(want - by)) return want - by;
  }
  return want;
}

function stepOther(s: Session, o: Other): void {
  const { world: w } = s;
  const { drive: d } = o;
  const yaw = steerTo(d, w, o.aim.x, o.aim.z);
  const gas = Math.abs(turnTo(d.yaw, yaw)) > 1.2 ? 0.55 : 1;
  stepDrive(
    d,
    { yaw, gas, isTurbo: false },
    {
      ...s.stats,
      top: o.top,
      turbo: 1.25,
      grip: 5,
      slip: 0.6,
      spring: 1,
      isSmasher: false,
    },
    w,
    s.level
  );
  o.stuck = paceOf(d) < 7 && d.downT < 0 ? o.stuck + STEP : 0;
}

/** Two buggies can't be in one place. */
function shove(a: Drive, b: Drive): boolean {
  const dx = a.x - b.x;
  const dz = a.z - b.z;
  const far = Math.max(0.01, Math.hypot(dx, dz));
  if (far > 7.4 || Math.abs(a.y - b.y) > 5) return false;
  const nx = dx / far;
  const nz = dz / far;
  const by = (7.4 - far) / 2;
  a.x += nx * by;
  a.z += nz * by;
  b.x -= nx * by;
  b.z -= nz * by;
  const into = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
  if (into < 0) {
    a.vx -= 0.75 * into * nx;
    a.vz -= 0.75 * into * nz;
    b.vx += 0.75 * into * nx;
    b.vz += 0.75 * into * nz;
  }
  return into < -4;
}

const starsBy = (id: JobId, score: number, isLess: boolean) => {
  const { goals } = jobOf(id);
  return goals.filter((g) => (isLess ? score <= g : score >= g)).length;
};
const tenths = (t: number) => Math.round(t * 10) / 10;

function over(
  s: Session,
  events: SessionEvent[],
  end: Omit<RunEnd, "pearls">
): void {
  const run = s.run!;
  run.phase = "over";
  run.t = 0;
  run.end = { ...end, pearls: run.pearls };
  events.push({ kind: "over", end: run.end });
}

/** The sea coming back: when it starts, and when home is all there is. */
export const TIDE = { from: 10, tall: FULL } as const;
export const tideAt = (t: number, limit: number) =>
  t < TIDE.from
    ? DRY
    : -4 + (TIDE.tall + 4) * ((t - TIDE.from) / (limit - TIDE.from));

/** How quick the wave is, `t` seconds in. */
export const waveV = (sea: number, t: number) =>
  37 + sea * 2 + (8 + sea * 1.1) * smooth(0, 45, t);

const sceneOf = (s: Session, input: DriveInput, stats: Stats) => ({
  d: s.drive,
  input,
  stats,
  track: s.world,
  play: s.play,
  level: s.level,
  roll: s.roll,
});
/** Makes her something else, for a while or till told; null, a car again. */
export function setWonk(s: Session, id: WonkId | null, lasts?: number): void {
  if (s.wonk)
    endWonk(
      sceneOf(
        s,
        { yaw: s.drive.yaw, gas: 0, isTurbo: false },
        statsNow(s.play, s.stats)
      ),
      s.wonk
    );
  s.wonk = id ? newWonk(id, lasts) : null;
}
/** She has been put somewhere else: what it remembers of the way is wrong. */
export function renewWonk(s: Session): void {
  if (!s.wonk) return;
  const { id, t, lasts } = s.wonk;
  s.wonk = newWonk(id, lasts - t);
  // Under way already: nothing to announce.
  if (t > 0) s.wonk.t = STEP;
}

/** What she drives with, this very moment: a surprise, or a land's own. */
export const statsHere = (s: Session): Stats =>
  s.land
    ? { ...s.stats, weight: s.land.weight, ...s.land.stats }
    : statsNow(s.play, s.stats);

export function stepSession(s: Session, input: SessionInput): SessionEvent[] {
  const events: SessionEvent[] = [];
  const { world: w, run } = s;
  s.t += STEP;
  s.pingT += STEP;
  if (s.rowT > 0) {
    s.rowT -= STEP;
    if (s.rowT <= 0) s.row = 0;
  }
  const { land } = s;
  const isWaiting =
    (run !== null && run.phase !== "go") || (land !== null && land.wonT >= 0);
  if (run?.phase === "count") {
    const was = Math.ceil(run.t);
    run.t -= STEP;
    if (run.t <= 0) {
      run.phase = "go";
      run.t = 0;
      events.push({ kind: "go" });
    } else if (Math.ceil(run.t) !== was || run.t > 3 - STEP * 1.5)
      events.push({ kind: "count", n: Math.ceil(run.t) });
  } else if (run) run.t += STEP;

  const { hunt } = s;
  const isShip = hunt !== null && hunt.isAboard;
  const stats = land
    ? statsHere(s)
    : statsNow(s.play, isShip ? shipStats(s.stats) : pullStats(hunt, s.stats));
  if (isShip && s.wonk) setWonk(s, null);
  // Nobody drives off in the middle of her big moment.
  let asked: SessionInput =
    isWaiting || (hunt?.finaleT ?? -1) >= 0
      ? { yaw: s.drive.yaw, gas: 0, isTurbo: false }
      : input;
  const isCar = !isShip && !s.wonk;
  if (isCar && asked.gas > 0)
    asked = {
      ...asked,
      yaw: s.isHelped ? helm(s.drive, w, asked, stats) : asked.yaw,
    };
  const moved = isShip
    ? stepShip(shipTrack(w, hunt.dock), s.drive, asked, stats)
    : s.wonk
      ? stepWonk(sceneOf(s, asked, stats), s.wonk)
      : stepDrive(s.drive, asked, stats, w, s.level);
  events.push(...moved);
  if (isCar) unstick(s, asked, stats.size ?? 1, events);
  tidy(s, moved);
  if (moved.some((e) => e.kind === "wonkoff")) s.wonk = null;
  const driven = moved.filter(
    (e): e is DriveEvent =>
      e.kind !== "wonk" && e.kind !== "wonkon" && e.kind !== "wonkoff"
  );
  if (run?.phase === "over") return events;
  collect(
    s,
    s.wonk?.id === "magnet"
      ? { ...stats, reach: Math.max(34, stats.reach) }
      : stats,
    events
  );
  if (!isWaiting) ping(s, input.isPing === true, events);
  if (land) {
    events.push(
      ...stepLand(
        land,
        w as LandWorld,
        s.drive,
        asked,
        !isWaiting && input.isPing === true,
        driven,
        s.play?.sets ?? [],
        stats.size ?? 1,
        s.roll
      )
    );
    return events;
  }
  if (!run) {
    if (!w.isCanyon) roam(s, events);
    // A ship doesn't fit through a door.
    if (w.open && !isShip) byDoor(s, w.open.door, events);
    if (s.play) {
      // As the ship nothing else makes her into anything else.
      s.play.wonky = s.wonk !== null || isShip;
      const now = stepPlay(
        w,
        s.play,
        s.drive,
        stats,
        s.items,
        s.t,
        input.isPing === true,
        driven,
        steerTo,
        isShip ? shipPushers(s.drive, stats) : towPushers(hunt)
      );
      events.push(...now);
      for (const e of now)
        if (e.kind === "wonkbox" && !isShip) setWonk(s, e.id, WONK_S);
    }
    if (isShip && s.play)
      tossCruisers(s.drive, stats, s.play.cruisers, (x, z) =>
        events.push({ kind: "bonk", hard: 0.8, x, z })
      );
    if (hunt)
      stepHunt(
        w,
        hunt,
        s.drive,
        stats.size ?? 1,
        input.isPing === true,
        events as HuntEvent[]
      );
    return events;
  }
  if (run.phase === "go") STEPS[run.kind](s, run, driven, events);
  return events;
}

/** Pushing and going nowhere: hop, and out she is. */
function unstick(
  s: Session,
  input: DriveInput,
  size: number,
  events: SessionEvent[]
): void {
  const { drive: d, world: w } = s;
  const isStill =
    input.gas > 0.3 && !d.isAir && !d.ride && d.downT < 0 && d.dizzy <= 0;
  s.stuckT = isStill && paceOf(d) < 5 ? s.stuckT + STEP : 0;
  if (s.stuckT < 0.9) return;
  s.stuckT = 0;
  const to = wayOut(d, w, input.yaw, size);
  if (!to) return;
  d.vy = 30;
  d.isAir = true;
  d.air = 0;
  d.sinceSpout = 0;
  const seconds = (2 * d.vy) / G;
  d.vx = (to.x - d.x) / seconds;
  d.vz = (to.z - d.z) / seconds;
  d.yaw = Math.atan2(d.vz, d.vx);
  events.push({ kind: "jump" });
}

/** Gone to bits: a coin or two out of a box, and whole again by and by. */
const WHOLE_S = 24;
function tidy(s: Session, moved: readonly { kind: string }[]): void {
  const { world: w, drive: d } = s;
  for (const e of moved as readonly DriveEvent[]) {
    if (e.kind !== "crash" || s.run || !s.play) continue;
    if (e.what !== "crate" && e.what !== "barrel") continue;
    const pace = Math.max(1, Math.hypot(e.vx, e.vz));
    for (const k of e.what === "crate" ? [-1, 0, 1] : [-0.5, 0.5]) {
      // Just ahead of her, so she has them.
      const far = 15 + 3 * Math.abs(k);
      const x = e.x + (e.vx / pace) * far - (e.vz / pace) * 3.4 * k;
      const z = e.z + (e.vz / pace) * far + (e.vx / pace) * 3.4 * k;
      s.items.push(itemAt(w, "coin", x, z));
    }
    s.items = s.items.filter((it) => !it.isGot || it.home);
  }
  if (w.broken.length === 0) return;
  for (const b of w.broken) b.t += STEP;
  const [b] = w.broken;
  // Never while she looks on.
  if (b.t < WHOLE_S) return;
  if (Math.hypot(b.solid.x - d.x, b.solid.z - d.z) > 230) w.restore(b.solid);
  else w.broken.push(...w.broken.splice(0, 1));
}

function collect(s: Session, stats: Stats, events: SessionEvent[]): void {
  const { drive: d, run } = s;
  const near = 6.5 * Math.max(1, stats.size ?? 1);
  const reach = Math.max(near, stats.reach);
  for (const it of s.items) {
    if (it.isGot) continue;
    const dx = it.x - d.x;
    const dz = it.z - d.z;
    const far = Math.hypot(dx, dz);
    if (far > reach) continue;
    const dy = d.y + 2 - it.y;
    if (Math.abs(dy) > 8.5 + (reach - 6.5) * 0.5) continue;
    if (far > near) {
      // The magnet: they come to her.
      const k = Math.min(1, STEP * 7);
      it.x -= dx * k;
      it.z -= dz * k;
      it.y += dy * k;
      continue;
    }
    it.isGot = true;
    s.row += 1;
    s.rowT = 2.2;
    d.tank = Math.min(1, d.tank + 0.05);
    const worth = WORTH[it.kind];
    if (run?.kind === "treasure") run.carried += worth;
    else if (run) run.pearls += worth;
    if (s.play) s.play.pearls += worth;
    events.push({
      kind: "pearl",
      worth,
      item: it.kind,
      x: it.x,
      y: it.y,
      z: it.z,
      row: s.row,
    });
  }
}

function ping(s: Session, isPing: boolean, events: SessionEvent[]): void {
  const { ping: p, drive: d, run } = s;
  if (isPing && s.pingT > PING_S) {
    s.pingT = 0;
    s.ping = { x: d.x, z: d.z, r: 0 };
    events.push({ kind: "ping" });
    return;
  }
  if (p.r < 0) return;
  const was = p.r;
  p.r += PING_V * STEP;
  const reach = s.world.sea.id === "trench" ? 170 : 240;
  const hear = (b: { x: number; z: number }, most: number) => {
    const far = Math.hypot(b.x - p.x, b.z - p.z);
    if (far < was || far >= p.r || far > most) return false;
    events.push({ kind: "echo", x: b.x, z: b.z, near: 1 - far / most });
    return true;
  };
  for (const b of run?.buried ?? [])
    if (!b.isDug && hear(b, reach)) b.shownTo = s.t + 2.6;
  // A secret answers only when you are already warm.
  if (!run) for (const x of s.secrets) hear(x, 60);
  if (!run) for (const x of s.pieces) hear(x, 200);
  if (p.r > reach) p.r = -1;
}

/** Driving about: secrets to run over, and posts to drive up to. */
function roam(s: Session, events: SessionEvent[]): void {
  const { drive: d, world: w } = s;
  const piece = s.pieces.find(
    (x) =>
      Math.hypot(x.x - d.x, x.z - d.z) < PIECE_R && d.y < w.ground(x.x, x.z) + 9
  );
  if (piece) {
    s.pieces = s.pieces.filter((x) => x !== piece);
    const { car, i, x, z } = piece;
    events.push({ kind: "piece", car, i, x, z });
  }
  if (d.isAir) return;
  const hit = s.secrets.find((x) => Math.hypot(x.x - d.x, x.z - d.z) < 6.5);
  if (hit) {
    s.secrets = s.secrets.filter((x) => x !== hit);
    events.push({ kind: "secret", id: hit.id, x: hit.x, z: hit.z });
  }
  const at = w.posts.find((p) => Math.hypot(p.x - d.x, p.z - d.z) < 9.5);
  if (at && s.atPost !== at.kind) {
    s.atPost = at.kind;
    events.push({ kind: "post", id: `${w.sea.id}-${at.kind}` as JobId });
  } else if (
    !at &&
    s.atPost &&
    w.posts.every(
      (p) => p.kind !== s.atPost || Math.hypot(p.x - d.x, p.z - d.z) > 18
    )
  )
    s.atPost = null;
}

/** The door in the sand, and whatever is behind it. */
function byDoor(
  s: Session,
  door: { x: number; z: number; yaw: number },
  events: SessionEvent[]
): void {
  const dx = s.drive.x - door.x;
  const dz = s.drive.z - door.z;
  if (Math.hypot(dx, dz) > 20) s.atDoor = false;
  if (s.atDoor || s.drive.ride) return;
  const c = Math.cos(door.yaw);
  const k = Math.sin(door.yaw);
  if (Math.abs(dx * c + dz * k) > 3.2 || Math.abs(-dx * k + dz * c) > 7) return;
  if (s.drive.y > s.world.ground(door.x, door.z) + 14) return;
  s.atDoor = true;
  events.push({ kind: "door", to: "middle" });
}

/** The last ten seconds. */
function hurry(run: Run, events: SessionEvent[], left = 10): void {
  const at = run.limit - left;
  if (run.t >= at && run.t - STEP < at) events.push({ kind: "hurry" });
}

type StepJob = (
  s: Session,
  run: Run,
  driven: readonly DriveEvent[],
  events: SessionEvent[]
) => void;

const STEPS: Readonly<Record<JobKind, StepJob>> = {
  treasure(s, run, driven, events) {
    const { drive: d, world: w } = s;
    s.level = tideAt(run.t, run.limit);
    if (run.t >= TIDE.from && run.t - STEP < TIDE.from)
      events.push({ kind: "horn" });
    hurry(run, events, 25);
    const isHome = Math.hypot(d.x - w.home.x, d.z - w.home.z) < w.home.r;
    if (isHome && run.carried > 0) {
      run.banked += run.carried;
      run.pearls = run.banked;
      events.push({ kind: "bank", worth: run.carried });
      run.carried = 0;
    }
    run.homeFor = isHome && s.level > 8 ? run.homeFor + STEP : 0;
    const isCaught = driven.some((e) => e.kind === "float");
    if (!isCaught && run.homeFor < 6 && run.t < run.limit) return;
    const kept = isCaught ? Math.floor(run.carried / 2) : 0;
    run.banked += kept;
    run.pearls = run.banked;
    over(s, events, {
      stars: starsBy(run.id, run.banked, false),
      score: run.banked,
      isWin: !isCaught,
      how: isCaught
        ? run.carried > 0
          ? `The sea caught you! You kept ${kept} of the ${run.carried} on board.`
          : "The sea caught you, but your treasure was safe at home."
        : `Home and dry, with ${run.banked}.`,
    });
  },

  race(s, run, _driven, events) {
    const { drive: d, world: w } = s;
    const n = w.sea.race.gates.length;
    const all = n * w.sea.race.laps;
    const isThrough = (at: Drive, gate: number) => {
      const g = gateAt(w, gate);
      return Math.hypot(at.x - g.x, at.z - g.z) < GATE_R;
    };
    for (const o of run.rivals) {
      const g = gateAt(w, o.passed);
      const side = (run.rivals.indexOf(o) - 1) * 5;
      o.aim = {
        x: g.x - Math.sin(g.yaw) * side,
        z: g.z + Math.cos(g.yaw) * side,
      };
      stepOther(s, o);
      if (o.stuck > 1.6) {
        const back = gateAt(w, o.passed - 1);
        Object.assign(o.drive, driveAt(w, back));
        o.stuck = 0;
      }
      if (isThrough(o.drive, o.passed)) {
        o.passed += 1;
        if (o.passed === all) o.doneAt = run.t;
      }
      shove(d, o.drive);
    }
    for (let i = 0; i < run.rivals.length; i += 1)
      for (let j = 0; j < i; j += 1)
        shove(run.rivals[i].drive, run.rivals[j].drive);
    const on = (at: Drive, passed: number) => {
      const g = gateAt(w, passed);
      return passed - Math.min(0.99, Math.hypot(at.x - g.x, at.z - g.z) / 400);
    };
    const mine = on(d, run.passed);
    const place =
      1 +
      run.rivals.filter((o) => o.doneAt > 0 || on(o.drive, o.passed) > mine)
        .length;
    if (place !== run.place) {
      run.place = place;
      events.push({ kind: "place", place });
    }
    if (isThrough(d, run.passed)) {
      run.passed += 1;
      const isLast = run.passed === all;
      events.push({ kind: "gate", lap: Math.floor(run.passed / n), isLast });
      if (isLast) {
        const said = ["", "First", "Second", "Third", "Last"][place];
        over(s, events, {
          stars: Math.max(0, 4 - place),
          score: tenths(run.t),
          isWin: place === 1,
          how: `${said}, in ${tenths(run.t)} seconds.`,
        });
        return;
      }
    }
    if (run.t > run.limit)
      over(s, events, {
        stars: 0,
        score: null,
        isWin: false,
        how: `You passed ${run.passed} of ${all} flags.`,
      });
  },

  rescue(s, run, driven, events) {
    const { drive: d, world: w } = s;
    hurry(run, events, 15);
    if (!d.isAir)
      for (const p of run.puddles) {
        if (p.fish < 0 || Math.hypot(p.x - d.x, p.z - d.z) > 8) continue;
        if (run.tank.length >= TANK) {
          if (Math.floor(run.t) !== Math.floor(run.t - STEP))
            events.push({ kind: "full" });
          continue;
        }
        run.tank.push(p.fish);
        p.fish = -1;
        events.push({ kind: "fish", n: run.tank.length });
      }
    const isRough = driven.some(
      (e) =>
        (e.kind === "land" && (e.hard > 0.62 || e.air > 1.25)) ||
        e.kind === "botch" ||
        (e.kind === "bump" && e.hard > 0.45)
    );
    if (isRough && run.tank.length > 0) {
      // One hops out, into a puddle of its own.
      const at = spot(w, s.roll, 60, 300, 11);
      run.puddles.push({ ...at, fish: run.tank.pop()! });
      run.puddles = run.puddles.filter((p) => p.fish >= 0);
      events.push({ kind: "slop" });
    }
    const { pool } = w;
    if (pool && run.tank.length > 0) {
      const far = Math.hypot(pool.x - d.x, pool.z - d.z);
      if (far < pool.r + 11) {
        const n = run.tank.length;
        run.saved += n;
        run.pearls += n * 2;
        run.tank = [];
        events.push({ kind: "tip", n });
      }
    }
    const isAll = run.saved >= 12;
    if (!isAll && run.t < run.limit) return;
    over(s, events, {
      stars: starsBy(run.id, run.saved, false),
      score: run.saved,
      isWin: isAll,
      how: isAll
        ? "Every single fish is back in deep water!"
        : `${run.saved} fish are back in deep water. The rest are fine in their puddles.`,
    });
  },

  hunt(s, run, _driven, events) {
    const { drive: d } = s;
    hurry(run, events, 15);
    if (!d.isAir)
      for (const b of run.buried) {
        if (b.isDug || Math.hypot(b.x - d.x, b.z - d.z) > 9) continue;
        b.isDug = true;
        run.pearls += 5;
        const left = run.buried.filter((x) => !x.isDug).length;
        events.push({ kind: "dig", x: b.x, z: b.z, left });
      }
    const dug = run.buried.filter((b) => b.isDug).length;
    if (dug === BURIED) {
      const time = tenths(run.t);
      over(s, events, {
        stars: Math.max(1, starsBy(run.id, time, true)),
        score: time,
        isWin: true,
        how: `All five dug up in ${time} seconds.`,
      });
    } else if (run.t > run.limit)
      over(s, events, {
        stars: 0,
        score: null,
        isWin: false,
        how: `You dug up ${dug} of 5.`,
      });
  },

  air(s, run, driven, events) {
    hurry(run, events);
    for (const e of driven) {
      let n = 0;
      if (e.kind === "trick") n = e.points;
      else if (e.kind === "land" && e.air > 0.75)
        n = Math.round(e.air * 3) * 10;
      if (!n) continue;
      run.points += n;
      events.push({ kind: "points", n });
    }
    // A trick begun in time still counts.
    if (run.t < run.limit || (s.drive.isAir && run.t < run.limit + 4)) return;
    run.pearls += Math.min(60, Math.floor(run.points / 100));
    over(s, events, {
      stars: starsBy(run.id, run.points, false),
      score: run.points,
      isWin: run.points >= jobOf(run.id).goals[0],
      how: `${run.points} points in the air.`,
    });
  },

  chase(s, run, _driven, events) {
    const { drive: d, world: w } = s;
    const o = run.thief!;
    const t = o.drive;
    hurry(run, events, 15);
    const isNear = Math.hypot(o.aim.x - t.x, o.aim.z - t.z) < 22;
    if (
      isNear ||
      o.stuck > 1 ||
      Math.floor(run.t / 3) !== Math.floor((run.t - STEP) / 3)
    ) {
      // Off to wherever she isn't.
      let best = -1e9;
      for (let i = 0; i < w.sea.race.gates.length; i += 1) {
        const [x, z] = w.sea.race.gates[i];
        const far = Math.hypot(x - t.x, z - t.z);
        if (far < 45 || far > 260) continue;
        const away = Math.hypot(x - d.x, z - d.z);
        const round = Math.abs(turnTo(t.yaw, Math.atan2(z - t.z, x - t.x)));
        const by = away - 0.55 * far - 45 * round + 50 * s.roll();
        if (by <= best) continue;
        best = by;
        o.aim = { x, z };
      }
    }
    t.push = Math.max(0, t.push);
    // He gets out of puff, so anybody catches him in the end.
    o.top = jobOf(run.id).tops![0] * (1.06 - 0.36 * smooth(10, 85, run.t));
    stepOther(s, o);
    if (o.stuck > 2.2) {
      const [x, z] =
        w.sea.race.gates[Math.floor(s.roll() * w.sea.race.gates.length)];
      Object.assign(t, driveAt(w, { x, z, yaw: t.yaw }));
      o.stuck = 0;
    }
    const far = Math.hypot(t.x - d.x, t.z - d.z);
    if (far < 10 && Math.abs(t.y - d.y) < 7 && t.push <= 0) {
      shove(d, t);
      run.hits += 1;
      run.pearls += 6;
      // Ouch! Away he shoots.
      t.push = 2.2;
      t.vy = 16;
      t.isAir = true;
      const left = HITS - run.hits;
      events.push({ kind: "hit", left, x: t.x, z: t.z });
      if (left === 0) {
        const time = tenths(run.t);
        over(s, events, {
          stars: Math.max(1, starsBy(run.id, time, true)),
          score: time,
          isWin: true,
          how: `Caught him in ${time} seconds. You have the plug back!`,
        });
        return;
      }
    }
    if (run.t > run.limit)
      over(s, events, {
        stars: 0,
        score: null,
        isWin: false,
        how: `He got away! You bumped him ${run.hits} ${run.hits === 1 ? "time" : "times"} of 3.`,
      });
  },

  wave(s, run, driven, events) {
    const { drive: d, world: w } = s;
    const gap = d.x - run.waveX;
    // It never drops far behind: you can always hear it. And on her very
    // bumper it holds off a little: close is the fun of it.
    const pull = gap > 150 ? 1.35 : 1 - 0.2 * smooth(48, 12, gap);
    run.waveX += waveV(w.sea.canyon.wave, run.t) * pull * STEP;
    const done = clamp(d.x / (CANYON_L - 24), 0, 1);
    if (d.x > CANYON_L - 24 && Math.abs(d.z) < 60) {
      const score = 100 + run.pearls;
      over(s, events, {
        stars: starsBy(run.id, score, false),
        score,
        isWin: true,
        how: `Home, with ${run.pearls} on board!`,
      });
      return;
    }
    void driven;
    if (gap > 3 && run.t < run.limit) return;
    const pct = Math.floor(done * 100);
    run.pearls = Math.ceil(run.pearls / 2);
    over(s, events, {
      stars: 0,
      score: Math.min(99, pct),
      isWin: false,
      how:
        pct > 0
          ? `Splash! You got ${pct}% of the way home.`
          : "Splash! Go, go, go as soon as it says so.",
    });
  },
};
