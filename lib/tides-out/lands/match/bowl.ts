import { STEP } from "../../drive";
import { clamp, dice, smooth, TURN, type Dice } from "../../math";
import type { Level } from "../types";
import { BOWL, saidIn } from "./words";
import {
  fling,
  here,
  place,
  type Bowl,
  type MatchWorld,
  type Pin,
} from "./world";

/**
 * She is the bowling ball. The pins can see her coming: they step aside, they
 * jump, and then they laugh so much that they forget to look.
 */
export const LANE = {
  /** She stays this near the middle; the wood is a little wider. */
  half: 14,
  pins: 158,
  pit: 208,
} as const;
const GAP = 8.6;
const BACK_S = 1.15;

const rack = (roll: Dice): Pin[] =>
  [0, 1, 2, 3].flatMap((row) =>
    Array.from({ length: row + 1 }, (_, i) => {
      const x = LANE.pins + row * GAP * 0.87;
      const z = (i - row / 2) * GAP;
      return {
        ...{ x, y: 0, z, x0: x, z0: z, vx: 0, vy: 0, vz: 0 },
        ...{ way: roll() * TURN, tip: 0, spin: 0, isHit: false },
      };
    })
  );

export const bowl: Level = {
  id: "match-3",
  name: "Right up your alley",
  line: BOWL.line,
  won: BOWL.won,
  says: saidIn(BOWL),
  wonk: null,
  quick: 15.5,
  world(seed) {
    const roll = dice(seed);
    const side = roll() < 0.5 ? -1 : 1;
    const bits: Bowl = { pins: rack(roll), go: 1, backT: -1, giggle: 0 };
    return place(
      {
        start: { x: 0, z: 0, yaw: 0 },
        half: 600,
        flat: 0,
        ice: () => 0.7,
        flag: { x: LANE.pins, z: 0 },
        gnome: { x: 26 + 88 * roll(), z: side * 13 },
      },
      { bowl: bits },
      {
        // Fat blown-up tubes down both sides, as for the little ones.
        edge: (x, z) =>
          Math.abs(z) > LANE.half || x < -16
            ? { x: Math.max(-16, x), z: clamp(z, -LANE.half, LANE.half) }
            : null,
      }
    );
  },
  cam({ d, world, tall }) {
    // Behind her, down the lane; and it stays to watch her go in.
    const { backT } = (world as MatchWorld).bowl!;
    const isDown = backT >= 0 && backT < BACK_S * 0.55;
    const x = isDown ? LANE.pit - 34 : d.x - 27 - 12 * tall;
    return {
      eye: [x, 13 + 5 * tall, d.z * 0.5],
      at: [x + 44, 5.5, d.z * 0.4],
      fov: 50 + 8 * tall,
      quick: 9,
    };
  },
  step(r) {
    const { q, d } = r;
    const { flag } = q;
    const w = here(r);
    const b = w.bowl!;
    if (!flag) return;
    flag.isOn = false;
    flag.size = 0.5;
    flag.yaw = TURN / 4;

    if (b.backT >= 0) {
      // Down the pit, round the pipe, and out where she began.
      const was = b.backT;
      b.backT += STEP;
      if (b.backT < BACK_S * 0.55) {
        d.vx *= 0.9;
        d.y = -9 * smooth(0, 0.3, b.backT);
      } else if (was < BACK_S * 0.55) {
        r.put(-12, 1, 0, 0);
        fling(d, 26, 0, 24);
        r.noise("burp");
        r.puff("dust", -12, 4, 0, 16);
        r.say(BOWL.back);
      }
      if (b.backT > BACK_S) b.backT = -1;
    } else if (d.x > LANE.pit && b.go < 3 && q.wonT < 0) {
      b.go = b.go === 1 ? 2 : 3;
      b.backT = 0;
      r.noise("gulp");
    }

    const isHere = b.backT < 0;
    // A ball that has got this far does not turn round.
    if (isHere && q.wonT < 0 && d.x > LANE.pins - 50 && !d.isAir) {
      d.vx = Math.max(d.vx, 44);
      if (Math.cos(d.yaw) < 0.5) d.yaw *= 0.8;
    }
    if (isHere && q.wonT < 0 && d.x > LANE.pins + 8) {
      // He breathes in.
      d.yaw *= 0.7;
      d.vx = Math.max(d.vx, 66);
      d.vz *= 0.9;
    }
    b.giggle += ((b.go === 3 ? 1 : 0) - b.giggle) * 0.03;
    if (b.go === 3 && isHere && d.x > 20) r.say(BOWL.giggle);
    for (const p of b.pins) {
      if (p.isHit) {
        p.vy -= 60 * STEP;
        p.x += p.vx * STEP;
        p.y += p.vy * STEP;
        p.z += p.vz * STEP;
        p.tip += p.spin * STEP;
        if (p.y < 1.4 && p.vy < 0) {
          p.y = 1.4;
          p.vy *= -0.45;
          p.vx *= 0.7;
          p.vz *= 0.7;
          p.spin *= 0.6;
          if (Math.abs(p.vy) < 5) {
            p.vy = 0;
            p.spin = 0;
            p.tip = TURN / 4 + Math.round(p.tip / (TURN / 2)) * (TURN / 2);
          }
        }
        continue;
      }
      const gap = p.x0 - d.x;
      let z = p.z0;
      let up = 0;
      if (isHere && b.go === 1 && gap < 62 && gap > -16) {
        // A step to the side. After you!
        const off = p.z0 - d.z;
        const by = Math.max(Math.abs(off), 11.5);
        const side = off || (p.way > TURN / 2 ? 1 : -1);
        z = d.z + Math.sign(side) * by;
        // No room there? The other side, then.
        if (Math.abs(z) > 21) z = d.z - Math.sign(side) * by;
        if (gap > 0) r.say(BOWL.part);
      }
      if (isHere && b.go === 2) {
        up = 19 * smooth(27, 9, gap) * smooth(-24, -7, gap);
        if (gap < 20 && gap > 0) r.say(BOWL.hop);
      }
      const go = clamp((z - p.z) * 9, -70, 70);
      p.z += go * STEP;
      p.y =
        up +
        (up > 0
          ? 0
          : 1.1 *
            Math.abs(Math.sin(go * 0.09 + q.t * 14)) *
            Math.min(1, Math.abs(go) / 12));
      p.tip = clamp(go * 0.006, -0.3, 0.3);
      if (b.go !== 3 || !isHere) continue;
      p.tip = b.giggle * 0.3 * Math.sin(q.t * 9 + p.way * 5);
      p.y = b.giggle * 0.8 * Math.abs(Math.sin(q.t * 13 + p.way * 3));
      if (Math.hypot(p.x - d.x, p.z - d.z) < 7.2) strike(b, d.x, d.z, r.roll);
    }
    const [head] = b.pins;
    if (head.isHit && q.wonT < 0) {
      r.noise("strike");
      r.noise("k-crack");
      r.yell("Strike!");
      r.puff("party", head.x, 8, head.z, 50);
      w.cheer = 1;
      r.win();
    }
    const isUp = q.wonT >= 0;
    // On its head like a hat; then up, and down on to hers.
    const u = Math.min(1, q.wonT / 1.1);
    flag.x = isUp ? head.x0 + (d.x - head.x0) * u : head.x;
    flag.z = isUp ? d.z * u : head.z;
    flag.y = isUp
      ? 9 + (d.y + 5 - 9) * u + 30 * 4 * u * (1 - u)
      : head.y + 8.7 * Math.cos(head.tip);
    const a = isUp ? TURN * 2 * u : -head.tip;
    flag.q = [Math.sin(a / 2), 0, 0, Math.cos(a / 2)];
  },
};

function strike(b: Bowl, x: number, z: number, roll: Dice): void {
  for (const p of b.pins) {
    if (p.isHit) continue;
    p.isHit = true;
    const a =
      Math.atan2(p.z0 - z, Math.max(4, p.x0 - x)) + (roll() - 0.5) * 0.9;
    const v = 34 + 42 * roll();
    p.vx = Math.cos(a) * v;
    p.vz = Math.sin(a) * v * 1.2;
    p.vy = 24 + 26 * roll();
    p.spin = (roll() < 0.5 ? -1 : 1) * (7 + 9 * roll());
    p.way = roll() * TURN;
  }
}
