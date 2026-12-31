import { paceOf, STEP, type DriveEvent } from "../drive";
import { clamp, turnTo } from "../math";
import type { WonkEvent, WonkRule } from "./types";

/**
 * Hopelessly slow, on a trail of slime. TURBO: into the shell, a moment's
 * quiet, and off it goes like a pinball, quicker off everything it hits.
 */
export const CRAWL = 14;
export const SHUT_S = 0.24;
const GO = 104;
const MOST = 132;
/** Seconds a full tank spins for, and to fill it. */
const SPIN_S = 5.5;
const FILL_S = 3;
/** Even a tap is a proper go. */
const LEAST_S = 0.9;

export const snail: WonkRule = {
  name: "S-car-go!",
  on: [
    "You're a snail. Snails are sooo slow. Unless you press TURBO!",
    "S-car-go! Slow, slimy, and full of surprises.",
    "Somebody put your car in a shell. Hold TURBO!",
  ],
  off: [
    "No more snail. Who's going to clean up all this slime?",
    "The snail has gone home. It lives very close by.",
  ],
  step(w, state, drive) {
    const { d, input, stats } = w;
    const { n } = state;
    const events: (DriveEvent | WonkEvent)[] = [];
    const tell = (what: string, hard = 1) =>
      events.push({
        kind: "wonk",
        id: "snail",
        what,
        x: d.x,
        y: d.y,
        z: d.z,
        hard,
      });
    n.spin ??= 0;
    n.shut ??= 0;
    n.creep ??= 0;
    n.row ??= 0;
    n.quiet = (n.quiet ?? 9) + STEP;
    n.dizzy = Math.max(0, (n.dizzy ?? 0) - STEP);
    n.out = (n.out ?? 9) + STEP;
    const isNew = input.isTurbo && !n.held;
    n.held = input.isTurbo ? 1 : 0;
    const isAway = d.ride !== null || d.downT >= 0;

    if (!n.spin) {
      d.tank = Math.min(1, d.tank + STEP / FILL_S);
      if (isNew && d.tank > 0.2 && !isAway) {
        n.spin = 1;
        n.shut = 0;
        n.row = 0;
        n.dizzy = 0;
        tell("in");
      }
    }
    if (!n.spin || isAway) {
      // Stretch, and catch up, and stretch: that is how they walk.
      const pull = 0.55 + 0.9 * Math.abs(Math.sin(n.creep * Math.PI));
      events.push(
        ...drive(
          { ...input, isTurbo: false },
          { ...stats, top: CRAWL * pull, grip: 9, slip: 0.3, drag: 0.12 }
        )
      );
      const was = Math.floor(n.creep);
      if (!d.isAir) n.creep += (Math.min(20, paceOf(d)) / 11) * STEP;
      if (Math.floor(n.creep) !== was) tell("squelch", 0.6);
      return events;
    }

    const kick = n.shut < SHUT_S;
    n.shut += STEP;
    if (n.shut < SHUT_S) {
      // Not a sound. Then...
      d.vx *= 0.9;
      d.vz *= 0.9;
      events.push(...drive({ yaw: d.yaw, gas: 0, isTurbo: false }));
      return events;
    }
    if (kick) {
      if (input.gas > 0.3) d.yaw = input.yaw;
      d.vx = Math.cos(d.yaw) * GO;
      d.vz = Math.sin(d.yaw) * GO;
      tell("go");
    }
    d.tank = Math.max(0, d.tank - STEP / SPIN_S);
    const way = paceOf(d) > 1 ? Math.atan2(d.vz, d.vx) : d.yaw;
    d.yaw = way;
    // Off something: it goes where it goes, for a bit.
    n.loose = Math.max(0, (n.loose ?? 0) - STEP);
    const by =
      input.gas > 0.1 && !n.loose
        ? clamp(turnTo(way, input.yaw), -0.7, 0.7)
        : 0;
    const { vx, vz } = d;
    const driven = drive(
      { yaw: way + by, gas: 1, isTurbo: false },
      { ...stats, top: 118, grip: 4, slip: 0.4, drag: 0.1 }
    );
    events.push(...driven.filter((e) => e.kind !== "bump"));
    if (d.sinceBump === 0 && d.ride === null) {
      const ax = d.vx - vx;
      const az = d.vz - vz;
      const l = Math.hypot(ax, az);
      if (l > 6) {
        const nx = ax / l;
        const nz = az / l;
        const into = Math.min(0, vx * nx + vz * nz);
        let bx = vx - 2 * into * nx;
        let bz = vz - 2 * into * nz;
        const fast = Math.max(1, Math.hypot(bx, bz));
        const go = clamp(fast * 1.06, 96, MOST) / fast;
        bx *= go;
        bz *= go;
        d.vx = bx;
        d.vz = bz;
        d.yaw = Math.atan2(bz, bx);
        n.loose = 0.35;
        n.row = n.quiet < 1.6 ? n.row + 1 : 0;
        n.quiet = 0;
        if (!d.isAir) {
          d.vy = 13;
          d.isAir = true;
          d.air = 0;
        }
        tell("ping", Math.min(1, n.row / 8));
      }
    }
    if (
      d.tank <= 0 ||
      (!input.isTurbo && n.shut > LEAST_S + SHUT_S) ||
      d.dizzy > 0
    ) {
      n.spin = 0;
      n.out = 0;
      n.dizzy = 1.5;
      tell("out");
    }
    return events;
  },
  end({ d }) {
    const pace = paceOf(d);
    if (pace <= 60) return;
    d.vx *= 60 / pace;
    d.vz *= 60 / pace;
  },
};
