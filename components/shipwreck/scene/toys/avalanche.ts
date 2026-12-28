import { Matrix4, Object3D, Quaternion, Vector3 } from "three";
import { applyBodyPose } from "@/components/shipwreck/model/pose";
import { seaTimeAt, ridePose } from "@/components/shipwreck/scene/stormRide";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  createFrame,
  sampleTrackInto,
  type BodyPose,
  type SimFrame,
  type SimTrack,
} from "@/lib/shipwreck/sim/track";
import { boardingElevation } from "@/lib/shipwreck/sim/waves";
import {
  BOX_H,
  BOX_W,
  boxesOfWave,
  CARGO,
  TOY_BOX_COLOUR,
} from "@/lib/shipwreck/toys/cargo";
import { LAST_BOX_S, type Spill } from "@/lib/shipwreck/toys/spill";

/**
 * The avalanche (README "The Tokio Express's toys"): every lost box's way
 * overboard and every toy's way out, worked out once from the run and then
 * read at any shown time, so scrubbing back puts them all aboard again.
 *
 * A box slides down her leaning deck (in her frame, with her), falls in
 * the open air, hits the sea her track has there, and floats awash (some
 * go down after a while: real containers do both). Our own numbers; only
 * how many went is recorded.
 */

const G = 9.81;
/** How hard a loose box slides down her deck, m/s². */
const SLIDE = 7;
/** Where her deck ends, m from her middle, with a box's half breadth. */
const EDGE_Y = 17.2;
const STEP = 0.05;

export function hash(n: number): number {
  const s = Math.sin(n * 91.7 + 17.3) * 24634.6345;
  return s - Math.floor(s);
}

export interface BoxFlight {
  /** Its index in `CARGO`. */
  index: number;
  colour: number;
  size: readonly [number, number, number];
  isToyBox: boolean;
  /** It lets go; it leaves her side; it hits the sea (shown s). */
  looseT: number;
  edgeT: number;
  splashT: number;
  /** It goes under for good (Infinity: it floats on). */
  sinkT: number;
  /** World place and speed as it leaves her side, and where it lands. */
  edge: Vector3;
  speed: Vector3;
  land: Vector3;
  edgeQ: Quaternion;
  splashQ: Quaternion;
  floatQ: Quaternion;
  axis: Vector3;
  spin: number;
  /** Where it ends up floating (three x, z), clear of her. */
  restX: number;
  restZ: number;
}

export interface Avalanche {
  flights: BoxFlight[];
  toyBox: BoxFlight;
}

const sampled: SimFrame = createFrame();
const ride = new Float64Array(3);
const rode = {} as BodyPose;
const holder = new Object3D();

/** Which of her bodies carries a thing at ship x. */
export function bodyAt(
  bodies: readonly BodyPose[],
  x: number,
  breakX: number | null
): BodyPose {
  if (bodies.length === 1 || breakX === null) return bodies[0];
  const part = x > breakX ? "bow" : "stern";
  return bodies.find((b) => b.part === part) ?? bodies[0];
}

/** Her drawn place at shown time t, as `ShipRig` draws her. */
export function shipMatrixAt(
  track: SimTrack,
  spec: ShipSpec,
  t: number,
  x: number,
  out: Matrix4
): Matrix4 {
  const f = sampleTrackInto(track, t, sampled);
  const body = bodyAt(f.bodies, x, track.brokeAtT === null ? null : 0);
  const seaT = seaTimeAt(track.frames[0], t, f.realT);
  ridePose(spec, track, body, f.realT, seaT, rode, ride);
  applyBodyPose(holder, rode);
  holder.updateMatrix();
  return out.copy(holder.matrix);
}

/** The sea's height the run has at three (x, z) at shown time t. */
export function seaAt(
  track: SimTrack,
  x: number,
  z: number,
  t: number
): number {
  if (!track.storm) return 0;
  const f = sampleTrackInto(track, t, sampled);
  const seaT = seaTimeAt(track.frames[0], t, f.realT);
  return boardingElevation(track.storm, x, -z, seaT, track.stormScale ?? 1);
}

/** A sliding box's place in her frame (three axes), and how far it has
 *  tipped over her side (rad). */
function slideAt(index: number, side: number, u: number, out: Vector3): number {
  const b = CARGO[index];
  const run = Math.max(1.4, EDGE_Y - side * b.y);
  const s = Math.min(run, 0.5 * SLIDE * u * u);
  out.set(b.x, b.z, -(b.y + side * s));
  // It tips only as it reaches her side.
  return -side * 0.7 * Math.max(0, 1 - (run - s) / 3);
}

function slideS(index: number, side: number): number {
  const run = Math.max(1.4, EDGE_Y - side * CARGO[index].y);
  return Math.sqrt((2 * run) / SLIDE);
}

const X_AXIS = new Vector3(1, 0, 0);

/** The run's boxes for wave `wave` (1 the real one). */
export function buildAvalanche(
  track: SimTrack,
  spec: ShipSpec,
  spill: Spill,
  wave: number
): Avalanche {
  const side = spill.side;
  // Outermost and highest first, on the side she leans to.
  const order = boxesOfWave(wave).sort((a, b) => {
    const key = (i: number) =>
      CARGO[i].isToyBox
        ? 1e3
        : side * CARGO[i].y + 2.2 * CARGO[i].z + 5 * hash(i);
    return key(b) - key(a);
  });
  const m = new Matrix4();
  const m2 = new Matrix4();
  const local = new Vector3();
  const before = new Vector3();
  const shipQ = new Quaternion();
  const tipQ = new Quaternion();
  const flights = order.map((index, n): BoxFlight => {
    const b = CARGO[index];
    const looseT = spill.t + (LAST_BOX_S - 1.4) * (n / order.length) ** 1.1;
    const edgeT = looseT + slideS(index, side);
    const tip = slideAt(index, side, edgeT - looseT, local);
    shipMatrixAt(track, spec, edgeT, b.x, m);
    const edge = local.clone().applyMatrix4(m);
    const edgeQ = shipQ
      .setFromRotationMatrix(m)
      .clone()
      .multiply(tipQ.setFromAxisAngle(X_AXIS, tip));
    slideAt(index, side, edgeT - looseT - STEP, before);
    before.applyMatrix4(shipMatrixAt(track, spec, edgeT - STEP, b.x, m2));
    const speed = edge.clone().sub(before).divideScalar(STEP);
    // Never faster than a fall could make it, always outward, a little up
    // off the box behind.
    speed.set(
      (hash(index + 3) - 0.5) * 5,
      Math.max(-6, Math.min(3, speed.y)) + 2 + 3 * hash(index + 5),
      -side * Math.max(5, Math.min(12, Math.abs(speed.z)))
    );
    // Its fall, stepped until it meets the sea.
    const p = edge.clone();
    let tau = 0;
    while (tau < 9) {
      tau += STEP;
      p.set(
        edge.x + speed.x * tau,
        edge.y + speed.y * tau - 0.5 * G * tau * tau,
        edge.z + speed.z * tau
      );
      if (tau > 0.3 && p.y < seaAt(track, p.x, p.z, edgeT + tau) + 0.4) break;
    }
    const axis = new Vector3(
      1,
      (hash(index + 7) - 0.5) * 0.9,
      (hash(index + 9) - 0.5) * 0.7
    ).normalize();
    const spin = -side * (0.7 + 1.9 * hash(index + 11));
    const splashQ = new Quaternion()
      .setFromAxisAngle(axis, spin * tau)
      .multiply(edgeQ);
    const floatQ = new Quaternion()
      .setFromAxisAngle(
        new Vector3(0, 1, 0),
        (hash(index + 13) - 0.5) * Math.PI
      )
      .multiply(
        new Quaternion().setFromAxisAngle(X_AXIS, (hash(index + 15) - 0.5) * 1)
      )
      .multiply(
        new Quaternion().setFromAxisAngle(
          new Vector3(0, 0, 1),
          (hash(index + 17) - 0.5) * 0.4
        )
      );
    const splashT = edgeT + tau;
    const floats = b.isToyBox || hash(index + 19) < 0.45;
    return {
      index,
      colour: b.isToyBox ? TOY_BOX_COLOUR : b.colour,
      size: [b.length, BOX_H, BOX_W],
      isToyBox: b.isToyBox,
      looseT,
      edgeT,
      splashT,
      sinkT: floats ? Infinity : splashT + 14 + 70 * hash(index + 21),
      edge,
      speed,
      land: p.clone(),
      edgeQ,
      splashQ,
      floatQ,
      axis,
      spin,
      restX: p.x + (hash(index + 23) - 0.5) * 70,
      restZ: p.z - side * (22 + 60 * hash(index + 25)),
    };
  });
  return { flights, toyBox: flights.find((f) => f.isToyBox) ?? flights[0] };
}

const spinQ = new Quaternion();
const slideM = new Matrix4();
const slideQ = new Quaternion();

/**
 * Where a box is at shown time t, into `pos` and `quat`; false while it is
 * still stacked, or gone to the bottom. `seaY` is the sea as drawn now;
 * `ship` her drawn place now.
 */
export function boxAt(
  f: BoxFlight,
  side: number,
  t: number,
  ship: Matrix4,
  seaY: (x: number, z: number) => number,
  pos: Vector3,
  quat: Quaternion
): boolean {
  if (t < f.looseT) return false;
  if (t < f.edgeT) {
    const tip = slideAt(f.index, side, t - f.looseT, pos);
    pos.applyMatrix4(ship);
    slideQ.setFromRotationMatrix(slideM.extractRotation(ship));
    quat.copy(slideQ).multiply(spinQ.setFromAxisAngle(X_AXIS, tip));
    return true;
  }
  if (t < f.splashT) {
    const u = t - f.edgeT;
    pos.set(
      f.edge.x + f.speed.x * u,
      f.edge.y + f.speed.y * u - 0.5 * G * u * u,
      f.edge.z + f.speed.z * u
    );
    quat.setFromAxisAngle(f.axis, f.spin * u).multiply(f.edgeQ);
    return true;
  }
  const u = t - f.splashT;
  const k = 1 - Math.exp(-u / 9);
  pos.x = f.land.x + (f.restX - f.land.x) * k;
  pos.z = f.land.z + (f.restZ - f.land.z) * k;
  // Under with the plunge, up again, then awash and nodding.
  const plunge = -4.2 * Math.exp(-u / 1.6) * Math.sin(Math.min(u * 1.5, 9));
  const under = t > f.sinkT ? 0.35 * (t - f.sinkT) ** 1.4 : 0;
  if (under > 60) return false;
  pos.y = seaY(pos.x, pos.z) - 0.35 + plunge - under;
  quat.copy(f.splashQ).slerp(f.floatQ, 1 - Math.exp(-u / 2.2));
  spinQ.setFromAxisAngle(
    X_AXIS,
    0.12 * Math.sin(t * 1.1 + f.index) + (under > 0 ? under * 0.02 : 0)
  );
  quat.multiply(spinQ);
  return true;
}

// ---------------------------------------------------------------------------
// The toys

/** The kinds drawn, and how many of each at full (`high`). */
export const TOY_KINDS = [
  "brick",
  "square",
  "octopus",
  "dragon",
  "flower",
  "flipper",
  "raft",
] as const;
export type ToyKind = (typeof TOY_KINDS)[number];
export const TOY_SHARE: Record<ToyKind, number> = {
  brick: 560,
  square: 420,
  octopus: 56,
  dragon: 40,
  flower: 120,
  flipper: 110,
  raft: 50,
};
/** Of them, out with the first wave, the second, and the third (the third
 *  wave's are poured again by every one after it). */
const BLOCKS = [0.5, 0.75, 1] as const;

export interface ToyFlight {
  /** Shown s it flies out of the box, and lands. */
  outT: number;
  landT: number;
  from: Vector3;
  speed: Vector3;
  /** On the sea round her: `r` m outside her, at angle `a` (`seaRing`). */
  r0: number;
  a0: number;
  r1: number;
  a1: number;
  yaw: number;
  size: number;
  /** How quickly it drifts out to its place, s. */
  drift: number;
  phase: number;
  /** The first wave that throws it (1–3). */
  block: number;
}

/** Her hull on the sea, with a margin: the toys stay outside it. */
const RING_X = 152;
const RING_Z = 26;

/** The sea round her: `r` m outside an oval round her hull, at angle `a`
 *  (three axes; −π/2 is her port side). */
export function seaRing(r: number, a: number, out: Vector3): Vector3 {
  return out.set((RING_X + r) * Math.cos(a), 0, (RING_Z + r) * Math.sin(a));
}

function ringOf(x: number, z: number): { r: number; a: number } {
  let lo = 0;
  let hi = 900;
  for (let i = 0; i < 26; i += 1) {
    const r = (lo + hi) / 2;
    const e = (x / (RING_X + r)) ** 2 + (z / (RING_Z + r)) ** 2;
    if (e > 1) lo = r;
    else hi = r;
  }
  return { r: lo, a: Math.atan2(z / (RING_Z + lo), x / (RING_X + lo)) };
}

/** `n` toys of a kind: how each leaves the box and where it floats to. */
export function buildToys(
  track: SimTrack,
  toyBox: BoxFlight,
  spill: Spill,
  n: number,
  seed: number,
  pourS = 9
): ToyFlight[] {
  const from = new Vector3();
  const q = new Quaternion();
  const ship = new Matrix4();
  const out: ToyFlight[] = [];
  for (let i = 0; i < n; i += 1) {
    const h = (k: number) => hash(seed * 1000 + i * 13 + k);
    const outT = spill.burstT + pourS * h(1) ** 1.7;
    boxAt(
      toyBox,
      spill.side,
      outT,
      ship,
      (x, z) => seaAt(track, x, z, outT),
      from,
      q
    );
    from.y += 1.5;
    // A fountain of them, away from her more than at her.
    const way = -spill.side * Math.PI * (0.02 + 0.96 * h(2));
    const flat = 3 + 21 * h(3);
    const speed = new Vector3(
      Math.cos(way) * flat,
      11 + 16 * h(4),
      Math.sin(way) * flat
    );
    let tau = 0;
    const p = new Vector3();
    while (tau < 8) {
      tau += 0.12;
      p.set(
        from.x + speed.x * tau,
        from.y + speed.y * tau - 0.5 * G * tau * tau,
        from.z + speed.z * tau
      );
      if (tau < 0.8 || p.y > 16) continue;
      if (p.y < seaAt(track, p.x, p.z, outT + tau) + 0.4) break;
    }
    const at = ringOf(p.x, p.z);
    // Most to leeward, some all the way round her.
    const lee = -spill.side * (Math.PI / 2);
    const u = h(5) * 2 - 1;
    const a1 = lee + Math.PI * u * Math.abs(u) ** 0.35;
    // The short way round from where it lands.
    let a0 = at.a;
    while (a0 - a1 > Math.PI) a0 -= 2 * Math.PI;
    while (a1 - a0 > Math.PI) a0 += 2 * Math.PI;
    const share = i / n;
    out.push({
      outT,
      landT: outT + tau,
      from: from.clone(),
      speed,
      r0: Math.max(3, at.r),
      a0,
      r1: 6 + 330 * h(6) ** 1.25,
      a1,
      yaw: h(7) * Math.PI * 2,
      size: 0.8 + 0.5 * h(8),
      drift: 10 + 22 * h(9),
      phase: h(10) * Math.PI * 2,
      block: share < BLOCKS[0] ? 1 : share < BLOCKS[1] ? 2 : 3,
    });
  }
  return out;
}

/**
 * How a toy is with `sent` more waves sent: already out from an earlier
 * one, in the box of the wave now, or not until a later one.
 */
export function toyStateOf(
  f: Pick<ToyFlight, "block">,
  sent: number
): "out" | "now" | "later" {
  const wave = Math.min(3, sent + 1);
  if (f.block < wave) return "out";
  return f.block === wave ? "now" : "later";
}

const ring = new Vector3();

/** A toy's place at shown time t; false: still in its box. */
export function toyAt(
  f: ToyFlight,
  isOut: boolean,
  t: number,
  seaY: (x: number, z: number) => number,
  pos: Vector3
): boolean {
  if (!isOut) {
    if (t < f.outT) return false;
    if (t < f.landT) {
      const u = t - f.outT;
      pos.set(
        f.from.x + f.speed.x * u,
        f.from.y + f.speed.y * u - 0.5 * G * u * u,
        f.from.z + f.speed.z * u
      );
      return true;
    }
  }
  const u = isOut ? 1e6 : t - f.landT;
  const k = 1 - Math.exp(-u / f.drift);
  seaRing(f.r0 + (f.r1 - f.r0) * k, f.a0 + (f.a1 - f.a0) * k, ring);
  pos.x = ring.x + 2.5 * Math.sin(t * 0.13 + f.phase);
  pos.z = ring.z + 2.5 * Math.cos(t * 0.11 + f.phase);
  const plunge =
    u < 8 ? -3 * Math.exp(-u / 0.9) * Math.sin(Math.min(u * 2.4, 9)) : 0;
  pos.y = seaY(pos.x, pos.z) + plunge;
  return true;
}
