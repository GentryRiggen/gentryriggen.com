import { STEP, type Drive } from "../../drive";
import { clamp, dice, turnTo, TURN } from "../../math";
import { about } from "../spin";
import type { LandRun, Level, Put, Thing } from "../types";
import { makeFair, showOf } from "./kit";
import type { DodgeShow } from "./shows";
import { DODGE as WORDS, saidIn } from "./words";

/** Dodge 'em: from straight above. Bump the one who has it; and then
 *  everybody wants to bump her. */
export const RINK = { x: 66, z: 42 } as const;
/** The way out, at the right. */
export const GATE = 11;
const CAR = 4.6;
/** Hers and theirs, side by side. */
const TOUCH = 8.6;
/** Bumped this often, she is let off. */
const LOST_MOST = 2;
/** Knocked off one roof and onto another, before it is hers. */
const PASSES = 2;

interface Dodgem extends Thing {
  vx?: number;
  vz?: number;
}

export const dodge: Level = {
  id: "fair-2",
  name: "Dodge this",
  line: WORDS.line,
  won: WORDS.won,
  says: saidIn(WORDS),
  wonk: null,
  quick: 14,
  cam({ d, tall }) {
    // A tall screen sees a strip of it, so it goes along with her.
    const x = d.x * (0.12 + 0.5 * tall);
    const z = d.z * 0.12;
    return {
      eye: [x, 108 + tall * 96, z + 26 + tall * 8],
      at: [x, 0, z + 1],
      quick: 5,
    };
  },
  world(seed) {
    const roll = dice(seed);
    const movers: Put[] = Array.from({ length: 8 }, (_, i) => ({
      id: i === 0 ? "dodgemx" : `dodgem${1 + (i % 3)}`,
      x: i === 0 ? 22 : -14 + ((i * 23) % 70),
      z: i === 0 ? (roll() - 0.5) * 34 : (i % 2 ? -1 : 1) * (12 + 22 * roll()),
      yaw: roll() * TURN,
      n: roll() * TURN,
      v: 0,
    }));
    const g = Math.floor(roll() * 4);
    const show: DodgeShow = { kind: "dodge", isOpen: false, holder: 0 };
    const w = makeFair({
      show,
      start: { x: -48, z: 0, yaw: 0 },
      shape: () => 0,
      half: 200,
      cell: 8,
      movers,
      flag: { x: 22, z: 0 },
      gnome: {
        x: (g % 2 ? 1 : -1) * (RINK.x - 7) - 4 * roll(),
        z: (g < 2 ? 1 : -1) * (RINK.z - 6) + (g < 2 ? -4 : 4) * roll(),
      },
      tune: "wrecks",
    });
    w.edge = (x, z) => {
      const isWay = show.isOpen && Math.abs(z) < GATE - 2;
      const at = {
        x: clamp(x, 4 - RINK.x, isWay || x > RINK.x ? 104 : RINK.x - 4),
        z:
          x > RINK.x - 4
            ? clamp(z, 3 - GATE, GATE - 3)
            : clamp(z, 4 - RINK.z, RINK.z - 4),
      };
      return at.x === x && at.z === z ? null : at;
    };
    return w;
  },
  step(r) {
    const { q, d, world } = r;
    const { n, flag } = q;
    const show = showOf(world, "dodge");
    const cars = world.movers as Dodgem[];
    if (!flag) return;
    flag.isOn = false;
    flag.size = 0.7;
    n.safe = Math.max(0, (n.safe ?? 0) - STEP);
    n.since = (n.since ?? 9) + STEP;
    n.held = q.hasMoved && !n.fly ? (n.held ?? 0) + STEP : 0;
    const isWon = q.wonT >= 0;
    cars.forEach((o, i) => {
      if (!q.hasMoved) return;
      o.v = Math.max(0, (o.v ?? 0) - STEP);
      steer(o, i, r, show, isWon);
    });
    // Off each other, off the walls, and off her.
    for (let i = 0; i < cars.length; i += 1) {
      const a = cars[i];
      for (let j = i + 1; j < cars.length; j += 1) knock(r, a, cars[j]);
      const isWay = show.isOpen && Math.abs(a.z) < GATE - 3 && isWon;
      const top = isWay ? 90 : RINK.x - CAR;
      if (Math.abs(a.x) > RINK.x - CAR && !(isWay && a.x > 0 && a.x < top))
        a.vx = -0.7 * (a.vx ?? 0);
      if (Math.abs(a.z) > RINK.z - CAR) a.vz = -0.7 * (a.vz ?? 0);
      a.x = clamp(a.x, CAR - RINK.x, Math.max(top, 0));
      a.z = clamp(a.z, CAR - RINK.z, RINK.z - CAR);
      if (!isWon) meet(r, show, a, i, d);
    }
    hold(r, show);
    if (show.holder < 0 && d.x > RINK.x + 9) {
      r.win();
      if (!n.pile) {
        n.pile = 1;
        r.noise("strike");
        r.puff("star", RINK.x - 4, 5, 0, 50);
      }
    }
  },
  bot({ d, world }) {
    const show = showOf(world, "dodge");
    if (show.holder >= 0) {
      const o = world.movers[show.holder];
      return { x: o.x, z: o.z };
    }
    const isLined = Math.abs(d.z) < 6 || d.x > RINK.x;
    return { x: isLined ? 100 : RINK.x - 16, z: 0 };
  },
};

function steer(
  o: Dodgem,
  i: number,
  r: LandRun,
  show: DodgeShow,
  isWon: boolean
): void {
  const { d, q } = r;
  const dx = d.x - o.x;
  const dz = d.z - o.z;
  const far = Math.hypot(dx, dz);
  let to = (o.n ?? 0) + 1.4 * Math.sin(q.t * 0.55 + i * 2.1);
  let pace = 22;
  if (i === show.holder) {
    // Away from her, and not into a corner.
    const x = -dx / far - o.x / 70;
    const z = -dz / far - o.z / 38;
    const side = Math.sin(q.t * 1.3) > 0 ? 0.5 : -0.5;
    to = Math.atan2(z + side * x, x - side * z);
    // Quick at first, and then out of puff: nobody is chased for long.
    const puff = clamp(((q.n.held ?? 0) - 1.5) / 4, 0, 1);
    pace = far < 40 ? 33 - 21 * puff : 18 - 6 * puff;
  } else if (show.holder < 0) {
    // At her, all of them: some straight, some for where she will be.
    const lead = (i % 3) * 0.28;
    to = Math.atan2(dz + d.vz * lead, dx + d.vx * lead);
    pace = isWon ? 46 : 27 + (i % 3) * 3;
    if ((q.n.safe ?? 0) > 0) pace = 3;
  } else if (Math.hypot(o.x, o.z * 1.6) > 52) to = Math.atan2(-o.z, -o.x);
  // Knocked silly: round and round for a bit.
  if ((o.v ?? 0) > 0) {
    o.yaw = (o.yaw ?? 0) + STEP * 11 * (o.v ?? 0);
    o.vx = (o.vx ?? 0) * 0.965;
    o.vz = (o.vz ?? 0) * 0.965;
  } else {
    o.yaw = (o.yaw ?? 0) + clamp(turnTo(o.yaw ?? 0, to), -1, 1) * 4.4 * STEP;
    const k = 0.06;
    o.vx = (o.vx ?? 0) + (Math.cos(o.yaw) * pace - (o.vx ?? 0)) * k;
    o.vz = (o.vz ?? 0) + (Math.sin(o.yaw) * pace - (o.vz ?? 0)) * k;
  }
  o.x += (o.vx ?? 0) * STEP;
  o.z += (o.vz ?? 0) * STEP;
  o.y = Math.max(0, o.y - STEP * 9);
}

function knock(r: LandRun, a: Dodgem, b: Dodgem): void {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const far = Math.max(0.01, Math.hypot(dx, dz));
  if (far > TOUCH) return;
  const [nx, nz] = [dx / far, dz / far];
  const by = (TOUCH - far) / 2;
  a.x -= nx * by;
  a.z -= nz * by;
  b.x += nx * by;
  b.z += nz * by;
  const into =
    ((a.vx ?? 0) - (b.vx ?? 0)) * nx + ((a.vz ?? 0) - (b.vz ?? 0)) * nz;
  if (into <= 0) return;
  for (const [o, s] of [
    [a, -1],
    [b, 1],
  ] as const) {
    o.vx = (o.vx ?? 0) + s * nx * into * 0.95;
    o.vz = (o.vz ?? 0) + s * nz * into * 0.95;
  }
  const { n } = r.q;
  if (into > 14 && r.q.t - (n.bonk ?? -9) > 0.5) {
    n.bonk = r.q.t;
    r.noise("bonk", 0.3);
    r.puff("star", a.x + nx * CAR, 3, a.z + nz * CAR, 5);
  }
}

/** She and one of them. */
function meet(
  r: LandRun,
  show: DodgeShow,
  o: Dodgem,
  i: number,
  d: Drive
): void {
  const { n } = r.q;
  const dx = o.x - d.x;
  const dz = o.z - d.z;
  const far = Math.max(0.01, Math.hypot(dx, dz));
  // The one she is after is easily bumped.
  const reach = i === show.holder ? TOUCH + 2.5 : TOUCH;
  if (far > reach || d.y > 8) return;
  const [nx, nz] = [dx / far, dz / far];
  o.x = d.x + nx * Math.max(far, TOUCH);
  o.z = d.z + nz * Math.max(far, TOUCH);
  const into = (d.vx - (o.vx ?? 0)) * nx + (d.vz - (o.vz ?? 0)) * nz;
  if (into <= (i === show.holder ? -6 : 2)) return;
  o.vx = (o.vx ?? 0) + nx * into * 1.25;
  o.vz = (o.vz ?? 0) + nz * into * 1.25;
  o.v = Math.min(1.2, 0.3 + into / 50);
  o.y = Math.min(3, into / 16);
  d.vx -= nx * into * 0.7;
  d.vz -= nz * into * 0.7;
  if (n.since > 0.3) {
    r.noise("bonk", Math.min(1, into / 50));
    r.puff("star", d.x + nx * 4, 4, d.z + nz * 4, 14);
  }
  if (n.since < 0.8) return;
  n.since = 0;
  if (show.holder === i && (n.passed ?? 0) < PASSES) {
    // Up it goes, and down on whoever is furthest off.
    n.passed = (n.passed ?? 0) + 1;
    let far = 0;
    r.world.movers.forEach((c, k) => {
      const off = Math.hypot(c.x - d.x, c.z - d.z);
      if (k === i || off < far) return;
      far = off;
      show.holder = k;
    });
    Object.assign(n, { fly: STEP, fx: o.x, fz: o.z });
    r.say(WORDS.pass);
    r.noise("boing", 2);
  } else if (show.holder === i) {
    show.holder = -1;
    Object.assign(n, { fly: STEP, fx: o.x, fz: o.z, safe: 1.5 });
    if (!show.isOpen) {
      show.isOpen = true;
      r.say(WORDS.yours);
      r.noise("horn");
    }
    r.yell("Bump!");
  } else if (show.holder < 0 && !n.safe && (n.lost ?? 0) < LOST_MOST) {
    n.lost = (n.lost ?? 0) + 1;
    show.holder = i;
    Object.assign(n, { fly: STEP, fx: d.x, fz: d.z });
    r.say(WORDS.lost);
    r.noise("boing", 2);
  }
}

/** The flag: on somebody's pole, or in the air between two of them. */
function hold({ q, d, world }: LandRun, show: DodgeShow): void {
  const { flag, n } = q;
  if (!flag) return;
  const o = show.holder < 0 ? null : world.movers[show.holder];
  const to = o
    ? { x: o.x, y: o.y + 6, z: o.z, yaw: o.yaw ?? 0 }
    : { x: d.x, y: d.y + 5, z: d.z, yaw: d.yaw };
  // Always the way it is seen from up there, and not the pole's end on.
  const lean = about(1, 0, 0, -1.05);
  flag.q = lean;
  if (!n.fly) {
    Object.assign(flag, to);
    return;
  }
  n.fly += STEP;
  const u = Math.min(1, n.fly / 0.55);
  flag.x = n.fx + (to.x - n.fx) * u;
  flag.z = n.fz + (to.z - n.fz) * u;
  flag.y = to.y + 60 * u * (1 - u);
  if (u >= 1) n.fly = 0;
}
