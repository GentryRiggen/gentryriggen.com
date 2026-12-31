import type { ToyId } from "./cars";
import { paceOf, STEP, type Drive, type DriveEvent } from "./drive";
import { clamp, ease, shuffled, smooth, TURN, turnTo } from "./math";
import type { Play } from "./openplay";
import { girth } from "./toybox";
import { TOYS } from "./toys";
import type { World } from "./world";

/**
 * Things that just happen, near her, every couple of minutes: over in seconds,
 * nothing to do about most of them, and nobody explains. Append only.
 */
export const HAPPENINGS = [
  "thief",
  "cones",
  "sneeze",
  "duck",
  "cow",
  "cloud",
  "bus",
  "sofa",
  "football",
  "skier",
  "crossing",
] as const;
export type HappeningId = (typeof HAPPENINGS)[number];

/** What they are played by: toys, and a few of their own. */
export type LookId =
  | ToyId
  | "wheel"
  | "whale"
  | "chute"
  | "cloud"
  | "bus"
  | "stop"
  | "football"
  | "board"
  | "paddle";

/** Somebody in it. */
export interface Actor {
  look: LookId;
  x: number;
  /** Of its foot. */
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  roll: number;
  size: number;
  /** Legs under it: how fast they go, and none at 0. */
  legs: number;
  /** Stands on her roof: `y` is over that. */
  isOnCar: boolean;
  /** Its own business. */
  n: number;
}
export interface Happening {
  id: HappeningId;
  t: number;
  n: Record<string, number>;
  cast: Actor[];
}
export interface HappenEvent {
  kind: "happen";
  id: HappeningId;
  what: string;
  x: number;
  y: number;
  z: number;
  hard: number;
}

export interface HappenScene {
  w: World;
  p: Play;
  d: Drive;
  size: number;
  isHonk: boolean;
  driven: readonly DriveEvent[];
  steer: (d: Drive, w: World, x: number, z: number) => number;
}

/** Seconds between them, from and to; and before the first. */
export const GAP = [80, 140] as const;
export const FIRST = 50;

type Tell = (what: string, at: { x: number; y: number; z: number }) => void;
interface Rule {
  /** Whether it can begin here; it lays out its cast. */
  start(h: Happening, s: HappenScene, tell: Tell): boolean;
  /** True when it is over. */
  step(h: Happening, s: HappenScene, tell: Tell): boolean;
}

const actor = (look: LookId, x: number, z: number, more: Partial<Actor> = {}) =>
  ({
    look,
    x,
    y: 0,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0,
    pitch: 0,
    roll: 0,
    size: 1,
    legs: 0,
    isOnCar: false,
    n: 0,
    ...more,
  }) satisfies Actor;

/** A place so far ahead of her, so far to one side. */
const from = (d: Drive, on: number, side: number) => ({
  x: d.x + Math.cos(d.yaw) * on - Math.sin(d.yaw) * side,
  z: d.z + Math.sin(d.yaw) * on + Math.cos(d.yaw) * side,
});
/** One in front of her with room round it, or null. */
function clearing(
  { w, d, p }: HappenScene,
  room: number,
  on: readonly [number, number] = [48, 75],
  wide = 26
) {
  for (let i = 0; i < 24; i += 1) {
    const at = from(
      d,
      on[0] + (on[1] - on[0]) * p.roll(),
      (p.roll() - 0.5) * 2 * wide
    );
    if (w.isFree(at.x, at.z, room)) return at;
  }
  return null;
}
const far = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);

/** Trots along: over the ground, round the rocks, hopping as it goes. */
function trot(
  a: Actor,
  { w, steer }: HappenScene,
  to: { x: number; z: number },
  pace: number,
  t: number,
  quick = 9
): void {
  // `steer` only wants to know where it is.
  const yaw = steer(a as unknown as Drive, w, to.x, to.z);
  a.yaw += clamp(turnTo(a.yaw, yaw) * 7, -7, 7) * STEP;
  const k = ease(6, STEP);
  a.vx += (Math.cos(a.yaw) * pace - a.vx) * k;
  a.vz += (Math.sin(a.yaw) * pace - a.vz) * k;
  a.x += a.vx * STEP;
  a.z += a.vz * STEP;
  const go = Math.min(1, pace / 14);
  a.y =
    w.ground(a.x, a.z) + Math.abs(Math.sin(t * quick + a.n * 1.7)) * 1.1 * go;
  a.roll = 0.22 * Math.sin(t * quick + a.n * 1.7) * go;
}
/** Thrown: up, over and down, bouncing. True on the ground. */
function fly(a: Actor, w: World, bouncy = 0.4): boolean {
  a.vy -= 52 * STEP;
  a.x += a.vx * STEP;
  a.y += a.vy * STEP;
  a.z += a.vz * STEP;
  const floor = w.ground(a.x, a.z);
  if (a.y > floor) return false;
  a.y = floor;
  a.vy = a.vy < -8 ? -a.vy * bouncy : 0;
  const slow = 1 - ease(3, STEP);
  a.vx *= slow;
  a.vz *= slow;
  return true;
}
/** How far from its middle something stops her. */
const round = (a: Actor) =>
  a.look in TOYS ? girth(a.look as ToyId) * a.size : 3 * a.size;
/** Whether she has driven into it. */
const isHit = (a: Actor, { d, size }: HappenScene, more = 0) =>
  far(a, d) < round(a) + 3.4 * size + more &&
  d.y < a.y + 2 * round(a) + 2 &&
  d.y > a.y - 6;
/** Up she goes. */
function toss(d: Drive, up: number): void {
  if (d.ride || d.downT >= 0) return;
  d.vy = Math.max(d.vy, up);
  d.isAir = true;
  d.air = 0;
}
/** Send it off, away from her. */
function boot(a: Actor, d: Drive, up = 24): void {
  const l = Math.max(0.1, far(a, d));
  const hard = 14 + 0.6 * paceOf(d);
  a.vx = ((a.x - d.x) / l) * hard + d.vx * 0.3;
  a.vz = ((a.z - d.z) / l) * hard + d.vz * 0.3;
  a.vy = up;
}
/** Knocks the others about, if it is big enough to. */
function bowl(s: HappenScene, a: Actor): void {
  for (const { drive: q } of s.p.cruisers) {
    if (q.isAir || q.ride || far(a, q) > round(a) + 3) continue;
    const l = Math.max(0.1, far(a, q));
    q.vx += ((q.x - a.x) / l) * 34;
    q.vz += ((q.z - a.z) / l) * 34;
    q.vy = 28;
    q.isAir = true;
    q.air = 0;
    q.turnV = 4;
  }
}

const RULES: Readonly<Record<HappeningId, Rule>> = {
  // A gnome has her wheel, and he isn't stopping. Bump him for it.
  thief: {
    start(h, s, tell) {
      const { d, w } = s;
      if (s.p.wonky || !s.p.isWheeled || d.isAir) return false;
      const at = from(d, 14, 6 * s.size);
      if (!w.isFree(at.x, at.z, 3)) return false;
      const y = w.ground(at.x, at.z);
      const g = { yaw: d.yaw, vx: d.vx, vz: d.vz, y, legs: 1 };
      h.cast = [
        actor("gnome", at.x, at.z, { ...g, size: 0.95 }),
        actor("wheel", at.x, at.z, { y: y + 6, roll: Math.PI / 2 }),
      ];
      h.n.lost = 1;
      tell("steal", h.cast[0]);
      return true;
    },
    step(h, s, tell) {
      const [g, wheel] = h.cast;
      const { d, w } = s;
      if (h.n.back) {
        // Home it bowls by itself, and on it goes.
        h.n.back += STEP;
        const k = smooth(0.15, 0.75, h.n.back);
        wheel.x += (d.x - wheel.x) * k * 0.4;
        wheel.z += (d.z - wheel.z) * k * 0.4;
        wheel.y = d.y + Math.abs(Math.sin(h.n.back * 8)) * 7 * (1 - k) * s.size;
        wheel.roll = 0;
        wheel.pitch -= 14 * STEP;
        if (h.n.lost && k > 0.97) {
          h.n.lost = 0;
          wheel.size = 0;
          tell("back", d);
        }
        if (fly(g, w)) g.pitch *= 0.9;
        else g.pitch += 9 * STEP;
        return h.n.back > 3;
      }
      // In front of her, zigzagging, just out of reach.
      const l = far(g, d);
      const fast = paceOf(d) > 8;
      const ahead = fast
        ? Math.atan2(d.vz, d.vx)
        : Math.atan2(g.z - d.z, g.x - d.x);
      const a = ahead + 0.75 * Math.sin(h.t * 1.9);
      const to = {
        x: (fast ? d.x : g.x) + Math.cos(a) * 58,
        z: (fast ? d.z : g.z) + Math.sin(a) * 58,
      };
      if (Math.floor(h.t / 1.7) !== Math.floor((h.t - STEP) / 1.7))
        tell("giggle", g);
      // He has a wheel to carry, though, and gets out of puff.
      const puffed = smooth(7, 17, h.t);
      const pace =
        clamp(paceOf(d) + (34 - l) * 1.6, 24, 92) * (1 - 0.5 * puffed);
      trot(g, s, to, pace, h.t, 17);
      wheel.x = g.x;
      wheel.z = g.z;
      wheel.y = g.y + 5.6 * g.size + 0.4 * Math.sin(h.t * 22);
      wheel.yaw = g.yaw;
      wheel.roll = Math.PI / 2 + 0.2 * Math.sin(h.t * 11);
      const isGone = l > 170;
      if ((h.t > 2.5 && isHit(g, s, 1.5)) || h.t > 24 || isGone) {
        boot(g, d, 34);
        h.n.back = STEP;
        if (isGone) {
          const at = from(d, -20, 8);
          Object.assign(wheel, at);
        }
        g.legs = 0;
        tell("caught", g);
      }
      return false;
    },
  },

  // Traffic cones, minding their own business. Then they see her coming.
  cones: {
    start(h, s) {
      const at = clearing(s, 9, [70, 100], 10);
      if (!at) return false;
      const { d, w } = s;
      for (let i = 0; i < 7; i += 1) {
        const side = (i - 3) * 6.4;
        const x = at.x - Math.sin(d.yaw) * side;
        const z = at.z + Math.cos(d.yaw) * side;
        h.cast.push(
          actor("cone", x, z, {
            y: w.ground(x, z),
            size: 1.35,
            yaw: d.yaw + Math.PI,
            n: i,
          })
        );
      }
      return true;
    },
    step(h, s, tell) {
      const { d } = s;
      const mid = h.cast[3];
      if (!h.n.seen && far(mid, d) < 46) {
        h.n.seen = h.t;
        tell("eek", mid);
      }
      if (!h.n.seen) return h.t > 14 || far(mid, d) > 190;
      const t = h.t - h.n.seen;
      for (const [i, c] of h.cast.entries()) {
        if (c.vy !== 0 || c.pitch !== 0) {
          // Knocked flying anyway: up it gets, and on it runs.
          c.pitch += 11 * STEP;
          if (fly(c, s.w, 0) && c.vy === 0) c.pitch = 0;
          continue;
        }
        c.legs = 1;
        if (t < 0.5) {
          // Up on their toes, first.
          c.y = s.w.ground(c.x, c.z) + 1.5 * Math.sin(smooth(0, 0.5, t) * 3.14);
          continue;
        }
        const a =
          Math.atan2(c.z - d.z, c.x - d.x) + 0.5 * Math.sin(t * 3 + i * 2);
        const to = { x: c.x + Math.cos(a) * 40, z: c.z + Math.sin(a) * 40 };
        trot(c, s, to, 30 + 3 * i, h.t, 15);
        if (isHit(c, s)) {
          boot(c, d, 30);
          c.pitch = 0.1;
          tell("boot", c);
        }
      }
      return t > 7;
    },
  },

  // Something very big under the sand has a tickle in its nose.
  sneeze: {
    start(h, s, tell) {
      const at = clearing(s, 17, [55, 85], 30);
      if (!at) return false;
      const { d, w } = s;
      h.cast = [
        actor("whale", at.x, at.z, {
          y: w.ground(at.x, at.z) - 16,
          yaw: Math.atan2(d.z - at.z, d.x - at.x),
        }),
      ];
      tell("rumble", h.cast[0]);
      return true;
    },
    step(h, s, tell) {
      const [m] = h.cast;
      const { d, w, p } = s;
      const { t } = h;
      const foot = w.ground(m.x, m.z);
      if (t < 4.1)
        m.yaw +=
          turnTo(m.yaw, Math.atan2(d.z - m.z, d.x - m.x)) * ease(4, STEP);
      m.y = foot - 16 * (1 - smooth(0, 1.1, t)) - 17 * smooth(6.6, 8, t);
      // Ah... aah... AAAH...
      for (const [i, at] of [1.4, 2.3, 3.2].entries())
        if (t >= at && t - STEP < at) tell(`ah${i + 1}`, m);
      const ah = t < 4.1 ? smooth(1.3, 4, t) : 0;
      m.pitch = 0.42 * ah - 0.5 * smooth(4.1, 4.2, t) * smooth(5.4, 4.5, t);
      m.size = 1 + 0.16 * ah;
      if (t > 1.4 && t < 4.1 && !d.ride && !d.isAir) {
        // In it breathes, and she with it.
        const l = far(m, d);
        const pull = l > 26 && l < 130 ? 20 * ah * STEP : 0;
        d.vx += ((m.x - d.x) / l) * pull;
        d.vz += ((m.z - d.z) / l) * pull;
      }
      if (t >= 4.1 && t - STEP < 4.1) {
        tell("choo", m);
        const blow = (q: Drive, hard: number) => {
          const l = Math.max(1, far(m, q));
          if (l > 150 || q.ride || q.downT >= 0) return;
          const k = hard * (1 - 0.45 * (l / 150));
          q.vx = ((q.x - m.x) / l) * 74 * k;
          q.vz = ((q.z - m.z) / l) * 74 * k;
          toss(q, 46 * k);
        };
        blow(d, 1);
        for (const c of p.cruisers) {
          blow(c.drive, 1.1);
          c.drive.turnV = 5;
        }
        for (const set of p.sets) {
          if (
            set.plan.kind === "dominoes" ||
            far(set.plan, m) > 130 + set.plan.r
          )
            continue;
          for (const o of set.toys) {
            const l = Math.max(1, far(m, o));
            if (l > 130) continue;
            o.isAwake = o.isMoved = true;
            o.still = 0;
            o.vx = ((o.x - m.x) / l) * 60;
            o.vz = ((o.z - m.z) / l) * 60;
            o.vy = 24 + 26 * p.roll();
            o.wx = 8 * (p.roll() - 0.5);
            o.wz = 8 * (p.roll() - 0.5);
            if (set.t < 0) set.t = 0;
          }
        }
      }
      if (t >= 5.7 && t - STEP < 5.7) tell("pardon", m);
      return t > 8.1;
    },
  },

  // The biggest rubber duck there is, coming down the hill.
  duck: {
    start(h, s, tell) {
      const { d, w, p } = s;
      const side = p.roll() < 0.5 ? -1 : 1;
      const at = from(d, 125, side * 78);
      if (Math.hypot(at.x, at.z) > 930) return false;
      const to = from(d, 95, side * -10);
      const yaw = Math.atan2(to.z - at.z, to.x - at.x);
      h.cast = [
        actor("duck", at.x, at.z, {
          y: w.ground(at.x, at.z) + 45,
          yaw,
          size: 4.2,
          vx: Math.cos(yaw) * 44,
          vz: Math.sin(yaw) * 44,
        }),
      ];
      h.n.turn = side * 5;
      tell("quack", h.cast[0]);
      return true;
    },
    step(h, s, tell) {
      const [q] = h.cast;
      const { d, w } = s;
      const [vx, vz] = [q.vx, q.vz];
      const isDown = fly(q, w, 0.8);
      if (isDown) {
        // Quack, quack, quack: it keeps its speed, and bounces for ever.
        q.vx = vx;
        q.vz = vz;
        q.vy = clamp(q.vy, 24, 40);
        tell("quack", q);
      }
      q.pitch = -h.t * 4.2;
      bowl(s, q);
      if (!h.n.hit && isHit(q, s)) {
        h.n.hit = 1;
        // Off its tummy she bounces.
        const l = Math.max(0.1, far(q, d));
        d.vx = ((d.x - q.x) / l) * 46;
        d.vz = ((d.z - q.z) / l) * 46;
        toss(d, 40);
        tell("bounce", d);
      }
      if (h.t > 6.4) q.size = 4.2 * smooth(7.6, 6.4, h.t);
      return h.t > 7.6;
    },
  },

  // Down on a parachute, and home at last: on her roof.
  cow: {
    start(h, s, tell) {
      const { d, w } = s;
      const at = from(d, 30, 0);
      const y = Math.max(d.y, w.ground(at.x, at.z)) + 62;
      h.cast = [
        actor("cow", at.x, at.z, { y, size: 0.8, yaw: d.yaw }),
        actor("chute", at.x, at.z, { y: y + 6 }),
      ];
      tell("moo", h.cast[0]);
      return true;
    },
    step(h, s, tell) {
      const [c, chute] = h.cast;
      const { d, driven, w } = s;
      const { n } = h;
      if (n.off) {
        // Off she comes, and floats away as she came.
        n.off += STEP;
        c.isOnCar = false;
        if (n.off < 0.5) fly(c, w);
        else {
          chute.size = smooth(0.5, 0.8, n.off);
          c.vy += (24 - c.vy) * ease(3, STEP);
          c.y += c.vy * STEP;
          c.pitch *= 0.95;
          c.roll = 0.15 * Math.sin(h.t * 3);
        }
        Object.assign(chute, { x: c.x, y: c.y + 6, z: c.z, yaw: c.yaw });
        return n.off > 4.5;
      }
      if (!n.on) {
        const top = d.y + 5 * s.size;
        c.vy = -clamp((c.y - top) * 0.9, 5, 20);
        // Wherever she drives, there the wind blows it.
        const k = ease(h.t > 1.2 ? 4 : 1.2, STEP);
        c.x += d.vx * STEP + (d.x - c.x) * k;
        c.z += d.vz * STEP + (d.z - c.z) * k;
        c.y += c.vy * STEP;
        c.yaw += turnTo(c.yaw, d.yaw) * k;
        c.roll = 0.16 * Math.sin(h.t * 3);
        if (c.y < top + 1) {
          n.on = h.t;
          c.isOnCar = true;
          c.y = c.roll = 0;
          c.vy = 0;
          tell("sit", d);
        }
        Object.assign(chute, { x: c.x, y: c.y + 6, z: c.z, yaw: c.yaw });
        return h.t > 20;
      }
      const t = h.t - n.on;
      // Off blows the parachute, on its own.
      if (t < 1) {
        chute.x += (d.vx * 0.8 - Math.sin(d.yaw) * 44) * STEP;
        chute.z += (d.vz * 0.8 + Math.cos(d.yaw) * 44) * STEP;
        chute.y += 22 * STEP;
      }
      chute.roll = -Math.min(1.2, t * 1.6);
      chute.size = smooth(1, 0.5, t);
      c.roll = 0.05 * Math.sin(h.t * 6);
      if (Math.floor(t / 4.5) !== Math.floor((t - STEP) / 4.5)) tell("moo", d);
      const isShaken = driven.some(
        (e) => e.kind === "botch" || (e.kind === "bump" && e.hard > 0.5)
      );
      if (t > 26 || (t > 2 && isShaken)) {
        n.off = STEP;
        c.x = d.x;
        c.z = d.z;
        c.y = d.y + 5 * s.size;
        c.vx = d.vx * 0.6;
        c.vz = d.vz * 0.6;
        c.vy = 30;
        c.isOnCar = false;
        c.yaw = d.yaw;
        tell("bye", c);
      }
      return false;
    },
  },

  // A very small cloud. It has something against her.
  cloud: {
    start(h, s, tell) {
      const at = from(s.d, 40, 0);
      h.cast = [actor("cloud", at.x, at.z, { y: s.d.y + 34, size: 0.1 })];
      tell("puff", h.cast[0]);
      return true;
    },
    step(h, s, tell) {
      const [c] = h.cast;
      const { d } = s;
      const over = d.y + 14 * Math.max(0.8, s.size);
      const isLate = h.t > 15;
      const k = ease(isLate ? 0.6 : 3.2, STEP);
      // It is always just a little behind, and hurries.
      const was = { x: c.x, z: c.z };
      if (!isLate) {
        c.x += (d.x - c.x) * k + d.vx * 0.72 * STEP;
        c.z += (d.z - c.z) * k + d.vz * 0.72 * STEP;
        c.y += (over - c.y) * k;
      } else c.y += 12 * STEP;
      c.yaw = d.yaw;
      const go = Math.hypot(c.x - was.x, c.z - was.z) / STEP;
      c.pitch = -0.004 * go;
      if (s.isHonk && !isLate) {
        // Don't you honk at me.
        h.n.cross = 1.2;
        tell("thunder", c);
      }
      h.n.cross = Math.max(0, (h.n.cross ?? 0) - STEP);
      const swell = 1 + 0.45 * smooth(0, 0.3, h.n.cross);
      c.size =
        swell *
        (isLate ? smooth(17.5, 15, h.t) : smooth(0, 1, h.t)) *
        Math.max(0.8, s.size);
      h.n.rain = !isLate && h.t > 1 && far(c, d) < 16 ? 1 : 0;
      if (
        h.n.rain &&
        Math.floor(h.t / 0.55) !== Math.floor((h.t - STEP) / 0.55)
      )
        tell("drip", d);
      return h.t > 17.5;
    },
  },

  // Five gnomes wait for the bus. It comes. One of them can't find his ticket.
  bus: {
    start(h, s, tell) {
      const at = clearing(s, 15, [62, 95], 16);
      if (!at) return false;
      const { d, w, p } = s;
      const yaw = d.yaw + (p.roll() < 0.5 ? 1 : -1) * (Math.PI / 2);
      const c = Math.cos(yaw);
      const z = Math.sin(yaw);
      const put = (
        look: LookId,
        u: number,
        v: number,
        more: Partial<Actor>
      ) => {
        const x = at.x + c * u - z * v;
        const zz = at.z + z * u + c * v;
        return actor(look, x, zz, { y: w.ground(x, zz), yaw, ...more });
      };
      Object.assign(h.n, { x: at.x, z: at.z, yaw });
      // They look at her, as people at bus stops do.
      const see = d.yaw + Math.PI;
      h.cast = [
        put(
          "bus",
          -170,
          9 * (Math.cos(yaw - d.yaw - Math.PI / 2) > 0 ? -1 : 1),
          {
            size: 0,
          }
        ),
        put("stop", 7, 0, { yaw: see }),
        ...[0, 1, 2, 3, 4].map((i) =>
          put("gnome", 2.5 - i * 4, 0, { yaw: see, n: i, size: 0.9 })
        ),
      ];
      h.n.side = far(h.cast[0], d) > far(at, d) ? 1 : -1;
      tell("wait", h.cast[1]);
      return true;
    },
    step(h, s, tell) {
      const [bus, , ...gnomes] = h.cast;
      const { n, t } = h;
      const { w, d } = s;
      const c = Math.cos(n.yaw);
      const z = Math.sin(n.yaw);
      const v = (bus.x - n.x) * -z + (bus.z - n.z) * c;
      // In it comes, stops with a sigh, and off again.
      const u =
        t < 3.4
          ? -150 * (1 - smooth(-3.4, 3.4, t)) * 2
          : t < 6.3
            ? 0
            : 26 * (t - 6.3) ** 2;
      bus.size = t < 0.4 ? t / 0.4 : smooth(10.6, 10, t);
      bus.x = n.x + c * u - z * v;
      bus.z = n.z + z * u + c * v;
      const isGoing = Math.abs(u) > 1;
      bus.y =
        w.ground(bus.x, bus.z) +
        (isGoing ? 0.35 : 0.1) * Math.abs(Math.sin(t * 13));
      bus.yaw = n.yaw;
      const slope =
        w.ground(bus.x + c * 6, bus.z + z * 6) -
        w.ground(bus.x - c * 6, bus.z - z * 6);
      bus.pitch = Math.atan2(slope, 12) + (t > 3 && t < 3.6 ? -0.06 : 0);
      for (const at of [1.6, 6.2])
        if (t >= at && t - STEP < at) tell("toot", bus);
      if (t >= 3.4 && t - STEP < 3.4) tell("hiss", bus);
      for (const [i, g] of gnomes.entries()) {
        if (g.vy !== 0 || g.pitch !== 0) {
          g.pitch += 10 * STEP;
          if (fly(g, w, 0)) g.pitch = 0;
          continue;
        }
        const on = 3.8 + i * 0.42;
        if (i < 4 && t > on) {
          // Hop, and in.
          const k = Math.min(1, (t - on) / 0.38);
          g.x += (bus.x - g.x) * k * 0.3;
          g.z += (bus.z - g.z) * k * 0.3;
          g.y = w.ground(g.x, g.z) + 9 * Math.sin(k * Math.PI);
          g.size = 0.9 * (1 - smooth(0.6, 1, k));
          if (t - STEP <= on) tell("hop", g);
        } else if (i === 4 && t > 6.7) {
          g.legs = 1;
          if (t - STEP <= 6.7) tell("hey", g);
          trot(g, s, bus, Math.min(34, 20 + 6 * (t - 6.7)), t, 17);
        } else {
          // Rocking on their heels.
          g.roll = 0.06 * Math.sin(t * 2.2 + i * 1.4);
          g.y = w.ground(g.x, g.z);
        }
        if (g.size > 0.3 && isHit(g, s)) {
          boot(g, d);
          g.pitch = 0.1;
          tell("boot", g);
        }
      }
      if (bus.size > 0.5 && far(bus, d) < 11 + 3 * s.size && d.y < bus.y + 13) {
        // Buses don't move over.
        const l = Math.max(0.1, far(bus, d));
        d.x = bus.x + ((d.x - bus.x) / l) * (11.2 + 3 * s.size);
        d.z = bus.z + ((d.z - bus.z) / l) * (11.2 + 3 * s.size);
        const into = (d.vx * (d.x - bus.x) + d.vz * (d.z - bus.z)) / l;
        if (into < 0) {
          d.vx -= (1.5 * into * (d.x - bus.x)) / l;
          d.vz -= (1.5 * into * (d.z - bus.z)) / l;
          if (into < -12) tell("toot", bus);
        }
      }
      return t > 14;
    },
  },

  // The sofa has decided that she looks like somebody who should sit down.
  sofa: {
    start(h, s, tell) {
      const { w, d } = s;
      const at = from(d, 42, 26);
      if (!w.isFree(at.x, at.z, 6)) return false;
      h.cast = [
        actor("sofa", at.x, at.z, {
          y: w.ground(at.x, at.z),
          yaw: d.yaw + Math.PI,
          size: 1.15,
        }),
      ];
      tell("creak", h.cast[0]);
      return true;
    },
    step(h, s, tell) {
      const [q] = h.cast;
      const { d, w } = s;
      const { t, n } = h;
      if (t < 1.1) {
        // Up on its feet; it shakes itself.
        q.legs = t > 0.4 ? 0.2 : 0;
        q.roll = 0.2 * Math.sin(t * 24) * smooth(0.3, 0.8, t);
        q.yaw +=
          turnTo(q.yaw, Math.atan2(d.z - q.z, d.x - q.x)) * ease(5, STEP);
        return false;
      }
      if (t < 13) {
        q.legs = 1;
        n.rest = Math.max(0, (n.rest ?? 0) - STEP);
        // Alongside, where she can see it; and every so often, a lunge.
        n.side ??=
          -Math.sin(d.yaw) * (q.x - d.x) + Math.cos(d.yaw) * (q.z - d.z) < 0
            ? -1
            : 1;
        const isLunge = n.rest <= 0 && t % 3.6 > 2.2;
        const to = from(d, isLunge ? 9 : 5, isLunge ? 0 : n.side * 17);
        const pace =
          n.rest > 0
            ? paceOf(d) * 0.7
            : clamp(paceOf(d) + (far(q, to) - 4) * 1.4, 14, 110);
        trot(q, s, to, pace, t, 11);
        q.pitch = 0.16 * Math.sin(t * 11);
        if (Math.floor(t / 0.57) !== Math.floor((t - STEP) / 0.57))
          tell("gallop", q);
        if (n.rest <= 0 && isHit(q, s, 0.6)) {
          // Scooped up. Boing, off the cushions.
          n.rest = 1.6;
          toss(d, 38);
          d.vx += Math.cos(q.yaw) * 14;
          d.vz += Math.sin(q.yaw) * 14;
          tell("flump", q);
        }
        return false;
      }
      // Worn out.
      if (t - STEP < 13) tell("sleep", q);
      q.legs = 0;
      q.pitch *= 0.9;
      q.roll *= 0.9;
      q.y = w.ground(q.x, q.z) + 0.25 * Math.sin(t * 2.4);
      n.asleep = 1;
      if (t > 18) q.size = 1.15 * smooth(19, 18, t);
      return t > 19;
    },
  },

  // A kick-about. No, she can't have a go.
  football: {
    start(h, s, tell) {
      const at = clearing(s, 15, [55, 80], 14);
      if (!at) return false;
      const { w, p } = s;
      const y = w.ground(at.x, at.z);
      h.cast = [
        actor("football", at.x, at.z, { y }),
        ...[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * TURN + p.roll();
          const x = at.x + Math.cos(a) * 14;
          const z = at.z + Math.sin(a) * 14;
          return actor("gnome", x, z, {
            y: w.ground(x, z),
            yaw: a + Math.PI,
            n: i,
            legs: 1,
          });
        }),
      ];
      h.n = { x: at.x, z: at.z, by: 0 };
      tell("whistle", h.cast[0]);
      return true;
    },
    step(h, s, tell) {
      const [ball, ...gnomes] = h.cast;
      const { n, t } = h;
      const { d, w, p } = s;
      n.sinceKick = (n.sinceKick ?? 0) + STEP;
      const isDown = fly(ball, w, 0.55);
      const go = Math.hypot(ball.vx, ball.vz);
      ball.pitch -= (go / 2.2) * STEP;
      if (go > 1) ball.yaw = Math.atan2(ball.vz, ball.vx);
      const near = far(ball, d);
      const kick = (g: Actor, isAway: boolean) => {
        // To a friend; over her head, if she is anywhere about.
        let to = g;
        while (to === g) to = gnomes[Math.floor(p.roll() * gnomes.length)];
        const long = isAway ? 1.3 : 0.95;
        ball.vy = 26 * long;
        ball.vx = clamp((to.x - ball.x) / long, -60, 60);
        ball.vz = clamp((to.z - ball.z) / long, -60, 60);
        n.sinceKick = 0;
        tell(isAway ? "nope" : "kick", ball);
      };
      let first: Actor | null = null;
      for (const g of gnomes) {
        if (g.vy !== 0 || g.pitch !== 0) {
          g.pitch += 10 * STEP;
          if (fly(g, w, 0)) g.pitch = 0;
          continue;
        }
        const l = far(g, ball);
        if (!first || l < far(first, ball)) first = g;
        if (isHit(g, s)) {
          boot(g, d);
          g.pitch = 0.1;
          tell("boot", g);
        }
      }
      for (const g of gnomes) {
        if (g.vy !== 0 || g.pitch !== 0) continue;
        const a = (g.n / 4) * TURN + t * 0.3;
        const isMine = g === first;
        const to = isMine
          ? ball
          : { x: ball.x + Math.cos(a) * 17, z: ball.z + Math.sin(a) * 17 };
        const l = far(g, to);
        trot(g, s, to, isMine ? 34 : clamp(l * 2.4, 0, 30), t, 15);
        if (isMine && l < 4 && ball.y < g.y + 5 && n.sinceKick > 0.45)
          kick(g, near < 26);
      }
      // One of them always gets there before she does.
      if (first && near < 11 + 3 * s.size && n.sinceKick > 0.3 && isDown) {
        first.x += (ball.x - first.x) * 0.5;
        first.z += (ball.z - first.z) * 0.5;
        kick(first, true);
      }
      if (t > 17) for (const g of h.cast) g.size = smooth(18, 17, t);
      return t > 18 || near > 260;
    },
  },

  // Somebody has tied himself on behind.
  skier: {
    start(h, s, tell) {
      const { d, w } = s;
      if (paceOf(d) < 20 || d.isAir) return false;
      const at = from(d, -20, 10);
      const y = w.ground(at.x, at.z);
      h.cast = [
        actor("board", at.x, at.z, { y, yaw: d.yaw }),
        actor("gnome", at.x, at.z, { y, yaw: d.yaw, size: 0.95 }),
      ];
      h.n.rope = 1;
      tell("yahoo", h.cast[1]);
      return true;
    },
    step(h, s, tell) {
      const [board, g] = h.cast;
      const { d, w, size } = s;
      const { n, t } = h;
      const long = 8 + 6 * size;
      if (
        n.rope &&
        (t > 19 || (t > 3 && paceOf(d) < 4) || far(board, d) > 90)
      ) {
        n.rope = 0;
        n.off = t;
        tell("wave", g);
      }
      if (n.rope) {
        // Swinging from side to side, wide on the corners.
        const back = from(d, -long, 11 * Math.sin(t * 1.3));
        const k = ease(5, STEP);
        const [x, z] = [board.x, board.z];
        board.x += (back.x - board.x) * k + d.vx * STEP * 0.6;
        board.z += (back.z - board.z) * k + d.vz * STEP * 0.6;
        board.vx = (board.x - x) / STEP;
        board.vz = (board.z - z) / STEP;
      } else {
        board.vx *= 1 - ease(0.9, STEP);
        board.vz *= 1 - ease(0.9, STEP);
        board.x += board.vx * STEP;
        board.z += board.vz * STEP;
      }
      const go = Math.hypot(board.vx, board.vz);
      if (go > 2)
        board.yaw +=
          turnTo(board.yaw, Math.atan2(board.vz, board.vx)) * ease(8, STEP);
      // Over every bump he flies.
      board.vy -= 40 * STEP;
      board.y += board.vy * STEP;
      const floor = w.ground(board.x, board.z);
      if (board.y <= floor) {
        const was = n.floor ?? floor;
        const up = clamp((floor - was) / STEP, -20, 34);
        board.vy = Math.max(0, up);
        board.y = floor;
      }
      n.floor = floor;
      if (n.rope && d.isAir && d.air < STEP * 2 && d.vy > 18)
        board.vy = d.vy * 0.8;
      const high = board.y - floor;
      if (high > 6 && !n.high) tell("yahoo", g);
      n.high = high > 6 ? 1 : high < 1 ? 0 : (n.high ?? 0);
      board.roll = n.rope ? 0.35 * Math.cos(t * 1.3) : board.roll * 0.96;
      board.pitch = clamp(board.vy * 0.015, -0.4, 0.5);
      g.x = board.x;
      g.z = board.z;
      g.y = board.y + 0.7;
      g.yaw = board.yaw;
      g.roll = board.roll * 1.2 + (n.rope ? 0 : 0.3 * Math.sin(t * 9));
      g.pitch = n.rope ? 0.28 : 0;
      if (!n.rope && t - n.off > 2.2) {
        const k = smooth(2.8, 2.2, t - n.off);
        board.size = k;
        g.size = 0.95 * k;
      }
      return !n.rope && t - n.off > 2.8;
    },
  },

  // Stop! Ducks. And one who thinks he is.
  crossing: {
    start(h, s, tell) {
      const at = clearing(s, 13, [66, 92], 6);
      if (!at) return false;
      const { d, w } = s;
      const yaw = d.yaw + Math.PI / 2;
      const c = Math.cos(yaw);
      const z = Math.sin(yaw);
      const see = d.yaw + Math.PI;
      const near = {
        x: at.x - Math.cos(d.yaw) * 9,
        z: at.z - Math.sin(d.yaw) * 9,
      };
      const y = w.ground(near.x, near.z);
      const row: [LookId, number][] = [
        ["duck", 0.9],
        ["duck", 0.5],
        ["duck", 0.5],
        ["duck", 0.5],
        ["dino", 1.5],
        ["duck", 0.35],
      ];
      h.cast = [
        actor("gnome", near.x, near.z, { y, yaw: see, size: 1.1 }),
        actor("paddle", near.x, near.z, { y, yaw: see }),
        ...row.map(([look, size], i) => {
          const u = -34 - i * 9 - (i > 3 ? 5 : 0) - (i > 4 ? 6 : 0);
          const x = at.x + c * u;
          const zz = at.z + z * u;
          return actor(look, x, zz, {
            y: w.ground(x, zz),
            yaw,
            size,
            n: i,
            legs: 1,
          });
        }),
      ];
      tell("whistle", h.cast[0]);
      return true;
    },
    step(h, s, tell) {
      const [g, paddle, ...row] = h.cast;
      const { d, w } = s;
      const { t } = h;
      const c = Math.cos(row[0].yaw);
      const z = Math.sin(row[0].yaw);
      for (const a of row) {
        if (a.vy !== 0 || a.pitch !== 0) {
          a.pitch += 10 * STEP;
          if (fly(a, w, 0)) a.pitch = 0;
          continue;
        }
        // In step, left and right; the big one on tiptoe.
        const isBig = a.look === "dino";
        a.x += c * 10.5 * STEP;
        a.z += z * 10.5 * STEP;
        const beat = t * (isBig ? 6 : 11) + a.n;
        a.y =
          w.ground(a.x, a.z) + Math.abs(Math.sin(beat)) * (isBig ? 0.8 : 0.6);
        a.roll = 0.18 * Math.sin(beat);
        if (isHit(a, s)) {
          boot(a, d, 30);
          a.pitch = 0.1;
          a.legs = 1;
          tell("quack", a);
        }
      }
      if (Math.floor(t / 0.9) !== Math.floor((t - STEP) / 0.9))
        tell("waddle", row[0]);
      if (g.pitch !== 0 || g.vy !== 0) {
        g.pitch += 10 * STEP;
        if (fly(g, w, 0)) g.pitch = 0;
      } else {
        g.y = w.ground(g.x, g.z);
        g.yaw +=
          turnTo(g.yaw, Math.atan2(d.z - g.z, d.x - g.x)) * ease(5, STEP);
        if (isHit(g, s)) {
          boot(g, d, 40);
          g.pitch = 0.1;
          tell("whistle", g);
        }
      }
      paddle.x = g.x;
      paddle.y = g.y + 0.6 * Math.abs(Math.sin(t * 7));
      paddle.z = g.z;
      paddle.yaw = g.yaw;
      paddle.pitch = g.pitch;
      paddle.roll = 0.16 * Math.sin(t * 7);
      if (t > 11.5) for (const a of h.cast) a.size *= 1 - ease(9, STEP);
      return t > 12.2;
    },
  },
};

/** Starts one, if there is room for it here. */
export function happen(
  s: HappenScene,
  id: HappeningId,
  events: HappenEvent[]
): boolean {
  const h: Happening = { id, t: 0, n: {}, cast: [] };
  if (!RULES[id].start(h, s, teller(id, events))) return false;
  s.p.happen = h;
  return true;
}

export function stepHappen(s: HappenScene, events: HappenEvent[]): void {
  const { p, d } = s;
  const h = p.happen;
  if (h) {
    h.t += STEP;
    if (RULES[h.id].step(h, s, teller(h.id, events))) {
      p.happen = null;
      p.happenT = GAP[0] + (GAP[1] - GAP[0]) * p.roll();
    }
    return;
  }
  p.happenT -= STEP;
  // Not on top of a surprise, nor on a loop.
  if (p.happenT > 0 || p.surprise || d.ride || d.downT >= 0) return;
  p.happenT = 1.5;
  if (p.happenBag.length === 0) p.happenBag = shuffled(HAPPENINGS, p.roll);
  const id = p.happenBag[p.happenBag.length - 1];
  if (happen(s, id, events)) p.happenBag.pop();
  // No room for this one: another first.
  else p.happenBag.unshift(p.happenBag.pop()!);
}

const teller =
  (id: HappeningId, events: HappenEvent[]): Tell =>
  (what, { x, y, z }) => {
    events.push({ kind: "happen", id, what, x, y, z, hard: 0.6 });
  };

/** What `play` starts with. */
export const newHappen = (): Pick<
  Play,
  "happen" | "happenT" | "happenBag" | "wonky" | "isWheeled"
> => ({
  happen: null,
  happenT: FIRST,
  happenBag: [],
  wonky: false,
  isWheeled: true,
});
