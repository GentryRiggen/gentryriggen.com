import { paceOf, STEP, type DriveEvent } from "../drive";
import { TURN, turnTo } from "../math";
import { makeOpen } from "../open";
import { newProgress, statsOf } from "../progress";
import { alongRoad, nearRoad, ROAD, wayAt } from "../road";
import { driveAt, newSession, stepSession } from "../session";

/**
 * Somebody who keeps to the sand road, flat out, on the right of it: every
 * way of it in turn. What they run into says whether it is clear, and how
 * much of the time they are on it whether its bends can be held.
 */
export interface RoadGo {
  minutes: number;
  /** Bumps a minute, those of them that were on the road itself, and
   *  seconds a minute spent going nowhere. */
  bumps: number;
  onRoad: number;
  stuck: number;
  /** How fast she goes, on average. */
  pace: number;
  /** How much of her time on the ground she is on the road. */
  on: number;
}

export function roadie(seed: number, minutes = 3, isTurbo = false): RoadGo {
  const w = makeOpen(seed);
  const { road } = w.open!;
  const s = newSession(w, statsOf(newProgress()), seed, []);
  let bumps = 0;
  let onRoad = 0;
  let still = 0;
  let sum = 0;
  let on = 0;
  let down = 0;
  let yaw = s.drive.yaw;
  const steps = (minutes * 60) / STEP;
  // From her own door first, then from the start of each way.
  const starts = [w.start, ...road.ways.map((way) => wayAt(way, 1))];
  const each = Math.floor(steps / starts.length);
  for (let i = 0; i < steps; i += 1) {
    if (i % each === 0 && i / each < starts.length) {
      Object.assign(s.drive, driveAt(w, starts[i / each]));
      ({ yaw } = s.drive);
    }
    const d = s.drive;
    const ahead = alongRoad(road, d.x, d.z, d.yaw, 24 + paceOf(d) * 0.45, 90);
    // No more road: round she comes.
    const want = ahead
      ? Math.atan2(
          ahead.z + Math.cos(ahead.yaw) * 5 - d.z,
          ahead.x - Math.sin(ahead.yaw) * 5 - d.x
        )
      : d.yaw + 1.2;
    yaw += turnTo(yaw, want) * Math.min(1, STEP * 7);
    const events = stepSession(s, {
      yaw: ((yaw % TURN) + TURN) % TURN,
      gas: 1,
      isTurbo: isTurbo && !d.isAir,
    });
    sum += paceOf(d);
    if (paceOf(d) < 8 && !d.ride && d.downT < 0) still += STEP;
    if (!d.isAir && !d.ride) {
      down += 1;
      if (nearRoad(road, d.x, d.z, ROAD.wide / 2 + 2)) on += 1;
    }
    for (const e of events as DriveEvent[]) {
      if (e.kind !== "bump") continue;
      bumps += 1;
      if (nearRoad(road, e.x, e.z, ROAD.wide / 2)) onRoad += 1;
    }
  }
  return {
    minutes,
    bumps: bumps / minutes,
    onRoad: onRoad / minutes,
    stuck: still / minutes,
    pace: sum / steps,
    on: on / Math.max(1, down),
  };
}
