import { STEP } from "../../drive";
import { clamp, dice, ease, lerp } from "../../math";
import { makePlace } from "../place";
import type { LandRun, Level, Put } from "../types";
import { goat, withGoats, type GoatWorld } from "./herd";
import { OOPS, PEAK } from "./words";

/** She is a goat, seen from the side. A goat never stops: she springs from
 *  one top to the next, and some of those are not mountains at all. */
interface Perch {
  id:
    "spire" | "hatpeak" | "flue" | "conepeak" | "bather" | "stack" | "flagpole";
  x: number;
  /** Where hooves go. */
  y: number;
  r: number;
  say?: string;
  noise: string;
}
const HOP = 47;
const BIG = 60;
const PACE = 33;

const row = (roll: () => number): Perch[] => {
  const by = () => (roll() - 0.5) * 5;
  const list: Perch[] = [
    { id: "spire", x: 46, y: 5, r: 6.5, noise: "hop" },
    { id: "hatpeak", x: 82, y: 12, r: 8, say: PEAK.hat, noise: "hey" },
    { id: "flue", x: 119, y: 7, r: 6.5, noise: "geyser" },
    { id: "conepeak", x: 157, y: 21, r: 8, say: PEAK.cone, noise: "g-squish" },
    { id: "bather", x: 195, y: 15, r: 8, say: PEAK.bath, noise: "g-roar" },
    { id: "stack", x: 231, y: 28, r: 6.5, say: PEAK.stack, noise: "g-meh" },
    { id: "flagpole", x: 266, y: 38, r: 5.5, noise: "boing" },
  ];
  return list.map((p, i) => ({ ...p, x: p.x + by(), y: p.y + (i ? by() : 0) }));
};
const END = { x: 312, y: 40 } as const;

interface PeakWorld extends GoatWorld {
  row: Perch[];
}

export const peaks: Level = {
  id: "goat-6",
  name: "Peak performance",
  line: PEAK.line,
  won: PEAK.won,
  oops: OOPS,
  says: [PEAK.hat, PEAK.cone, PEAK.bath, PEAK.stack],
  wonk: null,
  quick: 16,
  world(seed) {
    const roll = dice(seed);
    const list = row(roll);
    // Under one hop or another, on a ledge: down, and back up again.
    const i = Math.floor(roll() * 5);
    const gx = (list[i].x + list[i + 1].x) / 2;
    const gy = Math.min(list[i].y, list[i + 1].y) - 9;
    const movers: Put[] = list.map((p) => ({
      id: p.id === "stack" ? "spire" : p.id,
      x: p.x,
      y: p.id === "stack" ? p.y - 13.6 : p.y,
      z: 0,
      yaw: p.id === "bather" || p.id === "hatpeak" ? 1.35 : 0,
    }));
    const w = makePlace({
      start: { x: 0, z: 0, yaw: 0 },
      floor: -30,
      decks: [
        { x: -4, z: 0, long: 44, wide: 34, y: 0 },
        { x: END.x + 8, z: 0, long: 46, wide: 34, y: END.y },
        { x: gx, z: 0, long: 9, wide: 9, y: gy, isRound: true },
      ],
      movers,
      things: [
        { id: "pine", x: -18, z: -10, size: 1.1 },
        { id: "pine2", x: -12, z: -13, size: 0.8 },
        { id: "goatsign", x: 12, z: -9, yaw: 1.2 },
        { id: "pine2", x: END.x + 22, z: -9, size: 1.2 },
        { id: "villager", x: END.x + 20, z: -3, yaw: 2.4, size: 1.2 },
        { id: "villager", x: END.x + 15, z: -11, yaw: 1.9, size: 1.2 },
      ],
      flag: { x: END.x + 8, z: 0 },
      gnome: { x: gx, z: 0 },
      tune: "ice",
    });
    const s = list.find((p) => p.id === "stack")!;
    return Object.assign(
      withGoats(w, [
        goat(0, 0, 0, 0, 1.45, 0, { isHer: true, isStiff: true }),
        // Goats on a goat on a goat.
        goat(s.x, s.y - 13.6, 0, 1.9, 1.2, 1),
        goat(s.x, s.y - 8.6, 0, 1.2, 1, 0),
        goat(s.x, s.y - 4.3, 0, 2, 0.85, 2),
      ]),
      { row: list }
    );
  },
  cam({ q, d, world, tall }) {
    // It follows the tops, not the hops: what is coming has to be in view.
    const { row: list } = world as PeakWorld;
    const last = q.n.last ?? 0;
    const y0 = list[last - 1]?.y ?? 0;
    const y1 = list[last]?.y ?? END.y;
    const y = lerp(y0, y1, 0.5) + 0.3 * Math.max(0, d.y - y0 - 24);
    const x = d.x + 15 - tall * 5;
    return {
      eye: [x, y + 13 + tall * 6, 86 + tall * 46],
      at: [x, y + 4, 0],
      fov: 46 + 8 * tall,
      quick: 3.5,
    };
  },
  step(r) {
    const world = r.world as PeakWorld;
    const { q, d, input } = r;
    const { n } = q;
    const [me] = world.goats;
    q.stats = { weight: 1, size: 1, top: PACE, turbo: 1 };
    n.hidden = 1;
    n.bare = 1;
    n.wasY ??= d.y;
    if (Math.abs(d.z) < 20) d.z = 0;
    d.vz = 0;
    // The last cliff has a face, and she can bump into it.
    if (d.x > END.x - 16 && d.y < END.y - 2) {
      d.x = END.x - 16;
      d.vx = Math.min(0, d.vx);
    }
    // Missed: back on the last one she was on.
    const last = world.row[(n.last ?? 0) - 1] ?? { x: 0, y: 0 };
    Object.assign(q.safe, { x: last.x, y: last.y + 3, z: 0, yaw: 0 });
    Object.assign(q.next, q.safe);
    q.safeT = 0;
    d.turn = d.turnV = 0;
    d.dizzy = 0;
    if (q.wonT < 0) {
      // Up the screen means on; only straight back means back.
      const c = Math.cos(input.yaw);
      const go = input.gas > 0.1 ? (c < -0.45 ? -1 : 1) * input.gas : 0;
      const want = go * PACE * (d.isAir ? 1 : 0.75);
      d.vx += (want - d.vx) * ease(d.isAir ? 5 : 8, STEP);
      if (go) n.face = Math.sign(go);
    } else d.vx *= 0.94;
    d.yaw = n.face === -1 ? Math.PI : 0;
    // Near enough: a goat always finds the top.
    const under = world.row.find((p) => Math.abs(p.x - d.x) < p.r + 5);
    if (d.vy < 6 && under && d.y > under.y - 1 && d.y < under.y + 22) {
      const pull = clamp((under.x - d.x) * 4, -PACE, PACE);
      d.vx += (pull - d.vx) * ease(7, STEP);
    }
    for (const [i, p] of world.row.entries()) {
      const isOn =
        d.vy <= 0 &&
        Math.abs(p.x - d.x) < p.r + 1.5 &&
        n.wasY >= p.y - 0.6 &&
        d.y <= p.y + 0.2;
      const t = (n[`t${i}`] = (n[`t${i}`] ?? 9) + STEP);
      const o = world.movers[i];
      // It gives, and springs back.
      const foot = p.id === "stack" ? p.y - 13.6 : p.y;
      const soft = p.id === "spire" ? 0.4 : 2.6;
      o.y = foot - soft * Math.exp(-t * 5) * Math.cos(t * 20);
      // It is only a pole.
      if (p.id === "flagpole")
        o.roll = 0.16 * Math.exp(-t * 1.4) * Math.sin(t * 13);
      // He looks round to see who that was.
      if (p.id === "bather") o.yaw = 1.35 - 0.6 * Math.exp(-t * 0.7);
      if (!isOn) continue;
      bounce(r, p, i);
    }
    if (!d.isAir && q.wonT < 0) {
      // On good ground too: hop, hop.
      n.rest = (n.rest ?? 0) + STEP;
      if (n.rest > 0.05 && input.gas > 0.1) spring(r, input.isTurbo);
    } else n.rest = 0;
    n.wasY = d.y;

    const t = q.t;
    Object.assign(me, { x: d.x, y: d.y, z: 0, yaw: d.yaw });
    me.run = d.isAir ? t * 16 : undefined;
    me.pitch = d.isAir ? clamp(d.vy * 0.011, -0.5, 0.5) : 0;
    // The three of them take turns to feel it.
    const at = world.row.findIndex((p) => p.id === "stack");
    const s = world.row[at];
    const hit = n[`t${at}`] ?? 9;
    world.goats.slice(1).forEach((g, i) => {
      const k = Math.exp(-hit * 4) * Math.cos(hit * 22 - i);
      g.up = 1 - 0.2 * k;
      g.y = s.y - [13.6, 8.6, 4.3][i] - k * i * 0.8;
      g.x = s.x + 0.35 * i * Math.sin(t * 1.7) + k * 0.5;
    });
  },
  bot({ q, d, world }) {
    const next = (world as PeakWorld).row[q.n.last ?? 0] ?? { x: END.x + 8 };
    return { x: next.x, z: 0, gas: clamp((next.x - d.x) / 12, 0.12, 1) };
  },
};

function spring({ d, q, ...r }: LandRun, isBig: boolean): void {
  d.vy = isBig ? BIG : HOP;
  d.y += 0.4;
  d.isAir = true;
  d.air = 0;
  q.n.hop = 1;
  r.noise("hop");
}
function bounce(r: LandRun, p: Perch, i: number): void {
  const { d, q, input } = r;
  const { n } = q;
  d.y = p.y;
  spring(r, input.isTurbo || p.id === "flue");
  n[`t${i}`] = 0;
  const isNew = i + 1 > (n.last ?? 0);
  n.last = i + 1;
  r.noise(p.noise, p.id === "stack" ? 0.7 : 0.5);
  r.noise("boing", Math.min(6, i));
  r.puff(
    p.id === "conepeak" ? "crumb" : p.id === "bather" ? "splash" : "dust",
    d.x,
    p.y,
    0,
    16
  );
  if (!isNew) return;
  if (p.say) r.say(p.say);
  const yell = { hatpeak: "Oi!", bather: "RAAAR!", stack: "Meh. Meh. Meh." }[
    p.id as string
  ];
  if (yell) r.yell(yell);
}
