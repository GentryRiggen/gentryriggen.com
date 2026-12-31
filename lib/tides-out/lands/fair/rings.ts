import { STEP, type Drive } from "../../drive";
import { clamp, dice, smooth, TURN } from "../../math";
import type { LandRun, Level, Put } from "../types";
import { makeFair, showOf } from "./kit";
import type { RingsShow } from "./shows";
import { RINGS as WORDS, saidIn } from "./words";

/** What goes around: a roundabout in a roundabout in a roundabout. The flag
 *  is on the one horse in the middle, and he has had enough of it. */

/** From the inside out: where each begins and ends, and how it turns. */
export const RINGS = [
  { from: 12, to: 31, spin: 0.62 },
  { from: 31, to: 51, spin: -0.44 },
  { from: 51, to: 73, spin: 0.31 },
] as const;
export const HUB = 12;
const TIER = 1.5;
/** How wide the slope from one to the next is. */
const LIP = 3;
export const RING_EDGE = 116;

/** A cake of a thing: higher in the middle. */
export function ringsHigh(far: number): number {
  let y = 0;
  for (const at of [HUB, RINGS[0].to, RINGS[1].to, RINGS[2].to])
    y += TIER * smooth(at + LIP / 2, at - LIP / 2, far);
  return y;
}

/** Round with it she goes: whatever turns under her takes her along. */
export function carry(d: Drive, cx: number, cz: number, by: number): void {
  const c = Math.cos(by);
  const s = Math.sin(by);
  const [x, z] = [d.x - cx, d.z - cz];
  d.x = cx + x * c - z * s;
  d.z = cz + x * s + z * c;
  const { vx, vz } = d;
  d.vx = vx * c - vz * s;
  d.vz = vx * s + vz * c;
  d.yaw += by;
}

const HORSES = [
  { ring: 1, at: 41, n: 5 },
  { ring: 2, at: 62, n: 7 },
] as const;
/** Seconds for once round the fair and home. */
const TOUR = 8.6;
const OUT = 89;
/** Where the golden one is, `t` seconds after he got off, setting out `a`. */
function tour(t: number, a: number, way: number) {
  const u = clamp(t / TOUR, 0, 1);
  const far = OUT * smooth(0, 0.16, u) * smooth(1, 0.8, u);
  const b = a + way * TURN * 1.1 * smooth(0.02, 1, u);
  return { x: Math.cos(b) * far, z: Math.sin(b) * far, isHome: u >= 1 };
}

export const rings: Level = {
  id: "fair-1",
  name: "What goes around",
  line: WORDS.line,
  won: WORDS.won,
  says: saidIn(WORDS),
  wonk: null,
  quick: 16,
  world(seed) {
    const roll = dice(seed);
    const movers: Put[] = [
      { id: "goldhorse", x: 0, z: 0, yaw: Math.PI, size: 1.25 },
      ...HORSES.flatMap(({ ring, at, n }) =>
        Array.from({ length: n }, (_, i): Put => {
          const a = ((i + 0.25 * roll()) / n) * TURN;
          return {
            id: i % 2 ? "horse" : "horse2",
            x: Math.cos(a) * at,
            z: Math.sin(a) * at,
            n: ring,
            v: a,
            r: 3.4,
            h: 12,
          };
        })
      ),
    ];
    const g = 0.5 + 5.2 * roll();
    const things: Put[] = [0.75, 2.4, 3.9, 5.4].map((a, i) => ({
      id: i % 2 ? "stall" : "candy",
      x: Math.cos(a) * 106,
      z: Math.sin(a) * 106,
      yaw: a + Math.PI,
      r: 7,
      h: 14,
    }));
    return makeFair({
      show: { kind: "rings", turns: [0, 0, 0], off: -1 },
      start: { x: -100, z: 0, yaw: 0 },
      shape: (x, z) => ringsHigh(Math.hypot(x, z)),
      half: 200,
      edge: RING_EDGE,
      movers,
      things,
      flag: { x: 0, z: 0, up: 6 },
      gnome: { x: -Math.cos(g) * 94, z: Math.sin(g) * 94 },
      tune: "coral",
    });
  },
  step(r) {
    const { q, d, world } = r;
    const { flag, n } = q;
    const show = showOf(world, "rings");
    RINGS.forEach((k, i) => (show.turns[i] += k.spin * STEP));
    const far = Math.hypot(d.x, d.z);
    if (!d.isAir && q.wonT < 0)
      RINGS.forEach((k) => {
        if (far > k.from && far <= k.to) carry(d, 0, 0, k.spin * STEP);
      });
    if (!flag) return;
    if (show.off < 0) {
      flag.isOn = false;
      flag.size = 0.62;
      if (far < 27) bolt(r, show);
    } else show.off += STEP;
    gallop(r, show);
    const [gold] = world.movers;
    flag.x = gold.x - Math.cos(gold.yaw ?? 0) * 1.6;
    flag.z = gold.z - Math.sin(gold.yaw ?? 0) * 1.6;
    flag.y = gold.y + 6.2;
    // Streaming out behind him, and never quite edge on.
    flag.yaw = (gold.yaw ?? 0) + Math.PI - 0.5;
    if (show.off > 3) flag.isOn = true;
    // Reached from his back or from the ground.
    const near = Math.hypot(gold.x - d.x, gold.z - d.z);
    if (flag.isOn && near < 9.5 && Math.abs(d.y - gold.y) < 11) r.win();
    if (show.off > 1.1 && !n.told) {
      n.told = 1;
      r.say(WORDS.off);
    }
  },
};

function bolt(r: LandRun, show: RingsShow): void {
  const { q, d, world } = r;
  show.off = 0;
  // Straight past her nose, and off round the side she is not on.
  q.n.a = Math.atan2(d.z, d.x) + 1.9;
  q.n.way = 1;
  for (const o of world.movers) {
    o.r = undefined;
    q.n[`x${world.movers.indexOf(o)}`] = o.x;
    q.n[`z${world.movers.indexOf(o)}`] = o.z;
  }
  r.yell("Neigh!");
  r.noise("gallop");
  r.noise("yahoo");
  r.puff("star", 0, 9, 0, 24);
}

function gallop(r: LandRun, show: RingsShow): void {
  const { q, world } = r;
  const { n } = q;
  world.movers.forEach((o, i) => {
    if (show.off < 0) {
      if (i === 0) {
        o.y = ringsHigh(0) + 0.8 + 0.9 * Math.sin(q.t * 2.2);
        o.yaw = (o.yaw ?? 0) + STEP * 0.5;
        return;
      }
      const { ring, at } = HORSES[(o.n ?? 1) - 1];
      const a = (o.v ?? 0) + show.turns[ring];
      o.x = Math.cos(a) * at;
      o.z = Math.sin(a) * at;
      o.yaw = a + (Math.PI / 2) * Math.sign(RINGS[ring].spin);
      o.y = ringsHigh(at) + 1.2 + 1.1 * Math.sin(q.t * 2.4 + i * 1.3);
      return;
    }
    // After him, all of them, in no sort of order.
    const t = show.off - i * 0.17;
    if (t <= 0) return;
    const to = tour(t, n.a, n.way);
    const side = i === 0 ? 0 : ((i * 5) % 7) - 3;
    const l = Math.max(1, Math.hypot(to.x, to.z));
    const x = to.x * (1 + (side * 2.6) / l);
    const z = to.z * (1 + (side * 2.6) / l);
    const u = i === 0 ? 1 : smooth(0, 0.9, t);
    const was = { x: o.x, z: o.z };
    o.x = n[`x${i}`] * (1 - u) + x * u;
    o.z = n[`z${i}`] * (1 - u) + z * u;
    const go = Math.hypot(o.x - was.x, o.z - was.z);
    if (go > 0.05) o.yaw = Math.atan2(o.z - was.z, o.x - was.x);
    const leap = to.isHome ? 0 : Math.abs(Math.sin(show.off * 9 + i));
    o.y = world.ground(o.x, o.z) + 2.4 * leap;
    o.pitch = to.isHome ? 0 : 0.28 * Math.cos(show.off * 9 + i);
    if (to.isHome && i > 0) {
      // Home, and flat out round him.
      const b = i * 2.4;
      o.x += (Math.cos(b) * (15 + (i % 3) * 7) - o.x) * 0.06;
      o.z += (Math.sin(b) * (15 + (i % 3) * 7) - o.z) * 0.06;
      o.roll = (o.roll ?? 0) + (1.35 - (o.roll ?? 0)) * 0.08;
    }
  });
  if (
    show.off > 0 &&
    show.off < TOUR &&
    Math.floor(show.off * 1.6) > (n.hoof ?? 0)
  ) {
    n.hoof = Math.floor(show.off * 1.6);
    r.noise("gallop");
    const [g] = world.movers;
    r.puff("dust", g.x, g.y, g.z, 6);
  }
}
