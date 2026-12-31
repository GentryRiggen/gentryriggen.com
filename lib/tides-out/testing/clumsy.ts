import { paceOf, STEP, type DriveEvent } from "../drive";
import { dice, TURN, turnTo } from "../math";
import { makeOpen } from "../open";
import { newProgress, statsOf } from "../progress";
import { driveAt, newSession, stepSession } from "../session";

/**
 * Somebody small at the wheel of the open sea bed: always flat out, turbo
 * half the time, looks where they are going now and then, and too late. What
 * they run into says whether the place is any fun to drive about in.
 */
export interface ClumsyGo {
  minutes: number;
  /** Bumps a minute, and seconds a minute spent going nowhere. */
  bumps: number;
  stuck: number;
  /** How fast she goes, on average. */
  pace: number;
  /** Bumps that took more than a third of her speed, a minute. */
  stops: number;
  /** Loose things smashed, and pushes out of a slide, a minute. */
  smashes: number;
  zooms: number;
  /** What was run into, a minute. */
  into: Record<string, number>;
}

export function clumsy(
  seed: number,
  minutes = 4,
  /** How often they mean to go round something they see. */
  sees = 0.45
): ClumsyGo {
  const roll = dice(seed);
  const w = makeOpen(seed);
  const s = newSession(w, statsOf(newProgress()), seed, []);
  const d = s.drive;
  const into: Record<string, number> = {};
  let bumps = 0;
  let still = 0;
  let stops = 0;
  let smashes = 0;
  let zooms = 0;
  let sum = 0;
  let want = d.yaw;
  let yaw = d.yaw;
  let next = 0;
  let isTurbo = false;
  const steps = (minutes * 60) / STEP;
  const doors = Object.values(w.open!.doors);
  for (let i = 0; i < steps; i += 1) {
    const t = i * STEP;
    // Somewhere else every half a minute: the whole of it gets driven.
    if (i % (30 / STEP) === 0) {
      const at = doors[Math.floor(i / (30 / STEP)) % doors.length];
      Object.assign(s.drive, driveAt(w, at));
      want = yaw = at.yaw;
      next = t + 1;
    }
    if (t > next) {
      next = t + 0.7 + 1.6 * roll();
      want = s.drive.yaw + (roll() - 0.5) * 1.7;
      isTurbo = roll() < 0.5;
      const back = Math.hypot(s.drive.x, s.drive.z) > 900;
      if (back) want = Math.atan2(-s.drive.z, -s.drive.x);
      if (roll() < sees) {
        // Something in the way: a shove of the stick to one side.
        const c = Math.cos(want);
        const k = Math.sin(want);
        for (let far = 10; far < 60; far += 8) {
          const x = s.drive.x + c * far;
          const z = s.drive.z + k * far;
          const b = w
            .solidsNear(x, z)
            .find((o) => Math.hypot(o.x - x, o.z - z) < o.r + 5);
          if (!b) continue;
          want += roll() < 0.5 ? 0.7 : -0.7;
          break;
        }
      }
    }
    yaw += turnTo(yaw, want) * Math.min(1, STEP * 7);
    const was = paceOf(s.drive);
    const events = stepSession(s, {
      yaw: ((yaw % TURN) + TURN) % TURN,
      gas: 1,
      isTurbo: isTurbo && !s.drive.isAir,
    });
    sum += paceOf(s.drive);
    if (paceOf(s.drive) < 8 && !s.drive.ride && s.drive.downT < 0)
      still += STEP;
    for (const e of events as DriveEvent[]) {
      if (e.kind === "crash") smashes += 1;
      if (e.kind === "zoom") zooms += 1;
      if (e.kind !== "bump") continue;
      bumps += 1;
      if (paceOf(s.drive) < 0.65 * was) stops += 1;
      const b = w
        .solidsNear(e.x, e.z)
        .find((o) => Math.abs(Math.hypot(o.x - e.x, o.z - e.z) - o.r) < 0.3);
      const prop = b && w.props.find((p) => p.x === b.x && p.z === b.z);
      const what = prop ? prop.id : b ? "landmark" : "ramp or edge";
      into[what] = (into[what] ?? 0) + 1;
    }
  }
  for (const k of Object.keys(into)) into[k] = +(into[k] / minutes).toFixed(2);
  return {
    minutes,
    bumps: bumps / minutes,
    stops: stops / minutes,
    smashes: smashes / minutes,
    zooms: zooms / minutes,
    stuck: still / minutes,
    pace: sum / steps,
    into,
  };
}
