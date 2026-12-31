import { paceOf, STEP, type Drive } from "../drive";
import { smooth, TURN } from "../math";
import type { Play } from "../openplay";
import { swat } from "../toybox";
import { event, launch } from "./toss";
import type { WonkEvent, WonkRule, WonkState } from "./types";

/** Pieces she starts with, and as many as she ever has. */
export const FIRST = 4;
export const LONGEST = 24;
/** From her middle to the first piece's, and from one to the next. */
export const HITCH = 7.6;
export const PIECE = 5.3;
/** The way she came: a place every `EACH`, the newest at `n.head`. */
const EACH = 1.2;
/** A giant is longer still, but only so much. */
const STRETCH = 1.6;
const PLACES =
  Math.ceil((STRETCH * (HITCH + PIECE * (LONGEST + 1))) / EACH) + 4;
export const WHIP_S = 0.95;
/** A swallowed pearl goes down her this many pieces a second. */
const GULP = 15;
export const GULPS = 3;

/** As if she had always been going this way. */
function layOut(d: Drive, state: WonkState): void {
  const { list, n } = state;
  list.length = PLACES * 4;
  for (let i = 0; i < PLACES; i += 1) {
    const back = ((PLACES - 1 - i) % PLACES) * EACH;
    list[i * 4] = d.x - Math.cos(d.yaw) * back;
    list[i * 4 + 1] = d.y;
    list[i * 4 + 2] = d.z - Math.sin(d.yaw) * back;
    list[i * 4 + 3] = d.yaw;
  }
  n.head = PLACES - 1;
}

export interface Bit {
  x: number;
  y: number;
  z: number;
  /** Which way it points, and how steeply up. */
  yaw: number;
  pitch: number;
}
/** A wave runs down her, one and a bit of it at a time. */
const waveAt = (u: number, far: number) => TURN * (u * 2.3 - far * 1.35);
/** How far to the side the whip has the `i`th piece. */
export function whipAt(state: WonkState, i: number): number {
  const { whip = 9, segs = FIRST } = state.n;
  if (whip >= WHIP_S) return 0;
  const u = whip / WHIP_S;
  const far = (i + 1) / segs;
  return (
    (2 + 0.85 * (i + 1)) *
    Math.sin(waveAt(u, far)) *
    smooth(0, 0.14, u - far * 0.12) *
    smooth(1, 0.72, u)
  );
}

/** Where the way she came is, `back` behind her. */
function pathAt(d: Drive, state: WonkState, back: number, out: Bit): void {
  const { list, n } = state;
  const h = n.head * 4;
  const gap = Math.hypot(d.x - list[h], d.y - list[h + 1], d.z - list[h + 2]);
  let [ax, ay, az] = [d.x, d.y, d.z];
  let [bx, by, bz] = [list[h], list[h + 1], list[h + 2]];
  let u = gap > 0.01 ? back / gap : 1;
  if (back > gap) {
    const at = Math.min(PLACES - 2.01, (back - gap) / EACH);
    const i = Math.floor(at);
    const p = ((n.head - i + PLACES) % PLACES) * 4;
    const q = ((n.head - i - 1 + PLACES) % PLACES) * 4;
    ax = list[p];
    ay = list[p + 1];
    az = list[p + 2];
    bx = list[q];
    by = list[q + 1];
    bz = list[q + 2];
    u = at - i;
  }
  out.x = ax + (bx - ax) * u;
  out.y = ay + (by - ay) * u;
  out.z = az + (bz - az) * u;
}
const NOSE: Bit = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
/** Where the `i`th piece is, whip and all: its middle, on the ground. */
export function bitAt(d: Drive, state: WonkState, i: number, out: Bit): void {
  const { size = 1 } = state.n;
  const piece = PIECE * size;
  const back = HITCH * size + i * piece;
  pathAt(d, state, back - piece / 2, NOSE);
  pathAt(d, state, back + piece / 2, out);
  const dx = NOSE.x - out.x;
  const dy = NOSE.y - out.y;
  const dz = NOSE.z - out.z;
  const flat = Math.hypot(dx, dz);
  let yaw = flat > 0.05 ? Math.atan2(dz, dx) : d.yaw;
  out.x += dx / 2;
  out.y += dy / 2;
  out.z += dz / 2;
  const side = whipAt(state, i);
  if (side !== 0) {
    const by = whipAt(state, i + 1);
    out.x -= Math.sin(yaw) * side;
    out.z += Math.cos(yaw) * side;
    yaw += Math.atan2(side - by, piece);
  }
  out.yaw = yaw;
  out.pitch = Math.atan2(dy, flat);
}

const AT: Bit = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 };
function sweep(p: Play, d: Drive, state: WonkState, isWhip: boolean): number {
  const { segs, whip } = state.n;
  let hits = 0;
  for (let i = 0; i < segs; i += 1) {
    bitAt(d, state, i, AT);
    const { x, y, z, yaw } = AT;
    // The side it is going to, if it is going anywhere.
    const way =
      isWhip && Math.cos(waveAt(whip / WHIP_S, (i + 1) / segs)) < 0 ? -1 : 1;
    const c = -Math.sin(yaw) * way;
    const s = Math.cos(yaw) * way;
    const hard = 34 + 1.4 * i;
    hits += swat(p.sets, x, y + 2, z, isWhip ? 6.5 : 4, (t, far) => {
      if (isWhip) return t.vy > 10 ? null : [c * hard, 22 + 0.7 * i, s * hard];
      if (t.isAwake) return null;
      const out = 14 / Math.max(1, far);
      return [(t.x - x) * out, 9, (t.z - z) * out];
    });
    if (!isWhip) continue;
    for (const { drive: q } of p.cruisers)
      if (
        !q.isAir &&
        Math.hypot(q.x - x, q.z - z) < 8 &&
        Math.abs(q.y - y) < 6
      ) {
        launch(q, c * hard, 32, s * hard);
        hits += 1;
      }
  }
  return hits;
}

export const long: WonkRule = {
  name: "Looooong!",
  on: [
    "This is the longest car in the whole sea. Eat pearls to grow!",
    "Looooong car! Mind your own bottom.",
    "Your car goes on, and on, and on. Turbo cracks the whip!",
  ],
  off: [
    "Snip! You're short again.",
    "Everybody off, please. This is the last stop!",
  ],
  step(w, state, drive) {
    const { d, input, play: p } = w;
    const { n, list } = state;
    const mine: WonkEvent[] = [];
    n.segs ??= FIRST;
    n.size = Math.max(0.5, Math.min(STRETCH, w.stats.size ?? 1));
    n.whip = (n.whip ?? 9) + STEP;
    if (list.length === 0) layOut(d, state);
    const isPressed = input.isTurbo && !n.was;
    n.was = input.isTurbo ? 1 : 0;
    const driven = drive();

    const h = n.head * 4;
    const gone = Math.hypot(
      d.x - list[h],
      d.y - list[h + 1],
      d.z - list[h + 2]
    );
    // Picked up and put down somewhere else.
    if (gone > 24) layOut(d, state);
    else if (gone >= EACH) {
      const more = Math.floor(gone / EACH);
      const [x, y, z] = [list[h], list[h + 1], list[h + 2]];
      for (let i = 1; i <= more; i += 1) {
        const u = (i * EACH) / gone;
        n.head = (n.head + 1) % PLACES;
        const q = n.head * 4;
        list[q] = x + (d.x - x) * u;
        list[q + 1] = y + (d.y - y) * u;
        list[q + 2] = z + (d.z - z) * u;
        list[q + 3] = d.yaw;
      }
    }

    if (p) {
      // What she has picked up goes down in one, and out comes another piece.
      let got = p.pearls - (n.pearls ?? p.pearls);
      if (got < 0) got += 50;
      n.pearls = p.pearls;
      if (got > 0) n.due = Math.min(6, (n.due ?? 0) + 1);
    }
    let isBusy = false;
    for (let i = 0; i < GULPS; i += 1) {
      const key = `gulp${i}`;
      n[key] ??= -1;
      if (n[key] < 0) {
        if (!isBusy && (n.due ?? 0) > 0) {
          n.due -= 1;
          n[key] = 0;
          isBusy = true;
        }
        continue;
      }
      if (n[key] < 1.5) isBusy = true;
      n[key] += GULP * STEP;
      if (n[key] < n.segs) continue;
      n[key] = -1;
      if (n.segs >= LONGEST) continue;
      n.segs += 1;
      n.grown = state.t;
      bitAt(d, state, n.segs - 1, AT);
      mine.push(event("long", "grow", AT, n.segs / LONGEST));
    }

    if (isPressed && n.whip > WHIP_S && !d.ride && d.downT < 0) {
      n.whip = 0;
      n.cracked = 0;
      mine.push(event("long", "whip", d, n.segs / LONGEST));
    }
    const isWhip = n.whip < WHIP_S;
    if (isWhip && !n.cracked && n.whip > WHIP_S * 0.52) {
      n.cracked = 1;
      bitAt(d, state, n.segs - 1, AT);
      mine.push(event("long", "crack", AT, n.segs / LONGEST));
    }
    if (p && (isWhip || paceOf(d) > 8)) {
      const hits = sweep(p, d, state, isWhip);
      if (hits > 0 && isWhip) mine.push(event("long", "hit", AT, 0.6));
    }
    return [...mine, ...driven];
  },
};
