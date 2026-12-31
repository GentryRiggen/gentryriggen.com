import { STEP } from "../../drive";
import { clamp, dice, ease, lerp, smooth, turnTo } from "../../math";
import { makePlace } from "../place";
import type { LandRun, Level, Put, Thing } from "../types";
import { held, HUE, type ArcadeWorld, type Box, spare } from "./bits";
import { OOPS, PLATFORM } from "./words";

/** Seen from the side, along +z: she runs, she hops, she bumps her head. */
const WIDE = 9;
const BODY = 4;
const TALL = 5;
const G = 118;
const HOP = 64;
const TOP = 50;
const VOID = -900;
const FLOOR = -26;

export const POLE = { z: 300, long: 104 } as const;
export const DOWN_S = 1.7;
const TRAIN = { from: 114, to: 133, half: 13, top: 2.4 } as const;
export const SPRING = { z: 184, wide: 5, top: 3, up: 104 } as const;

const ground = (z0: number, z1: number): Box => ({
  ...{ x0: -WIDE, x1: WIDE, z0, z1, y0: -14, y1: 0 },
  hue: HUE.green,
  body: 0x173a4a,
});
const slab = (z0: number, z1: number, y: number): Box => ({
  ...{ x0: -6, x1: 6, z0, z1, y0: y - 3, y1: y },
  hue: HUE.white,
  body: 0x3a4a9a,
});
const GROUND = [
  ground(-34, 100),
  ground(147, 194),
  ground(256, 308),
  // Room at the end for everybody who comes to clap.
  { ...ground(398, 450), x0: -26, x1: 26 },
];
const CLOUDS = [slab(210, 228, 27), slab(237, 250, 36)];
/** Pipes: how far along, and how high. */
export const PIPES: readonly (readonly [number, number])[] = [
  [58, 9],
  [160, 11],
  [272, 8],
];
const PIPE_R = 5.4;
/** Blocks to bump from underneath. */
const BLOCK_Y = 13.5;
const BLOCK = 6.4;
const BLOCKS: readonly (readonly [number, string])[] = [
  [18, "bumpcoin"],
  [18 + BLOCK, "bump"],
  [18 + BLOCK * 2, "bumpcoin"],
  [-16, "bumpcoin"],
  [286, "bumpcoin"],
];
const GNOMES_IN = 1;

interface Side {
  z0: number;
  z1: number;
  y0: number;
  y1: number;
}
export interface PlatformWorld extends ArcadeWorld {
  /** How high her wheels are: only what is under them is ground. */
  her: { y: number; isDown: boolean };
}

function world(seed: number): PlatformWorld {
  const roll = dice(seed);
  const her = { y: 0, isDown: false };
  const spots = [
    { z: -24, y: 0 },
    { z: 170, y: 0 },
    { z: 430, y: 0 },
    { z: 90, y: 0 },
    { z: 262, y: 0 },
  ];
  const spot = spots[Math.floor(roll() * spots.length)];
  const movers: Put[] = [
    ...BLOCKS.map(([z, id]) => ({ id, x: 0, z, y: BLOCK_Y })),
    { id: "train", x: 0, z: TRAIN.from, y: 0 },
    { id: "blockgnome1", x: 0, z: 0, y: 0, isHidden: true },
    ...Array.from({ length: 4 }, () => ({
      ...{ id: "coin", x: 0, z: 0, y: 0, isHidden: true },
    })),
    { id: "pad", x: 0, z: SPRING.z, y: 0 },
    { id: "pole", x: 0, z: POLE.z, y: 0 },
    ...spare("bumped"),
  ];
  const place = makePlace({
    start: { x: 0, z: 0, yaw: Math.PI / 2 },
    half: 600,
    flat: 0,
    floor: FLOOR,
    movers,
    things: [
      ...PIPES.map(([z, y]) => ({ id: `pipe${y}`, x: 0, z, y: 0 })),
      { id: "platformsign", x: 5, z: 94, y: 0, yaw: Math.PI },
      ...[-60, 30, 110, 190, 270, 350, 430, 510].map((z, i) => ({
        id: `cloud${i % 3}`,
        x: 90 + 30 * (i % 2),
        z,
        y: 26 + 17 * ((i * 2) % 3),
        size: 1.5,
      })),
    ],
    flag: { x: 0, z: POLE.z, up: POLE.long },
    gnome: { x: 0, y: spot.y, z: spot.z + 3 * roll() },
    tune: "coral",
  });
  const tops = [
    ...GROUND,
    ...CLOUDS,
    ...PIPES.map(([z, y]) => ({ z0: z - PIPE_R, z1: z + PIPE_R, y1: y })),
  ];
  const w: PlatformWorld = {
    ...place,
    her,
    show: "arcade-4",
    edge: held,
    mats: [],
    boxes: [
      ...GROUND,
      ...CLOUDS,
      // What the train runs on.
      { x0: -1, x1: 1, z0: 100, z1: 147, y0: -1.6, y1: -1, hue: HUE.cyan },
    ],
    ground(x, z) {
      if (Math.abs(x) > WIDE + 1) return VOID;
      let y = VOID;
      for (const b of tops)
        if (z >= b.z0 && z <= b.z1 && b.y1 <= her.y + 2 && b.y1 > y) y = b.y1;
      if (her.isDown && z > POLE.z && z < POLE.z + POLE.long)
        y = Math.max(y, LYING);
      return y;
    },
  };
  return w;
}
/** The top of the pole, once it is lying down. */
const LYING = 1.6;

const partsOf = (w: { movers: Thing[] }) => {
  const n = BLOCKS.length;
  const { movers: m } = w;
  return {
    blocks: m.slice(0, n),
    train: m[n],
    gnome: m[n + 1],
    coins: m.slice(n + 2, n + 6),
    pad: m[n + 6],
    pole: m[n + 7],
  };
};

const trainAt = (t: number) =>
  // It waits a moment at each end: it is a good train.
  lerp(TRAIN.from, TRAIN.to, clamp(0.5 - 0.8 * Math.cos(t * 1.4), 0, 1));

/** What there is to stand on or run into, this moment. */
function solids(w: PlatformWorld): Side[] {
  const { blocks, train, pad } = partsOf(w);
  const list: Side[] = [...GROUND, ...CLOUDS];
  for (const [z, y] of PIPES)
    list.push({ z0: z - PIPE_R, z1: z + PIPE_R, y0: 0, y1: y });
  for (const o of blocks) {
    const h = BLOCK / 2;
    list.push({ z0: o.z - h, z1: o.z + h, y0: BLOCK_Y, y1: BLOCK_Y + BLOCK });
  }
  const { half, top } = TRAIN;
  list.push({ z0: train.z - half, z1: train.z + half, y0: -5, y1: top });
  if (pad.isHidden !== true)
    list.push({
      z0: SPRING.z - SPRING.wide,
      z1: SPRING.z + SPRING.wide,
      y0: 0,
      y1: SPRING.top,
    });
  if (w.her.isDown)
    list.push({ z0: POLE.z, z1: POLE.z + POLE.long, y0: 0, y1: LYING });
  return list;
}

/** The ground: the first few there are. */
const isFloor = (b: Side) => b.y1 === 0;

function bumped(r: LandRun, i: number): void {
  const { n } = r.q;
  const { blocks, gnome, coins } = partsOf(r.world);
  const o = blocks[i];
  o.v = 1;
  if (o.id === "bumped") return r.noise("clang");
  o.id = "bumped";
  r.noise("clang");
  if (i === GNOMES_IN) {
    Object.assign(gnome, { isHidden: false, z: o.z, y: BLOCK_Y + BLOCK, v: 0 });
    r.noise("hey");
    r.say(PLATFORM.gnome);
    return;
  }
  const coin = coins.find((c) => c.isHidden);
  if (coin) Object.assign(coin, { isHidden: false, z: o.z, y: 0, v: 0 });
  n.coins = (n.coins ?? 0) + 1;
  r.noise("gold");
}

function step(r: LandRun): void {
  const { q, d, input } = r;
  const w = r.world as PlatformWorld;
  const { n, flag } = q;
  const { blocks, train, gnome, coins, pad, pole } = partsOf(w);
  if (!flag) return;
  n.clock = (n.clock ?? 0) + STEP;
  const wasTrain = train.z;
  train.z = trainAt(n.clock);
  // Put down somewhere else, or only just here.
  if (n.z === undefined || Math.hypot(d.z - n.z, d.y - n.y) > 5)
    Object.assign(n, { z: d.z, y: Math.max(d.y, -40), vz: 0, vy: d.vy });
  const isOver = q.wonT >= 0;

  // The stick: along; and up is as good as a honk.
  const along = isOver ? 0 : Math.sin(input.yaw) * input.gas;
  const isUp = !isOver && Math.cos(input.yaw) * input.gas > 0.72;
  const isPressed = r.isHonk || (isUp && !n.wasUp);
  n.wasUp = isUp ? 1 : 0;
  n.askT = isPressed ? 0.16 : Math.max(0, (n.askT ?? 0) - STEP);
  n.footT = Math.max(0, (n.footT ?? 0) - STEP);
  const top = TOP * (input.isTurbo && !isOver ? 1.3 : 1);
  n.vz += (along * top - n.vz) * ease(n.isUp ? 4 : 7.5, STEP);
  if (n.askT > 0 && n.footT > 0) {
    n.vy = HOP;
    n.askT = n.footT = 0;
    r.noise("jump");
    r.puff("dust", 0, n.y, n.z, 5);
  }
  n.vy -= G * STEP;
  const list = solids(w);
  const blocksFrom = GROUND.length + CLOUDS.length + PIPES.length;
  // Along, first; then up or down.
  const isIn = (b: Side, z: number, y: number) =>
    z + BODY > b.z0 && z - BODY < b.z1 && y + TALL > b.y0 && y < b.y1;
  let z = n.z + n.vz * STEP;
  if (n.onTrain) z += train.z - wasTrain;
  z = Math.max(-28, z);
  for (const b of list) {
    if (!isIn(b, z, n.y) || n.y >= b.y1 - 2.6) continue;
    if (isIn(b, n.z, n.y)) continue;
    if (isFloor(b) && n.y > -11 && n.vy < 0 && along * (b.z0 - n.z) > 0) {
      // Nearly there is near enough: up over the edge she scrambles.
      n.vy = 40;
      r.noise("boing", 1);
    }
    z = n.z < (b.z0 + b.z1) / 2 ? b.z0 - BODY : b.z1 + BODY;
    n.vz *= 0.2;
  }
  let y = n.y + n.vy * STEP;
  n.onTrain = 0;
  let isStood = false;
  list.forEach((b, i) => {
    if (!isIn(b, z, y)) return;
    if (n.vy <= 0 && n.y >= b.y1 - 2.6) {
      if (n.vy < -40) r.puff("dust", 0, b.y1, z, 5);
      y = b.y1;
      isStood = true;
      if (i === blocksFrom + BLOCKS.length) n.onTrain = 1;
      if (i === blocksFrom + BLOCKS.length + 1) {
        // The spring.
        n.vy = SPRING.up;
        n.vz = Math.max(n.vz, 46);
        isStood = false;
        pad.v = 1;
        r.noise("boing", 4);
        return;
      }
      n.vy = 0;
    } else if (n.vy > 0 && n.y + TALL <= b.y0 + 1.6) {
      y = b.y0 - TALL;
      n.vy = -8;
      const k = i - blocksFrom;
      if (k >= 0 && k < BLOCKS.length) bumped(r, k);
    }
  });
  if (n.onTrain) r.say(PLATFORM.train);
  if (isStood) n.footT = 0.1;
  // A fall costs her the gap, never the whole way.
  const on = GROUND.find((b) => z > b.z0 && z < b.z1 && y < 1);
  if (isStood && on)
    q.safe = {
      ...{ x: 0, y: 0, yaw: Math.PI / 2 },
      z: clamp(z, on.z0 + 6, on.z1 - 14),
    };
  n.isUp = isStood ? 0 : 1;

  // The pole: far too tall, until she leans on it.
  const isAt = z > POLE.z - 7 && z < POLE.z && y < 30;
  if (!n.downT && isAt) {
    n.downT = STEP;
    n.vz = -26;
    n.vy = 20;
    r.noise("bonk");
    r.noise("creak");
    r.say(PLATFORM.timber);
  }
  if (z > 252 && !n.downT) r.say(PLATFORM.tall);
  if (n.downT) {
    // She stands well back.
    if (!w.her.isDown) z = Math.min(z, POLE.z - 8);
    const was = n.downT;
    n.downT += STEP;
    const u = clamp((n.downT - 0.35) / (DOWN_S - 0.35), 0, 1);
    n.lean = (u * u * u * Math.PI) / 2;
    if (was < 0.5 && n.downT >= 0.5) {
      r.yell("Timber!");
      r.noise("creak");
    }
    if (u >= 1 && !w.her.isDown) {
      w.her.isDown = true;
      r.noise("cannon");
      r.noise("bigland");
      for (let i = 0; i < 9; i += 1)
        r.puff("dust", 0, 1, POLE.z + (i / 8) * POLE.long, 7);
      r.puff("star", 0, 3, POLE.z + POLE.long, 20);
    }
  }
  const lean = n.lean ?? 0;
  // Which way up it is: it falls along +z.
  pole.yaw = Math.PI / 2;
  pole.pitch = -lean;
  flag.isOn = w.her.isDown;
  flag.size = 1.1;
  const stick = POLE.long;
  flag.z = POLE.z + Math.sin(lean) * stick;
  flag.y = Math.cos(lean) * stick + (w.her.isDown ? LYING : 0);
  flag.x = 0;
  flag.yaw = Math.PI / 2;

  Object.assign(n, { z, y });
  w.her.y = y;
  // Nose the way she is going, and up when she is.
  n.face ??= Math.PI / 2;
  if (Math.abs(along) > 0.2) n.face = (Math.sign(along) * Math.PI) / 2;
  n.yaw ??= Math.PI / 2;
  // Round by the front, so that we see her do it.
  n.yaw += turnTo(n.yaw, n.face + (n.face < 0 ? -0.02 : 0)) * ease(14, STEP);
  Object.assign(d, {
    ...{ x: 0, z, y, yaw: n.yaw, vx: 0, vz: n.vz },
    ...{ vy: isStood ? 0 : n.vy, isAir: !isStood, turn: 0, turnV: 0 },
    ...{ slide: 0, drift: 0, push: 0, air: isStood ? 0 : d.air },
  });

  for (const o of blocks) {
    o.v = Math.max(0, (o.v ?? 0) - STEP * 5);
    o.y = BLOCK_Y + 3.4 * Math.sin(o.v * Math.PI);
  }
  pad.v = Math.max(0, (pad.v ?? 0) - STEP * 2);
  pad.up = 1 + 1.6 * pad.v * Math.abs(Math.sin(pad.v * 11));
  for (const o of coins) {
    if (o.isHidden) continue;
    o.v = (o.v ?? 0) + STEP;
    o.y = BLOCK_Y + BLOCK + 44 * o.v - 60 * o.v * o.v;
    o.yaw = o.v * 16;
    if (o.v < 0.72) continue;
    o.isHidden = true;
    r.puff("star", 0, o.y + 2, o.z, 8);
  }
  if (!gnome.isHidden) {
    // Up he comes, and shakes a fist at her till she has gone.
    gnome.v = (gnome.v ?? 0) + STEP;
    gnome.y =
      BLOCK_Y +
      BLOCK +
      9 * Math.max(0, Math.sin(Math.min(1, gnome.v * 1.6) * Math.PI)) +
      Math.max(0, Math.sin(gnome.v * 9)) * 1.4;
    gnome.yaw = Math.PI + 0.7 * Math.sin(gnome.v * 4);
  }
}

export const platform: Level = {
  id: "arcade-4",
  name: "Platform nine and a car",
  line: PLATFORM.line,
  won: PLATFORM.won,
  oops: OOPS,
  wonk: null,
  quick: 15,
  world,
  step,
  cam({ q: { n }, d, tall }) {
    // Further off as the pole comes up: right to the top of it.
    const isUp = (n.downT ?? 0) < 0.9 ? 1 : 0;
    const look = smooth(250, 284, d.z) * isUp;
    const fall =
      n.downT && n.downT < DOWN_S + 0.5 ? smooth(0.3, 0.9, n.downT) : 0;
    const far = 66 + 52 * tall + look * 74 + fall * 60;
    const z = d.z + 12 * (1 - look) + fall * 38;
    const y = clamp(d.y, -4, 60) * 0.55 + 11 + 38 * look + fall * 12;
    return {
      eye: [-far, y + 5, z],
      at: [0, y, z],
      fov: 46,
      quick: look > 0 || fall > 0 ? 3.4 : 8,
    };
  },
  bot({ q: { n, flag }, d, world: w }) {
    const y = d.y;
    const { train } = partsOf(w);
    const isStood = !n.isUp;
    const next = PIPES.find(([z]) => z > d.z);
    const isPipe =
      next && next[1] > y + 1 && next[0] - PIPE_R - d.z < 13 && isStood;
    // Waits by the line for the train.
    const atGap = d.z > 92 && d.z < 104 && y < 6;
    const isHere = train.z < 119;
    const onIt = n.onTrain === 1;
    const wait = (atGap && !isHere) || (onIt && train.z < 128);
    // No need to hop on: the train is no higher than a kerb.
    const isOff = onIt && !wait;
    if (n.downT && !(w as PlatformWorld).her.isDown)
      return { x: d.x, z: d.z + 1, gas: 0 };
    return {
      x: 0,
      z: flag && n.downT ? flag.z : d.z + 40,
      gas: wait ? 0 : 1,
      isHonk:
        !!isPipe ||
        (isStood && y > 8 && d.z > 60 && d.z < 66) ||
        (isOff && isStood),
    };
  },
};
