import { STEP } from "../../drive";
import { clamp, dice, ease, fbm, smooth, TURN } from "../../math";
import { makePlace } from "../place";
import { about, standing, times, turned, type Quat, type V3 } from "../spin";
import type { LandRun, Level, Put, Thing } from "../types";
import { goat, withGoats, type Goat, type GoatWorld } from "./herd";
import { BALL, OOPS } from "./words";

/** She is the middle of a snowball, and it is all downhill. */
const FROM = -370;
const WALL = 196;
const END = 276;
const HALF = 34;
/** Big enough for the ice. */
const ENOUGH = 17;
const FALL = 0.2;
const shape = (x: number, z: number) =>
  -FALL * x +
  34 * smooth(HALF - 2, HALF + 40, Math.abs(z)) +
  2 * (fbm(x / 30, z / 30) - 0.5) +
  26 * smooth(FROM - 18, FROM - 44, x) +
  // Level at the bottom.
  FALL * Math.max(0, x - END + 30);

interface Stuck {
  o: Thing | Goat;
  /** Where on the ball, and how it is turned there. */
  at: V3;
  q: Quat;
  grows: number;
  sink: number;
  isUp: number;
}
interface BallWorld extends GoatWorld {
  stuck: Stuck[];
  q: Quat;
}
/** What it can pick up: how near, how much it grows by, how deep it sinks. */
const PICKS: Readonly<Record<string, readonly [number, number, number]>> = {
  villager: [2, 0.42, 0.8],
  pine: [2.4, 0.62, 1.5],
  pine2: [2.4, 0.62, 1.5],
  snowman: [2.6, 0.6, 1],
  chalet: [9, 2.6, 3],
  signpost: [2, 0.4, 1],
};
const HOUSE = 0.72;

export const snowball: Level = {
  id: "goat-1",
  name: "Snow joke",
  line: BALL.line,
  won: BALL.won,
  oops: OOPS,
  says: [BALL.chalet, BALL.tooSmall],
  wonk: null,
  quick: 15,
  world(seed) {
    const roll = dice(seed);
    const movers: Put[] = [
      { id: "snowball", x: FROM + 10, z: 0, size: 5 },
      { id: "chalet", x: 74, z: 0, yaw: 1.4, size: HOUSE },
    ];
    // In little crowds, now one side and now the other.
    let side = roll() < 0.5 ? -1 : 1;
    for (let x = FROM + 62; x < WALL - 26; x += 31) {
      side = -side;
      if (Math.abs(x - 74) < 24) continue;
      const mid = side * (5 + 15 * roll());
      const isTrees = roll() < 0.45;
      for (let i = 0; i < 3; i += 1)
        movers.push({
          id: isTrees
            ? i % 2
              ? "pine"
              : "pine2"
            : i === 1 && roll() < 0.4
              ? "snowman"
              : "villager",
          x: x + i * 7,
          z: clamp(mid + (roll() - 0.5) * 11, -28, 28),
          yaw: Math.PI + (roll() - 0.5),
          size: isTrees ? 0.62 + 0.2 * roll() : 1.15,
        });
    }
    movers.push({ id: "signpost", x: -200, z: -side * 22, yaw: 2.6 });
    for (let i = -3; i <= 3; i += 1)
      movers.push({
        id: "iceblock",
        x: WALL,
        z: i * 11.5,
        size: 1,
        n: i,
      });
    const gx = -190 + 320 * roll();
    const gz = (roll() < 0.5 ? -1 : 1) * (27 + 4 * roll());
    const goats = [
      goat(-120, 0, 14, 2.6, 1.2, 0),
      goat(20, 0, -17, 3, 1.2, 1),
      goat(74, 0, 0, 2.2, 1, 2),
    ];
    const w = makePlace({
      start: { x: FROM + 10, z: 0, yaw: 0 },
      shape,
      half: 418,
      cell: 5,
      movers,
      things: slopeTrees(roll, FROM - 20, END + 50, HALF + 9),
      flag: { x: END, z: 0 },
      gnome: { x: gx, z: gz },
      tune: "ice",
    });
    for (const g of goats) g.y = w.ground(g.x, g.z);
    goats[2].y += 14.4 * HOUSE;
    return withGoats(w, goats, {
      stuck: [],
      q: [0, 0, 0, 1],
    } as Partial<BallWorld>);
  },
  cam({ q, d, tall }) {
    const r = q.n.r ?? 5;
    const far = 24 + r * 2.3 + tall * (12 + r * 0.8);
    return {
      eye: [d.x - far, d.y + 11 + r * 2.5 + tall * 9, d.z * 0.72],
      at: [d.x + 20 + r, d.y + r * 0.5 - 2, d.z * 0.86],
      fov: 52 + 12 * tall,
    };
  },
  step(r) {
    const { q, d, input } = r;
    const world = r.world as BallWorld;
    const { n, flag, gnome } = q;
    const [ball, house] = world.movers;
    n.r ??= 5;
    n.want ??= 5;
    n.x ??= d.x;
    n.z ??= d.z;
    n.bare = 1;
    if (q.wonT >= 0) return burst(r, world);
    d.z = clamp(d.z, -HALF - 8, HALF + 8);
    // Downhill only.
    if (d.x < FROM + 4) {
      d.x = FROM + 4;
      d.vx = Math.max(0, d.vx);
    }
    const [dx, dz] = [d.x - n.x, d.z - n.z];
    n.x = d.x;
    n.z = d.z;
    const gone = Math.hypot(dx, dz);
    n.want += gone * 0.0085;
    n.r += (n.want - n.r) * ease(6, STEP);
    const R = n.r;
    q.stats = {
      top: 38 + R * 1.15,
      turbo: 1.28,
      grip: 4.6,
      slip: 0,
      drag: 0.5,
      size: 1,
      weight: 1,
    };
    // Nobody can stand still in one of these.
    if (q.hasMoved && input.gas < 0.2 && !d.isAir) d.vx += 16 * STEP;
    n.hidden = R > 7.4 ? 1 : 0;
    if (gone > 1e-5)
      world.q = times(about(dz, 0, -dx, gone / R), world.q) as Quat;
    const mid = { x: d.x, y: d.y + R * 0.94, z: d.z };
    Object.assign(ball, mid, { size: R, q: world.q });

    const stick = (
      o: Thing | Goat,
      [near, grows, sink]: readonly [number, number, number]
    ) => {
      if (o.isHidden || world.stuck.some((s) => s.o === o)) return;
      const far = Math.hypot(o.x - d.x, o.z - d.z);
      if (far > R * 0.88 + near || Math.abs(o.y - d.y) > 9 + R) return;
      const from = { x: o.x - mid.x, y: o.y + 1 - mid.y, z: o.z - mid.z };
      const l = Math.hypot(from.x, from.y, from.z) || 1;
      const up = { x: from.x / l, y: from.y / l, z: from.z / l };
      const [x, y, z, w] = world.q;
      const back: Quat = [-x, -y, -z, w];
      const local = turned(back, up);
      world.stuck.push({
        o,
        at: local,
        q: standing(local, { x: 0.3, y: 0.5, z: 0.8 }),
        grows,
        sink,
        isUp: 0,
      });
      n.want += grows;
      n.got = (n.got ?? 0) + 1;
      r.noise("pop");
      r.noise("pearl", Math.min(12, n.got));
      r.puff("dust", o.x, o.y + 3, o.z, 8);
      if (o === house) {
        r.noise("crunch");
        r.noise("eek");
        r.puff("dust", o.x, o.y + 5, o.z, 30);
        r.yell("Room service!");
        r.say(BALL.chalet);
      }
    };
    for (const o of world.movers) {
      const pick = PICKS[o.id];
      if (pick) stick(o, pick);
    }
    for (const g of world.goats) {
      // The one on the roof goes where the roof goes.
      if (g === world.goats[2]) continue;
      if (Math.abs(g.x - d.x) < R + 5) stick(g, [2, 0.5, 0.4]);
    }
    for (const s of world.stuck) carry(s, mid, R, world.q);
    const home = world.stuck.find((s) => s.o === house);
    if (home) {
      const up = turned(world.q, home.at);
      const roof = R - home.sink + 14.4 * HOUSE;
      Object.assign(world.goats[2], {
        x: mid.x + up.x * roof,
        y: mid.y + up.y * roof,
        z: mid.z + up.z * roof,
        q: times(world.q, home.q),
      });
    }

    ice(r, world, R);
    // The ball is bigger than she is: so is her reach.
    if (gnome && !gnome.isGot) {
      const far = Math.hypot(gnome.x - d.x, gnome.z - d.z);
      if (far < R + 3) Object.assign(gnome, { x: d.x, y: d.y, z: d.z });
    }
    if (flag && Math.hypot(flag.x - d.x, flag.z - d.z) < R + 1) r.win();
  },
};

function carry(s: Stuck, mid: V3, R: number, q: Quat): void {
  const up = turned(q, s.at);
  const k = R - s.sink;
  s.o.x = mid.x + up.x * k;
  s.o.y = mid.y + up.y * k;
  s.o.z = mid.z + up.z * k;
  s.o.q = times(q, s.q);
}

/** The wall of ice: through it, if she is big enough. */
function ice(r: LandRun, world: BallWorld, R: number): void {
  const { q, d } = r;
  const { n } = q;
  const blocks = world.movers.filter((o) => o.id === "iceblock");
  if (n.broke) {
    n.broke += STEP;
    for (const o of blocks) fall(world, o);
    return;
  }
  if (d.x + R * 0.9 < WALL - 4) return;
  if (R < ENOUGH && (n.hits ?? 0) < 1) {
    n.hits = 1;
    d.vx = -38;
    d.vy = 22;
    d.y += 0.4;
    d.isAir = true;
    d.air = 0;
    n.want += 1.4;
    r.noise("bigland");
    r.noise("ice");
    r.yell("Bonk!");
    r.say(BALL.tooSmall);
    r.puff("star", WALL - 5, d.y + R, d.z, 16);
    for (const o of blocks) o.x += 1.4 * Math.sin((o.n ?? 0) * 7);
    return;
  }
  n.broke = STEP;
  r.yell("Smash!");
  r.noise("shatter");
  r.noise("strike");
  r.puff("splash", WALL, d.y + 12, d.z, 60);
  r.puff("dust", WALL, d.y + 6, d.z, 40);
  for (const [i, o] of blocks.entries()) {
    const off = o.z - d.z;
    Object.assign(o, {
      v: 30 + 22 * Math.abs(Math.sin(i * 3.1)),
      wide: 1,
      n: 34 + 30 * Math.abs(Math.cos(i * 1.7)),
      roll: off * 0.02,
    });
  }
}
/** Up, over and down on the snow. */
function fall(world: BallWorld, o: Thing): void {
  const floor = world.ground(o.x, o.z) - 1;
  if (o.y <= floor && (o.v ?? 0) < 0) return;
  o.v = (o.v ?? 0) - 60 * STEP;
  o.y = Math.max(floor, o.y + o.v * STEP);
  o.x += (o.n ?? 0) * STEP;
  o.z += Math.sign(o.z || 1) * 16 * STEP;
  o.pitch = (o.pitch ?? 0) - 2.4 * STEP;
  o.roll = (o.roll ?? 0) + 1.3 * Math.sign(o.z || 1) * STEP;
}

/** There, and everything it ever picked up is put down again, all round. */
function burst(r: LandRun, world: BallWorld): void {
  const { q, d } = r;
  const { n } = q;
  const [ball, house] = world.movers;
  if (!n.burst) {
    n.burst = 1;
    n.hidden = 0;
    ball.isHidden = true;
    for (const o of world.movers) if (o.id === "iceblock") o.isHidden = true;
    r.noise("bigsplash");
    r.noise("flump");
    r.puff("dust", d.x, d.y + n.r, d.z, 60);
    r.puff("splash", d.x, d.y + n.r, d.z, 40);
    world.stuck.forEach((s, i) => {
      const isHouse = s.o === house;
      const a = isHouse ? 0.5 : (i / world.stuck.length) * TURN + 0.5;
      // Trees further out: they would be in the way of the party.
      const id = "id" in s.o ? s.o.id : "";
      const isTree = id.startsWith("pine") || id === "snowman";
      const far = isHouse ? 40 : isTree ? 48 + 5 * (i % 4) : 13 + 3 * (i % 3);
      const T = 0.75 + 0.12 * (i % 5);
      Object.assign(s, { t: 0, T, x0: s.o.x, y0: s.o.y, z0: s.o.z });
      Object.assign(s, {
        x1: d.x + Math.cos(a) * far,
        z1: d.z + Math.sin(a) * far,
        yaw: a + Math.PI,
      });
      s.o.q = undefined;
    });
  }
  for (const s of world.stuck as (Stuck & Record<string, number>)[]) {
    if (s.t >= s.T) continue;
    s.t += STEP;
    const u = Math.min(1, s.t / s.T);
    const { o } = s as Stuck;
    o.x = s.x0 + (s.x1 - s.x0) * u;
    o.z = s.z0 + (s.z1 - s.z0) * u;
    const to = world.ground(s.x1, s.z1);
    o.y = s.y0 + (to - s.y0) * u + 60 * u * (1 - u);
    o.yaw = s.yaw;
    o.pitch = TURN * (1 - u);
    if (u === 1) o.pitch = 0;
  }
  // And one on top of her, still chewing.
  const top = world.goats[2];
  top.q = undefined;
  Object.assign(top, {
    x: d.x - Math.cos(d.yaw) * 1,
    y: d.y + 5.6 + 16 * Math.max(0, 0.8 - q.wonT),
    z: d.z - Math.sin(d.yaw) * 1,
    yaw: d.yaw + 1.2,
    pitch: 0,
  });
}

/** Pines up both banks of a run. */
export function slopeTrees(
  roll: () => number,
  from: number,
  to: number,
  half: number,
  every = 9,
  mid: (x: number) => number = () => 0
): Put[] {
  const out: Put[] = [];
  for (let x = from; x < to; x += every)
    for (const side of [-1, 1]) {
      if (roll() < 0.22) continue;
      const size = 0.9 + 0.7 * roll();
      const px = x + roll() * 6;
      out.push({
        id: roll() < 0.5 ? "pine" : "pine2",
        x: px,
        z: mid(px) + side * (half + 5 + 30 * roll() ** 1.5),
        yaw: roll() * TURN,
        size,
      });
    }
  return out;
}
