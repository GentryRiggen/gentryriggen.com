import { paceOf, STEP, type DriveEvent, type Track } from "../drive";
import type { WonkEvent, WonkRule } from "./types";

/**
 * Two long legs in big trainers. She runs; TURBO is a huge leap, and held in
 * the air it turns her over as ever. Left alone, she does her squats.
 */
export const LEAP_V = 57;
const CROUCH_S = 0.11;
/** What she steps over, by how high it is. */
const LOW = 7;
const IDLE_S = 2.2;
const SQUAT_S = 1.15;
/** So many, then a breather. */
const SQUATS = 4;
const REST_S = 2.6;

/** The same ground, and none of the low rocks. */
const over = new WeakMap<Track, Track>();
function overLow(track: Track): Track {
  let t = over.get(track);
  if (!t) {
    t = {
      ...track,
      solidsNear: (x, z) => track.solidsNear(x, z).filter((s) => s.h > LOW),
    };
    over.set(track, t);
  }
  return t;
}

/** Strides a second, at a pace: the view plants the feet by it. */
export const cadence = (pace: number) =>
  pace < 1.5 ? 0 : 1.15 + 1.55 * Math.min(1.1, pace / 60);

/** How deep in a squat, 0 to 1, when idle for `t`. */
export function squatAt(t: number): number {
  if (t < IDLE_S) return 0;
  const u = (t - IDLE_S) % (SQUATS * SQUAT_S + REST_S);
  if (u > SQUATS * SQUAT_S) return 0;
  return 0.5 - 0.5 * Math.cos((u / SQUAT_S) * Math.PI * 2);
}

export const legs: WonkRule = {
  name: "Leg day!",
  on: [
    "Your car has legs. I don't know why. Run!",
    "The wheels fell off, but look! Legs!",
    "It's leg day! Hold TURBO for a giant leap!",
  ],
  off: [
    "And the legs are gone. Did they run away?",
    "Wheels again! Those trainers were getting smelly.",
  ],
  step(w, state, drive) {
    const { d, input } = w;
    const { n } = state;
    const events: (DriveEvent | WonkEvent)[] = [];
    const tell = (what: string, hard = 1) =>
      events.push({ kind: "wonk", id: "legs", what, ...at(d), hard });
    n.held = input.isTurbo ? (n.held ?? 0) + STEP : 0;
    n.land = (n.land ?? 9) + STEP;
    n.leapt ??= 0;
    n.phase ??= 0;
    n.idle ??= 0;

    const isUp = d.isAir || d.ride !== null || d.downT >= 0;
    if (n.crouch > 0) {
      n.crouch -= STEP;
      if (n.crouch <= 0 && !isUp) {
        const pace = paceOf(d);
        const go = Math.max(pace * 1.18, 30 * input.gas);
        d.vx = Math.cos(d.yaw) * go;
        d.vz = Math.sin(d.yaw) * go;
        d.vy = LEAP_V;
        d.isAir = true;
        d.air = 0;
        n.leapt = 1;
        tell("leap");
      }
    } else if (n.held > 0 && !isUp && n.land > 0.22 && d.dizzy <= 0)
      n.crouch = CROUCH_S;

    const driven = drive(
      // On the ground TURBO is a leap, and a tap in the air isn't a flip.
      { ...input, isTurbo: d.isAir && n.held > 0.42 },
      { ...w.stats, grip: Math.max(8, w.stats.grip), slip: 0.25, drag: 0.4 },
      overLow(w.track)
    );
    events.push(...driven);
    for (const e of driven) {
      if (e.kind === "land" && e.air > 0.3) {
        n.land = 0;
        n.big = e.air > 0.9 ? 1 : 0;
        n.leapt = 0;
        tell(n.big ? "tada" : "step", e.hard);
      }
      if (e.kind === "bump") tell("oof", e.hard);
    }

    const pace = paceOf(d);
    const was = Math.floor(n.phase * 2);
    // In the air they go on running: there is nothing to run on.
    n.phase += (d.isAir ? 2.6 : cadence(pace)) * STEP;
    if (!d.isAir && Math.floor(n.phase * 2) !== was)
      tell("step", Math.min(1, 0.3 + pace / 80));
    const idle = n.idle;
    n.idle = pace < 3 && input.gas < 0.05 && !d.isAir ? idle + STEP : 0;
    if (squatAt(idle) < 0.985 && squatAt(n.idle) >= 0.985) tell("squat");
    return events;
  },
};
const at = ({ x, y, z }: { x: number; y: number; z: number }) => ({ x, y, z });
