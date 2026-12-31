import { G, newDrive, roadAt, STEP, type Drive, type Stats } from "../drive";
import { clamp, ease, shuffled, turnTo, TURN, type Dice } from "../math";
import {
  BOWL,
  middleOf,
  REGION_IDS,
  regionAt,
  type RegionId,
} from "../regions";
import type { Pusher } from "../toybox";
import type { World } from "../world";
import { ringOf, YARD, type Dock } from "./dock";
import { inOrder, type Mending } from "./mending";
import { PART_IDS, PART_KINDS, PARTS, type PartId } from "./parts";

/**
 * The Titanic's lost parts: hidden, honked at, towed home and bolted on. No
 * clock and nothing to lose: a part let go of waits where it was left.
 */

/** Somewhere silly for one to be. */
export type Perch = "snowman" | "gnome" | "trampoline" | "bowl";
export interface Lost {
  id: PartId;
  x: number;
  /** Its middle. */
  y: number;
  z: number;
  yaw: number;
  perch: Perch | null;
  /** How near she has to come. */
  near: number;
  /** Off the mark on purpose: the map only says "about here". */
  hint: { x: number; z: number };
}
/** On the chain, behind her. */
export interface Tow {
  id: PartId;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  isAir: boolean;
  sinceHop: number;
  /** How far it has been dragged: it rocks as it goes. */
  gone: number;
}
export interface Hunt {
  dock: Dock;
  round: number;
  on: PartId[];
  lost: Lost[];
  tow: Tow | null;
  /** On the crane: which, for how long, and where it was picked up. */
  lift: { id: PartId; t: number; x: number; y: number; z: number } | null;
  /** Just let go of: not hooked again till she has been away. */
  shy: PartId | null;
  sinceHonk: number;
  /** Answers on their way. */
  echoes: { id: PartId; wait: number; near: number }[];
  /** Seconds into her big moment, or -1. */
  finaleT: number;
  /** The player is the ship. */
  isAboard: boolean;
  /** She has been out of the ring since. */
  isClear: boolean;
  /** How long since the foreman last said something. */
  sinceTold: number;
  visits: number;
  roll: Dice;
}

export type HuntEvent =
  | { kind: "partecho"; id: PartId; x: number; z: number; near: number }
  | { kind: "parthook"; id: PartId; x: number; y: number; z: number }
  | { kind: "partdrop"; id: PartId }
  | { kind: "parthop"; hard: number; x: number; y: number; z: number }
  /** Into the ring: the crane has it. */
  | { kind: "partlift"; id: PartId }
  | { kind: "parton"; id: PartId; n: number }
  | { kind: "yard"; n: number; visit: number }
  /** Her big moment, step by step. */
  | { kind: "finale"; step: "steam" | "lights" | "shake" | "wheels" | "wave" }
  | { kind: "mended" }
  | { kind: "aboard" }
  | { kind: "ashore" };

/** Tunable. */
export const ROPE = 9;
export const LIFT_S = 3.4;
export const FINALE_S = 11.5;
export const HEAR = 330;
/** Pulling is a bit slower. */
const PULL = 0.93;
const TWICE_S = 0.9;
const FINALE = [
  ["steam", 0.6],
  ["lights", 2.6],
  ["shake", 5],
  ["wheels", 6.6],
  ["wave", 8.6],
] as const;

export function newHunt(w: World, m: Mending, roll: Dice): Hunt {
  const h: Hunt = {
    dock: w.open!.dock,
    round: m.round,
    on: [...m.parts],
    lost: [],
    tow: null,
    lift: null,
    shy: null,
    sinceHonk: 9,
    echoes: [],
    finaleT: -1,
    isAboard: false,
    isClear: false,
    sinceTold: 99,
    visits: 0,
    roll,
  };
  h.lost = hideParts(w, roll).filter((p) => !h.on.includes(p.id));
  return h;
}

/** The save knows better: another tab, another device, or another go. */
export function syncHunt(w: World, h: Hunt, m: Mending): void {
  if (h.round !== m.round) {
    // Nobody is welcomed twice.
    Object.assign(h, newHunt(w, m, h.roll), { visits: 1, sinceTold: 0 });
    return;
  }
  if (m.parts.every((id) => h.on.includes(id))) return;
  h.on = inOrder((id) => h.on.includes(id) || m.parts.includes(id));
  h.lost = h.lost.filter((p) => !h.on.includes(p.id));
  if (h.tow && h.on.includes(h.tow.id)) h.tow = null;
  if (h.lift && h.on.includes(h.lift.id)) h.lift = null;
}

/** Two in each of the six places, never the same twice, never in a wall. */
export function hideParts(w: World, roll: Dice): Lost[] {
  const out: Lost[] = [];
  const { dock } = w.open!;
  const free = (id: RegionId, x: number, z: number, d: number) =>
    regionAt(x, z) === id &&
    w.isFree(x, z, d) &&
    Math.hypot(x - dock.x, z - dock.z) > 190 &&
    out.every((p) => Math.hypot(p.x - x, p.z - z) > 110) &&
    [0, 1, 2, 3].every(
      (i) =>
        Math.abs(w.slope(x, z, Math.cos(i * 0.785), Math.sin(i * 0.785))) < 0.5
    );
  const put = (
    id: PartId,
    at: { x: number; z: number },
    perch: Perch | null = null,
    up = 0,
    near = 0
  ) => {
    const { r } = PART_KINDS[id];
    const a = roll() * TURN;
    const off = 25 + 45 * roll();
    out.push({
      id,
      x: at.x,
      z: at.z,
      y: w.ground(at.x, at.z) + up + r * 0.86,
      yaw: roll() * TURN,
      perch,
      near: near || r + 5,
      hint: { x: at.x + Math.cos(a) * off, z: at.z + Math.sin(a) * off },
    });
  };
  /** Up a snowman, in the bowl, on a trampoline: found when there is one. */
  const silly = (
    region: RegionId
  ): [Perch, { x: number; z: number }] | null => {
    if (region === "ice") {
      const m = w.marks.find((k) => k.id === "snowman");
      return m && roll() < 0.6 ? ["snowman", m] : null;
    }
    if (region === "stunt" && roll() < 0.6) return ["bowl", BOWL];
    const beds = (w.tramps ?? []).filter(
      (t) =>
        regionAt(t.x, t.z) === region &&
        Math.hypot(t.x - dock.x, t.z - dock.z) > 190 &&
        out.every((p) => Math.hypot(p.x - t.x, p.z - t.z) > 110)
    );
    return beds.length > 0 && roll() < 0.35
      ? ["trampoline", beds[Math.floor(roll() * beds.length)]]
      : null;
  };
  const ids = shuffled(PART_IDS, roll);
  let hats = 0;
  for (const region of shuffled(REGION_IDS, roll))
    for (let k = 0; k < PARTS / REGION_IDS.length; k += 1) {
      const id = ids.pop()!;
      const odd = k === 0 ? silly(region) : null;
      if (odd) {
        const [perch, at] = odd;
        if (perch === "snowman") put(id, at, perch, 27.5, 9 + 10);
        else if (perch === "trampoline") put(id, at, perch, 4, 9 + 6);
        else put(id, at, perch);
        continue;
      }
      const at = find(w, roll, region, free);
      const isHat = hats < 2 && roll() < 0.4;
      if (isHat) hats += 1;
      if (isHat) put(id, at, "gnome", GNOME_UP, 13);
      else put(id, at);
    }
  return out;
}
/** A very big gnome wears it: how high his head is. */
export const GNOME_UP = 10.5;

function find(
  w: World,
  roll: Dice,
  region: RegionId,
  free: (id: RegionId, x: number, z: number, d: number) => boolean
) {
  const m = w.open!.doors[region];
  const c = middleOf(region);
  let at = { x: m.x, z: m.z };
  for (let k = 0; k < 900; k += 1) {
    const a = roll() * TURN;
    const r = 420 * Math.sqrt(roll());
    at = { x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r };
    // Less and less room will do.
    if (free(region, at.x, at.z, k < 300 ? 12 : k < 600 ? 8 : 5)) return at;
  }
  // By the way in, where it is always clear.
  return { x: m.x + 14 * (roll() - 0.5), z: m.z + 14 * (roll() - 0.5) };
}
/** A trampoline keeps what lies on it bouncing, for ever and ever. */
export const bounceAt = (t: number) => {
  const u = (t % 1.5) / 1.5;
  return 17 * 4 * u * (1 - u);
};

/** What she drives with, with that thing behind her. */
export const pullStats = (h: Hunt | null, stats: Stats): Stats =>
  h?.tow ? { ...stats, top: stats.top * PULL } : stats;

export const hitch = (d: Drive, size: number) => ({
  x: d.x - Math.cos(d.yaw) * 4.4 * size,
  y: d.y + 2 * size,
  z: d.z - Math.sin(d.yaw) * 4.4 * size,
});
/** From the hitch to the middle of it. */
export const ropeOf = (id: PartId) => ROPE + PART_KINDS[id].r * 1.3;

function hook(d: Drive, size: number, id: PartId, from?: Lost): Tow {
  const at = hitch(d, size);
  const long = ropeOf(id);
  return {
    id,
    x: from?.x ?? at.x - Math.cos(d.yaw) * long,
    y: from?.y ?? at.y + 1,
    z: from?.z ?? at.z - Math.sin(d.yaw) * long,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: d.yaw,
    isAir: true,
    sinceHop: 9,
    gone: 0,
  };
}

export function stepTow(
  w: World,
  d: Drive,
  p: Tow,
  size: number,
  events: HuntEvent[]
): void {
  const dt = STEP;
  const { r } = PART_KINDS[p.id];
  const at = hitch(d, size);
  const long = ropeOf(p.id);
  if (!(Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) < 90))
    // She was put down somewhere else: it comes too.
    Object.assign(p, hook(d, size, p.id));
  const { x: x0, y: y0, z: z0 } = p;
  p.sinceHop += dt;
  p.vy -= G * dt;
  p.x += p.vx * dt;
  p.y += p.vy * dt;
  p.z += p.vz * dt;
  // The chain: never longer than it is, reeled in gently at first.
  const dx = p.x - at.x;
  const dy = p.y - at.y;
  const dz = p.z - at.z;
  const far = Math.max(0.01, Math.hypot(dx, dy, dz));
  if (far > long) {
    const to = Math.max(long, far - 95 * dt - (far - long) * 0.12);
    p.x = at.x + (dx / far) * to;
    p.y = at.y + (dy / far) * to;
    p.z = at.z + (dz / far) * to;
  }
  p.vx = clamp((p.x - x0) / dt, -150, 150);
  p.vy = clamp((p.y - y0) / dt, -110, 80);
  p.vz = clamp((p.z - z0) / dt, -150, 150);
  const floor = roadAt(w, p.x, p.z, p.y - r + 1).y + r * 0.86;
  if (p.y <= floor) {
    p.y = floor;
    const fell = -p.vy;
    if (p.isAir && fell > 13) {
      p.vy = fell * 0.38;
      events.push({
        kind: "parthop",
        hard: clamp(fell / 60, 0, 1),
        x: p.x,
        y: p.y - r,
        z: p.z,
      });
    } else {
      p.vy = Math.max(0, p.vy);
      p.isAir = false;
    }
    // It scrapes along, and slides wide on the bends.
    const k = Math.exp(-1.1 * dt);
    p.vx *= k;
    p.vz *= k;
  } else if (p.y > floor + 0.6) p.isAir = true;
  const pace = Math.hypot(p.vx, p.vz);
  p.gone += pace * dt;
  if (p.sinceHop > 0.55 && pace > 12)
    for (const s of w.solidsNear(p.x, p.z)) {
      // Over the top of whatever is in its way.
      if (Math.hypot(p.x - s.x, p.z - s.z) > s.r + r * 0.7) continue;
      if (p.y - r > s.foot + s.h) continue;
      p.sinceHop = 0;
      p.isAir = true;
      p.vy = Math.min(34, 13 + pace * 0.2);
      events.push({ kind: "parthop", hard: 0.5, x: p.x, y: p.y, z: p.z });
      break;
    }
  const pull = Math.atan2(at.z - p.z, at.x - p.x);
  p.yaw += turnTo(p.yaw, pull) * ease(p.isAir ? 3 : 7, dt);
}

export function stepHunt(
  w: World,
  h: Hunt,
  d: Drive,
  size: number,
  isHonk: boolean,
  events: HuntEvent[]
): void {
  h.sinceHonk += STEP;
  h.sinceTold += STEP;
  const ring = ringOf(h.dock);
  const inRing = (x: number, z: number, more = 0) =>
    Math.hypot(x - ring.x, z - ring.z) < YARD.ring.r + more;

  if (isHonk) {
    if (h.tow && h.sinceHonk < TWICE_S) letGo(h, d, events);
    else if (!h.tow && !h.isAboard)
      h.echoes = h.lost
        .map((p) => ({
          id: p.id,
          far: Math.hypot(p.x - d.x, p.z - d.z),
        }))
        .filter((p) => p.far < HEAR)
        .sort((a, b) => a.far - b.far)
        .slice(0, 2)
        .map((p, i) => ({
          id: p.id,
          wait: 0.45 + p.far / 230 + 0.5 * i,
          near: 1 - p.far / HEAR,
        }));
    h.sinceHonk = 0;
  }
  for (const e of h.echoes) {
    e.wait -= STEP;
    const p = e.wait <= 0 && h.lost.find((q) => q.id === e.id);
    if (p)
      events.push({
        kind: "partecho",
        id: e.id,
        x: p.x,
        z: p.z,
        near: e.near,
      });
  }
  if (h.echoes.length > 0) h.echoes = h.echoes.filter((e) => e.wait > 0);

  // ---- Finding one
  if (h.shy) {
    const p = h.lost.find((q) => q.id === h.shy);
    if (!p || Math.hypot(p.x - d.x, p.z - d.z) > 30) h.shy = null;
  }
  if (!h.tow && !h.isAboard && !d.ride && d.downT < 0) {
    const p = h.lost.find(
      (q) =>
        q.id !== h.shy &&
        Math.hypot(q.x - d.x, q.z - d.z) < q.near + 3.4 * size &&
        (q.perch !== null || Math.abs(q.y - d.y) < 14 + 3 * size)
    );
    if (p) {
      h.lost = h.lost.filter((q) => q !== p);
      h.tow = hook(d, size, p.id, p);
      events.push({ kind: "parthook", id: p.id, x: p.x, y: p.y, z: p.z });
    }
  }
  if (h.tow) stepTow(w, d, h.tow, size, events);

  // ---- The yard
  const { tow } = h;
  if (tow && !h.lift && (inRing(d.x, d.z) || inRing(tow.x, tow.z, 2))) {
    h.lift = { id: tow.id, t: 0, x: tow.x, y: tow.y, z: tow.z };
    h.tow = null;
    events.push({ kind: "partlift", id: tow.id });
  }
  if (h.lift) {
    h.lift.t += STEP;
    if (h.lift.t >= LIFT_S) {
      const { id } = h.lift;
      h.lift = null;
      h.on = inOrder((q) => q === id || h.on.includes(q));
      // Its fact first; the foreman can wait.
      h.sinceTold = 0;
      events.push({ kind: "parton", id, n: h.on.length });
      if (h.on.length >= PARTS) h.finaleT = 0;
    }
  }
  if (h.finaleT >= 0) {
    const was = h.finaleT;
    h.finaleT += STEP;
    for (const [step, t] of FINALE)
      if (was < t && h.finaleT >= t) events.push({ kind: "finale", step });
    if (h.finaleT >= FINALE_S) {
      h.finaleT = -1;
      h.isClear = false;
      events.push({ kind: "mended" });
    }
  }
  const isBy = Math.hypot(d.x - h.dock.x, d.z - h.dock.z) < 105;
  if (isBy && !h.tow && !h.lift && h.finaleT < 0 && !h.isAboard) {
    if (h.sinceTold > 40) {
      h.visits += 1;
      events.push({ kind: "yard", n: h.on.length, visit: h.visits });
    }
    h.sinceTold = 0;
  }
  if (isMended(h) && !h.isAboard) {
    if (!inRing(d.x, d.z, 6)) h.isClear = true;
    else if (h.isClear && inRing(d.x, d.z, -2) && !d.isAir)
      board(w, h, d, events);
  }
}
export const isMended = (h: Hunt) => h.on.length >= PARTS && h.finaleT < 0;

function letGo(h: Hunt, d: Drive, events: HuntEvent[]): void {
  const p = h.tow;
  if (!p) return;
  h.tow = null;
  h.shy = p.id;
  h.lost.push({
    id: p.id,
    x: p.x,
    y: p.y,
    z: p.z,
    yaw: p.yaw,
    perch: null,
    near: PART_KINDS[p.id].r + 5,
    hint: { x: p.x, z: p.z },
  });
  void d;
  events.push({ kind: "partdrop", id: p.id });
}

/** From now on the player is the ship. */
export function board(w: World, h: Hunt, d: Drive, events: HuntEvent[]): void {
  if (!isMended(h) || h.isAboard) return;
  if (h.tow) letGo(h, d, events);
  h.isAboard = true;
  const { x, z, yaw } = h.dock;
  Object.assign(d, newDrive(x, w.ground(x, z), z, yaw));
  events.push({ kind: "aboard" });
}
/** Back in the car, wherever she had got to; the ship goes home by herself. */
export function ashore(w: World, h: Hunt, d: Drive, events: HuntEvent[]): void {
  if (!h.isAboard) return;
  h.isAboard = false;
  h.isClear = false;
  h.sinceTold = 0;
  const { x, z, yaw } = d;
  const isHome = Math.hypot(x - h.dock.x, z - h.dock.z) < 70;
  const at = isHome ? ringOf(h.dock) : { x, z };
  Object.assign(d, newDrive(at.x, w.ground(at.x, at.z), at.z, yaw));
  d.isAir = true;
  d.vy = 24;
  events.push({ kind: "ashore" });
}

/** What sweeps the toys along, besides the car. */
export function towPushers(h: Hunt | null): Pusher[] {
  if (!h?.tow) return [];
  const { x, y, z, vx, vy, vz, id } = h.tow;
  const { r } = PART_KINDS[id];
  return [{ x, y: y - r, z, vx, vy, vz, r: r + 0.8, heavy: 1.6 }];
}

/** The missing one the map helps with: the nearest, near enough. */
export function hintFor(h: Hunt, x: number, z: number) {
  let best: Lost | null = null;
  let least = Infinity;
  for (const p of h.lost) {
    const far = Math.hypot(p.x - x, p.z - z);
    if (far >= least) continue;
    least = far;
    best = p;
  }
  return best && { id: best.id, ...best.hint };
}
