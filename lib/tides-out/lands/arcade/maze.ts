import { STEP } from "../../drive";
import { clamp, dice, ease, smooth } from "../../math";
import { makePlace } from "../place";
import type { LandRun, Level, Put, Thing } from "../types";
import {
  above,
  glide,
  held,
  HUE,
  outOf,
  stand,
  wanted,
  type ArcadeWorld,
  type Box,
  type Me,
  spare,
} from "./bits";
import { MAZE } from "./words";

/** Round a maze with four blobs after her; till she eats the big one. */
export const PLAN = [
  "#################",
  "#.......#.......#",
  "#.##.##.#.##.##.#",
  "#.#...........#.#",
  "#...#.##.##.#...#",
  "#.#.#.#...#.#.#.#",
  "#.#...#...#...#.#",
  "#.#.#.#...#.#.#.#",
  "#...#.##.##.#...#",
  "#.#...........#.#",
  "#.##.##.#.##.##.#",
  "#...............#",
  "#################",
] as const;
export const CELL = 11.5;
const R = PLAN.length;
const C = PLAN[0].length;
const MID_R = (R - 1) / 2;
const MID_C = (C - 1) / 2;
export const cellAt = (r: number, c: number) => ({
  x: (MID_R - r) * CELL,
  z: (c - MID_C) * CELL,
});
const rowOf = (x: number) => Math.round(MID_R - x / CELL);
const colOf = (z: number) => Math.round(z / CELL + MID_C);
export const isOpen = (r: number, c: number) => PLAN[r]?.[c] === ".";
const WAYS = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
] as const;

const BLOBS = 4;
const HOMES = [
  [5, 8],
  [6, 7],
  [6, 9],
  [7, 8],
] as const;
/** Where a big one may be: the far corners first. */
const CORNERS = [
  [1, 1],
  [1, 15],
  [6, 1],
  [6, 15],
] as const;
const SORRY_S = 11;
/** The panel under the screen: the stick, and the button with the flag. */
export const PANEL = {
  x0: -152,
  x1: -80,
  half: 116,
  stick: { x: -112, z: -50 },
  button: { x: -103, z: 14 },
} as const;
const BUTTON_Y = 2;
export const OUT_S = 1.6;

export interface MazeWorld extends ArcadeWorld {
  dots: { x: number; z: number; isGot: boolean }[];
}

/** How many steps to there, from everywhere: -1, a wall. */
export function stepsFrom(r0: number, c0: number): Int16Array {
  const far = new Int16Array(R * C).fill(-1);
  if (!isOpen(r0, c0)) return far;
  const list = [r0 * C + c0];
  far[list[0]] = 0;
  for (let i = 0; i < list.length; i += 1) {
    const at = list[i];
    for (const [dr, dc] of WAYS) {
      const r = Math.floor(at / C) + dr;
      const c = (at % C) + dc;
      if (!isOpen(r, c) || far[r * C + c] >= 0) continue;
      far[r * C + c] = far[at] + 1;
      list.push(r * C + c);
    }
  }
  return far;
}

function walls(): Box[] {
  const list: Box[] = [];
  const h = CELL / 2;
  for (let r = 0; r < R; r += 1)
    for (let c = 0; c < C; c += 1) {
      if (isOpen(r, c)) continue;
      const { x, z } = cellAt(r, c);
      const isWall = (a: number, b: number) => PLAN[a]?.[b] === "#";
      list.push({
        ...{ x0: x - h, x1: x + h, z0: z - h, z1: z + h, y0: 0, y1: 6 },
        hue: HUE.cyan,
        body: 0x131a4a,
        rim: [
          !isWall(r + 1, c),
          !isWall(r - 1, c),
          !isWall(r, c - 1),
          !isWall(r, c + 1),
        ],
        part: "walls",
      });
    }
  return list;
}

function world(seed: number): MazeWorld {
  const roll = dice(seed);
  const start = cellAt(11, 8);
  const corner = Math.floor(roll() * 2);
  const ends = [
    [8, 1],
    [8, 15],
    [4, 1],
    [4, 15],
    [11, 1],
    [11, 15],
    [3, 5],
    [3, 11],
    [9, 5],
    [9, 11],
  ] as const;
  roll();
  const end = ends[Math.floor(roll() * 997) % ends.length];
  const big = cellAt(CORNERS[corner][0], CORNERS[corner][1]);
  const dots: MazeWorld["dots"] = [];
  for (let r = 0; r < R; r += 1)
    for (let c = 0; c < C; c += 1)
      if (isOpen(r, c) && !(r >= 5 && r <= 7 && c >= 7 && c <= 9))
        dots.push({ ...cellAt(r, c), isGot: false });
  const movers: Put[] = [
    ...HOMES.map(([r, c], i) => ({
      ...{ id: `blob${i}`, ...cellAt(r, c), y: 0, yaw: Math.PI, n: i },
    })),
    { id: "bigone", ...big, y: 0, n: corner },
    { id: "stickbase", ...PANEL.stick, y: -5, size: 0.9 },
    { id: "joystick", ...PANEL.stick, y: -5, size: 0.9 },
    { id: "bigbutton", ...PANEL.button, y: -4 },
    // The next in the queue, looking in over the top.
    ...[-62, 0, 62].map((z, i) => ({
      id: `blockgnome${i}`,
      ...{ x: 128 + 8 * (i % 2), z, y: -150, yaw: Math.PI, size: 9 },
    })),
    ...HOMES.map((_, i) => ({
      ...{ id: "lampoff", x: -83, z: -34 + i * 9, y: -4, size: 1.4 },
    })),
    ...spare("lampon"),
    ...spare("blobsorry"),
  ];
  return {
    ...makePlace({
      start: { ...start, yaw: 0 },
      half: 600,
      flat: 0,
      movers,
      flag: { ...PANEL.button, up: BUTTON_Y },
      gnome: cellAt(end[0], end[1]),
      tune: "trench",
    }),
    show: "arcade-6",
    edge: held,
    dots,
    mats: [
      {
        ...{ x: 0, z: 0, long: R * CELL, wide: C * CELL },
        ...{ kind: "grid" as const, hue: HUE.violet },
      },
    ],
    boxes: walls(),
  };
}

const partsOf = (w: { movers: Thing[] }) => ({
  blobs: w.movers.slice(0, BLOBS),
  big: w.movers[BLOBS],
  stick: w.movers[BLOBS + 2],
  button: w.movers[BLOBS + 3],
  giants: w.movers.slice(BLOBS + 4, BLOBS + 7),
  lamps: w.movers.slice(BLOBS + 7, 2 * BLOBS + 7),
});

/** Round a corner without getting caught on it: pushed at a wall with a way
 *  on just beside her, she goes to the middle of that way. */
function corner(me: Me, to: { x: number; z: number }): void {
  const [r, c] = [rowOf(me.x), colOf(me.z)];
  const at = cellAt(r, c);
  const isAlong = Math.abs(to.x) > Math.abs(to.z);
  const k = Math.hypot(to.x, to.z) * 0.9;
  if (k < 8) return;
  if (isAlong) {
    const off = at.z - me.z;
    if (isOpen(r - Math.sign(to.x), c)) me.vz += clamp(off * 9, -k, k) * 0.3;
  } else {
    const off = at.x - me.x;
    if (isOpen(r, c + Math.sign(to.z))) me.vx += clamp(off * 9, -k, k) * 0.3;
  }
}

/** A blob's next square: after her, or anywhere she is not. */
function think(r: LandRun, o: Thing, i: number, far: Int16Array): void {
  const { n } = r.q;
  const row = rowOf(o.x);
  const col = colOf(o.z);
  const isSorry = n.sorryT > 0;
  let best: readonly [number, number] | null = null;
  let most = -1e9;
  WAYS.forEach(([dr, dc], k) => {
    if (!isOpen(row + dr, col + dc)) return;
    const steps = far[(row + dr) * C + col + dc];
    // Each has its own idea of a chase; none likes to turn back.
    const isBack = n[`way${i}`] === (k + 2) % 4;
    const vague = [1.2, 5, 3, 9][i] * r.roll();
    const v = (isSorry ? steps : -steps) + vague - (isBack ? 4 : 0);
    if (v <= most) return;
    most = v;
    best = [row + dr, col + dc];
    n[`next${i}`] = k;
  });
  if (!best) return;
  n[`way${i}`] = n[`next${i}`];
  const to = cellAt(best[0], best[1]);
  n[`tx${i}`] = to.x;
  n[`tz${i}`] = to.z;
}

function goHome(r: LandRun, i: number, wait: number): void {
  const { n } = r.q;
  const o = partsOf(r.world).blobs[i];
  Object.assign(o, cellAt(HOMES[i][0], HOMES[i][1]));
  n[`tx${i}`] = o.x;
  n[`tz${i}`] = o.z;
  n[`wait${i}`] = wait;
}

function step(r: LandRun): void {
  const { q, d } = r;
  const w = r.world as MazeWorld;
  const { n, flag } = q;
  const { blobs, big, stick, button, giants, lamps } = partsOf(w);
  if (!flag) return;
  const isOver = q.wonT >= 0;
  n.clock = (n.clock ?? 0) + STEP;
  if (n.sorryT === undefined) {
    Object.assign(n, { sorryT: 0, sorry: 0, outT: 0, dots: 0, hugT: 0 });
    HOMES.forEach((_, i) => goHome(r, i, 0.8 + i * 1.5));
    flag.isOn = false;
  }
  n.hugT = Math.max(0, n.hugT - STEP);
  const isOut = n.outT > 0;

  if (!isOver) {
    const to = n.hugT > 0.5 ? { x: 0, z: 0 } : wanted(r, isOut ? 66 : 44);
    const me = glide(r, to, isOut ? 7 : 12);
    if (!isOut) {
      corner(me, to);
      const row = rowOf(me.x);
      const col = colOf(me.z);
      const h = CELL / 2;
      for (let a = -1; a <= 1; a += 1)
        for (let b = -1; b <= 1; b += 1) {
          if (isOpen(row + a, col + b)) continue;
          const { x, z } = cellAt(row + a, col + b);
          outOf(me, { x0: x - h, x1: x + h, z0: z - h, z1: z + h }, 4.1);
        }
    } else {
      me.x = clamp(me.x, PANEL.x0 + 8, 88);
      me.z = clamp(me.z, -96, 96);
      const { x, z } = PANEL.stick;
      outOf(me, { x0: x - 8, x1: x + 8, z0: z - 8, z1: z + 8 }, 4);
    }
    const far = Math.hypot(me.x - button.x, me.z - button.z);
    const pace = Math.hypot(me.vx, me.vz);
    const yaw = pace > 5 ? Math.atan2(me.vz, me.vx) : n.gyaw;
    // The panel is a little lower; the button stands up out of it.
    const low = isOut ? -4 * smooth(-72, -80, me.x) : 0;
    stand(r, me, far < 13 ? BUTTON_Y : low, yaw, 18);
    if (n.hugT > 0) n.gyaw += STEP * 9 * smooth(0, 0.6, n.hugT);
  }

  if (!isOut)
    for (const o of w.dots) {
      if (o.isGot || Math.abs(o.x - d.x) + Math.abs(o.z - d.z) > 5) continue;
      o.isGot = true;
      n.dots += 1;
      r.noise("pearl", n.dots % 2 ? 2 : 4);
    }

  // The big one.
  n.sorryT = Math.max(0, n.sorryT - STEP);
  big.y = 2.2 + 0.7 * Math.sin(n.clock * 5);
  big.yaw = n.clock * 2;
  big.size = 1 + 0.12 * Math.sin(n.clock * 8);
  if (!big.isHidden && !isOut && Math.hypot(big.x - d.x, big.z - d.z) < 7) {
    big.isHidden = true;
    n.sorryT = SORRY_S;
    r.noise("gulp");
    r.noise("grow");
    r.yell("Got the big one!");
    r.puff("party", big.x, 5, big.z, 30);
    r.say(MAZE.sorry);
  }
  const isSorry = n.sorryT > 0;
  // As big as she feels.
  q.stats.size = 1 + 0.22 * smooth(0, 0.4, isSorry ? n.sorryT : 0);
  if (n.wasSorry && !isSorry && n.sorry < BLOBS) {
    // Too slow: there is another, in another corner.
    big.n = ((big.n ?? 0) + 1) % CORNERS.length;
    const [a, b] = CORNERS[big.n];
    Object.assign(big, cellAt(a, b), { isHidden: false });
    r.say(MAZE.again);
  }
  n.wasSorry = isSorry ? 1 : 0;

  const steps = stepsFrom(
    clamp(rowOf(d.x), 1, R - 2),
    clamp(colOf(d.z), 1, C - 2)
  );
  blobs.forEach((o, i) => {
    if (isOut || n[`off${i}`]) {
      if (!isOut) o.isHidden = true;
      return;
    }
    const seen = Math.sin(n.clock * 9 + i * 1.7);
    o.id = isSorry
      ? n.sorryT < 2.4 && Math.floor(n.sorryT * 6) % 2
        ? `blob${i}`
        : "blobsorry"
      : `blob${i}`;
    o.up = 1 + 0.08 * seen;
    o.wide = 1 - 0.04 * seen;
    o.y = 0.3 + 0.5 * Math.abs(seen);
    // Shaking with it.
    o.roll = isSorry ? 0.1 * Math.sin(n.clock * 40 + i) : 0;
    if (q.hasMoved) n[`wait${i}`] -= STEP;
    if (n[`wait${i}`] > 0 || isOver || !q.hasMoved) return;
    let left = (isSorry ? 17 : 27 + 2 * (i % 2)) * STEP;
    const tx = n[`tx${i}`] - o.x;
    const tz = n[`tz${i}`] - o.z;
    const gap = Math.hypot(tx, tz);
    if (gap <= left) {
      o.x += tx;
      o.z += tz;
      think(r, o, i, steps);
    } else {
      left /= gap;
      o.x += tx * left;
      o.z += tz * left;
    }
    if (Math.hypot(o.x - d.x, o.z - d.z) > (isSorry ? 9.5 : 7)) return;
    if (isSorry) {
      n[`off${i}`] = 1;
      n.sorry += 1;
      lamps[i].id = "lampon";
      r.noise("pardon");
      r.noise("pop");
      r.puff("party", o.x, 5, o.z, 26);
      r.yell(["Sorry!", "So sorry!", "Ever so sorry!", "Sorry! Sorry!"][i]);
      o.isHidden = true;
      return;
    }
    if (n.hugT > 0) return;
    // A cuddle; then they all go home and start again.
    n.hugT = 1.1;
    r.noise("k-squelch");
    r.noise("k-boing");
    r.puff("star", d.x, 6, d.z, 16);
    r.say(MAZE.hug);
    HOMES.forEach((_, k) => goHome(r, k, 0.9 + k * 1.1));
  });

  if (n.sorry >= BLOBS && !isOut && !isOver) {
    n.outT = STEP;
    n.sorryT = 0;
    big.isHidden = true;
    r.noise("open");
    r.noise("fireworks");
    r.yell("All clear!");
  }
  // The stick does what the thumb does. It always did.
  const { input } = r;
  const push = isOver ? 0 : input.gas * 0.42;
  n.sx =
    (n.sx ?? 0) + (Math.cos(input.yaw) * push - (n.sx ?? 0)) * ease(14, STEP);
  n.sz =
    (n.sz ?? 0) + (Math.sin(input.yaw) * push - (n.sz ?? 0)) * ease(14, STEP);
  stick.yaw = 0;
  stick.pitch = -n.sx;
  stick.roll = n.sz;
  if (!n.outT) return;
  const was = n.outT;
  n.outT += STEP;
  if (was < 1.1 && n.outT >= 1.1) r.say(MAZE.out);
  if (n.outT > 4.2 && input.gas > 0.2 && !isOver) r.say(MAZE.you);
  flag.isOn = n.outT > 0.5;
  const up = smooth(0.2, 1.5, n.outT);
  giants.forEach((o, i) => {
    const hop = isOver ? Math.abs(Math.sin(n.clock * 6 + i * 2)) : 0;
    o.y = -150 + up * 122 + hop * 16;
    o.yaw =
      Math.atan2(d.z - o.z, d.x - o.x) +
      (isOver ? 0.3 * Math.sin(n.clock * 5 + i) : 0);
    o.roll = 0.06 * Math.sin(n.clock * 1.4 + i * 2);
  });
  // Out they come, and nobody is sorry any more.
  blobs.forEach((o, i) => {
    o.isHidden = n.outT < 0.8;
    o.id = `blob${i}`;
    const a = n.clock * 0.9 + (i / BLOBS) * Math.PI * 2;
    const [cx, cz, far] = isOver ? [d.x, d.z, 46] : [10, 0, 34];
    o.x = cx + Math.cos(a) * far;
    o.z = cz + Math.sin(a) * far;
    o.y = (isOver ? -3 : 0) + 7 * Math.abs(Math.sin(n.clock * 5 + i));
    o.yaw = a + Math.PI / 2;
    o.roll = 0;
  });
  if (!isOver) return;
  button.up = 0.6;
  // It is the last flag in the last machine: let it have everything.
  n.bangT = (n.bangT ?? 0) - STEP;
  if (n.bangT > 0 || q.wonT > 9) return;
  n.bangT = 0.34;
  n.bangs = (n.bangs ?? 0) + 1;
  if (n.bangs === 1) r.yell("You win!", "The whole machine!");
  if (n.bangs % 3 === 1) r.noise("fireworks");
  if (n.bangs % 5 === 2) r.noise("yahoo");
  const a = r.roll() * Math.PI * 2;
  const far = 20 + 40 * r.roll();
  r.puff(
    n.bangs % 2 ? "party" : "star",
    d.x + Math.cos(a) * far,
    16 + 18 * r.roll(),
    d.z + Math.sin(a) * far,
    34
  );
}

export const maze: Level = {
  id: "arcade-6",
  name: "Maze days",
  line: MAZE.line,
  won: MAZE.won,
  wonk: null,
  quick: 21,
  world,
  step,
  cam({ q: { n }, d, tall }) {
    if (n.outT > 0)
      // Out, and out, and out: it was a machine all the time.
      return {
        eye: [-236 - 70 * tall, 176 + 90 * tall, 0],
        at: [-34, -6, 0],
        fov: 50 + 12 * tall,
        quick: 1.9,
      };
    const z =
      clamp(d.z, -52 - 30 * tall, 52 + 30 * tall) * (0.62 + 0.38 * tall);
    return above(clamp(d.x, -62, 40) * 1.04 - 4, z, 98, tall, {
      lean: 0.24,
      more: 0.3,
    });
  },
  bot({ q: { n, flag }, d, world: w }) {
    const { blobs, big } = partsOf(w);
    if (n.outT > 0 && flag) {
      // Round the stick, not into it.
      return d.x > -84 ? { x: -88, z: 12 } : { x: flag.x, z: flag.z };
    }
    const [row, col] = [rowOf(d.x), colOf(d.z)];
    const isSorry = (n.sorryT ?? 0) > 0;
    // To the nearest blob, or the big one; not through a blob.
    let far = stepsFrom(rowOf(big.x), colOf(big.z));
    if (isSorry) {
      const from = stepsFrom(row, col);
      const rest = blobs.filter((o) => !o.isHidden);
      const near = (o: Thing) => from[rowOf(o.x) * C + colOf(o.z)];
      rest.sort((a, b) => near(a) - near(b));
      if (rest[0]) {
        far = stepsFrom(rowOf(rest[0].x), colOf(rest[0].z));
        if (near(rest[0]) < 1) return { x: rest[0].x, z: rest[0].z };
      }
    }
    let to = cellAt(row, col);
    let least = 1e9;
    for (const [dr, dc] of WAYS) {
      if (!isOpen(row + dr, col + dc)) continue;
      const at = cellAt(row + dr, col + dc);
      const risk = isSorry
        ? 0
        : blobs.reduce(
            (s, o) => s + 90 / (4 + Math.hypot(o.x - at.x, o.z - at.z)) ** 1.4,
            0
          );
      const v = far[(row + dr) * C + col + dc] + risk * 1.6;
      if (v < least) {
        least = v;
        to = at;
      }
    }
    return to;
  },
};
