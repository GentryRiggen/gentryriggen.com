import { G, paceOf, roadAt, STEP, type DriveEvent } from "../drive";
import { clamp, ease, turnTo } from "../math";
import { event, landsWell } from "./toss";
import type { WonkEvent, WonkRule } from "./types";

/** How big round it is, for the buggy. */
export const BALL_R = 6.6;
/** What is left of a fall, bounced. */
const BOUNCE = 0.74;
/** How hard a slope pulls, next to falling. */
const ROLLS = 0.62;
const HOP = 40;
const MOST = 120;

export const ball: WonkRule = {
  name: "Have a ball!",
  on: [
    "You're in a beach ball. Good luck steering!",
    "Have a ball! No, really, have one. You're in it.",
    "Roll with it! Press turbo to bounce.",
  ],
  off: [
    "Pop! You're out. Is the world still spinning?",
    "The ball has gone flat. So has your hair.",
  ],
  step(w, state, drive) {
    const { d, input, stats, track } = w;
    const { n } = state;
    const size = stats.size ?? 1;
    n.r = BALL_R * size;
    const isPressed = input.isTurbo && !n.was;
    n.was = input.isTurbo ? 1 : 0;
    const isFree = !d.ride && d.downT < 0;
    const mine: WonkEvent[] = [];
    if (isPressed && isFree && !d.isAir) {
      d.vy = HOP;
      d.isAir = true;
      d.air = 0;
      const k = Math.min(1.3, MOST / Math.max(1, paceOf(d)));
      d.vx = d.vx * k + Math.cos(d.yaw) * 8;
      d.vz = d.vz * k + Math.sin(d.yaw) * 8;
      mine.push(event("ball", "hop", d, 0.8));
    }
    landsWell(w);
    const { vx, vz, isAir } = d;
    const driven: DriveEvent[] = drive(input, {
      ...stats,
      size: n.r / 3.4,
      top: stats.top * 1.1,
      grip: 2.6,
      slip: Math.min(stats.slip, 0.4),
      drag: 0,
      tank: 1e9,
    });
    if (d.ride || d.downT >= 0) return [...mine, ...driven];
    const isHit = driven.some((e) => e.kind !== "land" && e.kind !== "jump");
    if (!isAir && !d.isAir && !isHit) {
      // It goes on the way it was going, and downhill if there is one.
      const s = 2.5;
      const isRamp = roadAt(track, d.x, d.z, d.y).isRamp;
      const pull = isRamp ? 0 : (G * ROLLS * STEP) / (2 * s);
      const gx = track.ground(d.x + s, d.z) - track.ground(d.x - s, d.z);
      const gz = track.ground(d.x, d.z + s) - track.ground(d.x, d.z - s);
      const own = input.gas > 0.05 ? 0.62 : 0.16;
      d.vx = vx + (d.vx - vx) * own - gx * pull;
      d.vz = vz + (d.vz - vz) * own - gz * pull;
    } else if (d.isAir && input.gas > 0.05) {
      d.vx += Math.cos(input.yaw) * input.gas * 20 * STEP;
      d.vz += Math.sin(input.yaw) * input.gas * 20 * STEP;
    }
    for (const e of driven) {
      if (e.kind === "land" && !d.isAir) {
        const fell = e.hard * 60;
        if (fell < 11) continue;
        d.vy = Math.min(50, fell * BOUNCE);
        d.isAir = true;
        d.air = 0;
        mine.push(event("ball", "boing", d, e.hard));
      } else if (e.kind === "bump") {
        d.vx *= 1.25;
        d.vz *= 1.25;
        d.vy = Math.max(d.vy, 15 + 30 * e.hard);
        d.isAir = true;
        d.air = 0;
        mine.push(event("ball", "boing", d, 0.4 + 0.6 * e.hard));
      }
    }
    const pace = paceOf(d);
    if (!d.isAir) {
      // Rubber on sand, twice each time round.
      n.roll = (n.roll ?? 0) + (pace * STEP) / (Math.PI * n.r);
      if (n.roll > 1) {
        n.roll -= 1;
        mine.push(event("ball", "squeak", d, Math.min(1, pace / 90)));
      }
    }
    if (pace > MOST) {
      d.vx *= MOST / pace;
      d.vz *= MOST / pace;
    }
    // Nobody steering: she looks where it is taking her.
    if (input.gas < 0.05 && pace > 6)
      d.yaw +=
        clamp(turnTo(d.yaw, Math.atan2(d.vz, d.vx)), -1, 1) * ease(2.4, STEP);
    return [...mine, ...driven];
  },
};
