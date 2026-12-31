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
import type { SecretId } from "./ids";
import { dice, type Dice } from "./math";
import {
  newPlay,
  statsNow,
  stepPlay,
  type Play,
  type PlayEvent,
} from "./openplay";
import { stepLand } from "./lands/play";
import type { LandEvent, LandPlay, LandWorld } from "./lands/types";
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
import type { World } from "./world";

/**
 * Everything that happens on a sea bed: the car, and what lies about. Pure
 * and stepped by `STEP`; the scene draws it.
 */
/** Gold, out of a mystery box: grabbed for the fun of it, never counted. */
export interface Item {
  kind: "coin" | "goldbar";
  x: number;
  y: number;
  z: number;
  isGot: boolean;
}

export type SessionEvent =
  | DriveEvent
  | WonkEvent
  | HuntEvent
  | WonkStart
  | {
      kind: "gold";
      x: number;
      y: number;
      z: number;
      row: number;
    }
  | { kind: "ping" }
  | { kind: "echo"; x: number; z: number; near: number }
  | { kind: "secret"; id: SecretId; x: number; z: number }
  | { kind: "piece"; car: EarnedId; i: number; x: number; z: number }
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
  /** Gold in a row, and when the last was. */
  row: number;
  rowT: number;
  pingT: number;
  /** A ping on its way out: how far, or -1. */
  ping: { x: number; z: number; r: number };
  /** All that goes on in the open sea bed. */
  play: Play | null;
  /** What the car is instead of a car, for now. */
  wonk: WonkState | null;
  /** The Titanic's lost parts, and she herself (titanic/). */
  hunt: Hunt | null;
  /** Through the door: the land she is in, and its level (`lands/`). */
  land: LandPlay | null;
  /** She has just been down the plug hole: not again until she is clear. */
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

export const PING_S = 1.8;
const PING_V = 190;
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
    row: 0,
    rowT: 0,
    pingT: 9,
    ping: { x: 0, z: 0, r: -1 },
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
  if (world.open) s.play = newPlay(world, world.open, roll);
  return s;
}

export const driveAt = (w: World, p: { x: number; z: number; yaw: number }) =>
  newDrive(p.x, w.ground(p.x, p.z), p.z, p.yaw);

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
  const { world: w } = s;
  s.t += STEP;
  s.pingT += STEP;
  if (s.rowT > 0) {
    s.rowT -= STEP;
    if (s.rowT <= 0) s.row = 0;
  }
  const { land } = s;
  const isWaiting = land !== null && land.wonT >= 0;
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
  tidy(s);
  if (moved.some((e) => e.kind === "wonkoff")) s.wonk = null;
  const driven = moved.filter(
    (e): e is DriveEvent =>
      e.kind !== "wonk" && e.kind !== "wonkon" && e.kind !== "wonkoff"
  );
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
  roam(s, events);
  // A ship doesn't fit down a plug hole.
  if (w.open && w.hole && !isShip) downHole(s, w.hole, events);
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

/** Gone to bits: whole again by and by. */
const WHOLE_S = 24;
function tidy(s: Session): void {
  const { world: w, drive: d } = s;
  if (w.broken.length === 0) return;
  for (const b of w.broken) b.t += STEP;
  const [b] = w.broken;
  // Never while she looks on.
  if (b.t < WHOLE_S) return;
  if (Math.hypot(b.solid.x - d.x, b.solid.z - d.z) > 230) w.restore(b.solid);
  else w.broken.push(...w.broken.splice(0, 1));
}

function collect(s: Session, stats: Stats, events: SessionEvent[]): void {
  const { drive: d } = s;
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
      // The magnet: it comes to her.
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
    events.push({
      kind: "gold",
      x: it.x,
      y: it.y,
      z: it.z,
      row: s.row,
    });
  }
}

function ping(s: Session, isPing: boolean, events: SessionEvent[]): void {
  const { ping: p, drive: d } = s;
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
  // A secret answers only when you are already warm.
  for (const x of s.secrets) hear(x, 60);
  for (const x of s.pieces) hear(x, 200);
  if (p.r > reach) p.r = -1;
}

/** Driving about: secrets and pieces to run over. */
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
}

/** Down the plug hole, after the plug: it comes out in the middle of
 *  everywhere. */
function downHole(
  s: Session,
  hole: { x: number; z: number; r: number },
  events: SessionEvent[]
): void {
  const { drive: d, world: w } = s;
  const far = Math.hypot(d.x - hole.x, d.z - hole.z);
  if (far > hole.r + 4) s.atDoor = false;
  if (s.atDoor || d.ride || far > hole.r) return;
  const isDown = d.y < w.ground(hole.x + hole.r + 6, hole.z) - 24;
  // A flying carpet never drops: it has only to be over it.
  if (!isDown && !(s.wonk?.id === "carpet" && far < hole.r - 4)) return;
  s.atDoor = true;
  events.push({ kind: "door", to: "middle" });
}
