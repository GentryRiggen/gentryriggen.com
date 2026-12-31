import { STEP } from "../../drive";
import { clamp, dice, fbm, smooth } from "../../math";
import { makePlace } from "../place";
import type { Level, Put } from "../types";
import {
  flyHer,
  goat,
  throwHer,
  turnBy,
  withGoats,
  type GoatWorld,
} from "./herd";
import { BUTT, OOPS } from "./words";

/** No car can climb that. A goat can, and a cross goat can send you. */
const CLIFF = 46;
const LEDGES = [
  { from: CLIFF, to: 82, y: 24 },
  { from: 82, to: 118, y: 48 },
  { from: 118, to: 196, y: 74 },
] as const;
const SIDE = 40;
const FLAG_X = 156;
/** Where each of them stands, and where its butt puts her. */
const STEPS = [
  { goat: { x: 17, y: 0, z: -18 }, to: { x: 60, y: 24 }, high: 34, s: 1.5 },
  { goat: { x: 57, y: 24, z: -25 }, to: { x: 96, y: 48 }, high: 40, s: 1.6 },
  { goat: { x: 92, y: 48, z: 22 }, to: { x: FLAG_X, y: 74 }, high: 96, s: 2.7 },
] as const;

const shape = (x: number, z: number) =>
  2 * (fbm(x / 26 + 3, z / 26) - 0.5) * smooth(CLIFF - 6, CLIFF - 26, x) +
  // Up at the back; away from us at the front, or it is in the way.
  30 * smooth(SIDE + 4, SIDE + 44, -z) -
  14 * smooth(SIDE + 4, SIDE + 60, z) +
  26 * smooth(-46, -84, x);

export const butt: Level = {
  id: "goat-2",
  name: "Get my goat",
  line: BUTT.line,
  won: BUTT.won,
  oops: OOPS,
  says: [BUTT.stare, BUTT.second, BUTT.tiny],
  wonk: null,
  quick: 13,
  world(seed) {
    const roll = dice(seed);
    const side = roll() < 0.5 ? -1 : 1;
    // On one ledge or another, along the edge of it; or down at the bottom.
    const spots = [
      { x: -34 + 60 * roll(), z: side * (30 + 6 * roll()) },
      { x: 60 + 14 * roll(), z: 12 + 22 * roll() },
      { x: 96 + 14 * roll(), z: -12 - 22 * roll() },
    ];
    const gnome = spots[Math.floor(roll() * 3)];
    const things: Put[] = [];
    for (let i = 0; i < 36; i += 1) {
      const isBack = i > 26;
      // None on the near side: that is where we look from.
      const s = -1;
      const size = 0.8 + 0.7 * roll();
      const x = isBack ? -62 - 30 * roll() : -56 + 230 * roll();
      const z = isBack ? (roll() - 0.5) * 120 : s * (SIDE + 9 + 34 * roll());
      things.push({
        id: roll() < 0.5 ? "pine" : "pine2",
        x,
        z,
        size,
        yaw: roll() * 6,
      });
    }
    things.push(
      { id: "goatsign", x: CLIFF - 9, z: -30, yaw: Math.PI, r: 1, h: 8 },
      { id: "villager", x: 172, z: -10, yaw: 2.8, size: 1.3 },
      { id: "villager", x: 176, z: 6, yaw: 3.4, size: 1.2 }
    );
    const w = makePlace({
      start: { x: 0, z: 0, yaw: 0 },
      shape,
      half: 200,
      cell: 5,
      decks: LEDGES.map((l) => ({
        x: (l.from + l.to) / 2 + 8,
        z: 0,
        long: l.to - l.from + 16,
        wide: 340,
        y: l.y,
        kind: "cliff",
      })),
      // The face of each: nobody drives up that.
      solids: [0, 1, 2].flatMap((i) =>
        Array.from({ length: 23 }, (_, k) => ({
          x: LEDGES[i].from + 1.4,
          z: (k - 11) * 4,
          r: 2.6,
          h: LEDGES[i].y - (i ? LEDGES[i - 1].y : 0) - 1,
        }))
      ),
      things,
      flag: { x: FLAG_X, z: 0 },
      gnome,
      tune: "ice",
    });
    // Each stands at the foot of its cliff, not on top of it.
    return withGoats(w, [
      goat(STEPS[0].goat.x, 0, STEPS[0].goat.z, 2.4, 1.35, 0),
      goat(STEPS[1].goat.x, 24, STEPS[1].goat.z, 0.9, 1.9, 2),
      goat(STEPS[2].goat.x, 48, STEPS[2].goat.z, -1.2, 0.62, 1),
      goat(144, 74, -21, 2.4, 1.1, 0),
      goat(134, 74, 24, -2.4, 1.2, 1),
    ]);
  },
  cam({ q, d, tall }) {
    if (!q.hasMoved)
      return {
        eye: [18 - tall * 10, 62 + tall * 34, 168 + tall * 190],
        at: [54, 33, 0],
        fov: 44 + 8 * tall,
        quick: 99,
      };
    const fly = q.n.flyT ? 12 : 0;
    return {
      eye: [
        d.x - 34 + tall * 8,
        d.y + 33 + fly + tall * 14,
        74 + fly * 2 + tall * 30,
      ],
      at: [d.x + 10 - tall * 8, d.y + 8, d.z * 0.3],
      fov: 48 + 12 * tall,
      quick: 4,
    };
  },
  step(r) {
    const { q, d } = r;
    const world = r.world as GoatWorld;
    const { n } = q;
    q.stats = { size: 1, weight: 1 };
    d.z = clamp(d.z, -SIDE, SIDE);
    if (d.x < -48) {
      d.x = -48;
      d.vx = Math.max(0, d.vx);
    }
    // Not up the sides, either: only by goat.
    n.at ??= 0;
    if (flyHer(r)) {
      settle(world, n.at - 1);
      return;
    }
    const floor = n.at ? LEDGES[n.at - 1] : null;
    if (n.at < 3 && d.x > LEDGES[n.at].from - 3.6 && d.y < LEDGES[n.at].y - 2) {
      d.x = LEDGES[n.at].from - 3.6;
      d.vx = Math.min(0, d.vx);
    }
    // Driven off again: down a step, and that goat has another go.
    if (floor && !d.isAir && d.y < floor.y - 8) n.at -= 1;
    if (q.wonT >= 0 || n.at > 2) return;
    const step = STEPS[n.at];
    const g = world.goats[n.at];
    n.idle = (n.idle ?? 0) + STEP;
    if (n.at === 0 && n.idle > 6) r.say(BUTT.stare);
    if (n.landed !== n.at) {
      n.landed = n.at;
      n.idle = 0;
      n.mad = 0;
      if (n.at === 1) r.say(BUTT.second);
      if (n.at === 2) r.say(BUTT.tiny);
    }
    const far = Math.hypot(g.x - d.x, g.z - d.z);
    if (!n.mad) {
      settle(world, n.at);
      const isBumped = far < 4 + 2 * g.size && !d.isAir;
      if (isBumped) {
        const a = Math.atan2(d.z - g.z, d.x - g.x);
        d.x = g.x + Math.cos(a) * (4 + 2 * g.size);
        d.z = g.z + Math.sin(a) * (4 + 2 * g.size);
        d.vx = Math.cos(a) * 14;
        d.vz = Math.sin(a) * 14;
        r.noise("bump");
      }
      // It can also just take against somebody.
      if (!isBumped && !r.isHonk && n.idle < 11) return;
      n.mad = STEP;
      r.noise("g-meh", n.at === 2 ? 1 : n.at === 1 ? 0 : 0.5);
      r.yell(n.at === 2 ? "meh." : n.at === 1 ? "MEH!" : "Meh!");
      return;
    }
    n.mad += STEP;
    const to = Math.atan2(d.z - g.z, d.x - g.x);
    g.yaw = turnBy(g.yaw, to, 9);
    g.cross = smooth(0, 0.35, n.mad);
    const start = n.at === 1 ? 0.8 : 0.6;
    if (n.mad < start) {
      // Scraping its foot. Dear oh dear.
      g.run = 0.6 * Math.sin(n.mad * 26);
      if (n.mad % 0.2 < STEP) r.puff("dust", g.x, g.y, g.z, 3);
      return;
    }
    const v = 74;
    g.run = (g.run ?? 0) + STEP * 22;
    g.x += Math.cos(to) * v * STEP;
    g.z += Math.sin(to) * v * STEP;
    if (far > 6.5) return;
    r.noise("g-butt");
    r.noise("whoosh");
    r.puff("star", d.x, d.y + 3, d.z, 18);
    r.yell(n.at === 2 ? "BOINK!" : "Butt!");
    throwHer(
      r,
      { ...step.to, z: n.at === 2 ? 0 : clamp(d.z * 0.5, -14, 14) },
      step.high,
      step.s,
      n.at === 2 ? 4 : 1
    );
    n.at += 1;
  },
  bot({ q, d }) {
    const at = q.n.at ?? 0;
    if (q.n.flyT || at > 2) return { x: FLAG_X, z: 0 };
    // Any goat will do.
    return { x: STEPS[at].goat.x, z: STEPS[at].goat.z, gas: d.isAir ? 0 : 1 };
  },
};

/** Back where it was, as if nothing had happened. */
function settle(world: GoatWorld, i: number): void {
  const g = world.goats[i];
  const s = STEPS[i];
  if (!g || !s) return;
  const far = Math.hypot(s.goat.x - g.x, s.goat.z - g.z);
  g.cross = Math.max(0, (g.cross ?? 0) - STEP * 3);
  if (far < 1) {
    g.run = undefined;
    return;
  }
  const a = Math.atan2(s.goat.z - g.z, s.goat.x - g.x);
  g.yaw = turnBy(g.yaw, a, 6);
  const v = Math.min(18, far * 3) * STEP;
  g.x += Math.cos(a) * v;
  g.z += Math.sin(a) * v;
  g.run = (g.run ?? 0) + STEP * 9;
}
