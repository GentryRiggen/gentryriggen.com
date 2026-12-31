import { STEP } from "../../drive";
import { clamp, dice, ease, shuffled, turnTo, TURN } from "../../math";
import type { LandRun, Level, Put, Thing } from "../types";
import { makeFair, showOf } from "./kit";
import type { GhostShow } from "./shows";
import { GHOSTS as WORDS, saidIn } from "./words";

/** The un-haunted house: every ghost in it is frightened of her. */
export const HALL = { x: 66, z: 40 } as const;

/** What there is to drive round. */
export const FURNITURE = [
  { id: "sofa", x: -30, z: -20, r: 8, h: 9, yaw: Math.PI / 2 },
  { id: "table", x: 6, z: 4, r: 8, h: 8, yaw: 0 },
  { id: "clock", x: 34, z: -33, r: 4.4, h: 22, yaw: Math.PI / 2 },
  { id: "piano", x: 44, z: 12, r: 8.5, h: 12, yaw: 2.6 },
  { id: "chest", x: -34, z: 22, r: 6, h: 7, yaw: 0.5 },
] as const;
/** Where one can stand about in a sheet, out of the way. */
const NOOKS = [
  [-54, -28],
  [-6, -30],
  [56, -26],
  [18, 28],
  [-8, 28],
  [58, 30],
] as const;
const CORNERS = [
  [-59, -34],
  [14, -34],
  [60, -10],
  [30, 34],
  [-20, 35],
] as const;
const UNDER = ["mop", "hats", "hoover"] as const;
const SHY = 9;
const FAR = 27;

export const ghosts: Level = {
  id: "fair-4",
  name: "The un-haunted house",
  line: WORDS.line,
  won: WORDS.won,
  says: saidIn(WORDS),
  wonk: null,
  quick: 17,
  cam({ d, tall }) {
    const x = d.x * (0.2 + 0.72 * tall);
    return {
      eye: [x * 0.9, 66 + tall * 34, 88 + tall * 34],
      at: [x, 0, 2 + tall * 2],
      quick: 5,
    };
  },
  world(seed) {
    const roll = dice(seed);
    const nooks = shuffled(NOOKS, roll);
    const g = CORNERS[Math.floor(roll() * CORNERS.length)];
    const movers: Put[] = [
      // Nobody in these: a mop, a hat stand, a hoover.
      ...UNDER.map((id, i) => ({
        id: `sheet-${id}`,
        x: nooks[i][0],
        z: nooks[i][1],
        yaw: Math.PI / 2,
        n: 0,
      })),
      // The one that lands on her, and the tall one.
      { id: "shroud", x: 0, z: 0, isHidden: true },
      { id: "tallghost", x: nooks[3][0], z: nooks[3][1], isHidden: true },
      ...Array.from({ length: SHY }, (_, i): Put => ({
        id: `ghost${1 + (i % 3)}`,
        x: -36 + ((i * 37) % 92) + 6 * roll(),
        z: -30 + ((i * 23) % 60),
        yaw: roll() * TURN,
        size: 0.85 + 0.3 * roll(),
        n: roll() * TURN,
        v: 0,
      })),
      // What was under them.
      ...UNDER.map((id): Put => ({ id, x: 0, z: 0, isHidden: true })),
    ];
    return makeFair({
      show: { kind: "ghosts", sheeted: -1, boo: 9 },
      start: { x: -56, z: 4, yaw: 0 },
      flat: 0,
      box: { x: HALL.x - 4, z: HALL.z - 4 },
      things: FURNITURE.map((f) => ({ ...f })),
      movers,
      flag: { x: nooks[3][0], z: nooks[3][1] },
      gnome: { x: g[0] + 3 * roll() - 1.5, z: g[1] },
      tune: "trench",
    });
  },
  step(r) {
    const { q, d, world, isHonk } = r;
    const show = showOf(world, "ghosts");
    const { flag, n } = q;
    if (!flag) return;
    const [mop, hats, hoover, shroud, tall, ...more] = world.movers;
    const shy = more.slice(0, SHY);
    show.boo += STEP;
    if (isHonk && q.wonT < 0 && show.sheeted < 0) {
      show.boo = 0;
      r.noise("eek");
      r.yell("Boo!");
    }
    n.met ??= 0;
    // The last of them legs it. In its sheet.
    if (n.met === 2 && q.wonT < 0) {
      const o = [mop, hats, hoover].find((it) => !it.n);
      if (o) scarper(r, o);
    }
    for (const o of [mop, hats, hoover]) {
      if (o.n || q.wonT >= 0) continue;
      if (n.legs || Math.hypot(o.x - d.x, o.z - d.z) > 8.5) continue;
      o.n = 1;
      o.isHidden = true;
      const under = more[SHY + UNDER.indexOf(o.id.slice(6) as "mop")];
      Object.assign(under, { x: o.x, z: o.z, yaw: o.yaw, isHidden: false });
      n.met += 1;
      r.puff("dust", o.x, 8, o.z, 20);
      r.noise("flump");
      r.say(o === mop ? WORDS.mop : o === hats ? WORDS.hats : WORDS.hoover);
      if (n.met < 3) continue;
      // The sheet comes down on her: now she is one of them.
      show.sheeted = 0;
      shroud.isHidden = false;
      tall.isHidden = false;
      tall.y = -26;
      r.noise("whoosh");
    }
    if (n.met === 1) r.say(WORDS.lonely);
    flag.isShown = q.wonT >= 0;
    flag.isOn = show.sheeted > 3;
    if (show.sheeted >= 0) {
      show.sheeted += STEP;
      if (show.sheeted > 1.5) r.say(WORDS.sheet);
      if (show.sheeted > 4.6 && q.wonT < 0) r.say(WORDS.tall);
      const down = clamp(show.sheeted / 0.5, 0, 1);
      Object.assign(shroud, { x: d.x, z: d.z, yaw: d.yaw });
      shroud.y = d.y + 16 * (1 - down) * (1 - down);
      grand(r, tall, show);
    }
    if (q.wonT >= 0) {
      // Both sheets off, and there it is.
      const up = q.wonT * 34;
      shroud.y = d.y + up;
      shroud.roll = q.wonT;
      tall.isHidden = true;
    }
    Object.assign(flag, { x: tall.x, z: tall.z, y: 0 });
    shy.forEach((o, i) => flit(r, o, i, show));
  },
  bot({ d, world }) {
    const [mop, hats, hoover, , tall] = world.movers;
    const near = [mop, hats, hoover]
      .filter((o) => !o.n)
      .sort(
        (a, b) =>
          Math.hypot(a.x - d.x, a.z - d.z) - Math.hypot(b.x - d.x, b.z - d.z)
      );
    const { x, z } = near[0] ?? tall;
    return { x, z };
  },
};

const RUNS = 2;
/** Off to the corner furthest from her, twice, and then it is puffed out. */
function scarper({ q, d, noise }: LandRun, o: Thing): void {
  const { n } = q;
  n.runs ??= 0;
  if (!n.legs) {
    if (n.runs >= RUNS || Math.hypot(o.x - d.x, o.z - d.z) > 21) return;
    n.runs += 1;
    n.legs = 1;
    let far = 0;
    for (const [x, z] of NOOKS) {
      const off = Math.hypot(x - d.x, z - d.z);
      if (off <= far) continue;
      far = off;
      Object.assign(n, { tx: x, tz: z });
    }
    noise("eek");
  }
  const to = Math.atan2(n.tz - o.z, n.tx - o.x);
  const left = Math.hypot(n.tx - o.x, n.tz - o.z);
  const by = Math.min(left, 62 * STEP);
  o.x += Math.cos(to) * by;
  o.z += Math.sin(to) * by;
  o.yaw = (o.yaw ?? 0) + turnTo(o.yaw ?? 0, to) * ease(12, STEP);
  o.y = 1.8 * Math.abs(Math.sin(q.t * 16));
  if (left > 0.5) return;
  o.y = 0;
  n.legs = 0;
}

/** The tall one: a slow turn about the room, bowing to nobody. */
function grand({ q, d }: LandRun, o: Thing, show: GhostShow): void {
  if (q.wonT >= 0) return;
  o.y += (0 - o.y) * ease(3, STEP);
  if (show.sheeted < 1.2) return;
  const a = Math.atan2(o.z / HALL.z, o.x / HALL.x) + 0.35;
  const to = { x: Math.cos(a) * 50, z: Math.sin(a) * 27 };
  const way = Math.atan2(to.z - o.z, to.x - o.x);
  const near = Math.hypot(o.x - d.x, o.z - d.z) < 30;
  // In no hurry at all, but not to be caught at once.
  const pace = near ? 46 - 5 * Math.min(6, show.sheeted) : 17;
  o.x += Math.cos(way) * pace * STEP;
  o.z += Math.sin(way) * pace * STEP;
  o.yaw = (o.yaw ?? 0) + turnTo(o.yaw ?? 0, way) * ease(5, STEP);
}

/** One of the shy ones. `v`: how frightened it is, 0 to 1. */
function flit(r: LandRun, o: Thing, i: number, show: GhostShow): void {
  const { q, d } = r;
  const dx = o.x - d.x;
  const dz = o.z - d.z;
  const far = Math.max(1, Math.hypot(dx, dz));
  let to: number;
  let pace: number;
  o.v ??= 0;
  if (show.sheeted > 1 || q.wonT >= 0) {
    // Behind her, all in a line: she seems to know where she is going.
    const b = d.yaw + Math.PI;
    const k = 13 + i * 8;
    const w = Math.sin(q.t * 4 - i * 0.8) * 3;
    const x = d.x + Math.cos(b) * k - Math.sin(b) * w;
    const z = d.z + Math.sin(b) * k + Math.cos(b) * w;
    to = Math.atan2(z - o.z, x - o.x);
    pace = Math.min(54, Math.hypot(x - o.x, z - o.z) * 2.4);
    o.v *= 1 - ease(3, STEP);
  } else {
    const isBoo = show.boo < 1.1 && far < 95;
    const scare = isBoo ? 1 : clamp((FAR - far) / 14, 0, 1);
    if (scare > 0.6 && o.v < 0.3 && !isBoo && r.roll() < 0.4)
      r.noise("eek", 0.4);
    o.v += (scare - o.v) * ease(scare > o.v ? 9 : 1.4, STEP);
    const about = (o.n ?? 0) + q.t * 0.35 + Math.sin(q.t * 0.7 + i) * 1.2;
    // Through the wall if it has to be; and back in when it is quiet.
    const isOut = Math.abs(o.x) > HALL.x - 6 || Math.abs(o.z) > HALL.z - 6;
    to =
      o.v > 0.15
        ? Math.atan2(dz, dx) + 0.5 * Math.sin(q.t * 9 + i)
        : isOut
          ? Math.atan2(-o.z, -o.x)
          : about;
    pace = o.v > 0.15 ? 30 + 34 * o.v : 9;
  }
  o.x = clamp(o.x + Math.cos(to) * pace * STEP, -HALL.x - 16, HALL.x + 16);
  o.z = clamp(o.z + Math.sin(to) * pace * STEP, -HALL.z - 16, HALL.z + 6);
  o.yaw = (o.yaw ?? 0) + turnTo(o.yaw ?? 0, to) * ease(8, STEP);
  o.y = 1.6 + 1.2 * Math.sin(q.t * 2.6 + i * 1.7) + 2.5 * o.v;
  // Shaking in its sheet.
  o.wide = 1 - 0.18 * o.v + 0.05 * o.v * Math.sin(q.t * 50 + i);
  o.up = 1 + 0.22 * o.v;
}
