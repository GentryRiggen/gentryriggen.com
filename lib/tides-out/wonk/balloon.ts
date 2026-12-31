import { STEP } from "../drive";
import { ease, lerp, smooth } from "../math";
import {
  isBusy,
  letFall,
  say,
  slideOn,
  spoutAt,
  tickDrive,
  topAt,
  turnBy,
} from "./air";
import type { WonkRule } from "./types";

/** Blown up like a balloon: up she bobs, till somebody lets the air out. */
export const BALLOON = {
  float: 7,
  bob: 2.2,
  pace: 0.72,
  /** Seconds to blow up, to go whizzing about, and to lie there flat. */
  fill: 1.5,
  whizz: 2.4,
  flat: 1.05,
  /** Seconds between hiccups, from and to. */
  hic: [1.5, 3.4],
  hop: 21,
} as const;

/** What she is doing (`n.mode`). */
export const PUFF = 0;
export const WHIZZ = 1;
export const DROP = 2;
export const FLAT = 3;

export const balloon: WonkRule = {
  name: "Hiccups!",
  on: [
    "Uh oh. Your car has swallowed a balloon!",
    "Hic! Your car has the hiccups. Whatever you do, don't press turbo!",
    "Your car is full of air! It would be very silly to let it all out.",
  ],
  off: ["Hic! All better now.", "Pop! Somebody pat that car on the back."],
  // n.air: how full, 0 to 1; n.m: seconds in this mode; n.hicT: till the
  // next hiccup; n.pulse: one just now; n.spin: round and round she goes.
  show(_d, { n }) {
    n.air = 1;
  },
  step(w, { n }, drive) {
    const { d, input, stats, track, roll } = w;
    if (isBusy(d)) return drive();
    const tell = say("balloon", d);
    const dt = STEP;
    const size = Math.max(1, stats.size ?? 1);
    tickDrive(d);
    const out: ReturnType<WonkRule["step"]> = [];
    n.mode ??= PUFF;
    n.m = (n.m ?? 0) + dt;
    n.air ??= 0;
    n.hicT = (n.hicT ?? 1.7) - dt;
    n.pulse = (n.pulse ?? 0) * (1 - ease(6, dt));
    n.spin ??= 0;
    const to = (mode: number) => {
      n.mode = mode;
      n.m = 0;
    };
    const go = (pace: number, rate: number) => {
      d.vx += (Math.cos(d.yaw) * pace - d.vx) * ease(rate, dt);
      d.vz += (Math.sin(d.yaw) * pace - d.vz) * ease(rate, dt);
    };
    const floor = Math.max(
      topAt(track, d.x, d.z, 3 * size),
      topAt(track, d.x + d.vx * 0.4, d.z + d.vz * 0.4, 3 * size)
    );
    d.isTurbo = n.mode === WHIZZ;

    if (n.mode === PUFF) {
      n.air = Math.min(1, n.air + dt / BALLOON.fill);
      n.spin = 0;
      if (input.gas > 0.05) turnBy(d, input.yaw, 2.1);
      go(stats.top * BALLOON.pace * input.gas, 1.5);
      const rest =
        floor +
        (BALLOON.float * smooth(0.1, 0.9, n.air) +
          BALLOON.bob * Math.sin(d.t * 1.7) * n.air) *
          size;
      const gap = rest - d.y;
      // Slowly up, slowly down; quicker if there is a rock coming.
      const up = gap > 5 ? Math.min(60, gap * 4) : gap * 1.7;
      d.vy += (up - d.vy) * ease(gap > 5 ? 7 : 2.4, dt);
      if (n.hicT <= 0 && n.air > 0.7) {
        n.hicT = lerp(BALLOON.hic[0], BALLOON.hic[1], roll());
        n.pulse = 1;
        d.vy = BALLOON.hop;
        d.yaw += (roll() - 0.5) * 0.7;
        out.push(tell("hic", roll()));
      }
      if (input.isTurbo && n.air > 0.55) {
        to(WHIZZ);
        n.way = roll() < 0.5 ? -1 : 1;
        d.vy = 26;
        out.push(tell("whizz", n.air));
      }
    } else if (n.mode === WHIZZ) {
      const k = n.m / BALLOON.whizz;
      n.air = Math.max(0, 1 - k);
      if (input.gas > 0.05) turnBy(d, input.yaw, 2.6);
      // Round and round, faster as there is less of her.
      const quick = 7 + 8 * k;
      n.spin += quick * n.way * dt;
      const wild = 44 * (1 - 0.35 * k);
      const side = wild * Math.cos(n.spin) * n.way;
      const on = stats.top * (1.25 - 0.45 * k) + 26 * Math.cos(n.m * 5.3);
      d.vx = Math.cos(d.yaw) * on - Math.sin(d.yaw) * side;
      d.vz = Math.sin(d.yaw) * on + Math.cos(d.yaw) * side;
      const high = d.y - floor;
      d.vy =
        wild * Math.sin(n.spin) +
        16 * (1 - k) -
        24 * smooth(26, 46, high) +
        (high < 5 ? 34 : 0);
      if (k >= 1) {
        to(DROP);
        d.vy = 6;
        out.push(tell("empty"));
      }
    } else if (n.mode === DROP) {
      // Down like a wet sock.
      n.air = 0;
      d.vy = Math.max(-34, d.vy - 62 * dt);
      const sway = 15 * Math.cos(n.m * 5);
      go(9, 2.2);
      d.vx -= Math.sin(d.yaw) * sway * dt * 6;
      d.vz += Math.cos(d.yaw) * sway * dt * 6;
      n.spin *= 1 - ease(5, dt);
    } else {
      d.vx *= 1 - ease(5, dt);
      d.vz *= 1 - ease(5, dt);
      if (n.m > BALLOON.flat) {
        to(PUFF);
        n.hicT = 1.9;
        d.vy = 20;
        out.push(tell("pop"));
      }
    }
    if (n.mode !== FLAT && spoutAt(d, track, 30)) {
      d.vy = 60;
      out.push({ kind: "spout", x: d.x, z: d.z });
    }
    slideOn(d, track);
    d.y += d.vy * dt;
    // Flat on whatever is there: a rock will do.
    const here = n.mode === DROP ? topAt(track, d.x, d.z, 0) : -1e9;
    const low = Math.max(track.ground(d.x, d.z), here);
    if (n.mode === FLAT) {
      d.y = topAt(track, d.x, d.z, 0);
      d.vy = 0;
    } else if (d.y <= low) {
      d.y = low;
      if (n.mode === DROP) {
        to(FLAT);
        d.vy = 0;
        out.push(tell("splat", 1));
      } else d.vy = Math.max(d.vy, 6);
    }
    d.isAir = n.mode !== FLAT;
    d.air = d.isAir ? d.air + dt : 0;
    return out;
  },
  end: letFall,
};
