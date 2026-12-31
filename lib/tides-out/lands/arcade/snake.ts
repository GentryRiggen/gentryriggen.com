import { STEP } from "../../drive";
import { clamp, dice, TURN } from "../../math";
import { makePlace } from "../place";
import type { LandRun, Level, Put } from "../types";
import { flagFlies, HUE, type ArcadeWorld, spare } from "./bits";
import { SNAKE } from "./words";

/** Eats blocks, gets longer; and the flag gets on at the back. */
export const HALF_X = 46;
export const HALF_Z = 68;
const FIRST = 5;
export const TO_EAT = 9;
/** Once it is on, she cannot stop growing: so she always gets there. */
const MORE = 8;
const MORE_S = 0.8;
const FOODS = 3;
const MOST = FIRST + TO_EAT + MORE;
const HITCH = 8;
const PIECE = 5.7;
const EACH = 1;
const TRAIL = 140;
const HUES = 5;

export interface SnakeWorld extends ArcadeWorld {
  /** The way she came: x and z by turns, the newest at `n.head`. */
  trail: Float32Array;
}

function world(seed: number): SnakeWorld {
  const roll = dice(seed);
  const pieces: Put[] = Array.from({ length: MOST }, (_, i) => ({
    id: `tail${i % HUES}`,
    x: -30,
    z: 0,
    y: 0,
    isHidden: true,
  }));
  const lamps: Put[] = Array.from({ length: TO_EAT }, (_, i) => {
    const a = (i / TO_EAT) * TURN;
    return { id: "lampoff", x: Math.cos(a) * 11, z: Math.sin(a) * 11, y: 0 };
  });
  const foods: Put[] = Array.from({ length: FOODS }, (_, i) => ({
    id: "food",
    x: 0,
    y: 0,
    z: 0,
    n: i,
    isHidden: true,
  }));
  const [a, b] = [HALF_X, HALF_Z];
  const wall = (x0: number, x1: number, z0: number, z1: number) => ({
    ...{ x0, x1, z0, z1, y0: 0, y1: 5, hue: HUE.pink },
  });
  return {
    ...makePlace({
      start: { x: -30, z: -34, yaw: Math.PI / 2 },
      half: 400,
      flat: 0,
      things: [{ id: "pillar", x: 0, z: 0, r: 5, h: 9 }],
      movers: [...pieces, ...lamps, ...foods, ...spare("lampon", TO_EAT)],
      flag: { x: 0, z: 0, up: 8 },
      gnome: {
        x: (roll() < 0.5 ? -1 : 1) * (a - 5),
        z: (b - 5) * (1.7 * roll() - 0.85),
      },
      tune: "smokers",
    }),
    show: "arcade-2",
    trail: new Float32Array(TRAIL * 2),
    mats: [
      { x: 0, z: 0, long: a * 2, wide: b * 2, kind: "grid", hue: HUE.green },
    ],
    boxes: [
      wall(a, a + 5, -b - 5, b + 5),
      wall(-a - 5, -a, -b - 5, b + 5),
      wall(-a, a, -b - 5, -b),
      wall(-a, a, b, b + 5),
    ],
    edge(x, z) {
      const at = { x: clamp(x, 4 - a, a - 4), z: clamp(z, 4 - b, b - 4) };
      return at.x === x && at.z === z ? null : at;
    },
  };
}

const partsOf = (w: SnakeWorld) => ({
  pieces: w.movers.slice(0, MOST),
  lamps: w.movers.slice(MOST, MOST + TO_EAT),
  foods: w.movers.slice(MOST + TO_EAT, MOST + TO_EAT + FOODS),
});

/** Somewhere to put a block: not under her, nor on another, nor the middle. */
function drop(r: LandRun, i: number): void {
  const { foods } = partsOf(r.world as SnakeWorld);
  const o = foods[i];
  for (let k = 0; k < 30; k += 1) {
    o.x = (r.roll() * 2 - 1) * (HALF_X - 12);
    o.z = (r.roll() * 2 - 1) * (HALF_Z - 14);
    const isNear = (a: { x: number; z: number }, far: number) =>
      Math.hypot(a.x - o.x, a.z - o.z) < far;
    if (isNear({ x: 0, z: 0 }, 21) || isNear(r.d, 26)) continue;
    if (foods.some((f, j) => j !== i && !f.isHidden && isNear(f, 22))) continue;
    break;
  }
  o.isHidden = false;
  o.v = 0;
}

function step(r: LandRun): void {
  const { q, d } = r;
  const w = r.world as SnakeWorld;
  const { n, flag } = q;
  const { pieces, lamps, foods } = partsOf(w);
  const { trail } = w;
  if (!flag) return;
  // Quick enough, and able to turn round in her own length.
  const isOn = q.n.on === 1;
  Object.assign(q.stats, {
    ...{ top: isOn ? 40 : 43, turbo: 1.25, grip: 9 },
    steer: isOn ? 1.6 : 1.3,
  });
  if (n.head === undefined || Math.hypot(d.x - n.lx, d.z - n.lz) > 30) {
    n.head ??= 0;
    n.eaten ??= 0;
    for (let i = 0; i < TRAIL; i += 1) {
      const back = ((n.head - i + TRAIL) % TRAIL) * 2;
      trail[back] = d.x - Math.cos(d.yaw) * i * EACH;
      trail[back + 1] = d.z - Math.sin(d.yaw) * i * EACH;
    }
    n.lx = d.x;
    n.lz = d.z;
    flag.isOn = false;
    flag.y = 8.5;
    foods.forEach((_, i) => drop(r, i));
  }
  const gone = Math.hypot(d.x - n.lx, d.z - n.lz);
  if (gone >= EACH) {
    n.head = (n.head + 1) % TRAIL;
    n.lx = trail[n.head * 2] = d.x;
    n.lz = trail[n.head * 2 + 1] = d.z;
  }
  n.owT = Math.max(0, (n.owT ?? 0) - STEP);
  n.gulpT = (n.gulpT ?? 9) + STEP;
  n.clock = (n.clock ?? 0) + STEP;

  const more = n.on
    ? clamp(Math.floor((n.clock - n.onT - 1.4) / MORE_S), 0, MORE)
    : 0;
  if (more > (n.more ?? 0) && q.wonT < 0) {
    n.more = more;
    n.gulpT = 0;
    r.noise("pop");
  }
  const long = FIRST + n.eaten + (n.more ?? 0);
  const at = (back: number) => {
    const i = Math.min(TRAIL - 2, Math.floor(back / EACH));
    const p = ((n.head - i + TRAIL) % TRAIL) * 2;
    return { x: trail[p], z: trail[p + 1] };
  };
  pieces.forEach((o, i) => {
    o.isHidden = i >= long;
    if (o.isHidden) return;
    const back = HITCH + i * PIECE;
    const a = at(back - 2);
    const b = at(back + 2);
    o.x = (a.x + b.x) / 2;
    o.z = (a.z + b.z) / 2;
    o.yaw = Math.atan2(a.z - b.z, a.x - b.x);
    // A block goes down her, one piece after another.
    const gulp = Math.max(0, 1 - Math.abs(n.gulpT * 16 - i) / 1.6);
    o.v = Math.max(0, (o.v ?? 0) - STEP * 2.6);
    o.y = 5 * Math.sin(Math.min(1, o.v) * Math.PI);
    o.size = 1 + 0.42 * gulp;
    if (i < 4 || q.wonT >= 0 || n.owT > 0 || d.isAir) return;
    if (n.on && i >= long - 2) return;
    if (Math.hypot(o.x - d.x, o.z - d.z) > 5) return;
    // Mind yourself.
    n.owT = 1.3;
    d.vx *= 0.35;
    d.vz *= 0.35;
    for (let k = i - 1; k <= i + 1; k += 1) if (pieces[k]) pieces[k].v = 1;
    r.noise("k-boop");
    r.puff("star", o.x, 6, o.z, 8);
    r.say(SNAKE.ouch);
  });

  for (const [i, o] of foods.entries()) {
    if (o.isHidden) continue;
    o.v = Math.min(1, (o.v ?? 0) + STEP * 4);
    o.size = o.v * (1 + 0.1 * Math.sin(n.clock * 6 + i));
    o.y = 0.6 + 0.6 * Math.sin(n.clock * 4 + i * 2);
    o.yaw = n.clock * 1.5;
    if (Math.hypot(o.x - d.x, o.z - d.z) > 7.6 || q.wonT >= 0) continue;
    o.isHidden = true;
    n.eaten += 1;
    n.gulpT = 0;
    r.noise("pop");
    r.noise("pearl", n.eaten);
    r.puff("star", o.x, 4, o.z, 12);
    const lamp = lamps[n.eaten - 1];
    if (lamp) lamp.id = "lampon";
    if (n.eaten >= TO_EAT) for (const f of foods) f.isHidden = true;
    else if (n.eaten + foods.filter((f) => !f.isHidden).length < TO_EAT)
      drop(r, i);
  }

  if (n.eaten < TO_EAT) return;
  const end = pieces[long - 1];
  if (!n.on) {
    n.on = 1;
    n.flyT = STEP;
    n.onT = n.clock;
    r.noise("open");
    r.puff("party", 0, 10, 0, 24);
    r.say(SNAKE.on);
  }
  Object.assign(n, { toX: end.x, toY: 4.6, toZ: end.z });
  if (flagFlies(r, 1.1, 20)) {
    if (!flag.isOn) {
      flag.isOn = true;
      r.noise("boing", 2);
    }
    flag.x = end.x;
    flag.z = end.z;
    flag.y = 4.6 + end.y;
    flag.yaw = 0;
    if (n.clock - n.onT > 9) r.say(SNAKE.wait);
  }
}

export const snake: Level = {
  id: "arcade-2",
  name: "Snake in the car",
  line: SNAKE.line,
  won: SNAKE.won,
  wonk: null,
  quick: 19,
  world,
  step,
  cam({ d, tall }) {
    // All of it; or, on a tall screen, as much as there is room for.
    const y = 106 + 62 * tall;
    const z = clamp(d.z, -30, 30) * tall;
    return {
      eye: [-46, y, z],
      at: [-5, 0, z],
      fov: 52,
    };
  },
  bot({ q, d, world: w }) {
    const { foods } = partsOf(w as SnakeWorld);
    if (q.n.on && q.flag) return { x: q.flag.x, z: q.flag.z };
    let best = { x: d.x + 1, z: d.z };
    let least = 1e9;
    for (const o of foods) {
      const far = Math.hypot(o.x - d.x, o.z - d.z);
      if (o.isHidden || far > least) continue;
      least = far;
      best = o;
    }
    // Round the pillar, not into it.
    const far = Math.hypot(best.x - d.x, best.z - d.z) || 1;
    const cx = (best.x - d.x) / far;
    const cz = (best.z - d.z) / far;
    const u = -(d.x * cx + d.z * cz);
    const side = d.x * cz - d.z * cx;
    if (u > 0 && u < Math.min(far, 45) && Math.abs(side) < 13) {
      const k = side > 0 ? 1 : -1;
      return { x: cz * 17 * k, z: -cx * 17 * k };
    }
    return { x: best.x, z: best.z, gas: 0.9 };
  },
};
