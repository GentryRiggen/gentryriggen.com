import { STEP } from "../../drive";
import { clamp, dice, ease, smooth } from "../../math";
import { makePlace } from "../place";
import type { Cam, LandRun, Level, Put } from "../types";
import { above, fling, HUE, type ArcadeWorld, type Mat } from "./bits";
import { FROGS } from "./words";

/** Lanes of frogs. They hop, if you honk; and the other side is a lorry. */
const LANE = 12.5;
const WRAP = 104;
const SIDE = 84;
/** [first lane's middle, how many, how fast] */
const ROADS: readonly (readonly [number, number, number])[] = [
  [20, 3, 21],
  [75, 3, 27],
  [130, 3, 34],
];
const LANES = ROADS.flatMap(([x, n, pace], i) =>
  Array.from({ length: n }, (_, k) => ({
    x: x + k * LANE,
    pace: pace * (1 + 0.22 * ((k * 2 + i) % 3)),
    way: (k + i) % 2 ? 1 : -1,
  }))
);
export const LORRY_X = 168;
const HOP_S = 1.55;
const HOP_WAIT = 2.1;
const HOP_HIGH = 12;
/** How each of them gets it wrong. */
const WOBBLES = 1;
const BACKWARDS = 2;
const HOPPY = 3;

const COLOURS = ["frogcar", "frogcar2", "frogcar3"] as const;

function world(seed: number): ArcadeWorld {
  const roll = dice(seed);
  const movers: Put[] = [
    { id: "lorry", x: LORRY_X, z: 0, yaw: Math.PI / 2, y: 0 },
  ];
  LANES.forEach((lane, i) => {
    const n = 3;
    const off = roll() * 40;
    for (let k = 0; k < n; k += 1)
      movers.push({
        id: COLOURS[Math.floor(roll() * 3)],
        x: lane.x,
        z: -WRAP + off + (k * 2 * WRAP) / n + (roll() - 0.5) * 22,
        y: 0,
        yaw: (lane.way * Math.PI) / 2,
        n: i,
        // What is wrong with this one, and when.
        v: Math.floor(roll() * 5) + 0.98 * roll(),
      });
  });
  const mats: Mat[] = [
    { x: -4, z: 0, long: 35, wide: 220, kind: "lawn", hue: HUE.green },
    ...ROADS.map(([x, n]): Mat => ({
      x: x + ((n - 1) * LANE) / 2,
      z: 0,
      long: n * LANE,
      wide: 220,
      kind: "road",
      hue: HUE.yellow,
    })),
    ...[0, 1].map((i): Mat => ({
      x: 60 + i * 55,
      z: 0,
      long: 17.5,
      wide: 220,
      kind: "lawn",
      hue: HUE.green,
    })),
    { x: 187, z: 0, long: 60, wide: 220, kind: "lawn", hue: HUE.green },
  ];
  const side = roll() < 0.5 ? -1 : 1;
  const place = makePlace({
    start: { x: 0, z: 0, yaw: 0 },
    half: 400,
    flat: 0,
    movers,
    flag: { x: LORRY_X, z: 0 },
    gnome: {
      x: roll() < 0.5 ? 60 : 115,
      z: side * (42 + 26 * roll()),
    },
    tune: "wrecks",
  });
  return {
    ...place,
    show: "arcade-1",
    boxes: [],
    mats,
    edge(x, z) {
      const at = { x: clamp(x, -14, 206), z: clamp(z, -SIDE, SIDE) };
      return at.x === x && at.z === z ? null : at;
    },
  };
}

function step(r: LandRun): void {
  const { q, d, world: w } = r;
  const { n, flag } = q;
  const [lorry, ...frogs] = w.movers;
  if (!flag) return;
  q.stats.top = 46;
  n.hopT = Math.max(0, (n.hopT ?? 0) - STEP);
  n.waitT = Math.max(0, (n.waitT ?? 0) - STEP);
  n.hitT = Math.max(0, (n.hitT ?? 0) - STEP);
  n.clock = (n.clock ?? 0) + STEP;
  if (r.isHonk && n.waitT <= 0) {
    n.hopT = HOP_S;
    n.waitT = HOP_WAIT;
    r.noise("hop");
    r.noise("boing", 3);
    r.say(FROGS.hop);
  }
  const up = n.hopT > 0 ? Math.sin((1 - n.hopT / HOP_S) * Math.PI) : 0;
  for (const o of frogs) {
    const lane = LANES[o.n ?? 0];
    const how = Math.floor(o.v ?? 0);
    const own = ((o.v ?? 0) % 1) * 20;
    const t = n.clock + own;
    // Brakes for no reason, now and then.
    const pace =
      lane.pace * (how === 4 ? 0.45 + 0.9 * smooth(-0.4, 0.4, Math.sin(t)) : 1);
    o.z += lane.way * pace * STEP;
    if (o.z * lane.way > WRAP) o.z -= lane.way * WRAP * 2;
    const swing = how === WOBBLES ? Math.sin(t * 1.9) : 0;
    o.x = lane.x + swing * 3;
    const little =
      how === HOPPY ? 5.5 * Math.max(0, Math.sin(t * 3.4)) ** 0.8 : 0;
    o.y = Math.max(little, HOP_HIGH * up * (1 + 0.12 * Math.sin(own)));
    o.pitch = o.y > 0.5 ? 0.35 * Math.cos((1 - n.hopT / HOP_S) * Math.PI) : 0;
    o.yaw =
      (lane.way * Math.PI) / 2 -
      lane.way * swing * 0.32 * Math.cos(t * 1.9) +
      (how === BACKWARDS ? Math.PI : 0);
    o.up = 1 + 0.05 * Math.sin(t * 9);
    if (q.wonT >= 0 || n.hitT > 0) continue;
    if (Math.abs(o.x - d.x) > 6.6 || Math.abs(o.z - d.z) > 8) continue;
    if (Math.abs(o.y - d.y) > 5) continue;
    // Bonk: back to the last lawn, more or less; from the fourth, on to the
    // next one.
    n.hitT = 0.9;
    n.hits = (n.hits ?? 0) + 1;
    const lawns = [2, 60, 114, 166];
    const lawn = d.x > 108 ? 2 : d.x > 54 ? 1 : 0;
    const to = lawns[lawn + (n.hits > 3 ? 1 : 0)];
    fling(d, (to - d.x) / 0.98, 25, lane.way * 8);
    r.noise("bonk");
    r.noise(n.hits % 2 ? "k-boop" : "hey");
    r.puff("star", d.x, d.y + 5, d.z, 14);
    if (n.hits === 1) r.say(FROGS.ribbit);
    else if (n.hits % 3 === 0) r.yell("Ribbit!");
  }

  // The other side: off it goes; twice.
  n.trips ??= 0;
  n.goZ ??= 0;
  const near = Math.hypot(d.x - lorry.x, d.z - lorry.z);
  const isStill = Math.abs(n.goZ - lorry.z) < 1;
  if (q.wonT < 0 && near < (n.trips ? 27 : 32) && isStill && n.trips < 2) {
    n.trips += 1;
    n.goZ = n.trips === 1 ? (d.z > 0 ? -46 : 46) : -n.goZ * 0.8;
    r.noise("horn");
    r.puff("dust", lorry.x, 2, lorry.z, 16);
    r.say(n.trips === 1 ? FROGS.left : FROGS.again);
    r.yell(n.trips === 1 ? "Bye!" : "Bye again!");
  }
  const was = lorry.z;
  lorry.z += (n.goZ - lorry.z) * ease(n.trips === 2 ? 5 : 3.6, STEP);
  const going = (lorry.z - was) / STEP;
  lorry.roll = 0;
  lorry.pitch = clamp(going * 0.002, -0.08, 0.08);
  // Broken down, at last: it steams, and stays.
  if (n.trips === 2 && isStill && Math.floor(n.clock * 3) !== n.steam) {
    n.steam = Math.floor(n.clock * 3);
    r.puff("dust", lorry.x, 8, lorry.z + 14, 2);
  }
  flag.x = lorry.x;
  flag.z = lorry.z;
  flag.y = 2.4;
  flag.yaw = Math.PI / 2;
}

function cam({ q, d, tall }: Parameters<NonNullable<Level["cam"]>>[0]): Cam {
  const isNear = smooth(110, 140, d.x);
  const z = d.z * 0.62 + (q.flag?.z ?? 0) * 0.3 * isNear;
  return above(d.x + 15 - 9 * isNear, z, 76, tall, { lean: 0.32, more: 0.5 });
}

export const frogs: Level = {
  id: "arcade-1",
  name: "Why did the car cross?",
  line: FROGS.line,
  won: FROGS.won,
  oops: undefined,
  wonk: null,
  quick: 11,
  world,
  step,
  cam,
  bot({ q, d, world: w }) {
    const { flag, n } = q;
    if (!flag) return d;
    const isClose = w.movers.some(
      (o, i) =>
        i > 0 &&
        o.x - d.x > -7 &&
        o.x - d.x < 24 &&
        Math.abs(o.z - d.z) < 30 &&
        o.y < 6
    );
    const isReady = (n.waitT ?? 0) <= 0;
    // Waits on the lawn for the horn to be ready again.
    const isOnLawn = LANES.every((l) => Math.abs(l.x - d.x) > 9);
    const isWaiting = isClose && !isReady && isOnLawn && d.x < 125;
    return {
      x: d.x < 118 ? d.x + 40 : flag.x,
      z: d.x < 118 ? d.z * 0.8 : flag.z,
      isHonk: isReady && isClose,
      gas: isWaiting ? 0 : 1,
    };
  },
};
