import { STEP } from "../../drive";
import { clamp, dice, ease, fbm, smooth } from "../../math";
import { makePlace } from "../place";
import type { LandRun, Level, Put } from "../types";
import { goat, withGoats, type GoatWorld } from "./herd";
import { slopeTrees } from "./snowball";
import { HUSH, OOPS } from "./words";

const TOP = -470;
/** It is asleep, by the side of the piste, in a hat. Not for long. */
const HEAP = { x: TOP + 78, z: -31, yaw: 2.15 } as const;
export const END = 420;
const FALL = 0.24;
const HALF = 38;
/** The goat who cannot keep a secret. */
const TELLTALE = TOP + 128;
/** How high she rides on it. */
export const CREST = 11;
const SURF = 104;
/** Sticking up out of the snow: it goes round them, and she had better. */
const ROCKS = [-150, -40, 70, 180, 285] as const;

const bend = (x: number) =>
  22 * Math.sin(x / 105) * smooth(-300, -180, x) * smooth(END, END - 110, x);
const shape = (x: number, z: number) =>
  -FALL * x +
  FALL * Math.max(0, x - END + 40) +
  44 * smooth(HALF, HALF + 56, Math.abs(z - bend(x))) +
  2.4 * (fbm(x / 26, z / 26) - 0.5) +
  30 * smooth(TOP - 18, TOP - 58, x);

export const avalanche: Level = {
  id: "goat-3",
  name: "Shhh!",
  line: HUSH.line,
  won: HUSH.won,
  oops: OOPS,
  says: [HUSH.goat, HUSH.you, HUSH.surf, HUSH.late],
  wonk: null,
  quick: 15.5,
  world(seed) {
    const roll = dice(seed);
    const side = roll() < 0.5 ? -1 : 1;
    const things: Put[] = [
      ...slopeTrees(roll, TOP - 10, END + 60, HALF + 14, 12, bend),
      { id: "shhsign", x: TOP + 44, z: 15, yaw: Math.PI, size: 1.1 },
      { id: "shhsign", x: TOP + 104, z: 17, yaw: Math.PI, size: 1.1 },
      ...[64, 76, 118].map((x, i) => ({
        id: "villager",
        x: TOP + x,
        z: [22, 26, -17][i],
        yaw: [-1.6, -1.9, 2.6][i],
        size: 1.15,
      })),
    ];
    ROCKS.forEach((x, i) =>
      things.push({
        id: "crag",
        x,
        z: bend(x) + (i % 2 ? 1 : -1) * side * (4 + 9 * roll()),
        yaw: roll() * 6,
        size: 1.15 + 0.3 * roll(),
        n: 1,
      })
    );
    const gx = -200 + 480 * roll();
    const w = makePlace({
      start: { x: TOP + 14, z: 7, yaw: 0 },
      shape,
      half: 540,
      cell: 6,
      movers: [
        { id: "nightcap", x: HEAP.x, z: HEAP.z, size: 1.6 },
        // Everybody else who was in the way.
        { id: "chalet", x: TOP - 60, z: -24, size: 0.7, yaw: 1.4 },
        { id: "villager", x: TOP - 60, z: 10, size: 1.2 },
        { id: "villager", x: TOP - 60, z: 22, size: 1.2 },
        { id: "bathtub", x: TOP - 60, z: 27, size: 1, yaw: 0.3 },
        { id: "sledge", x: TOP - 60, z: 0, size: 1.2 },
      ].map((o, i) => (i ? { ...o, isHidden: true } : o)),
      things,
      flag: { x: END, z: 0 },
      gnome: { x: gx, z: bend(gx) + (roll() < 0.5 ? -1 : 1) * 27 },
      tune: "ice",
    });
    return withGoats(w, [
      goat(TELLTALE, w.ground(TELLTALE, 10), 10, 2.9, 1.3, 0),
      goat(0, 0, 0, 0, 1.15, 2, { isHidden: true }),
      goat(END + 20, w.ground(END + 20, 16), 16, 2.8, 1.2, 1),
    ]);
  },
  cam({ q, d, tall }) {
    const t = q.n.wakeT ?? 0;
    if (t > 0 && !q.n.onT)
      // Look behind you.
      return {
        eye: [d.x + 40 + tall * 18, d.y + 10 + tall * 6, d.z + 15],
        at: [d.x - 30, d.y + 17, d.z * 0.3 - 4],
        fov: 56 + 10 * tall,
        quick: t < 0.1 ? 99 : 9,
      };
    if (q.n.onT)
      return {
        eye: [
          d.x - 27 - tall * 18,
          d.y + 17 + tall * 13,
          d.z * 0.75 + bend(d.x - 40) * 0.25,
        ],
        at: [d.x + 30, d.y - 7, d.z * 0.7 + bend(d.x + 40) * 0.3],
        fov: 62 + 8 * tall,
        quick: q.n.onT < 0.05 ? 99 : 16,
      };
    return {
      eye: [d.x - 27 - tall * 13, d.y + 11 + tall * 7, d.z * 0.8],
      at: [d.x + 14, d.y + 1, d.z * 0.9],
      fov: 50 + 14 * tall,
    };
  },
  step(r) {
    const world = r.world as GoatWorld;
    const { q, d, input } = r;
    const { n } = q;
    const [cap, house, a, b, tub, sledge] = world.movers;
    const [telltale, surfer] = world.goats;
    q.stats = { weight: 1, size: 1 };
    if (!n.wakeT) {
      // Up to the axles, and ever so quiet.
      Object.assign(q.stats, { top: 30, turbo: 1, drag: 0.3 });
      d.z = clamp(d.z, -6, 26);
      const breath = Math.sin(q.t * 2.1);
      Object.assign(n, { hx: HEAP.x, hz: HEAP.z, hyaw: HEAP.yaw });
      cap.y = world.ground(HEAP.x, HEAP.z) + 15.5 + breath;
      cap.roll = 0.05 * breath;
      if (Math.floor(q.t / 1.5) !== n.zed) {
        n.zed = Math.floor(q.t / 1.5);
        r.puff("zed", cap.x + 4, cap.y + 9, cap.z + 8, 3);
        r.noise("snore");
      }
      const isGoat = d.x > TELLTALE - 13 || q.t > 13;
      const isHer = r.isHonk || input.isTurbo;
      if (!isGoat && !isHer) return;
      n.wakeT = STEP;
      n.wasGoat = isHer ? 0 : 1;
      n.ax = HEAP.x;
      if (!isHer) {
        telltale.pitch = 0.4;
        r.noise("g-meh", 0.2);
        r.yell("MEEEEEH!");
        r.say(HUSH.goat);
      } else r.say(HUSH.you);
      r.noise("rumble");
      return;
    }
    n.wakeT += STEP;
    if (q.wonT >= 0) {
      // It goes on without her, a little way, and lies down again.
      n.lift = Math.max(0, n.lift - 14 * STEP);
      n.pace = Math.max(0, n.pace - 90 * STEP);
      if (n.ax < END + 8) n.ax += n.pace * STEP;
      n.lie = Math.min(1, (n.lie ?? 0) + STEP * 0.8);
      passengers(r, [house, a, b, tub, sledge], cap, surfer);
      if (n.lift > 0) hold(r);
      if (n.lie < 0.5) return;
      // A bit further on it turns round, plumps itself up and nods off.
      n.nap = Math.min(1, (n.nap ?? 0) + STEP * 1.6);
      const puffed = smooth(0, 1, n.nap);
      Object.assign(n, { hx: END + 88, hz: 0, hyaw: Math.PI });
      cap.x = n.hx;
      cap.z = n.hz;
      cap.y = world.ground(n.hx, n.hz) + 15.5 * puffed + Math.sin(q.t * 2.1);
      cap.roll = 0.05 * Math.sin(q.t * 2.1);
      return;
    }
    if (!n.onT) {
      // She runs for it by herself: nobody has to be told to.
      Object.assign(q.stats, { top: 46, turbo: 1.2 });
      d.vx = 44 * smooth(0, 0.5, n.wakeT);
      d.vz = (0 - d.z) * 1.6;
      d.yaw = 0.12 * Math.sin(n.wakeT * 16);
      d.isAir = false;
      // Up it gets, over into the middle, and after her.
      const v = 90 * smooth(0.45, 1.5, n.wakeT);
      n.ax += v * STEP;
      n.hz += (d.z * 0.4 - n.hz) * ease(3.4, STEP);
      n.hyaw *= 1 - ease(5, STEP);
      n.pace = v;
      n.lift = 0;
      if (Math.floor(n.wakeT * 5) !== Math.floor((n.wakeT - STEP) * 5))
        r.puff("dust", n.ax, world.ground(n.ax, 0) + 12, d.z, 10);
      passengers(r, [house, a, b, tub, sledge], cap, surfer);
      n.ax = Math.min(n.ax, d.x - 14);
      n.hx = n.ax - 10;
      if (n.wakeT < 2.3) return;
      n.onT = STEP;
      n.sx = 0;
      n.pace = SURF;
      d.yaw = 0;
      r.noise("yahoo");
      r.noise("bigsplash");
      r.yell("Surf's up!");
      r.say(HUSH.surf);
    }
    n.onT += STEP;
    const want = SURF * (n.slow > 0 ? 0.45 : input.isTurbo ? 1.12 : 1);
    n.slow = Math.max(0, (n.slow ?? 0) - STEP);
    n.pace += (want - n.pace) * ease(2.6, STEP);
    n.lift += (CREST - n.lift) * ease(3.4, STEP);
    const side = input.gas > 0.05 ? Math.sin(input.yaw) * input.gas : 0;
    n.sx += (side * 58 - n.sx) * ease(4.5, STEP);
    d.vx = n.pace;
    d.vz = n.sx;
    const mid = bend(d.x);
    d.z = clamp(d.z, mid - HALF + 6, mid + HALF - 6);
    d.yaw = 0.7 * Math.atan2(n.sx, SURF * 0.8) + 0.05 * Math.sin(q.t * 7);
    n.ax = d.x + 5;
    n.hx = n.ax - 4;
    n.hz = d.z * 0.5 + mid * 0.5;
    if (q.t % 0.09 < STEP)
      r.puff("dust", d.x + 6, d.y - 4, d.z + 16 * Math.sin(q.t * 31), 5);
    if (n.onT > 2) r.say(HUSH.late);
    for (const t of world.things) {
      if (t.id !== "crag" || n.slow > 0) continue;
      const near = 8.6 * (t.size ?? 1);
      if (Math.abs(t.x - d.x) > near) continue;
      const off = d.z - t.z;
      if (Math.abs(off) > near) continue;
      n.slow = 0.7;
      n.hop = 26;
      n.sx = Math.sign(off || 1) * 60;
      r.noise("boing", 3);
      r.noise("bump");
      r.yell("Ow!");
      r.puff("star", d.x, d.y + 3, d.z, 14);
    }
    n.hop = (n.hop ?? 0) - 70 * STEP;
    n.up = Math.max(0, (n.up ?? 0) + n.hop * STEP);
    if (n.up === 0) n.hop = Math.max(0, n.hop);
    // Set down gently, right by the flag.
    n.lift *= 1 - 0.09 * smooth(END - 60, END - 10, d.x);
    if (d.x > END - 34) d.z += (0 - d.z) * ease(7, STEP);
    // However hard she steers for the trees, there is no missing it.
    if (d.x > END && q.wonT < 0) r.win();
    hold(r);
    passengers(r, [house, a, b, tub, sledge], cap, surfer);
  },
  bot({ q, d, world }) {
    if (!q.n.onT) return { x: d.x + 30, z: 0 };
    // Round the next rock.
    const next = world.things
      .filter((t) => t.id === "crag" && t.x > d.x - 4 && t.x < d.x + 90)
      .sort((p, o) => p.x - o.x)[0];
    const mid = bend(d.x + 40);
    if (!next) return { x: d.x + 40, z: mid };
    return { x: d.x + 24, z: next.z + (next.z > bend(next.x) ? -19 : 19) };
  },
};

/** On top of the snow, not in it. */
function hold({ q, d, world }: LandRun): void {
  const { n } = q;
  d.y =
    world.ground(d.x, d.z) +
    n.lift * (1 + 0.1 * Math.sin(q.t * 6)) +
    (n.up ?? 0);
  d.isAir = false;
  d.vy = 0;
  d.turn = d.turnV = 0;
}

type Rider = GoatWorld["movers"][number];
/** Riding along: a house, two neighbours, a bath; and past them all, not
 *  even looking, a goat on a tray. */
function passengers(
  { q, d, world }: LandRun,
  list: Rider[],
  cap: Rider,
  surfer: GoatWorld["goats"][number]
): void {
  const { n } = q;
  const mid = bend(n.ax);
  const down = 1 - 0.9 * (n.lie ?? 0);
  // Room for her, wherever she is.
  const aside = (z: number, room: number) =>
    Math.abs(z - d.z) < room ? d.z + Math.sign(z - d.z || 1) * room : z;
  const top = (x: number, z: number) =>
    world.ground(x, z) + (3 + CREST * 0.8) * down;
  list.forEach((o, i) => {
    o.isHidden = false;
    const back = [19, 7, 15, 11, 0][i];
    if (i === 4) return;
    const z = aside(
      mid + [-27, 19, -14, 27][i] + 3 * Math.sin(q.t * 1.7 + i * 2),
      i ? 11 : 17
    );
    const x = n.ax - back;
    Object.assign(o, { x, z, y: top(x, z) - 1 + Math.sin(q.t * 5 + i) });
    o.pitch = -0.12 * down + 0.08 * Math.sin(q.t * 4 + i * 1.7);
    o.roll = 0.09 * Math.sin(q.t * 3.1 + i) * down;
    if (i === 1 || i === 2) o.yaw = 0.6 * Math.sin(q.t * 2 + i);
  });
  // The hat comes too.
  const isUp = !n.onT;
  cap.x = n.ax - (isUp ? 14 : 5);
  cap.z = isUp ? n.hz + 4 : aside(mid + 34, 20);
  cap.y = isUp
    ? world.ground(cap.x, cap.z) + 15 + 10 * smooth(0, 0.6, n.wakeT)
    : top(cap.x, cap.z) + 2 * down;
  cap.roll = 0.12 * Math.sin(q.t * 6);
  const go = n.onT ? smooth(1.6, 6.5, n.onT) : 0;
  const x = n.ax - 46 + 72 * go;
  const z = aside(mid + 15 * Math.cos(q.t * 1.1), 9);
  const y = top(x, z) - 1.5;
  const sledge = list[4];
  const yaw = -0.3 * Math.sin(q.t * 1.1);
  Object.assign(sledge, { x, y, z, yaw });
  Object.assign(surfer, { x, y: y + 1, z, yaw, isHidden: false });
}
