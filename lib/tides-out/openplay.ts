import type { ToyId } from "./cars";
import {
  newDrive,
  paceOf,
  STEP,
  stepDrive,
  type Drive,
  type DriveEvent,
  type Stats,
} from "./drive";
import {
  newHappen,
  stepHappen,
  type HappenEvent,
  type Happening,
  type HappeningId,
} from "./happen";
import type { SeaId } from "./ids";
import { clamp, shuffled, TURN, turnTo, type Dice } from "./math";
import type { OpenBits } from "./open";
import { regionAt, type RegionId } from "./regions";
import { frameAt } from "./rides";
import { alongRoad, nearRoad, ROAD } from "./road";
import type { Item } from "./session";
import {
  isTired,
  makeSet,
  restore,
  stepSet,
  stood,
  type LiveSet,
  type Pusher,
  type Toy,
  type ToyEvent,
} from "./toybox";
import { TOYS } from "./toys";
import { WONK_IDS, type WonkId } from "./wonk/types";
import type { World } from "./world";

/**
 * What goes on in the open sea bed when nobody has asked for anything: toys
 * to knock about, others out driving, hoops, and mystery boxes.
 */
export const SURPRISES = [
  "rain",
  "moon",
  "giant",
  "tiny",
  "gold",
  "turbo",
  "disco",
  "ufo",
  "swap",
  "bouncy",
  "fireworks",
  "parade",
] as const;
export type SurpriseId = (typeof SURPRISES)[number];

/** Seconds each one lasts. */
const LASTS: Readonly<Record<SurpriseId, number>> = {
  rain: 3,
  moon: 16,
  giant: 16,
  tiny: 14,
  gold: 1,
  turbo: 12,
  disco: 16,
  ufo: 5.5,
  swap: 25,
  bouncy: 16,
  fireworks: 7,
  parade: 22,
};
const FALLING: readonly ToyId[] = [
  "duck",
  "cow",
  "pizza",
  "sofa",
  "jelly",
  "toilet",
  "melon",
  "gnome",
];

/** Somebody else out for a drive. */
export interface Cruiser {
  drive: Drive;
  aim: { x: number; z: number };
  /** After that, over a jump: where its top is. */
  then: { x: number; z: number } | null;
  top: number;
  stuck: number;
  /** Counts up each time it is somebody new: a new car for them. */
  who: number;
  sinceHonk: number;
}
export interface Box {
  x: number;
  z: number;
  /** Seconds till it is there; 0 it is. */
  wait: number;
}
/** A toy stuck to a magnet: on its way there, or there. */
export interface Held {
  toy: Toy;
  /** Where it came from, 0, to where it sticks, 1. */
  k: number;
  from: { x: number; y: number; z: number };
  /** Its place in the lump, and how it is turned there. */
  slot: number;
  q: Toy["q"];
}
export interface Play {
  sets: LiveSet[];
  cruisers: Cruiser[];
  boxes: Box[];
  /** The other kind: she comes out of one as something else. */
  wonks: Box[];
  wonkBag: WonkId[];
  /** When each hoop was last flown through. */
  hoopT: number[];
  hoopRow: number;
  hoopRowT: number;
  surprise: { id: SurpriseId; t: number } | null;
  bag: SurpriseId[];
  /** Pearls since the last present. */
  pearls: number;
  region: RegionId;
  regionT: number;
  atBoard: SeaId | null;
  gotT: number;
  /** What is happening by itself just now, seconds to the next, and which. */
  happen: Happening | null;
  happenT: number;
  happenBag: HappeningId[];
  /** She is no ordinary car at the moment. */
  wonky: boolean;
  /** Her car has a wheel to steal: the picture says. */
  isWheeled: boolean;
  roll: Dice;
  held: Held[];
}

export type PlayEvent =
  | ToyEvent
  | HappenEvent
  | { kind: "surprise"; id: SurpriseId; x: number; y: number; z: number }
  | { kind: "wonkbox"; id: WonkId; x: number; y: number; z: number }
  | { kind: "surpriseover"; id: SurpriseId }
  | { kind: "present"; x: number; z: number }
  | { kind: "hoop"; n: number; x: number; y: number; z: number }
  | { kind: "bonk"; hard: number; x: number; z: number }
  | { kind: "answer"; i: number }
  | { kind: "region"; id: RegionId }
  | { kind: "board"; sea: SeaId };

// Few enough that one is something to drive over to.
const BOXES = 20;
const WONK_BOXES = 13;
export const CRUISERS = 3;
export const HOOP_R = 9;

export function newPlay(w: World, o: OpenBits, roll: Dice): Play {
  const spots = shuffled(o.spots, roll);
  // One of the wonky ones is always near where she starts.
  const rest = spots.slice(BOXES);
  const far = (s: { x: number; z: number }) =>
    Math.hypot(s.x - w.start.x, s.z - w.start.z);
  const first = rest.reduce((a, s) => (far(s) < far(a) ? s : a), rest[0]);
  return {
    sets: o.sets.map((s) => makeSet(s, w.ground)),
    cruisers: Array.from({ length: CRUISERS }, (_, i) => {
      const at = nearby(w, w.start.x, w.start.z, roll, 90, 260);
      return cruiser(w, at.x, at.z, i, roll);
    }),
    boxes: spots.slice(0, BOXES).map((s) => ({ ...s, wait: 0 })),
    wonks: (first ? [first, ...rest.filter((s) => s !== first)] : [])
      .slice(0, WONK_BOXES)
      .map((s) => ({ ...s, wait: 0 })),
    wonkBag: [],
    hoopT: o.hoops.map(() => -99),
    hoopRow: 0,
    hoopRowT: 0,
    surprise: null,
    bag: [],
    pearls: 0,
    region: "coral",
    regionT: 0,
    atBoard: null,
    gotT: 0,
    ...newHappen(),
    roll,
    held: [],
  };
}

function nearby(
  w: World,
  x: number,
  z: number,
  roll: Dice,
  from: number,
  to: number,
  isOk: (x: number, z: number) => boolean = () => true
) {
  let at = { x: w.start.x, z: w.start.z };
  for (let k = 0; k < 40; k += 1) {
    const a = roll() * TURN;
    const r = from + (to - from) * roll();
    at = { x: x + Math.cos(a) * r, z: z + Math.sin(a) * r };
    if (w.isFree(at.x, at.z, 6) && isOk(at.x, at.z)) return at;
  }
  return at;
}

const cruiser = (
  w: World,
  x: number,
  z: number,
  who: number,
  roll: Dice
): Cruiser => ({
  drive: newDrive(x, w.ground(x, z), z, roll() * TURN),
  aim: { x, z },
  then: null,
  top: 40 + 16 * roll(),
  stuck: 0,
  who,
  sinceHonk: 9,
});

/** What the player drives with, this very moment. */
export function statsNow(p: Play | null, stats: Stats): Stats {
  switch (p?.surprise?.id) {
    case "moon":
      return { ...stats, weight: 0.36 };
    case "giant":
      return {
        ...stats,
        size: Math.min(3.4, Math.max(1, stats.size ?? 1) * 2.3),
        top: stats.top * 1.12,
      };
    case "tiny":
      return {
        ...stats,
        size: Math.max(0.3, Math.min(1, stats.size ?? 1) * 0.45),
        top: stats.top * 1.1,
      };
    case "turbo":
      return { ...stats, tank: 1e9, turbo: stats.turbo * 1.15 };
    default:
      return stats;
  }
}

/** Things that fall about her, or are strewn in front of her. */
function open(
  w: World,
  p: Play,
  d: Drive,
  items: Item[],
  events: PlayEvent[]
): void {
  if (p.bag.length === 0) p.bag = shuffled(SURPRISES, p.roll);
  const id = p.bag.pop()!;
  surprise(w, p, d, items, id, events);
}
export function surprise(
  w: World,
  p: Play,
  d: Drive,
  items: Item[],
  id: SurpriseId,
  events: PlayEvent[]
): void {
  if (p.surprise) events.push({ kind: "surpriseover", id: p.surprise.id });
  p.surprise = { id, t: 0 };
  events.push({ kind: "surprise", id, x: d.x, y: d.y + 4, z: d.z });
  const c = Math.cos(d.yaw);
  const s = Math.sin(d.yaw);
  if (id === "rain") {
    const toy = FALLING[Math.floor(p.roll() * FALLING.length)];
    const toys = Array.from({ length: 14 }, (_, i) => {
      const far = 30 + 9 * i;
      const side = (p.roll() - 0.5) * 70;
      const x = d.x + c * far - s * side;
      const z = d.z + s * far + c * side;
      const t = stood(toy, {
        x,
        y: w.ground(x, z) + 70 + 11 * i + TOYS[toy].high,
        z,
        yaw: p.roll() * TURN,
      });
      t.isAwake = true;
      t.isMoved = true;
      t.wx = 4 * (p.roll() - 0.5);
      t.wz = 4 * (p.roll() - 0.5);
      return t;
    });
    p.sets = p.sets.filter((q) => q.plan.kind !== "rain");
    p.sets.push({
      plan: { kind: "rain", x: d.x, z: d.z, r: 200, yaw: 0, toys: [] },
      toys,
      t: 0,
      isTold: true,
      down: 0,
    });
  }
  if (id === "gold")
    for (let i = 0; i < 44; i += 1) {
      const far = 22 + 5 * i;
      const side = 11 * Math.sin(i * 0.42);
      for (const q of i % 6 === 5 ? [0] : [-4, 4]) {
        const x = d.x + c * far - s * (side + q);
        const z = d.z + s * far + c * (side + q);
        if (Math.hypot(x, z) < 26) continue;
        items.push({
          kind: i % 6 === 5 ? "goldbar" : "coin",
          x,
          y: w.ground(x, z) + 2.6,
          z,
          isGot: false,
        });
      }
    }
}

export function stepPlay(
  w: World,
  p: Play,
  d: Drive,
  stats: Stats,
  items: Item[],
  t: number,
  isHonk: boolean,
  driven: readonly DriveEvent[],
  steer: (d: Drive, w: World, x: number, z: number) => number,
  /** What else sweeps the toys along: a thing in tow, a whole ship. */
  more: readonly Pusher[] = []
): PlayEvent[] {
  const o = w.open!;
  const events: PlayEvent[] = [];
  const size = stats.size ?? 1;

  // ---- Where she is
  p.regionT -= STEP;
  if (p.regionT <= 0) {
    p.regionT = 0.4;
    const now = regionAt(d.x, d.z);
    if (now !== p.region) {
      p.region = now;
      events.push({ kind: "region", id: now });
    }
  }
  const board = o.boards.find((b) => Math.hypot(b.x - d.x, b.z - d.z) < 9.5);
  if (board && !d.isAir && p.atBoard !== board.sea) {
    p.atBoard = board.sea;
    events.push({ kind: "board", sea: board.sea });
  } else if (
    p.atBoard &&
    o.boards.every(
      (b) => b.sea !== p.atBoard || Math.hypot(b.x - d.x, b.z - d.z) > 22
    )
  )
    p.atBoard = null;

  // ---- Hoops
  p.hoopRowT -= STEP;
  if (p.hoopRowT <= 0) p.hoopRow = 0;
  if (d.isAir)
    o.hoops.forEach((h, i) => {
      if (t - p.hoopT[i] < 6) return;
      const dx = d.x - h.x;
      const dz = d.z - h.z;
      const dy = d.y + 2 - h.y;
      if (Math.abs(dx) > 14 || Math.abs(dz) > 14 || Math.abs(dy) > 14) return;
      const c = Math.cos(h.yaw);
      const s = Math.sin(h.yaw);
      const u = dx * c + dz * s;
      const v = -dx * s + dz * c;
      if (Math.abs(u) > 3 || Math.hypot(v, dy) > HOOP_R + 1) return;
      p.hoopT[i] = t;
      p.hoopRow += 1;
      p.hoopRowT = 9;
      events.push({ kind: "hoop", n: p.hoopRow, x: h.x, y: h.y, z: h.z });
    });

  // ---- Mystery boxes
  const isAt = (b: Box) => {
    if (b.wait > 0) {
      b.wait -= STEP;
      if (b.wait > 0) return false;
      const isFree = (q: Box, s: { x: number; z: number }) =>
        q.x !== s.x || q.z !== s.z;
      const free = o.spots.filter(
        (s) =>
          Math.hypot(s.x - d.x, s.z - d.z) > 120 &&
          p.boxes.every((q) => isFree(q, s)) &&
          p.wonks.every((q) => isFree(q, s))
      );
      // About where she is, or the far places would swallow them all.
      const near = free.filter((s) => Math.hypot(s.x - d.x, s.z - d.z) < 650);
      const some = near.length > 0 ? near : free;
      const at = some[Math.floor(p.roll() * some.length)];
      if (at) Object.assign(b, { x: at.x, z: at.z, wait: 0 });
      else b.wait = 5;
      return false;
    }
    if (Math.hypot(b.x - d.x, b.z - d.z) > 7.5 + 2 * size) return false;
    if (d.y > w.ground(b.x, b.z) + 11) return false;
    b.wait = 14 + 14 * p.roll();
    return true;
  };
  for (const b of p.boxes) if (isAt(b)) open(w, p, d, items, events);
  for (const b of p.wonks) {
    if (!isAt(b)) continue;
    if (p.wonkBag.length === 0) p.wonkBag = shuffled(WONK_IDS, p.roll);
    const id = p.wonkBag.pop()!;
    events.push({ kind: "wonkbox", id, x: b.x, y: d.y + 4, z: b.z });
  }
  if (p.pearls >= 50) {
    p.pearls -= 50;
    // A present, right in front of her.
    let far = 60;
    for (; far < 130; far += 8)
      if (w.isFree(d.x + Math.cos(d.yaw) * far, d.z + Math.sin(d.yaw) * far, 6))
        break;
    const x = d.x + Math.cos(d.yaw) * far;
    const z = d.z + Math.sin(d.yaw) * far;
    const b = p.boxes.reduce((a, q) =>
      Math.hypot(q.x - d.x, q.z - d.z) > Math.hypot(a.x - d.x, a.z - d.z)
        ? q
        : a
    );
    Object.assign(b, { x, z, wait: 0 });
    events.push({ kind: "present", x, z });
  }

  // ---- The surprise that is on
  const now = p.surprise;
  if (now) {
    now.t += STEP;
    if (now.id === "ufo" && now.t < 3.4) {
      // Up into the light, turning slowly.
      if (!d.ride && d.downT < 0) {
        d.isAir = true;
        d.vy = Math.max(d.vy, 27);
        d.vx *= 0.97;
        d.vz *= 0.97;
        d.yaw += 1.6 * STEP;
      }
    }
    if (
      now.id === "bouncy" &&
      driven.some((e) => e.kind === "land" && e.air > 0.3)
    ) {
      d.vy = 34;
      d.isAir = true;
      d.air = 0;
    }
    if (now.t > LASTS[now.id]) {
      p.surprise = null;
      events.push({ kind: "surpriseover", id: now.id });
    }
  }

  stepHappen({ w, p, d, size, isHonk, driven, steer }, events as HappenEvent[]);

  // ---- Everybody else
  const heavy = size > 1.5 ? 3 : size < 0.7 ? 0.55 : 1;
  p.cruisers.forEach((c, i) => {
    stepCruiser(w, o, p, c, i, d, steer);
    const q = c.drive;
    c.sinceHonk += STEP;
    if (isHonk && Math.hypot(q.x - d.x, q.z - d.z) < 130) {
      // Hello! And a little hop.
      if (!q.isAir) {
        q.vy = 17;
        q.isAir = true;
        q.air = 0;
      }
      c.sinceHonk = 0;
      events.push({ kind: "answer", i });
    }
    const reach = 3.7 * (1 + size);
    const dx = q.x - d.x;
    const dz = q.z - d.z;
    const far = Math.max(0.01, Math.hypot(dx, dz));
    if (far > reach || Math.abs(q.y - d.y) > 4 * size + 1 || d.ride) return;
    const nx = dx / far;
    const nz = dz / far;
    q.x += nx * (reach - far);
    q.z += nz * (reach - far);
    const into = (d.vx - q.vx) * nx + (d.vz - q.vz) * nz;
    if (into <= 4) return;
    q.vx += nx * into * 1.15 * heavy;
    q.vz += nz * into * 1.15 * heavy;
    d.vx -= (nx * into * 0.35) / heavy;
    d.vz -= (nz * into * 0.35) / heavy;
    if (into > 16) {
      q.vy = Math.min(44, 10 + into * 0.28 * heavy);
      q.isAir = true;
      q.air = 0;
      q.turnV = 4;
    }
    c.sinceHonk = 0;
    events.push({
      kind: "bonk",
      hard: clamp(into / 60, 0, 1),
      x: q.x,
      z: q.z,
    });
  });

  // ---- The toys
  const pushers: Pusher[] = [
    {
      x: d.x,
      y: d.y,
      z: d.z,
      vx: d.vx,
      vy: d.vy,
      vz: d.vz,
      r: 3.9 * size,
      heavy,
    },
    ...p.cruisers.map(({ drive: q }) => ({
      x: q.x,
      y: q.y,
      z: q.z,
      vx: q.vx,
      vy: q.vy,
      vz: q.vz,
      r: 3.9,
      heavy: 1,
    })),
    ...more,
  ];
  for (const s of p.sets) {
    if (s.t < 0 && Math.hypot(s.plan.x - d.x, s.plan.z - d.z) > s.plan.r + 330)
      continue;
    stepSet(s, pushers, w.ground, events as ToyEvent[]);
    if (s.plan.kind !== "rain" && isTired(s, d.x, d.z)) restore(s);
  }

  // ---- What was picked up lies there again, once she is well away
  p.gotT += STEP;
  if (p.gotT > 40) {
    p.gotT = 0;
    for (const it of items)
      if (
        it.isGot &&
        it.home &&
        Math.hypot(it.home.x - d.x, it.home.z - d.z) > 260
      )
        Object.assign(it, it.home, { isGot: false });
  }
  return events;
}

const EASY: Omit<Stats, "top"> = {
  turbo: 1.25,
  tank: 2,
  grip: 5,
  slip: 0.6,
  drag: 0.8,
  spring: 1,
  reach: 6,
};

function stepCruiser(
  w: World,
  o: OpenBits,
  p: Play,
  c: Cruiser,
  i: number,
  d: Drive,
  steer: (d: Drive, w: World, x: number, z: number) => number
): void {
  const { roll } = p;
  const { drive: q } = c;
  const away = Math.hypot(q.x - d.x, q.z - d.z);
  if (away > 420 || (c.stuck > 6 && away > 130)) {
    // Out of sight, or fast in somewhere a good way off: somebody new comes
    // along, ahead of her.
    const isHidden = (x: number, z: number) => {
      const off = Math.abs(turnTo(d.yaw, Math.atan2(z - d.z, x - d.x)));
      return off > 0.9 || Math.hypot(x - d.x, z - d.z) > 290;
    };
    // On the road ahead of her, more often than not, if she is by it.
    const ahead =
      roll() < 0.7
        ? alongRoad(o.road, d.x, d.z, d.yaw, 300 + 80 * roll(), 120)
        : null;
    const at =
      ahead && isHidden(ahead.x, ahead.z) && w.isFree(ahead.x, ahead.z, 5)
        ? ahead
        : nearby(w, d.x, d.z, roll, 210, 330, isHidden);
    Object.assign(c, cruiser(w, at.x, at.z, c.who + CRUISERS, roll));
    return;
  }
  const isParade = p.surprise?.id === "parade";
  if (isParade) {
    // One behind the other, all after her.
    const back = 16 + 13 * i;
    c.aim = {
      x: d.x - Math.cos(d.yaw) * back,
      z: d.z - Math.sin(d.yaw) * back,
    };
    c.then = null;
  } else if (Math.hypot(c.aim.x - q.x, c.aim.z - q.z) < 14 || c.stuck > 1.6) {
    if (c.then && c.stuck < 1) {
      c.aim = c.then;
      c.then = null;
    } else next(w, o, c, d, roll);
  }
  const far = Math.hypot(c.aim.x - q.x, c.aim.z - q.z);
  const yaw =
    c.then === null && !isParade && far < 60
      ? Math.atan2(c.aim.z - q.z, c.aim.x - q.x)
      : steer(q, w, c.aim.x, c.aim.z);
  const top = isParade ? clamp(paceOf(d) + far * 0.6, 20, 95) : c.top;
  stepDrive(
    q,
    {
      yaw,
      gas:
        isParade && far < 10
          ? 0
          : Math.abs(turnTo(q.yaw, yaw)) > 1.2
            ? 0.55
            : 1,
      isTurbo: false,
    },
    { ...EASY, top },
    w
  );
  c.stuck =
    paceOf(q) < 6 && !q.ride && q.downT < 0 && !isParade ? c.stuck + STEP : 0;
}

/** Where to now? On along the road if they are on it, and to it if it is
 *  near; else over a jump, more often than not. */
function next(w: World, o: OpenBits, c: Cruiser, d: Drive, roll: Dice): void {
  const { drive: q } = c;
  const isOn = nearRoad(o.road, q.x, q.z, ROAD.wide / 2 + 4) !== null;
  // A little way at a time, or they would cut its corners.
  if (roll() < (isOn ? 0.975 : 0.7)) {
    // And back the way they came from where it stops.
    const on =
      alongRoad(o.road, q.x, q.z, q.yaw, isOn ? 60 : 90, 170) ??
      alongRoad(o.road, q.x, q.z, q.yaw + Math.PI, 60, 170);
    if (on) {
      // On the right, so whoever comes the other way gets by.
      c.aim = {
        x: on.x - Math.sin(on.yaw) * 5,
        z: on.z + Math.cos(on.yaw) * 5,
      };
      c.then = null;
      return;
    }
  }
  if (roll() < 0.65) {
    const near = w.kickers.filter((k) => {
      const far = Math.hypot(k.x - q.x, k.z - q.z);
      return far > 50 && far < 260 && Math.hypot(k.x - d.x, k.z - d.z) < 330;
    });
    const k = near[Math.floor(roll() * near.length)];
    if (k) {
      const cos = Math.cos(k.yaw);
      const sin = Math.sin(k.yaw);
      c.aim = { x: k.x - cos * 44, z: k.z - sin * 44 };
      c.then = { x: k.x + cos * 40, z: k.z + sin * 40 };
      return;
    }
  }
  c.aim = nearby(w, d.x, d.z, roll, 40, 240);
  c.then = null;
}

/** Coins to pick up on the tracks themselves. */
export function onRides(o: OpenBits): Item[] {
  const items: Item[] = [];
  for (const r of o.rides) {
    if (r.shot) continue;
    for (let s = 24; s < r.path.long - 10; s += 15) {
      const f = frameAt(r.path, s);
      items.push({
        kind: "coin",
        x: f.x + f.ux * 2.4,
        y: f.y + f.uy * 2.4,
        z: f.z + f.uz * 2.4,
        isGot: false,
      });
    }
  }
  return items;
}
