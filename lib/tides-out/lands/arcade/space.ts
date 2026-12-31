import { STEP } from "../../drive";
import { clamp, dice } from "../../math";
import { makePlace } from "../place";
import type { LandRun, Level, Put, Thing } from "../types";
import {
  flagFlies,
  glide,
  held,
  HUE,
  stand,
  wanted,
  type ArcadeWorld,
} from "./bits";
import { SPACE } from "./words";

/** Rows of gnomes come down; the horn goes up. */
const ROWS = 4;
const COLS = 5;
const GAP = 15;
const ROW = 13;
export const SIDE = 52;
const DEEP = 20;
const FROM = 66;
/** The one at the back, in the middle, with the flag. */
const HIM = (ROWS - 1) * COLS + (COLS - 1) / 2;
const SHOTS = 5;
const BOOTS = 3;
const REST = 0;
const FLYING = 1;
const GONE = 2;

function world(seed: number): ArcadeWorld {
  const roll = dice(seed);
  const gnomes: Put[] = Array.from({ length: ROWS * COLS }, (_, i) => ({
    id: i === HIM ? "blockgnome3" : `blockgnome${Math.floor(i / COLS) % 3}`,
    x: 0,
    y: 0,
    z: 0,
    yaw: Math.PI,
    n: REST,
    v: 0,
  }));
  const hidden = (id: string, n: number): Put[] =>
    Array.from({ length: n }, () => ({
      ...{ id, x: 0, y: 0, z: 0, isHidden: true },
    }));
  return {
    ...makePlace({
      start: { x: 6, z: 0, yaw: 0 },
      half: 400,
      flat: 0,
      movers: [...gnomes, ...hidden("beep", SHOTS), ...hidden("welly", BOOTS)],
      flag: { x: 200, z: 0 },
      gnome: {
        x: 18 * roll(),
        z: (roll() < 0.5 ? -1 : 1) * (SIDE - 12 * roll()),
      },
      tune: "trench",
    }),
    show: "arcade-3",
    edge: held,
    mats: [
      { x: 58, z: 0, long: 160, wide: 128, kind: "grid", hue: HUE.violet },
    ],
    boxes: [
      ...[-1, 1].map((k) => ({
        x0: -20,
        x1: 138,
        z0: k > 0 ? 62 : -66,
        z1: k > 0 ? 66 : -62,
        y0: 0,
        y1: 4,
        hue: HUE.cyan,
      })),
      // As far as she can go: a line of light.
      {
        ...{ x0: 27, x1: 27.8, z0: -62, z1: 62, y0: 0, y1: 0.35 },
        hue: HUE.pink,
      },
    ],
  };
}
const partsOf = (w: { movers: Thing[] }) => ({
  gnomes: w.movers.slice(0, ROWS * COLS),
  shots: w.movers.slice(ROWS * COLS, ROWS * COLS + SHOTS),
  boots: w.movers.slice(ROWS * COLS + SHOTS),
});

function knock(r: LandRun, o: Thing, by: number): void {
  const { n } = r.q;
  o.n = FLYING;
  o.v = 0;
  n.down = (n.down ?? 0) + 1;
  r.noise("pop");
  r.noise("topple", Math.min(12, n.down));
  r.puff("star", o.x, 5, o.z, 12);
  if (by === 2) {
    r.noise("strike");
    r.yell("Three in a honk!");
  } else if (n.down % 5 === 1) r.noise("eek");
}

function step(r: LandRun): void {
  const { q, d, world: w } = r;
  const { n, flag } = q;
  const { gnomes, shots, boots } = partsOf(w);
  if (!flag) return;
  const isOver = q.wonT >= 0;
  n.clock = (n.clock ?? 0) + STEP;
  n.stunT = Math.max(0, (n.stunT ?? 0) - STEP);

  if (!isOver) {
    const isFree = flag.isOn;
    const to = n.stunT > 0 ? { x: 0, z: 0 } : wanted(r, 62);
    const me = glide(r, to, 9);
    me.x = clamp(me.x, 0, isFree ? DEEP + 12 : DEEP);
    if (Math.abs(me.z) > SIDE) {
      me.z = clamp(me.z, -SIDE, SIDE);
      me.vz = 0;
    }
    // Nose up the screen always, leaning into it.
    stand(r, me, 0, n.stunT > 0 ? n.gyaw + 1.4 : clamp(me.vz * 0.007, -1, 1));
  }

  if (n.x === undefined) {
    Object.assign(n, { x: FROM, z: 0, way: 1, tick: 0, bootT: 2.6, down: 0 });
    flag.isOn = false;
    flag.size = 0.62;
  }
  const left = gnomes.filter((o) => o.n === REST).length;
  const him = gnomes[HIM];
  const isLast = left === 1 && him.n === REST;

  // The march: a step, a stop, a step; quicker as they get fewer.
  if (q.hasMoved && !isLast && left > 0) {
    n.tick -= STEP;
    if (n.tick <= 0) {
      n.tick = 0.16 + 0.44 * (left / gnomes.length);
      n.foot = 1 - (n.foot ?? 0);
      r.noise("tick");
      const rest = gnomes.filter((o) => o.n === REST);
      const far = Math.max(...rest.map((o) => o.z * n.way));
      if (far + 4.5 > SIDE + 4) {
        n.way = -n.way;
        n.x -= 6;
      } else n.z += 4.5 * n.way;
      const low = Math.min(...rest.map((o) => o.x));
      if (low < 32) {
        // Right down on top of her; so back they go.
        n.x += FROM - low + 14;
        r.say(SPACE.down);
        r.noise("giggle");
        r.yell("Again!");
      }
    }
  }
  gnomes.forEach((o, i) => {
    if (o.isHidden) return;
    if (o.n === REST && !(i === HIM && isLast)) {
      const x = n.x + Math.floor(i / COLS) * ROW;
      const z = n.z + ((i % COLS) - (COLS - 1) / 2) * GAP;
      // From one step to the next with a little hop.
      const was = Math.hypot(x - o.x, z - o.z);
      const k = o.x === 0 && o.z === 0 ? 1 : 0.24;
      o.x += (x - o.x) * k;
      o.z += (z - o.z) * k;
      o.y = Math.min(3, was * 0.7);
      o.roll = ((n.foot ?? 0) - 0.5) * 0.24;
    } else if (o.n === FLYING) {
      o.v = (o.v ?? 0) + STEP;
      o.x += 52 * STEP;
      o.y = 4 + 46 * o.v - 40 * o.v * o.v;
      o.pitch = o.v * 9;
      if (i === HIM) return;
      if (o.v < 0.55)
        // Into whoever is standing behind.
        gnomes.forEach((p, j) => {
          if (p.n !== REST || j === HIM) return;
          if (Math.abs(p.x - o.x) > 4 || Math.abs(p.z - o.z) > 7) return;
          n.row = (n.row ?? 0) + 1;
          knock(r, p, n.row);
        });
      if (o.v < 1.15) return;
      o.isHidden = true;
      o.n = GONE;
      r.puff("party", o.x, 6, o.z, 8);
    }
  });

  // The last of them: here, there and everywhere.
  if (isLast) {
    if (!n.fastT) {
      n.fastT = STEP;
      n.fz = him.z;
      n.fway = 1;
      him.y = 0;
      r.say(SPACE.last);
      r.yell("Uh oh!");
      r.noise("yahoo");
    }
    n.fastT += STEP;
    const isPuffed = n.fastT > 12;
    if (isPuffed) r.say(SPACE.puffed);
    const pace = isPuffed ? 26 : Math.min(150, 50 + 42 * n.fastT);
    n.fz += n.fway * pace * STEP;
    if (Math.abs(n.fz) > SIDE) {
      n.fz = clamp(n.fz, -SIDE, SIDE);
      n.fway = -n.fway;
      r.noise("k-boop");
      r.puff("dust", him.x, 1, n.fz, 6);
    }
    him.z = n.fz;
    him.x += (70 + 16 * Math.sin(n.fastT * 2.3) - him.x) * 0.08;
    him.y = isPuffed ? 0 : 1 + Math.abs(Math.sin(n.fastT * 17));
    him.yaw = isPuffed
      ? Math.PI + 0.5 * Math.sin(n.fastT * 5)
      : (n.fway * Math.PI) / 2;
    him.roll = 0;
    him.pitch = isPuffed ? 0 : -0.35;
    if (!isPuffed && Math.floor(n.fastT * 20) % 2)
      r.puff("dust", him.x, 1, him.z - n.fway * 4, 1);
  }

  if (r.isHonk && !isOver) {
    const free = shots.find((o) => o.isHidden);
    if (free) {
      n.row = 0;
      Object.assign(free, { isHidden: false, x: d.x + 7, z: d.z, y: 3.4 });
      free.v = 0;
    }
  }
  for (const o of shots) {
    if (o.isHidden) continue;
    o.x += 118 * STEP;
    o.v = (o.v ?? 0) + STEP;
    o.size = 1 + 0.9 * o.v;
    o.roll = o.v * 9;
    if (o.x > 140) o.isHidden = true;
    for (const [i, p] of gnomes.entries()) {
      if (p.n !== REST || o.isHidden) continue;
      const wide = i === HIM && isLast ? 10 : 6.4;
      if (Math.abs(p.x - o.x) > 4.5 || Math.abs(p.z - o.z) > wide) continue;
      if (i === HIM && !isLast) {
        // He ducks, and pulls a face.
        r.noise("giggle");
        o.isHidden = true;
        r.puff("star", p.x, 8, p.z, 5);
        continue;
      }
      o.isHidden = true;
      knock(r, p, 0);
      if (i !== HIM) continue;
      Object.assign(n, { flyT: STEP, toX: 24, toY: 0 });
      n.toZ = clamp(d.z + (d.z > 0 ? -22 : 22), -SIDE, SIDE);
      r.noise("strike");
      r.noise("eek");
      r.puff("party", p.x, 8, p.z, 40);
      r.yell("Got him!");
    }
  }

  // Wellies, thrown the other way.
  n.bootT -= q.hasMoved ? STEP : 0;
  if (n.bootT <= 0 && left > 1 && !isOver) {
    n.bootT = 1.5 + r.roll();
    const free = boots.find((o) => o.isHidden);
    const rest = gnomes.filter((o, i) => o.n === REST && i !== HIM);
    const by = rest[Math.floor(r.roll() * rest.length)];
    if (free && by)
      Object.assign(free, { isHidden: false, x: by.x - 4, z: by.z, y: 3 });
  }
  for (const o of boots) {
    if (o.isHidden) continue;
    o.x -= 40 * STEP;
    o.pitch = (o.pitch ?? 0) + 7 * STEP;
    if (o.x < -16 || isOver) o.isHidden = true;
    if (Math.hypot(o.x - d.x, o.z - d.z) > 6 || n.stunT > 0 || isOver) continue;
    o.isHidden = true;
    n.stunT = 0.7;
    r.noise("bonk");
    r.puff("star", d.x, 6, d.z, 12);
    r.say(SPACE.boot);
  }

  if (him.n === REST) {
    // On his back.
    flag.x = him.x + 2.4;
    flag.z = him.z;
    flag.y = him.y + 3;
    flag.yaw = him.yaw ?? 0;
  } else if (flagFlies(r, 1, 26) && !flag.isOn) {
    flag.isOn = true;
    flag.size = 1;
    r.noise("boing", 1);
    r.puff("dust", flag.x, 1, flag.z, 14);
  }
}

export const space: Level = {
  id: "arcade-3",
  name: "Space in-car-ders",
  line: SPACE.line,
  won: SPACE.won,
  wonk: null,
  quick: 24,
  world,
  step,
  cam: ({ d, tall }) => ({
    eye: [-34 - 20 * tall, 66 + 44 * tall, d.z * (0.22 + 0.5 * tall)],
    at: [38 - 4 * tall, 0, d.z * (0.22 + 0.5 * tall)],
    fov: 56 + 6 * tall,
  }),
  bot({ q, d, world: w }) {
    const { flag, n } = q;
    if (flag?.isOn) return { x: flag.x, z: flag.z };
    const { gnomes } = partsOf(w);
    const rest = gnomes.filter((o, i) => o.n === REST && i !== HIM);
    const him = gnomes[HIM];
    const aim = rest[0] ?? him;
    const lead = rest[0]
      ? 0
      : ((n.fway ?? 0) *
          Math.min(150, 50 + 42 * (n.fastT ?? 0)) *
          (aim.x - d.x)) /
        118;
    const z = clamp(aim.z + lead, -SIDE, SIDE);
    const off = z - d.z;
    return {
      x: d.x,
      z,
      gas: clamp(Math.abs(off) / 8, 0.06, 1),
      isHonk: q.t % 0.3 < 0.02 && Math.abs(off) < 9,
    };
  },
};
