import { STEP } from "../../drive";
import { clamp, dice, turnTo, TURN } from "../../math";
import type { Level } from "../types";
import { saidIn, SUMO } from "./words";
import { fling, here, place, type MatchWorld, type Sumo } from "./world";

/**
 * A very large duck, sulking, on a round mat. He gets bigger when he quacks.
 * Well then: so does she.
 */
export const MAT = { r: 37, high: 5 } as const;
/** How far round he is, at size 1. */
export const DUCK_R = 10.5;
const MOST = 3.5;
/** Big enough to be taken seriously; and once he has lost his temper. */
const ENOUGH = 2;
const PLENTY = 2.9;
/** He minds a little more each time he is bumped, horn or no horn. */
const needOf = (n: Record<string, number>) =>
  (n.isWild ? PLENTY : ENOUGH) - Math.min(1.7, (n.sore ?? 0) * 0.22);

export const sumo: Level = {
  id: "match-6",
  name: "Duck, duck, shove",
  line: SUMO.line,
  won: SUMO.won,
  says: saidIn(SUMO),
  wonk: null,
  quick: 9.5,
  world(seed) {
    const roll = dice(seed);
    const a = roll() * TURN;
    const from = 52 + 14 * roll();
    const bits: Sumo = {
      duck: {
        ...{ x: 9, y: MAT.high, z: 0, yaw: 0, size: 1.25 },
        ...{ quack: 0, wobble: 0, off: -1, pitch: 0 },
      },
      puff: 0,
    };
    return place(
      {
        start: { x: -25, z: 0, yaw: 0 },
        flat: 0,
        decks: [
          { x: 0, z: 0, long: MAT.r * 2, wide: 0, y: MAT.high, isRound: true },
        ],
        edge: 76,
        flag: { x: 9, z: 0 },
        gnome: { x: Math.cos(a) * from, z: Math.sin(a) * from },
      },
      { sumo: bits }
    );
  },
  cam({ d, world, tall }) {
    // From a good seat, up on the side: a cheaper one as they grow.
    const { duck } = (world as MatchWorld).sumo!;
    const big = duck.off < 0 ? Math.max(0, duck.size - 1.25) : 0;
    return {
      eye: [d.x * 0.3, 46 + 16 * tall + 14 * big, 80 + 46 * tall + 40 * big],
      at: [d.x * 0.3 + 2, 7, d.z * 0.3 - 2],
      fov: 46 + 4 * tall,
      quick: 5,
    };
  },
  step(r) {
    const { q, d } = r;
    const { n, flag } = q;
    const w = here(r);
    const { duck } = w.sumo!;
    if (!flag) return;
    const size = q.stats.size ?? 1;
    const need = needOf(n);
    n.waitT = Math.max(0, (n.waitT ?? 0) - STEP);
    duck.quack = Math.max(0, duck.quack - STEP);
    duck.wobble *= 0.95;
    // After a while of this he is rather tired, too.
    const late = Math.max(0, q.t - 20);
    if (late) n.sore = (n.sore ?? 0) + STEP * 0.3;

    if (duck.off >= 0) {
      gone(r, w.sumo!);
      return;
    }
    flag.isOn = false;
    // Hers goes in with a good honk, and out again, slowly.
    n.big ??= 1;
    if (r.isHonk && n.waitT <= 0) {
      n.waitT = 0.14;
      const was = n.big;
      n.big = Math.min(MOST, n.big + 0.34);
      n.honks = (n.honks ?? 0) + 1;
      r.noise("grow");
      r.puff("star", d.x, d.y + 6 * size, d.z, 8);
      if (n.honks === 1) r.say(SUMO.grow);
      if (was < need && n.big >= need) {
        if (n.isWild) r.say(SUMO.huge);
        r.yell("HONK!");
        duck.wobble = 1;
      }
    } else n.big = Math.max(1, n.big - STEP * 0.085);
    q.stats.size = size + (n.big - size) * 0.16;

    // He would like you to know that he is not looking.
    const way = Math.atan2(d.z - duck.z, d.x - duck.x);
    const isCross = (n.bumps ?? 0) > 0 || q.t > 3.2;
    const face = isCross ? way : way + Math.PI * 0.72;
    duck.yaw += clamp(turnTo(duck.yaw, face) * 4, -3, 3) * STEP;
    n.quackT = isCross ? (n.quackT ?? 0.55) - STEP : 0.55;
    if (n.quackT <= 0) {
      n.quackT = n.honks ? 4.5 : 3.1;
      duck.quack = 0.6;
      duck.size = Math.max(duck.size, Math.min(1.6, duck.size + 0.13));
      r.noise("honk", 1);
      r.yell("QUACK!");
      r.puff("star", duck.x + Math.cos(duck.yaw) * 12, 15, duck.z, 8);
      r.say(SUMO.quack);
    }

    const gap = Math.hypot(d.x - duck.x, d.z - duck.z);
    const near = DUCK_R * duck.size + 3.2 * size;
    const [cx, cz] = [Math.cos(way), Math.sin(way)];
    if (gap < near && d.y < 26) {
      const into = -(d.vx * cx + d.vz * cz);
      if (n.big >= need - 0.25) {
        // Now he knows about it.
        const go = Math.max(9 + Math.min(16, late * 0.7), into * 0.62);
        duck.x -= cx * go * STEP;
        duck.z -= cz * go * STEP;
        duck.wobble = Math.max(duck.wobble, 0.7);
        const k = Math.max(0, into - go);
        d.vx += cx * k;
        d.vz += cz * k;
        d.x = duck.x + cx * near;
        d.z = duck.z + cz * near;
        if (Math.floor(q.t * 7) !== Math.floor((q.t - STEP) * 7)) {
          r.noise("heave");
          r.puff("dust", duck.x, MAT.high + 1, duck.z, 6);
        }
        w.cheer = 1;
      } else {
        const v = clamp(into * 0.9, 24, 44);
        fling(d, cx * v, cz * v, 13);
        d.x = duck.x + cx * (near + 0.5);
        d.z = duck.z + cz * (near + 0.5);
        duck.wobble = 1;
        r.noise("boing", 0);
        r.noise("k-flop");
        n.bumps = (n.bumps ?? 0) + 1;
        // The indignity of it: she swells up a bit, too.
        n.sore = (n.sore ?? 0) + (n.bumps > 2 ? 1 : 0);
        n.big = Math.min(MOST, n.big + 0.16);
        if (!n.honks) r.say(SUMO.bump);
      }
    } else if (n.big < need - 0.25) {
      // Back to the middle he shuffles, as if nothing had happened.
      duck.x -= duck.x * 0.4 * STEP;
      duck.z -= duck.z * 0.4 * STEP;
    }
    duck.y = MAT.high;
    if (!n.isWild && Math.hypot(duck.x, duck.z) > 17) {
      // That does it.
      n.isWild = 1;
      n.quackT = 3.4;
      duck.quack = 1;
      duck.wobble = 1;
      r.noise("horn");
      r.noise("grow");
      r.yell("QUAAACK!");
      r.say(SUMO.more);
      r.puff("star", duck.x + cx * 14, 18, duck.z, 20);
      fling(d, cx * 52, cz * 52, 24);
    }
    if (n.isWild) duck.size += (2 - duck.size) * 0.05;
    if (Math.hypot(duck.x, duck.z) > MAT.r - 2) {
      duck.off = 0;
      n.a = Math.atan2(duck.z, duck.x);
      Object.assign(n, { ox: duck.x, oz: duck.z, was: duck.size });
      r.yell("Out!");
      r.noise("k-fall");
      r.noise("strike");
      r.puff("party", duck.x, 14, duck.z, 50);
      w.cheer = 1;
      r.win();
    }
    hat(r, w.sumo!);
  },
  bot({ q, d, world }) {
    const { duck } = (world as unknown as { sumo: Sumo }).sumo;
    const isBig = (q.n.big ?? 1) >= needOf(q.n) + 0.2;
    if ((q.n.bumps ?? 0) === 0) return { x: duck.x, z: duck.z };
    return isBig || Math.hypot(d.x - duck.x, d.z - duck.z) < 30
      ? { x: duck.x, z: duck.z, isHonk: !isBig && q.t % 0.3 < 0.02 }
      : { x: duck.x, z: duck.z, gas: 0.2, isHonk: q.t % 0.3 < 0.02 };
  },
};

/** The flag is on his head: he won't be needing it. */
function hat(r: Parameters<NonNullable<Level["step"]>>[0], s: Sumo): void {
  const { flag } = r.q;
  const { duck } = s;
  if (!flag) return;
  flag.x = duck.x + Math.cos(duck.yaw) * 2.6 * duck.size;
  flag.z = duck.z + Math.sin(duck.yaw) * 2.6 * duck.size;
  flag.y = duck.y + 18.6 * duck.size;
  flag.size = 0.6;
  flag.yaw = 0;
}

/** Over the edge; and then all the air comes out. */
function gone(r: Parameters<NonNullable<Level["step"]>>[0], s: Sumo): void {
  const { q, d } = r;
  const { n, flag } = q;
  const { duck } = s;
  const was = duck.off;
  duck.off += STEP;
  const t = duck.off;
  const [c, si] = [Math.cos(n.a), Math.sin(n.a)];
  if (t < 0.5) {
    duck.pitch = -1.5 * t;
    duck.x = n.ox + c * 26 * t;
    duck.z = n.oz + si * 26 * t;
    duck.y = MAT.high + 14 * t;
    hat(r, s);
    return;
  }
  if (was < 0.5) {
    r.noise("k-blow");
    r.noise("k-gurgle");
    Object.assign(n, { fx: flag?.x ?? 0, fy: flag?.y ?? 0, fz: flag?.z ?? 0 });
  }
  // Round and round over their heads, smaller and smaller.
  const u = Math.min(1, (t - 0.5) / 3);
  const a = n.a + u * 11;
  const far = 48 - 22 * u;
  const tall = 1 - (1 - u) ** 3;
  duck.x += (Math.cos(a) * far - duck.x) * 0.12;
  duck.z += (Math.sin(a) * far - duck.z) * 0.12;
  duck.y =
    MAT.high * u +
    12 +
    26 * Math.sin(u * Math.PI) +
    5 * Math.sin(t * 17) * (1 - u) -
    12 * tall ** 6;
  duck.yaw = a + 2 + Math.sin(t * 13);
  duck.pitch = (1 - u) * 1.6 * Math.sin(t * 9);
  duck.size = n.was + (0.28 - n.was) * Math.min(1, u * 1.15);
  if (u < 1 && Math.floor(t * 20) !== Math.floor(was * 20))
    r.puff("dust", duck.x, duck.y + 6 * duck.size, duck.z, 2);
  if (u >= 1 && !n.landed) {
    n.landed = 1;
    r.noise("k-mew");
    duck.y = MAT.high;
  }
  if (u >= 1) {
    duck.y = MAT.high;
    duck.pitch = 0;
  }
  // She has some to let out as well.
  if (t > 1.1) {
    n.big = Math.max(1, (n.big ?? 1) - STEP * 1.3);
    const size = q.stats.size ?? 1;
    q.stats.size = size + (n.big - size) * 0.2;
    if (!n.pff) {
      n.pff = 1;
      r.noise("burp");
    }
    if (n.big > 1.05)
      r.puff("dust", d.x - Math.cos(d.yaw) * 6, d.y + 3, d.z, 2);
  }
  if (!flag) return;
  // The flag comes down where it can be hers.
  const f = Math.min(1, (t - 0.5) / 1);
  flag.x = n.fx + (0 - n.fx) * f;
  flag.z = n.fz + (-14 - n.fz) * f;
  flag.y = n.fy + (MAT.high - n.fy) * f + 60 * f * (1 - f);
  flag.size = 0.6 + 0.4 * f;
}
