import type { ShipSpec } from "../ships/types";
import type { BodyPose, SimTrack } from "../sim/track";

/**
 * A bath run's pace: the sim's hours as about a minute of play. Slow
 * stretches (the water creeping up inside her) go by quickly, and whenever
 * she really moves (rolls, snaps, slides down) she is never faster than a
 * toy the eye can follow. Worked out from her own track, so every ship and
 * every trouble gets it with nothing set by hand.
 */

/** Seconds the whole way under gets, before what her moves add. */
const FLOAT_S = 20;
/** The same for a ship that stays up: soon told. */
const AFLOAT_S = 9;
/** And from then to the end (the last of her fall). */
const FALL_S = 2;
/** The fastest she moves: this share of her length a second. */
const TOP_SPEED = 0.17;
/** Her break gets this many seconds more, over this long of the sim's (s). */
const BREAK_EXTRA_S = 2.5;
const BREAK_WINDOW_S = 10;

/** How far she may drift from the middle of the tub, along and across, as
 *  shares of her length; and how far her halves may part. */
const DRIFT = { x: 0.75, y: 0.24, parts: 0.55 } as const;
/** Her halves end up this far apart along her: never one inside the other,
 *  never too far to see both. */
const GAP = { least: 0.07, most: 0.2 } as const;

const soft = (v: number, max: number) => max * Math.tanh(v / max);

/**
 * Keeps her in the tub: the real ships drift off for hundreds of metres as
 * they go down. Close to the middle nothing changes; far out she slows to a
 * stop short of the wall. Writes into `out` (as many poses as `bodies`).
 */
export function keepInTub(
  bodies: readonly BodyPose[],
  loa: number,
  out: BodyPose[]
): BodyPose[] {
  let cx = 0;
  let cy = 0;
  for (const b of bodies) {
    cx += b.x / bodies.length;
    cy += b.y / bodies.length;
  }
  out.length = Math.min(out.length, bodies.length);
  bodies.forEach((b, i) => {
    const o = out[i] ?? { ...b };
    Object.assign(o, b);
    o.x = soft(cx, DRIFT.x * loa) + soft(b.x - cx, DRIFT.parts * loa);
    o.y = soft(cy, DRIFT.y * loa) + soft(b.y - cy, DRIFT.y * loa);
    out[i] = o;
  });
  partHalves(out, loa);
  return out;
}

/** Holds her two halves a small gap apart as they sink. In place. */
function partHalves(bodies: readonly BodyPose[], loa: number): void {
  const bow = bodies.find((b) => b.part === "bow");
  const stern = bodies.find((b) => b.part === "stern");
  if (!bow || !stern) return;
  const hx = Math.cos(bow.yaw);
  const hy = Math.sin(bow.yaw);
  const gap = (bow.x - stern.x) * hx + (bow.y - stern.y) * hy;
  // The gap opens as the higher half goes down.
  const down = -Math.max(bow.z, stern.z) / (0.6 * loa);
  const share = Math.min(1, Math.max(0, down));
  const clear = Math.max(GAP.least * loa, soft(gap, GAP.most * loa));
  const want = gap + (clear - gap) * share;
  const by = (want - gap) / 2;
  bow.x += hx * by;
  bow.y += hy * by;
  stern.x -= hx * by;
  stern.y -= hy * by;
}

/**
 * Lifts whatever is through the bath's floor back onto it: the sim lets a
 * wreck dig into the sea's mud, and a bath has none. In place.
 */
export function onTheFloor(
  bodies: readonly BodyPose[],
  spec: Pick<
    ShipSpec,
    "stations" | "beam" | "depth" | "superstructure" | "funnels"
  >,
  breakX: number,
  floorZ: number
): void {
  const first = spec.stations[0].x;
  const last = spec.stations[spec.stations.length - 1].x;
  const roof = spec.superstructure.reduce((m, b) => Math.max(m, b.topZ), 0);
  for (const b of bodies) {
    const lo = b.part === "bow" ? breakX : first;
    const hi = b.part === "stern" ? breakX : last;
    const sp = Math.sin(b.pitch);
    const cp = Math.cos(b.pitch);
    const sr = Math.sin(b.roll);
    const cr = Math.cos(b.roll);
    let low = Infinity;
    // Her ends a little in: a hull is narrow there.
    for (const x of [lo * 0.96, hi * 0.96])
      for (const [y, z] of [
        [0.33 * spec.beam, 0],
        [0.47 * spec.beam, spec.depth],
        [0.32 * spec.beam, roof],
      ])
        low = Math.min(low, -sp * x + cp * (-Math.abs(sr * y) + cr * z));
    // Upside down she stands on her funnels.
    for (const f of spec.funnels)
      if (f.x >= lo && f.x <= hi)
        low = Math.min(low, -sp * f.x + cp * cr * f.topZ);
    b.z += Math.max(0, floorZ - (b.z + low));
  }
}

/** How far `b` has moved from `a`, in lengths (turns count too). */
function moved(a: BodyPose, b: BodyPose, loa: number): number {
  const turn = (v: number) => Math.abs(Math.atan2(Math.sin(v), Math.cos(v)));
  return (
    Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / loa +
    0.5 * (turn(b.pitch - a.pitch) + turn(b.yaw - a.yaw)) +
    0.25 * turn(b.roll - a.roll)
  );
}

export interface Pace {
  /** The play's length (s). */
  total: number;
  /** The sim's shown time at `s` seconds of play. */
  simAt(s: number): number;
  /** Seconds of play at the sim's shown time `t`. */
  playAt(t: number): number;
}

export function createPace(track: SimTrack, loa: number): Pace {
  const { frames } = track;
  const n = frames.length;
  const floatS = track.sankAtT === null ? AFLOAT_S : FLOAT_S;
  const at = new Float64Array(Math.max(1, n));
  const floatT = Math.max(1, track.sankAtT ?? track.endT);
  const fallT = Math.max(1, track.endT - floatT);
  let prev: BodyPose[] = [];
  let next: BodyPose[] = [];
  if (n > 0) keepInTub(frames[0].bodies, loa, prev);
  for (let i = 1; i < n; i += 1) {
    const a = frames[i - 1];
    const b = frames[i];
    keepInTub(b.bodies, loa, next);
    let most = 0;
    for (let k = 0; k < next.length; k += 1)
      most = Math.max(most, moved(prev[k] ?? prev[0], next[k], loa));
    const dt = Math.max(0, b.t - a.t);
    let play =
      dt * (b.t <= floatT ? floatS / floatT : FALL_S / fallT) +
      most / TOP_SPEED;
    if (
      track.brokeAtT !== null &&
      Math.abs(b.t - track.brokeAtT) < BREAK_WINDOW_S / 2
    )
      play += (dt / BREAK_WINDOW_S) * BREAK_EXTRA_S;
    at[i] = at[i - 1] + play;
    [prev, next] = [next, prev];
  }
  const find = (value: (i: number) => number, v: number): number => {
    let lo = 0;
    let hi = n - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (value(mid) <= v) lo = mid;
      else hi = mid;
    }
    return lo;
  };
  const between = (
    from: (i: number) => number,
    to: (i: number) => number,
    v: number
  ): number => {
    if (n === 0) return 0;
    if (n === 1 || v <= from(0)) return to(0);
    if (v >= from(n - 1)) return to(n - 1);
    const i = find(from, v);
    const span = from(i + 1) - from(i);
    const u = span > 0 ? (v - from(i)) / span : 0;
    return to(i) + (to(i + 1) - to(i)) * u;
  };
  const play = (i: number) => at[i];
  const sim = (i: number) => frames[i].t;
  return {
    total: n > 0 ? at[n - 1] : 0,
    simAt: (s) => between(play, sim, s),
    playAt: (t) => between(sim, play, t),
  };
}
