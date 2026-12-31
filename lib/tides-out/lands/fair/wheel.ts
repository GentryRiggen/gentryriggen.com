import { STEP } from "../../drive";
import { clamp, dice, ease, smooth, turnTo, TURN } from "../../math";
import type { LandRun, Level, LandWorld } from "../types";
import { makeFair, showOf } from "./kit";
import type { WheelShow } from "./shows";
import { saidIn, WHEEL as WORDS } from "./words";

/** Wheel meet again: from the side, hopping from cabin to cabin. She is the
 *  heaviest thing on it, so it turns; and it was never bolted on very well. */
export const WHEEL = { r: 42, rim: 50, n: 12, y: 62, wide: 9 } as const;
/** How hard she hops, and how heavy she is: a cabin up, and a bit. */
const HOP = 72;
const HEAVY = 1.35;
const ACROSS = 46;

/** Where a cabin's roof is; its angle is from the bottom, round to the right. */
export function cabinAt(s: WheelShow, k: number) {
  const a = s.turn + (k / WHEEL.n) * TURN;
  return { x: s.x + Math.sin(a) * WHEEL.r, y: s.y - Math.cos(a) * WHEEL.r, a };
}

export const wheel: Level = {
  id: "fair-3",
  name: "Wheel meet again",
  line: WORDS.line,
  won: WORDS.won,
  says: saidIn(WORDS),
  wonk: "pogo",
  weight: HEAVY,
  quick: 21,
  cam({ d, world, tall }) {
    const s = showOf(world, "wheel");
    const k = s.stage === 0 ? 0.3 + 0.45 * tall : 0.62;
    const x = s.x + (d.x - s.x) * (s.stage === 2 ? 0.8 : k);
    return {
      eye: [x + 6, 50, 148 + tall * 62],
      at: [x, 56, 0],
      quick: 4,
    };
  },
  world(seed) {
    const roll = dice(seed);
    const show: WheelShow = {
      kind: "wheel",
      x: 0,
      y: WHEEL.y,
      turn: 0,
      spin: 0,
      flagOn: 5 + Math.floor(roll() * 3),
      stage: 0,
      stageT: 0,
      on: -1,
      her: 0,
    };
    const isLeft = roll() < 0.5;
    const top = (x: number) => {
      let y = 0;
      for (let k = 0; k < WHEEL.n; k += 1) {
        const c = cabinAt(show, k);
        if (Math.abs(c.x - x) > WHEEL.wide || c.y <= y) continue;
        if (show.her > c.y - 0.6) y = c.y;
      }
      return y;
    };
    const w = makeFair({
      show,
      start: { x: -76, z: 0, yaw: 0 },
      flat: 0,
      floorAt: top,
      box: { x: 420, z: 0 },
      movers: [{ id: "candystall", x: 900, z: -4, y: 0, isHidden: true }],
      flag: { x: 0, z: 0 },
      gnome: { x: isLeft ? -106 + 12 * roll() : 62 + 42 * roll(), z: 0, y: 0 },
      tune: "coral",
    });
    w.slope = () => 0;
    return w;
  },
  step(r) {
    const { q, d, world, input } = r;
    const s = showOf(world, "wheel");
    const { n, flag } = q;
    if (!flag) return;
    // Along, and that is all; and which way she looks, at once.
    d.z = 0;
    d.vz = 0;
    const to = Math.cos(input.yaw);
    if (input.gas > 0.05 && Math.abs(to) > 0.2) d.yaw = to > 0 ? 0 : Math.PI;
    const want = input.gas > 0.05 ? to * ACROSS * input.gas : 0;
    if (d.isAir) {
      // A proper hop, every time.
      if (d.vy > 24 && d.air < 0.02) d.vy = HOP;
      d.vx += (want - d.vx) * ease(6, STEP);
      if (d.vy < 0) settle(s, d, input.gas > 0.05 ? to : 0);
    }
    const was = s.on;
    s.on = -1;
    const before = s.turn;
    const { x: x0, y: y0 } = s;
    if (!d.isAir)
      for (let k = 0; k < WHEEL.n; k += 1) {
        const c = cabinAt(s, k);
        if (Math.abs(c.x - d.x) <= WHEEL.wide && Math.abs(c.y - d.y) < 1)
          s.on = k;
      }
    if (s.on >= 0) n.last = s.on + 1;
    if (s.on >= 0 && was < 0) {
      s.spin -= Math.sin(cabinAt(s, s.on).a) * 0.12;
      if (s.stage === 0) r.noise("creak", 0.4);
    }
    if (s.stage === 0) turning(r, s);
    else if (s.stage === 1) rolling(r, s);
    // Where the cabin goes, she goes.
    if (s.on >= 0 && s.stage < 2) {
      const now = cabinAt(s, s.on);
      const a = before + (s.on / WHEEL.n) * TURN;
      d.x += now.x - (x0 + Math.sin(a) * WHEEL.r);
      d.y += now.y - (y0 - Math.cos(a) * WHEEL.r);
    }
    if (q.wonT >= 0) {
      // Down among them all, and only small hops from here on.
      d.vy = Math.min(d.vy, d.y > 6 ? -30 : 22);
      d.vx *= 1 - ease(3, STEP);
    }
    s.her = d.y;
    s.stageT += STEP;
    if (s.stage < 2) {
      const c = cabinAt(s, s.flagOn);
      Object.assign(flag, { x: c.x, y: c.y, z: -2, isOn: false, size: 0.8 });
      flag.yaw = 0.25;
      return;
    }
    const u = clamp(s.stageT / 1.1, 0, 1);
    flag.x = n.fx + (n.tx - n.fx) * u;
    flag.y = n.fy * (1 - u) + 90 * u * (1 - u);
    flag.isOn = u >= 1;
    flag.yaw = 0.25 + (1 - u) * 14;
  },
  bot({ q, d, world }) {
    const s = showOf(world, "wheel");
    if (s.stage > 0) return { x: q.flag!.x, z: 0 };
    const last = (q.n.last ?? 0) - 1;
    const c =
      last < 0 ? lowest(s) : cabinAt(s, last + (s.flagOn >= last ? 1 : -1));
    return { x: c.x, z: 0, gas: clamp(Math.abs(c.x - d.x) / 8, 0, 1) };
  },
};

const lowest = (s: WheelShow) => {
  let best = cabinAt(s, 0);
  for (let k = 1; k < WHEEL.n; k += 1) {
    const c = cabinAt(s, k);
    if (c.y < best.y) best = c;
  }
  return best;
};

/** Coming down near a cabin, a little nearer the middle of it. */
function settle(
  s: WheelShow,
  d: { x: number; y: number; vx: number },
  to: number
): void {
  for (let k = 0; k < WHEEL.n; k += 1) {
    const c = cabinAt(s, k);
    const off = c.x - d.x;
    const over = d.y - c.y;
    if (over < 0 || over > 24 || Math.abs(off) > 15) continue;
    if (to * off < -4) continue;
    d.x += off * ease(3.4, STEP);
    return;
  }
}

function turning(r: LandRun, s: WheelShow): void {
  const { q } = r;
  const a = s.on >= 0 ? cabinAt(s, s.on).a : 0;
  const want = s.on >= 0 ? -Math.sin(a) * 0.5 : s.spin * 0.6;
  s.spin += (want - s.spin) * ease(1.3, STEP);
  s.spin = clamp(s.spin, -0.24, 0.24);
  s.turn += s.spin * STEP;
  if (Math.abs(s.spin) > 0.12) r.say(WORDS.heavy);
  if (s.on !== s.flagOn || q.wonT >= 0) return;
  // She has it! It has her.
  s.stage = 1;
  s.stageT = 0;
  q.n.a = s.turn;
  const at = turnTo(0, cabinAt(s, s.on).a);
  const up = at < 0 ? at + TURN : at;
  q.n.far = clamp(up - 0.9, 2.2, 3.6);
  r.yell("Clunk!");
  r.say(WORDS.clunk);
  r.noise("wrench");
  r.puff("star", s.x, s.y, 0, 16);
}

const DROP_S = 0.9;
const ROLL_S = 4.1;
function rolling(r: LandRun, s: WheelShow): void {
  const { q, world, d } = r;
  const { n } = q;
  const t = s.stageT;
  s.on = s.flagOn;
  const c0 = cabinAt(s, s.on);
  // Sat down hard: no more hopping till it stops.
  Object.assign(d, { x: c0.x, y: c0.y, vx: 0, vy: 0, isAir: false });
  const fall = clamp((t - DROP_S) / 0.5, 0, 1);
  s.y = WHEEL.y - (WHEEL.y - WHEEL.rim) * fall * fall;
  if (t < DROP_S) {
    s.turn = n.a + 0.03 * Math.sin(t * 26);
    return;
  }
  if (fall >= 1 && !n.down) {
    n.down = 1;
    r.noise("bigland");
    r.say(WORDS.roll);
    r.puff("dust", s.x, 0, 0, 40);
  }
  const u = clamp((t - DROP_S - 0.4) / ROLL_S, 0, 1);
  // Slowly at first, then rather fast; and then a stall.
  const go = u * u * (1.7 - 0.7 * u);
  s.x = n.far * WHEEL.rim * go;
  s.turn = n.a - n.far * go;
  const [stall] = world.movers;
  stall.isHidden = false;
  stall.x = n.far * WHEEL.rim + WHEEL.rim * 0.86 + 8;
  const beat = Math.floor(u * 9);
  if (u > 0 && u < 1 && beat !== n.beat) {
    n.beat = beat;
    r.noise("rumble", 0.5);
    r.puff("dust", s.x, 0, 0, 10);
  }
  if (u < 1) return;
  s.stage = 2;
  s.stageT = 0;
  s.on = -1;
  stall.wide = 1.35;
  stall.up = 0.45;
  const c = cabinAt(s, s.flagOn);
  Object.assign(n, { fx: c.x, fy: c.y, tx: stall.x + 58 });
  r.noise("smash");
  r.noise("flump");
  r.yell("Floomp!");
  r.puff("party", stall.x, 14, 0, 60);
  r.puff("crumb", stall.x, 14, 0, 40);
  // And off she comes.
  d.vy = 60;
  d.vx = 40;
  d.isAir = true;
  d.air = 0;
}

/** For the picture: how far it leans, falling off its stand. */
export const wheelLean = (s: WheelShow) =>
  s.stage === 1 ? 0.05 * smooth(0, DROP_S, s.stageT) : 0;
export type { LandWorld };
