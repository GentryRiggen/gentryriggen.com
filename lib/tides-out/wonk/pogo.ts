import { G, roadAt, STEP, type Drive } from "../drive";
import { clamp, ease, TURN } from "../math";
import type { Play } from "../openplay";
import { girth } from "../toybox";
import { TOYS } from "../toys";
import {
  isBusy,
  letFall,
  offRocks,
  say,
  slideOn,
  spoutAt,
  tickDrive,
  turnBy,
} from "./air";
import type { WonkRule, WonkScene } from "./types";

/** On one enormous spring. She can't stand still. */
export const POGO = {
  /** Straight up, how fast: a hop, off somebody's head, and wound right up. */
  hop: 29,
  head: 50,
  low: 40,
  most: 98,
  /** Seconds on the ground; to wind it up; and as long as she can hold it. */
  touch: 0.14,
  wind: 0.85,
  held: 1.7,
  pace: 0.8,
} as const;

const KINDS = ["flip", "roll", "backflip"] as const;

export const pogo: WonkRule = {
  name: "Boing!",
  on: [
    "Boing! Your car is on a giant spring, and it can't stop!",
    "Hold turbo to squash the spring, then let go. Bye bye, ground!",
    "Boing, boing, boing! Try to land on somebody's head!",
  ],
  off: [
    "The spring has run out of spring.",
    "Phew! Is everybody else still going up and down?",
  ],
  // n.on: seconds on the ground, or -1; n.wind: how far it is wound up, 0 to
  // 1; n.flips: turns still to do; n.hop: how hard the last one was.
  step(w, { n }, drive) {
    const { d, input, stats, track } = w;
    if (isBusy(d)) return drive();
    const tell = say("pogo", d);
    const dt = STEP;
    const size = Math.max(0.6, stats.size ?? 1);
    tickDrive(d);
    const out: ReturnType<WonkRule["step"]> = [];
    n.on ??= d.isAir ? -1 : 0;
    n.wind ??= 0;
    n.count ??= 0;
    const jump = (up: number, isBig: boolean) => {
      d.vy = up;
      d.isAir = true;
      d.air = 0;
      n.on = -1;
      n.wind = 0;
      n.hop = up / POGO.most;
      if (!isBig) return;
      const g = G * (stats.weight ?? 1);
      const long = (2 * up) / g;
      const turns = up > 92 ? 3 : up > 78 ? 2 : up > 56 ? 1 : 0;
      n.count += 1;
      d.trick = KINDS[n.count % KINDS.length];
      d.turn = 0;
      d.turnV = 0;
      n.flips = turns;
      n.quick = (turns * TURN) / Math.max(0.6, long * 0.72);
    };

    d.isTurbo = false;
    if (n.on >= 0) {
      // Down on the spring.
      n.on += dt;
      const slow = 1 - ease(input.isTurbo ? 5 : 2, dt);
      d.vx *= slow;
      d.vz *= slow;
      if (input.gas > 0.05) turnBy(d, input.yaw, 3.4);
      if (input.isTurbo) {
        if (n.wind === 0) out.push(tell("wind"));
        n.wind = Math.min(1, n.wind + dt / POGO.wind);
      }
      if (n.wind > 0 ? !input.isTurbo || n.on > POGO.held : n.on > POGO.touch) {
        const big = n.wind;
        const up = big > 0 ? POGO.low + (POGO.most - POGO.low) * big : POGO.hop;
        const on = stats.top * input.gas * (big > 0 ? 1.05 : POGO.pace);
        d.vx = Math.cos(d.yaw) * on;
        d.vz = Math.sin(d.yaw) * on;
        jump(up, big > 0);
        out.push(tell(big > 0.4 ? "launch" : "boing", up / POGO.most));
      }
    } else {
      if (input.gas > 0.05) turnBy(d, input.yaw, 2.4);
      const on = stats.top * POGO.pace * input.gas;
      const k = ease(1.5, dt);
      d.vx += (Math.cos(d.yaw) * on - d.vx) * k;
      d.vz += (Math.sin(d.yaw) * on - d.vz) * k;
      d.vy -= G * (stats.weight ?? 1) * dt;
      d.air += dt;
      if (n.flips > 0 && d.air > 0.12) {
        // Over she goes, all by herself.
        const way = d.trick === "backflip" ? -1 : 1;
        d.turnV = way * n.quick;
        d.turn += d.turnV * dt;
        if (Math.abs(d.turn) >= n.flips * TURN) {
          out.push({
            kind: "trick",
            trick: d.trick,
            turns: n.flips,
            points: 100 * n.flips * n.flips,
            chain: 1,
          });
          n.flips = 0;
          d.turn = d.turnV = 0;
        }
      }
    }

    const x0 = d.x;
    const z0 = d.z;
    slideOn(d, track);
    out.push(...offRocks(d, track, size, 4));
    if (roadAt(track, d.x, d.z, d.y).wall) {
      d.x = x0;
      d.z = z0;
      d.vx *= -0.5;
      d.vz *= -0.5;
    }
    if (n.on < 0) d.y += d.vy * dt;
    const { hole } = track;
    if (
      hole &&
      Math.hypot(d.x - hole.x, d.z - hole.z) < hole.r - 1.5 &&
      d.y < track.ground(hole.x + hole.r + 6, hole.z) + 1.5
    ) {
      d.downT = 0;
      d.vy = -8;
      d.isAir = true;
      d.turn = d.turnV = 0;
      n.on = -1;
      n.flips = 0;
      out.push({ kind: "hole" });
      return out;
    }
    const spout = spoutAt(d, track, 7);
    if (spout) {
      jump(spout.up * 1.25, true);
      out.push({ kind: "spout", x: spout.x, z: spout.z });
    }
    if (d.vy < 0 && n.on < 0) {
      const head = hopOff(w);
      if (head) {
        jump(head, false);
        out.push(tell("head", 0.8));
      }
      for (const p of track.tramps ?? []) {
        const top = track.ground(p.x, p.z) + p.high;
        if (Math.hypot(d.x - p.x, d.z - p.z) > p.r || d.y > top + 0.6) continue;
        d.y = top;
        jump(92, true);
        out.push({ kind: "boing", n: 6 });
      }
    }
    const floor = landing(w);
    if (n.on >= 0) d.y = floor;
    else if (d.y <= floor) {
      d.y = floor;
      if (d.vy <= 0) {
        n.on = 0;
        n.wind = 0;
        n.flips = 0;
        d.turn = d.turnV = 0;
        const hard = clamp(-d.vy / 95, 0, 1);
        d.vy = 0;
        out.push({ kind: "land", hard: 0.5 * hard, air: 0 });
        out.push(tell("land", hard));
      }
    }
    d.isAir = n.on < 0;
    return out;
  },
  end: letFall,
};

/** Sand, a ramp, or the top of a rock. */
function landing({ d, track }: WonkScene): number {
  let { y } = roadAt(track, d.x, d.z, d.y);
  for (const s of track.solidsNear(d.x, d.z)) {
    const top = s.foot + s.h;
    if (
      top > y &&
      d.y > top - 4.2 &&
      Math.hypot(d.x - s.x, d.z - s.z) < s.r + 1
    )
      y = top;
  }
  return y;
}

/** Down on somebody's roof, or on a toy: how hard it throws her up, or 0. */
function hopOff({ d, play, roll, stats }: WonkScene): number {
  if (!play) return 0;
  const wide = 3.5 * Math.max(1, stats.size ?? 1);
  for (const { drive: q } of play.cruisers) {
    const over = d.y - q.y;
    if (over < 1 || over > 6.5 || q.ride) continue;
    if (Math.hypot(d.x - q.x, d.z - q.z) > wide + 4) continue;
    fling(q);
    return POGO.head;
  }
  return onToy(play, d, wide, roll) ? POGO.head * 0.88 : 0;
}
function fling(q: Drive): void {
  // Pushed down, then up they go after her.
  q.vy = 34;
  q.isAir = true;
  q.air = 0;
  q.turnV = 3;
}
function onToy(play: Play, d: Drive, wide: number, roll: () => number) {
  for (const s of play.sets) {
    // A row of dominoes is not to be spoiled.
    if (s.plan.kind === "dominoes") continue;
    const { x, z, r } = s.plan;
    if (s.t < 0 && Math.hypot(x - d.x, z - d.z) > r + 12) continue;
    for (const t of s.toys) {
      const top = t.y + TOYS[t.id].high / 2;
      if (d.y > top + 1.2 || d.y < top - 3) continue;
      if (Math.hypot(t.x - d.x, t.z - d.z) > girth(t.id) + wide * 0.7) continue;
      const a = roll() * TURN;
      t.isAwake = t.isMoved = true;
      t.still = 0;
      t.vx = Math.cos(a) * 22;
      t.vz = Math.sin(a) * 22;
      t.vy = 30;
      t.wx = 6 * Math.sin(a);
      t.wz = -6 * Math.cos(a);
      if (s.t < 0) s.t = 0;
      return true;
    }
  }
  return false;
}
