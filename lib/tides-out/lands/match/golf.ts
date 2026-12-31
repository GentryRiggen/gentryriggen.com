import { STEP } from "../../drive";
import { clamp, dice, smooth, turnTo, TURN } from "../../math";
import type { Level } from "../types";
import { GOLF, saidIn } from "./words";
import { fling, here, place, type Golf } from "./world";

/**
 * Crazy golf, looked at from above, as golf is. She is the ball, the windmill
 * has it in for her, and the hole belongs to a mole.
 */
export const COURSE = {
  /** The fairway goes up the picture: half as wide, and from here to here. */
  half: 21,
  from: 96,
  to: 9,
  /** Through the windmill. */
  door: 7.5,
  green: { x: 0, z: -70, r: 60 },
  hole: { x: 0, z: -72 },
} as const;
/** She is kept this far off the edges. */
const RIM = 4;
/** One sail in the way, this far either side of straight down. */
const SAIL = 0.36;
/** How long the mole keeps it up. */
const PUFFED_S = 7.5;

const inside = (x: number, z: number) => {
  const { half, from, to, door, green } = COURSE;
  const spots = [
    {
      x: clamp(x, RIM - half, half - RIM),
      z: clamp(z, to + RIM, from - RIM),
    },
    { x: clamp(x, -door + RIM, door - RIM), z: clamp(z, -16, to + 8) },
  ];
  const far = Math.hypot(x - green.x, z - green.z);
  const k = Math.min(1, (green.r - RIM) / Math.max(0.01, far));
  spots.push({
    x: green.x + (x - green.x) * k,
    z: green.z + (z - green.z) * k,
  });
  let best = spots[0];
  let least = Infinity;
  for (const s of spots) {
    const by = Math.hypot(s.x - x, s.z - z);
    if (by < least) [best, least] = [s, by];
  }
  return least < 0.01 ? null : best;
};

export const golf: Level = {
  id: "match-4",
  name: "Hole in one-ish",
  line: GOLF.line,
  won: GOLF.won,
  says: saidIn(GOLF),
  wonk: null,
  quick: 13,
  world(seed) {
    const roll = dice(seed);
    const k = roll();
    // In a corner of the fairway, or at the back of the green.
    const a = -0.25 * TURN + (roll() < 0.5 ? -1 : 1) * (0.5 + 0.7 * roll());
    const gnome =
      k < 0.4
        ? { x: (roll() < 0.5 ? -1 : 1) * 15, z: 24 + 40 * roll() }
        : { x: Math.cos(a) * 52, z: COURSE.green.z + Math.sin(a) * 52 };
    const bits: Golf = {
      sails: roll() * TURN,
      hole: { ...COURSE.hole, yaw: -TURN / 4, pace: 0 },
      mole: 0,
      heaps: [],
    };
    return place(
      {
        start: { x: 0, z: 84, yaw: -TURN / 4 },
        half: 300,
        flat: 0,
        flag: { ...COURSE.hole },
        gnome,
      },
      { golf: bits },
      { edge: inside }
    );
  },
  cam({ d, tall }) {
    const x = d.x * (0.55 + 0.4 * tall);
    // Farther off to begin with: there is a windmill to see.
    const far = smooth(44, 82, d.z);
    return {
      eye: [x, 92 + 34 * tall + 26 * far, d.z + 36 + 6 * tall],
      at: [x, 0, d.z - 14 - 22 * far],
      fov: 46 + 6 * tall,
      quick: 7,
    };
  },
  step(r) {
    const { q, d } = r;
    const { n, flag } = q;
    const w = here(r);
    const g = w.golf!;
    if (!flag) return;
    g.sails += STEP * 1.25;
    // Straight down is where the door is.
    const off = Math.abs(((g.sails % (TURN / 4)) + TURN / 4) % (TURN / 4));
    const isShut = Math.min(off, TURN / 4 - off) < SAIL;
    n.whackT = Math.max(0, (n.whackT ?? 0) - STEP);
    const isAt = Math.abs(d.x) < 10 && d.z > 8 && d.z < 21 && d.y < 9;
    // Twice is funny.
    if (isShut && isAt && d.vz < 4 && n.whackT <= 0 && (n.whacks ?? 0) < 2) {
      n.whackT = 0.8;
      n.whacks = (n.whacks ?? 0) + 1;
      fling(d, clamp(-d.x * 2 + (r.roll() - 0.5) * 24, -20, 20), 44, 17);
      r.noise("bonk", 0.9);
      r.noise("whoosh");
      r.puff("star", d.x, 6, d.z, 14);
      r.say(GOLF.whack);
      w.cheer = 0.7;
    }

    const { hole } = g;
    if (q.wonT >= 0) {
      swallow(r, hole);
      return;
    }
    const far = Math.hypot(d.x - hole.x, d.z - hole.z);
    if (!n.runT && far < 27) {
      n.runT = STEP;
      n.isNow = 1;
      r.noise("k-plug");
      r.say(GOLF.move);
    }
    // Near enough: nobody should have to go round and round it.
    if (n.runT && far < (n.runT > PUFFED_S ? 10.5 : 6.5)) r.win();
    if (n.runT) {
      n.runT += STEP;
      const t = n.runT;
      // Out it pops for a look, puffing, more and more often.
      const beat = t % 2.3;
      const isUp =
        t > PUFFED_S || (t > 1.2 && beat > 1.35 - Math.min(0.75, t * 0.06));
      g.mole += ((isUp ? 1 : 0) - g.mole) * 0.16;
      if (g.mole > 0.7) r.say(GOLF.mole);
      if (isUp && !n.isOut) r.noise("pop");
      n.isOut = isUp ? 1 : 0;
      // And then it has to sit down.
      const most =
        t > PUFFED_S ? 0 : isUp ? 3 : Math.max(12, 50 - (38 * t) / PUFFED_S);
      hole.pace += (most - hole.pace) * 0.1;
      const { green } = COURSE;
      const away = Math.atan2(hole.z - d.z, hole.x - d.x);
      const out = Math.hypot(hole.x - green.x, hole.z - green.z);
      const round = Math.atan2(hole.z - green.z, hole.x - green.x);
      const side = Math.sign(turnTo(round, away)) || 1;
      const want =
        out > 38
          ? round + side * (1.7 + (out - 38) * 0.08)
          : away + 0.5 * Math.sin(t * 3);
      hole.yaw += clamp(turnTo(hole.yaw, want) * 7, -7, 7) * STEP;
      hole.x += Math.cos(hole.yaw) * hole.pace * STEP;
      hole.z += Math.sin(hole.yaw) * hole.pace * STEP;
      const k = Math.hypot(hole.x - green.x, hole.z - green.z);
      if (k > 48) {
        hole.x = green.x + ((hole.x - green.x) * 48) / k;
        hole.z = green.z + ((hole.z - green.z) * 48) / k;
      }
      n.heapT = (n.heapT ?? 0) + (hole.pace * STEP) / 8;
      if (n.heapT > 1) {
        n.heapT = 0;
        g.heaps.push({ x: hole.x, z: hole.z, t: q.t });
        if (g.heaps.length > 16) g.heaps.shift();
        r.puff("dust", hole.x, 0.5, hole.z, 4);
        r.noise("dig");
      }
    }
    flag.x = hole.x;
    flag.z = hole.z;
    flag.y = 0;
    flag.size = 0.8;
    // It leans the way it is being taken.
    const lean = hole.pace * 0.006 * Math.sin(q.t * 16) + hole.pace * 0.004;
    flag.q = [
      -Math.sin(hole.yaw) * Math.sin(-lean / 2) * -1,
      0,
      Math.cos(hole.yaw) * Math.sin(-lean / 2),
      Math.cos(lean / 2),
    ];
  },
};

/** Down she goes; and up again, because the mole would like its hole back. */
function swallow(
  r: Parameters<NonNullable<Level["step"]>>[0],
  hole: Golf["hole"]
): void {
  const { q, d } = r;
  const { n, flag } = q;
  const t = q.wonT;
  (r.world as unknown as { golf: Golf }).golf.mole *= 0.9;
  hole.pace = 0;
  if (t < 0.95) {
    d.x += (hole.x - d.x) * 0.2;
    d.z += (hole.z - d.z) * 0.2;
    d.vx = d.vz = d.vy = 0;
    d.isAir = false;
    d.y = -16 * Math.min(1, Math.max(0, t - 0.1) / 0.3);
    if (!n.gulp && t > 0.12) {
      n.gulp = 1;
      r.noise("gulp");
      r.yell("Plop!");
    }
  } else if (!n.up) {
    n.up = 1;
    d.y = 0;
    fling(d, 0, 0, 38);
    d.turn = 0.01;
    r.noise("burp");
    r.puff("dust", hole.x, 1, hole.z, 26);
  }
  if (flag) {
    flag.q = undefined;
    // It is hers now: it stands beside, out of the way.
    flag.x = hole.x + 13 * Math.min(1, t * 2);
    flag.y = 14 * Math.max(0, Math.sin(Math.min(1, t * 2) * Math.PI));
  }
}
