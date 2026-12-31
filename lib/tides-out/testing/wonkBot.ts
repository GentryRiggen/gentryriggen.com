import { paceOf, STEP } from "../drive";
import { dice, TURN } from "../math";
import {
  setWonk,
  stepSession,
  type Session,
  type SessionEvent,
} from "../session";
import type { WonkId } from "../wonk";

export interface Ride {
  /** Things told, by their own word: "step", "leap" and so on. */
  told: Record<string, number>;
  /** The longest she stayed within a few lengths of one place. */
  stuck: number;
  /** How far under the ground, and how far outside the edge, at worst. */
  under: number;
  outside: number;
  top: number;
  fastest: number;
}

/** Drives a wonky car about with no sense at all: a new way every second or
 *  three, and TURBO now and then, for as long as it likes. */
export function joyride(
  s: Session,
  id: WonkId,
  seconds = 60,
  seed = 0.3,
  watch: (s: Session, e: readonly SessionEvent[]) => void = () => {}
): Ride {
  const roll = dice(seed);
  const { world: w } = s;
  setWonk(s, id);
  const out: Ride = {
    told: {},
    stuck: 0,
    under: 0,
    outside: 0,
    top: 0,
    fastest: 0,
  };
  let yaw = roll() * TURN;
  let turnIn = 0;
  let isTurbo = false;
  let pressIn = 1;
  let at = { x: s.drive.x, z: s.drive.z, t: 0 };
  for (let t = 0; t < seconds; t += STEP) {
    turnIn -= STEP;
    if (turnIn <= 0) {
      turnIn = 0.8 + 2 * roll();
      yaw = roll() * TURN;
    }
    pressIn -= STEP;
    if (pressIn <= 0) {
      isTurbo = !isTurbo;
      pressIn = isTurbo ? 0.1 + 1.6 * roll() : 0.3 + 2.5 * roll();
    }
    const events = stepSession(s, { yaw, gas: 1, isTurbo });
    // A box may have dealt her another; this ride is about this one.
    if (s.wonk?.id !== id) setWonk(s, id);
    for (const e of events)
      if (e.kind === "wonk") out.told[e.what] = (out.told[e.what] ?? 0) + 1;
    watch(s, events);
    const { drive: d } = s;
    if (!Number.isFinite(d.x + d.y + d.z + d.vx + d.vy + d.vz + d.yaw))
      throw new Error(`${id}: lost her after ${t.toFixed(1)} s`);
    if (Math.hypot(d.x - at.x, d.z - at.z) > 5 || d.isAir || d.ride)
      at = { x: d.x, z: d.z, t };
    out.stuck = Math.max(out.stuck, t - at.t);
    if (d.downT < 0) {
      const floor = w.ground(d.x, d.z);
      out.under = Math.max(out.under, floor - d.y);
      out.top = Math.max(out.top, d.y - floor);
    }
    const inside = w.edge(d.x, d.z);
    if (inside)
      out.outside = Math.max(
        out.outside,
        Math.hypot(inside.x - d.x, inside.z - d.z)
      );
    out.fastest = Math.max(out.fastest, paceOf(d));
  }
  return out;
}
