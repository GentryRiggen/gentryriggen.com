import { roadAt, STEP, type Drive } from "../drive";
import { TURN } from "../math";
import type { Play } from "../openplay";
import type { LiveSet, Toy } from "../toybox";
import type { WonkEvent, WonkId, WonkScene } from "./types";

/** Throwing things about: what most wonky cars are for. */

/** As many as lie about after being thrown. */
export const LOOSE = 50;

/** The heap of everything thrown: never tidied away, only grown over. */
export function looseSet(p: Play): LiveSet {
  let s = p.sets.find((q) => q.plan.kind === "flung");
  if (!s) {
    s = {
      plan: { kind: "flung", x: 0, z: 0, r: 1e5, yaw: 0, toys: [] },
      toys: [],
      t: 0,
      isTold: true,
      down: 0,
    };
    p.sets.push(s);
  }
  return s;
}

/** Lets go of a toy, with a shove. */
export function hurl(
  p: Play,
  t: Toy,
  vx: number,
  vy: number,
  vz: number
): void {
  const s = looseSet(p);
  t.size = undefined;
  t.isAwake = true;
  t.isMoved = true;
  t.still = 0;
  t.fall = -1;
  t.vx = vx;
  t.vy = vy;
  t.vz = vz;
  t.wx = vz * 0.14;
  t.wy = 3 * (p.roll() - 0.5);
  t.wz = -vx * 0.14;
  t.home = { x: t.x, y: t.y, z: t.z, yaw: 0 };
  s.toys.push(t);
  if (s.toys.length > LOOSE) s.toys.splice(0, s.toys.length - LOOSE);
}

/** Somebody else's car, sent flying: they land and drive on. */
export function launch(q: Drive, vx: number, vy: number, vz: number): void {
  if (q.ride || q.downT >= 0) return;
  q.vx = vx;
  q.vy = vy;
  q.vz = vz;
  q.y += 0.2;
  q.isAir = true;
  q.air = 0;
  q.turnV = 4;
}

/** Whatever she is, she lands on her wheels: no sulking. */
export function landsWell({ d, track }: WonkScene): void {
  if (!d.isAir || d.turn === 0 || d.vy > 0) return;
  if (d.y + d.vy * STEP * 2 > roadAt(track, d.x, d.z, d.y).y) return;
  d.turn = Math.round(d.turn / TURN) * TURN;
}

export const event = (
  id: WonkId,
  what: string,
  at: { x: number; y: number; z: number },
  hard = 1
): WonkEvent => ({
  kind: "wonk",
  id,
  what,
  x: at.x,
  y: at.y,
  z: at.z,
  hard,
});
