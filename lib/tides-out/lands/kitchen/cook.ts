import { STEP } from "../../drive";
import { clamp, dice, smooth } from "../../math";
import type { Solid } from "../../shapes";
import {
  flick,
  hold,
  toss,
  type Cake,
  type Knife,
  type Slice,
  type Toaster,
} from "./bits";
import {
  deckParts,
  heap,
  isOnDeck,
  lay,
  line,
  pyramid,
  ring,
  row,
  type Deck,
  type KitchenWorld,
  type Scene,
} from "./table";
import { CHOP, TOAST } from "./words";

/** Toast, and a lot of chopping. */

export const TOASTER = { long: 32, wide: 25, high: 12 } as const;
const SUNK = 3.6;

export const newToaster = (x: number, z: number, yaw: number): Toaster => ({
  x,
  z,
  yaw,
  high: TOASTER.high,
  down: 0,
  glow: 0,
  heldT: -1,
  pingT: -1,
});
/** Takes hold of her if she is on top of it. True while it has her. */
export function stepToaster(q: Toaster, s: Scene): boolean {
  const { d } = s;
  if (q.pingT >= 0) q.pingT += STEP;
  if (q.pingT > 3) q.pingT = -1;
  if (q.heldT < 0) {
    q.down = Math.max(0, q.down - 6 * STEP);
    q.glow = Math.max(0, q.glow - 1.5 * STEP);
    const deck = { ...TOASTER, x: q.x, z: q.z, yaw: q.yaw };
    if (q.pingT >= 0 && q.pingT < 1.5) return false;
    if (!isOnDeck(deck, d.x, d.z, 2.5) || d.y > q.high + 9 || d.y < q.high - 4)
      return false;
    if (d.isAir && d.vy > 6) return false;
    q.heldT = 0;
    s.tell("click", { x: q.x, y: q.high, z: q.z }, 1);
  }
  q.heldT += STEP;
  const k = smooth(0, 0.3, q.heldT);
  q.down = k;
  q.glow = Math.min(1, q.heldT / 0.9);
  hold(d, d.x + (q.x - d.x) * 0.2, q.high - SUNK * k, d.z + (q.z - d.z) * 0.2);
  d.yaw += Math.atan2(Math.sin(q.yaw - d.yaw), Math.cos(q.yaw - d.yaw)) * 0.15;
  return true;
}
export function letGo(q: Toaster, s: Scene): void {
  q.heldT = -1;
  q.pingT = 0;
  s.d.y = q.high + 0.5;
  s.tell("ding", { x: q.x, y: q.high, z: q.z }, 1);
}

const newSlice = (): Slice => ({
  x: 0,
  y: -200,
  z: 0,
  vx: 0,
  vy: 0,
  vz: 0,
  turn: 0,
  turnV: 0,
  yaw: 0,
  isDown: true,
});
/** Out it flies, turning over a whole number of times. */
export function throwSlice(
  b: Slice,
  from: { x: number; y: number; z: number },
  to: { x: number; y: number; z: number },
  up: number,
  turns: number
): void {
  const g = 52;
  const t =
    (up + Math.sqrt(Math.max(1, up * up - 2 * g * (to.y - from.y)))) / g;
  Object.assign(b, from, {
    vx: (to.x - from.x) / t,
    vz: (to.z - from.z) / t,
    vy: up,
    turn: 0,
    turnV: (turns * Math.PI * 2) / t,
    isDown: false,
  });
}
export function stepSlice(
  b: Slice,
  s: Scene,
  ground: (x: number, z: number) => number
): void {
  if (b.isDown) return;
  b.vy -= 52 * STEP;
  b.x += b.vx * STEP;
  b.y += b.vy * STEP;
  b.z += b.vz * STEP;
  b.turn += b.turnV * STEP;
  const y = ground(b.x, b.z);
  if (b.y > y + 0.4 || b.vy > 0) return;
  b.y = y + 0.4;
  b.turn = 0;
  b.isDown = true;
  s.tell("flop", b, 0.5);
}

export const BUTTERY = { x: 300, z: 4, r: 26 } as const;
export const PLATE = { x: 660, z: 0, r: 56 } as const;

/** Up over its rim, and flat inside. */
export const plateY = (r: number) =>
  3.4 * smooth(PLATE.r + 6, PLATE.r, r) * smooth(38, PLATE.r, r) +
  0.8 * smooth(PLATE.r + 2, PLATE.r, r);

export function toastWorld(seed: number): KitchenWorld {
  const toasters = [newToaster(112, 0, 0), newToaster(402, 0, 0)];
  const slices = Array.from({ length: 9 }, newSlice);
  /** The one with the flag on. */
  const last = slices[8];
  const decks: Deck[] = toasters.map((q) => ({ ...TOASTER, ...q }));
  const parts = decks.map((b) => deckParts(b, 40));
  let fallT = -1;
  let isWaiting = false;
  return lay(
    {
      boards: [
        { x0: -60, x1: 150, z0: -44, z1: 44, look: "cloth" },
        { x0: 222, x1: 440, z0: -44, z1: 44, look: "cloth" },
        { x0: 580, x1: 750, z0: -76, z1: 76, look: "cloth" },
      ],
      bumps: (x, z) => heap(x, z, { x: 45, z: 26 }, 20, 4),
      raised(x, z) {
        for (const b of decks) if (isOnDeck(b, x, z)) return b.high;
        if (x < 580) return null;
        return plateY(Math.hypot(x - PLATE.x, z - PLATE.z));
      },
      // Butter.
      ice: (x, z) =>
        0.95 * smooth(BUTTERY.r, 20, Math.hypot(x - BUTTERY.x, z - BUTTERY.z)),
      ramps: parts.map((p) => p.ramp),
      solids: parts.flatMap((p) => p.solids),
      sets: [
        { x: 55, z: -28, toys: pyramid("crate", 3, 5) },
        { x: 330, z: 32, toys: line("tyre", 5, 7) },
        { x: 350, z: -30, toys: ring("gnome", 5, 7) },
        { x: 720, z: 0, toys: row("gnome", 7, 9) },
      ],
      start: { x: -10, z: 0, yaw: 0 },
      flag: {
        x: PLATE.x,
        z: PLATE.z,
        at: () =>
          fallT < 0
            ? { x: PLATE.x, y: 300, z: PLATE.z }
            : { x: last.x, y: last.y, z: last.z },
      },
      hides: [
        [30, -36],
        [140, 36],
        [262, -36],
        [430, 36],
        [595, -66],
        [735, 60],
      ],
      bits: { toasters, slices },
      maxUp: 9,
      live(s) {
        const { d } = s;
        slices.forEach((b) => b !== last && stepSlice(b, s, s.r.world.ground));
        const fire = (
          q: Toaster,
          to: { x: number; y: number; z: number },
          up: number,
          mine: readonly Slice[],
          wide: number
        ) => {
          letGo(q, s);
          toss(d, to, up);
          mine.forEach((b, i) => {
            const side = (i % 2 ? 1 : -1) * (1 + Math.floor(i / 2));
            throwSlice(
              b,
              { x: q.x, y: q.high, z: q.z + side * 5 },
              { x: to.x - 16 + 14 * s.roll(), y: 0, z: side * wide },
              up * (1.02 + 0.08 * s.roll()),
              2 + i
            );
          });
        };
        const [one, two] = toasters;
        if (stepToaster(one, s) && one.heldT > 1.15) {
          fire(one, { x: 262, y: 0, z: 0 }, 82, slices.slice(0, 3), 14);
          s.say(TOAST.ding);
        }
        if (stepToaster(two, s)) {
          if (two.heldT > 1.3 && !isWaiting) {
            // The lever comes up. Nothing else does.
            isWaiting = true;
            s.tell("wait", { x: two.x, y: two.high, z: two.z });
            s.say(TOAST.wait);
          }
          if (two.heldT > 1.3) two.down = 0.9 + 0.1 * Math.sin(two.heldT * 40);
          if (two.heldT > 3.2) {
            fire(
              two,
              { x: PLATE.x - 14, y: 0.8, z: 0 },
              128,
              slices.slice(3, 8),
              15
            );
            s.say(TOAST.huge);
          }
        }
        if (d.x > PLATE.x - 70 && !d.isAir && fallT < 0) {
          fallT = 0;
          s.say(TOAST.look);
          s.tell("toast", { x: PLATE.x, y: 80, z: 0 }, 1);
        }
        if (fallT < 0) return;
        // Down it comes like a leaf, butter side up.
        fallT += STEP;
        const u = clamp(fallT / 3.4, 0, 1);
        const sway = (1 - u) * 26;
        last.x = PLATE.x + 8 + sway * Math.sin(fallT * 3.1);
        last.z = sway * 0.7 * Math.cos(fallT * 2.3);
        last.y = 1.2 + 95 * (1 - u) ** 1.3;
        last.turn = (1 - u) * 0.6 * Math.sin(fallT * 4);
        last.yaw = fallT;
        if (u === 1 && !last.isDown) s.tell("flop", last, 1);
        last.isDown = u === 1;
        if (!last.isDown) return;
        last.x = PLATE.x + 8;
        last.z = 0;
      },
    },
    seed
  );
}

// ---- Chop chop

const KNIVES = [92, 152, 212, 272, 332, 392, 446] as const;
export const CAKE = { x: 640, r: 28, high: 15, ramp: 46, wide: 30 } as const;
const COVER = 32;

/** Up for a while, down with a bang, up again: 1 is up. */
export const knifeUp = (u: number): number => {
  const p = u - Math.floor(u);
  if (p < 0.52) return 1;
  if (p < 0.58) return 1 - ((p - 0.52) / 0.06) ** 2;
  if (p < 0.74) return 0;
  return smooth(0.74, 1, p);
};

export function chopWorld(seed: number): KitchenWorld {
  const roll = dice(seed * 0.9 + 0.05);
  const knives: Knife[] = KNIVES.map((x, i) => ({
    x,
    up: 1,
    was: 1,
    phase: i * 0.37 + roll() * 0.5,
    beat: 1.9 - 0.07 * i,
  }));
  const cake: Cake = { x: CAKE.x, z: 0, t: -1, knife: 1 };
  const cover: Solid & { foot: number } = {
    x: CAKE.x,
    z: 0,
    r: COVER,
    h: 40,
    foot: 0,
  };
  const loose = [cover];
  const hits = KNIVES.map(() => 0);
  let since = 9;
  let isSaid = false;
  let isShown = false;
  return lay(
    {
      boards: [
        { x0: -60, x1: 500, z0: -34, z1: 34, look: "board" },
        { x0: 500, x1: 750, z0: -88, z1: 88, look: "cloth" },
      ],
      raised(x, z) {
        if (!isShown) return null;
        // The slice that fell out: a way up.
        if (Math.abs(z) < CAKE.wide / 2 + 1.5) {
          const u = (x - (CAKE.x - CAKE.r - CAKE.ramp)) / CAKE.ramp;
          if (u > 0 && u < 1) return CAKE.high * u;
        }
        return Math.hypot(x - CAKE.x, z) < CAKE.r + 2 ? CAKE.high : null;
      },
      loose,
      sets: [
        { x: 60, z: 20, toys: line("melon", 3, 7) },
        { x: 122, z: -18, toys: line("tyre", 4, 7) },
        { x: 182, z: 20, toys: line("melon", 4, 7) },
        { x: 242, z: -20, toys: line("tyre", 4, 7) },
        { x: 302, z: 20, toys: line("melon", 3, 7) },
        { x: 362, z: -20, toys: line("tyre", 4, 7) },
        { x: 700, z: 0, toys: row("gnome", 11, 9) },
      ],
      start: { x: 0, z: 0, yaw: 0 },
      flag: {
        x: CAKE.x,
        z: 0,
        at: () => ({ x: CAKE.x, y: CAKE.high, z: 0 }),
      },
      hides: [
        [122, 27],
        [182, -27],
        [242, 27],
        [302, -27],
        [362, 27],
        [700, 74],
        [700, -74],
      ],
      bits: { knives, cake },
      live(s) {
        const { d } = s;
        since += STEP;
        knives.forEach((k, i) => {
          k.was = k.up;
          // When the big one comes, the others stop to watch.
          k.up =
            cake.t >= 0
              ? Math.min(1, k.up + 2 * STEP)
              : knifeUp(s.t / k.beat + k.phase);
          if (k.up === 0 && k.was > 0 && Math.abs(d.x - k.x) < 170)
            s.tell(
              "chop",
              { x: k.x, y: 1, z: 0 },
              1 - Math.abs(d.x - k.x) / 190
            );
          const off = d.x - k.x;
          if (k.up > 0.3 || Math.abs(off) > 6 || d.y > 15 || since < 0.35)
            return;
          since = 0;
          hits[i] += 1;
          // Twice is enough: the third time it throws her on.
          const isOn = off > 0 || hits[i] > 2;
          flick(d, isOn ? 40 : -20, isOn ? 26 : 20, d.vz * 0.5);
          if (isOn) d.x = Math.max(d.x, k.x + 4);
          s.tell("boing", d, 0.8);
          if (!isSaid) s.say(CHOP.boing);
          isSaid = true;
        });
        if (cake.t < 0) {
          if (d.x < 540) return;
          cake.t = 0;
          s.say(CHOP.end);
          s.tell("wait", { x: CAKE.x, y: 40, z: 0 });
          return;
        }
        cake.t += STEP;
        cake.knife =
          cake.t < 1.7
            ? 1 + 0.12 * Math.sin(Math.min(1, cake.t / 1.7) * Math.PI)
            : Math.max(0, 1 - ((cake.t - 1.7) / 0.13) ** 2);
        if (cake.t > 2.3) cake.knife = smooth(2.3, 3.1, cake.t);
        if (cake.t < 1.83 || isShown) return;
        isShown = true;
        s.tell("reveal", { x: CAKE.x, y: 14, z: 0 }, 1);
        s.say(CHOP.reveal);
        // The cover is off, and the cake has sides.
        loose.length = 0;
        for (let a = 0; a < 16; a += 1) {
          const t = (a / 16) * Math.PI * 2;
          const x = CAKE.x + Math.cos(t) * (CAKE.r - 3);
          const z = Math.sin(t) * (CAKE.r - 3);
          if (Math.cos(t) < -0.72) continue;
          loose.push({ x, z, r: 5, h: CAKE.high - 2, foot: 0 });
        }
        // A hop back, to just where the slice begins.
        toss(d, { x: CAKE.x - CAKE.r - CAKE.ramp - 14, y: 0, z: 0 }, 38);
        d.yaw = 0;
      },
    },
    seed
  );
}
