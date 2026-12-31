import { STEP } from "../../drive";
import { clamp, dice, ease, fbm, smooth } from "../../math";
import { makePlace } from "../place";
import type { Level, Put } from "../types";
import { goat, turnBy, withGoats, type GoatWorld, type Yeti } from "./herd";
import { slopeTrees } from "./snowball";
import { OOPS, YETI } from "./words";

/** Everybody runs away from him. Somebody should try stopping. */
const TOP = -330;
const END = 330;
const FALL = 0.17;
const HALF = 19;
/** How far behind he keeps, however fast she goes. */
const GAP = 30;
const START = TOP + 52;

const bend = (x: number) =>
  19 *
  Math.sin(x / 62) *
  smooth(TOP + 60, TOP + 130, x) *
  smooth(END, END - 80, x);
const shape = (x: number, z: number) =>
  -FALL * x +
  FALL * Math.max(0, x - END + 30) +
  46 * smooth(HALF, HALF + 44, Math.abs(z - bend(x))) +
  1.8 * (fbm(x / 20, z / 20) - 0.5) +
  60 * smooth(TOP + 14, TOP - 24, x) +
  40 * smooth(END + 20, END + 52, x);

export const yeti: Level = {
  id: "goat-4",
  name: "Not yet-i",
  line: YETI.line,
  won: YETI.won,
  oops: OOPS,
  says: [YETI.wait, YETI.please, YETI.puffed],
  wonk: null,
  quick: 6.5,
  world(seed) {
    const roll = dice(seed);
    const side = roll() < 0.5 ? -1 : 1;
    const things: Put[] = [
      ...slopeTrees(roll, TOP + 20, END + 40, HALF + 13, 8, bend),
      { id: "cave", x: TOP + 6, z: 0, yaw: 0, size: 1.5 },
      { id: "endsign", x: END + 8, z: -9, yaw: Math.PI, size: 1.1 },
    ];
    // Somebody was having a picnic.
    const gx = -120 + 330 * roll();
    const w = makePlace({
      start: { x: START, z: 0, yaw: 0 },
      shape,
      half: 390,
      cell: 5,
      things,
      movers: Array.from({ length: 6 }, (_, i) => ({
        id: "villager",
        x: START + 16 + (i % 3) * 8,
        z: (i % 2 ? -1 : 1) * (7 + 3 * ((i * 0.6) % 2)),
        yaw: Math.PI,
        size: 1.15,
        n: i,
      })),
      flag: { x: TOP + 14, z: 0 },
      gnome: { x: gx, z: bend(gx) + side * (HALF - 3) },
      tune: "ice",
    });
    const him: Yeti = {
      x: TOP + 14,
      y: w.ground(TOP + 14, 0),
      z: 0,
      yaw: 0,
      run: 0,
      roar: 0,
      puffed: 0,
      give: 0,
    };
    return withGoats(w, [goat(0, 0, 0, 0, 1, 0, { isHidden: true })], {
      yeti: him,
    });
  },
  cam({ q, d, tall }) {
    const near = q.n.stopT ? smooth(0, 1, q.n.stopT) : 0;
    const far = 46 - 8 * near + tall * 18;
    const mid = bend(d.x + 10);
    return {
      eye: [d.x + far, d.y + 13 + tall * 10, mid * 0.6 + d.z * 0.4 + 6],
      at: [d.x - 24, d.y + 9 - tall * 3, d.z * 0.5 + mid * 0.5],
      fov: 52 + 12 * tall,
      quick: 7,
    };
  },
  step(r) {
    const { q, d } = r;
    const world = r.world as GoatWorld;
    const { n, flag } = q;
    const him = world.yeti!;
    const [rider] = world.goats;
    if (!flag) return;
    if (!n.isOn) {
      n.isOn = 1;
      n.v = 0;
      flag.isOn = false;
      flag.size = 0.8;
    }
    q.stats = { top: 52, turbo: 1.2, weight: 1, size: 1 };
    // The banks are too steep to get out by.
    const mid = bend(d.x);
    d.z = clamp(d.z, mid - HALF - 9, mid + HALF + 9);
    if (d.x > END) {
      d.x = END;
      d.vx = Math.min(0, d.vx);
    }
    if (d.x < TOP + 16) {
      d.x = TOP + 16;
      d.vx = Math.max(0, d.vx);
    }
    him.roar = Math.max(0, him.roar - STEP * 0.8);
    const gap = Math.hypot(d.x - him.x, d.z - him.z);
    const pace = Math.hypot(d.vx, d.vz);
    const roars = [0.7, 4, 7.6, 11];
    const say = ["RAAAAR!", "RAAA... WAIT!", "WAAAAIT!", "PLEEEASE!"];
    for (const [i, at] of roars.entries())
      if (!n.stopT && q.t >= at && q.t - STEP < at) {
        him.roar = 1;
        r.noise("g-roar", i / 3);
        r.yell(say[i]);
        if (i === 1) r.say(YETI.wait);
        if (i === 3) r.say(YETI.please);
      }
    const isOff = q.t > 1;
    // Let go, and she stops: it should not take half the mountain.
    if (isOff && r.input.gas < 0.1 && !d.isAir) {
      const slow = 1 - ease(3.2, STEP);
      d.vx *= slow;
      d.vz *= slow;
    }
    if (!n.stopT) {
      const isNear = gap < 17 && q.t > 2.3;
      // She has had enough of running; or there is no more mountain.
      n.still = pace < 12 && isOff ? (n.still ?? 0) + STEP : 0;
      const isCaught = isNear && (n.still > 0.25 || pace < 12 || d.vx < -4);
      if (isCaught) {
        n.stopT = STEP;
        him.roar = 0;
        r.noise("creak");
        r.say(YETI.puffed);
      }
      const keep = pace < 9 || d.vx < 0 ? 12 : GAP;
      const v = isOff ? clamp(pace + (gap - keep) * 1.7, 0, 78) : 0;
      n.v += (v - n.v) * ease(4, STEP);
      const to = Math.atan2(d.z - him.z, d.x - him.x);
      him.yaw = turnBy(him.yaw, to, 5);
      him.x += Math.cos(to) * n.v * STEP;
      him.z += Math.sin(to) * n.v * STEP;
      const was = Math.floor(him.run / Math.PI);
      him.run += (n.v * STEP) / 5.4;
      if (Math.floor(him.run / Math.PI) !== was && n.v > 12) {
        // The whole mountain feels that.
        r.noise("g-stomp");
        r.puff("dust", him.x, him.y + 1, him.z, 9);
        if (!d.isAir && gap < 60) d.vy = Math.max(d.vy, 9);
      }
    } else {
      n.stopT += STEP;
      const t = n.stopT;
      him.yaw = turnBy(him.yaw, Math.atan2(d.z - him.z, d.x - him.x), 5);
      him.puffed = smooth(0, 0.4, t) * (1 - 0.75 * smooth(1.1, 1.5, t));
      him.give = smooth(1.1, 1.6, t);
      if (t < 1.3 && t % 0.42 < STEP) r.noise("g-puff");
      if (gap > 11 && t > 0.2) {
        // He would rather bring it over.
        const to = Math.atan2(d.z - him.z, d.x - him.x);
        const v = Math.min(60, (gap - 10) * 4) * STEP;
        him.x += Math.cos(to) * v;
        him.z += Math.sin(to) * v;
        him.run += v / 4;
      }
      if (t > 1.5 && gap < 16 && q.wonT < 0) r.win();
    }
    him.y = world.ground(him.x, him.z);

    // Held up in his fist; then held out.
    const c = Math.cos(him.yaw);
    const s = Math.sin(him.yaw);
    const out = 3 + 6.5 * him.give;
    const right = 7.2 - 5 * him.give;
    flag.x = him.x + c * out - s * right;
    flag.z = him.z + s * out + c * right;
    flag.y =
      him.y +
      17 -
      12.5 * him.give -
      4 * him.puffed * (1 - him.give) +
      Math.abs(Math.sin(him.run)) * 1.2;
    flag.yaw = him.yaw + Math.PI + 0.7;
    flag.size = 0.8;

    // One of them is not running. One of them is on his head.
    Object.assign(rider, {
      isHidden: false,
      x: him.x - c * 0.6 + c * 3 * him.puffed,
      z: him.z - s * 0.6 + s * 3 * him.puffed,
      y: him.y + 23.4 - 5.6 * him.puffed + Math.abs(Math.sin(him.run)) * 1.2,
      yaw: him.yaw + 0.5,
    });

    for (const o of world.movers) {
      const i = o.n ?? 0;
      if (!isOff) {
        o.y = world.ground(o.x, o.z);
        continue;
      }
      // Arms up, all over the road, and no faster than each other.
      const want = n.stopT
        ? 0
        : clamp(46 + (d.x + 12 + i * 4 - o.x) * 0.8, 0, 78);
      o.v = (o.v ?? 0) + (want - (o.v ?? 0)) * ease(3, STEP);
      const lane = bend(o.x) + (i - 2.5) * 5 + 3 * Math.sin(q.t * 3 + i * 2);
      o.x = Math.min(END - 2 - i, o.x + (o.v ?? 0) * STEP);
      o.z += (lane - o.z) * ease(2, STEP);
      if (Math.abs(o.z - d.z) < 5 && Math.abs(o.x - d.x) < 7)
        o.z += Math.sign(o.z - d.z || 1) * 20 * STEP;
      o.y =
        world.ground(o.x, o.z) +
        ((o.v ?? 0) > 5 ? 1.7 * Math.abs(Math.sin(q.t * 11 + i)) : 0);
      o.yaw = n.stopT ? Math.atan2(him.z - o.z, him.x - o.x) : 0;
      o.roll = (o.v ?? 0) > 5 ? 0.2 * Math.sin(q.t * 11 + i) : 0;
    }
  },
  bot({ q, d }) {
    return q.t < 1.6
      ? { x: d.x + 20, z: bend(d.x + 20) }
      : { x: d.x + 1, z: d.z, gas: 0 };
  },
};
