import { ramFate } from "../ram/fate";
import type { ShipSpec } from "../ships/types";
import { floorAt } from "../sim/seabed";
import type { BodyPose, SimTrack } from "../sim/track";
import { shipToEarth } from "../walk/slope";
import { partFor } from "../walk/step";
import { fallenState, type FallenPiece, type FallenState } from "./fallen";
import { halfBreadthAt } from "./scatter";
import type { DiveFind, V3 } from "./types";

/**
 * How her wreck lies: the run's last frame (ruling R3), each part's pose,
 * its ship-x extent after the break, the floor under her. Then where each
 * find is on it (earth frame) and where the sub arrives (R10, R31). Earth
 * frame throughout: x along her heading at the first event, y to port,
 * z up, z = 0 the sea.
 */

/** One part of her on the floor: its pose and its ship-x extent. */
export interface LiePart {
  pose: BodyPose;
  /** Ship x it holds: the stern −∞..breakX, the bow breakX..∞, whole all. */
  fromX: number;
  toX: number;
}

export interface WreckLie {
  parts: LiePart[];
  broken: boolean;
  breakX: number | null;
  /** The floor's depth under her centre (m, + down). */
  depthM: number;
  /** Earth: the middle of her parts (a broken wreck's: between them). */
  centre: V3;
  /**
   * The pieces the scene has laid on the floor (or is laying) by the
   * run's end (fallen.ts): her foremast and each funnel that fell. A
   * piece not listed still stands on her.
   */
  fallen: Partial<Record<FallenPiece, Exclude<FallenState, "standing">>>;
}

/**
 * How far off her end the sub arrives (m, the R10 ruling): 0.6 of the
 * site's visibility, 6..25 m, so the first view shows her, not black fog
 * (the Titanic's 20 m water put a 25 m arrival in 95% fog). Murky or
 * unknown water: 6 m.
 */
export function arrivalOffM(visibilityM: number): number {
  const v = Number.isFinite(visibilityM) ? visibilityM : 0;
  return Math.min(
    ARRIVAL_OFF_M,
    Math.max(ARRIVAL_OFF_MIN_M, ARRIVAL_OFF_SHARE * v)
  );
}

/**
 * The least an arrival standing `offM` off her clears any of her (m):
 * 15 m, or 3/4 of the stand-off when that is nearer (else the clearance
 * would push every near arrival back out).
 */
export function arrivalClearM(offM: number): number {
  return Math.min(ARRIVAL_CLEAR_M, ARRIVAL_CLEAR_SHARE * offM);
}

/** A spot the sub goes to and how it looks there (rad; pitch + up). */
export interface DiveStop {
  to: V3;
  yaw: number;
  pitch: number;
}

/** How far the lead-in starts above where it ends (m). */
export const ARRIVAL_DROP_M = 60;
/** Off her end (m) where the sub arrives at most (clear water, R10). */
export const ARRIVAL_OFF_M = 25;
/** Off her end (m) where the sub arrives at least (the murkiest water). */
export const ARRIVAL_OFF_MIN_M = 6;
/** The share of the site's visibility the arrival stands off her end. */
export const ARRIVAL_OFF_SHARE = 0.6;
/** The least the arrival clears any of her (m), when it stands 25 m off. */
export const ARRIVAL_CLEAR_M = 15;
/** Nearer in, the clearance is this share of the stand-off. */
const ARRIVAL_CLEAR_SHARE = 0.75;
/** The arrival's highest (earth z, m): the sub stays 2 m under the sea. */
export const ARRIVAL_TOP_Z = -4;
/** The lead-in's start's highest (earth z, m). */
export const LEAD_IN_TOP_Z = -3;
/** The arrival's height over the floor at least, where there is room (m). */
const FLOOR_ROOM_M = 6;
/** Never closer to the floor than this (m): the sub's 1.5 m sphere. */
const FLOOR_MIN_M = 1.5;
/** The debris field's stop over the floor (m). */
const DEBRIS_STOP_M = 5;
/**
 * How far ahead along the line the debris stop looks at the floor (m):
 * near enough to see through the murk (the Titanic's 20 m water is
 * about half fog at 10 m), so her debris fills the window.
 */
const DEBRIS_LOOK_M = 12;
/**
 * The stern part's Go stop stands this share of the arrival's stand-off
 * off her stern post (clearing her by as much less), so her propellers
 * and rudder, a few metres in from the post, are within the murk's reach
 * (the Fitzgerald's, keel up in 15 m water).
 */
export const STERN_SHARE = 0.6;
/** The look's limit (rad, R11). */
const PITCH_MAX = (70 * Math.PI) / 180;

/**
 * A run can be dived once it is done and she rests on the bottom: `sank`
 * (every part on the floor) or `aground` (R2). Never while it computes,
 * never for a run that floats or ends afloat keel up.
 *
 * A ram run (`ram`, ram mode R4) also dives a struck ship sunk onto the
 * Solent's 20 m floor (`ramFate` "floor": broken, or both ends down),
 * which the sim ends `floated` at the shelter with her upperworks out: the
 * end card calls her sunk, so she is a wreck to dive like any other. No
 * other run changes.
 */
export function canDive(
  track: SimTrack | null,
  done: boolean,
  ram = false
): boolean {
  if (!track || !done || track.frames.length === 0) return false;
  if (track.frames[track.frames.length - 1].bodies.length === 0) return false;
  if (track.outcome === "sank" || track.outcome === "aground") return true;
  return ram && ramFate(track) === "floor";
}

/** The ship x a part really holds (its extent clipped to her hull). */
function span(part: LiePart, spec: ShipSpec): [number, number] {
  const st = spec.stations;
  return [
    Math.max(st[0].x, part.fromX),
    Math.min(st[st.length - 1].x, part.toX),
  ];
}

/** The wreck as the run's last frame leaves her. */
export function wreckLie(track: SimTrack, spec: ShipSpec): WreckLie {
  const frame = track.frames[track.frames.length - 1];
  const bodies = frame ? frame.bodies : [];
  const broken = bodies.some((b) => b.part !== "whole");
  const breakX = broken ? track.breakX : null;
  const parts: LiePart[] = bodies.map((b) => ({
    pose: { ...b },
    fromX: b.part === "bow" && breakX !== null ? breakX : -Infinity,
    toX: b.part === "stern" && breakX !== null ? breakX : Infinity,
  }));
  const centre: V3 = [0, 0, 0];
  for (const p of parts) {
    const [lo, hi] = span(p, spec);
    const m = shipToEarth(p.pose, [(lo + hi) / 2, 0, spec.depth / 2]);
    for (let k = 0; k < 3; k += 1) centre[k] += m[k] / parts.length;
  }
  const endT = frame ? frame.t : 0;
  const fallen: WreckLie["fallen"] = {};
  const pieces: FallenPiece[] = ["foremast"];
  for (const e of track.events)
    if (e.kind === "funnel-falls" && e.index !== undefined)
      pieces.push(`funnel-${e.index}`);
  for (const piece of pieces) {
    const state = fallenState(track, spec.id, piece, endT);
    if (state !== "standing") fallen[piece] = state;
  }
  return {
    parts,
    broken,
    breakX,
    depthM: parts.length ? -floorAt(spec, centre[0], centre[1]) : 0,
    centre,
    fallen,
  };
}

/** The part holding ship x (null when that part is not in the lie). */
function partAt(lie: WreckLie, x: number): LiePart | null {
  const id = partFor(x, lie.breakX, lie.broken);
  const p = lie.parts.find((k) => k.pose.part === id);
  if (!p || x < p.fromX || x > p.toX) return null;
  return p;
}

const partNamed = (lie: WreckLie, id: BodyPose["part"]) =>
  lie.parts.find((k) => k.pose.part === id) ?? null;

/** A ship-frame point of a part dropped onto the floor. */
function onFloor(spec: ShipSpec, pose: BodyPose, p: readonly number[]): V3 {
  const e = shipToEarth(pose, p);
  e[2] = floorAt(spec, e[0], e[1]);
  return e;
}

/** Unit horizontal direction from the stern part to the bow part. */
function partLine(stern: BodyPose, bow: BodyPose): [number, number] {
  const dx = bow.x - stern.x;
  const dy = bow.y - stern.y;
  const len = Math.hypot(dx, dy);
  if (len > 1e-6) return [dx / len, dy / len];
  return [Math.cos(stern.yaw), Math.sin(stern.yaw)];
}

function placeWhere(
  w: DiveFind["where"],
  lie: WreckLie,
  spec: ShipSpec
): V3 | null {
  switch (w.on) {
    case "hull": {
      const p = partAt(lie, w.x);
      return p ? shipToEarth(p.pose, [w.x, w.y, w.z]) : null;
    }
    case "floor": {
      const p = partAt(lie, w.x);
      return p ? onFloor(spec, p.pose, [w.x, w.y, w.z ?? 0]) : null;
    }
    case "debris": {
      if (!lie.broken) return null;
      const s = partNamed(lie, "stern");
      const b = partNamed(lie, "bow");
      if (!s || !b) return null;
      const [ux, uy] = partLine(s.pose, b.pose);
      const x = s.pose.x + (b.pose.x - s.pose.x) * w.along - uy * w.side;
      const y = s.pose.y + (b.pose.y - s.pose.y) * w.along + ux * w.side;
      return [x, y, floorAt(spec, x, y)];
    }
    case "fallen": {
      const state = lie.fallen[w.piece];
      // On the floor exactly when the scene has laid it there (fallen.ts),
      // through her first part's pose as the scene's spot is.
      if (state === "floor") {
        const first = lie.parts[0];
        return first ? onFloor(spec, first.pose, [w.x, 0, w.z]) : null;
      }
      if (state === "falling") return null;
      const st = w.standing;
      if (!st) return null;
      const q = partAt(lie, st.x);
      return q ? shipToEarth(q.pose, [st.x, st.y, st.z]) : null;
    }
  }
}

/**
 * How far under the floor a find may lie and still show (m): her plating
 * sits a little into the mud; deeper than this, the sub (kept 1.5 m over
 * the floor) could never reach it.
 */
export const FIND_BURIED_M = 2;

/**
 * Where a find is (earth) before the buried rule, or null when it cannot
 * be shown: debris on a whole wreck, a find on a part that is not there,
 * or one out of the water (z > 0: the sub cannot go there; the
 * Concordia's rock as she lay). `findPosition` is what the dive uses.
 */
export function findSpot(
  find: DiveFind,
  lie: WreckLie,
  spec: ShipSpec
): V3 | null {
  const p = placeWhere(find.where, lie, spec);
  if (!p) return null;
  if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
  if (!Number.isFinite(p[2]) || p[2] > 0) return null;
  return p;
}

/**
 * Where a find is (earth), or null when it cannot be shown: `findSpot`'s
 * reasons, or a `hidesBuried` find buried in the floor (a giant upside
 * down on her upper decks: the Legend's AquaDome in the Poseidon's
 * wreck). Only the giants' finds carry the flag, so no older ship's dive
 * changes (`lieSims.test.ts` lists every find the rule hides).
 */
export function findPosition(
  find: DiveFind,
  lie: WreckLie,
  spec: ShipSpec
): V3 | null {
  const p = findSpot(find, lie, spec);
  if (!p) return null;
  if (find.hidesBuried && p[2] < floorAt(spec, p[0], p[1]) - FIND_BURIED_M)
    return null;
  return p;
}

/**
 * Which way a find faces (earth, unit): what it rests on looks this way,
 * so its marker stands on her deck or lies flush with her side as she
 * lies. A hull find out on her side (at least 0.6 of her half-breadth
 * there, below her deck edge) faces straight out of that side; one on
 * her deck faces her deck's up; anything on the floor faces up.
 */
export function findUp(find: DiveFind, lie: WreckLie, spec: ShipSpec): V3 {
  const w = find.where;
  if (w.on !== "hull") return [0, 0, 1];
  const p = partAt(lie, w.x);
  if (!p) return [0, 0, 1];
  const hb = halfBreadthAt(spec, w.x, w.z);
  const onSide = Math.abs(w.y) >= 0.6 * hb && w.z < spec.sheerZ(w.x) - 0.3;
  const d: V3 = onSide ? [0, Math.sign(w.y) || 1, 0] : [0, 0, 1];
  const o = shipToEarth(p.pose, [0, 0, 0]);
  const e = shipToEarth(p.pose, d);
  const n: V3 = [e[0] - o[0], e[1] - o[1], e[2] - o[2]];
  const len = Math.hypot(n[0], n[1], n[2]) || 1;
  return [n[0] / len, n[1] / len, n[2] / len];
}

/**
 * Points over every part of her (earth): her stations' offsets both sides
 * and her superstructure boxes' corners, for keeping the arrival clear.
 */
function hullSamples(lie: WreckLie, spec: ShipSpec): V3[] {
  const pts: V3[] = [];
  const st = spec.stations;
  for (const part of lie.parts) {
    const [lo, hi] = span(part, spec);
    for (const s of st) {
      if (s.x < lo || s.x > hi) continue;
      for (const [z, hb] of s.offsets) {
        pts.push(shipToEarth(part.pose, [s.x, hb, z]));
        if (hb > 0) pts.push(shipToEarth(part.pose, [s.x, -hb, z]));
      }
    }
    for (const box of spec.superstructure) {
      const a = Math.max(lo, box.fromX);
      const b = Math.min(hi, box.toX);
      if (a > b) continue;
      for (const x of [a, (a + b) / 2, b]) {
        const hb = box.halfBreadthM ?? spec.beam / 2;
        for (const z of [box.baseZ ?? spec.sheerZ(x), box.topZ])
          for (const y of [hb, 0, -hb])
            pts.push(shipToEarth(part.pose, [x, y, z]));
      }
    }
  }
  return pts;
}

function clearance(p: readonly number[], pts: readonly V3[]): number {
  let best = Infinity;
  for (const q of pts) {
    const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}

/**
 * How high over the floor a stop `offM` off her keeps at least (m): 6 m,
 * or half the stand-off nearer in, so a bow dug into the floor (the
 * Carpathia's) is not looked at from out in the fog above it.
 */
function floorRoomM(offM: number): number {
  return Math.min(FLOOR_ROOM_M, offM / 2);
}

/** The height a stop takes over (x, y), or null where it is too shallow. */
function stopZ(spec: ShipSpec, x: number, y: number, z: number, roomM: number) {
  const floor = floorAt(spec, x, y);
  const zz = Math.min(ARRIVAL_TOP_Z, Math.max(z, floor + roomM));
  return zz >= floor + FLOOR_MIN_M ? zz : null;
}

/** Yaw and pitch (+ up, limited) that look from `from` at `at`. */
function lookAt(from: V3, at: readonly number[]) {
  const dx = at[0] - from[0];
  const dy = at[1] - from[1];
  const h = Math.hypot(dx, dy);
  const yaw = h > 1e-9 ? Math.atan2(dy, dx) : 0;
  const pitch = Math.atan2(at[2] - from[2], Math.max(h, 1e-9));
  return { yaw, pitch: Math.max(-PITCH_MAX, Math.min(PITCH_MAX, pitch)) };
}

/**
 * The cheapest spot near `want` (moving out along `out`, sideways and up
 * as little as it can) that clears her by `arrivalClearM(offM)`, sits
 * `floorRoomM(offM)` over the floor and under ARRIVAL_TOP_Z; `want`
 * itself (clamped) if none does.
 */
function settle(
  want: V3,
  out: [number, number],
  offM: number,
  lie: WreckLie,
  spec: ShipSpec,
  roomM: number = floorRoomM(offM)
): V3 {
  const clearM = arrivalClearM(offM);
  const pts = hullSamples(lie, spec);
  const tries: { cost: number; p: V3 }[] = [];
  for (const rise of [0, 5, 10, 15, 20, 30, 45])
    for (const more of [0, 10, 20, 35, 50, 80])
      for (const side of [0, 15, -15, 30, -30, 50, -50]) {
        const x = want[0] + out[0] * more - out[1] * side;
        const y = want[1] + out[1] * more + out[0] * side;
        const z = stopZ(spec, x, y, want[2] + rise, roomM);
        if (z === null) continue;
        tries.push({
          // Level first (moving out keeps her deck edge in view).
          cost: 2 * rise + more + 1.2 * Math.abs(side),
          p: [x, y, z],
        });
      }
  tries.sort((a, b) => a.cost - b.cost);
  for (const t of tries) if (clearance(t.p, pts) >= clearM + 0.5) return t.p;
  // Nothing clear (never for the real wrecks): the wanted spot, clamped
  // under the sea, never NaN.
  const floor = floorAt(spec, want[0], want[1]);
  return [
    want[0],
    want[1],
    Math.min(ARRIVAL_TOP_Z, Math.max(want[2], floor + roomM)),
  ];
}

/** Unit horizontal direction of a part's ship ±x in earth. */
function headingOf(pose: BodyPose, sign: 1 | -1): [number, number] {
  const o = shipToEarth(pose, [0, 0, 0]);
  const e = shipToEarth(pose, [sign, 0, 0]);
  const dx = e[0] - o[0];
  const dy = e[1] - o[1];
  const h = Math.hypot(dx, dy);
  if (h > 0.2) return [dx / h, dy / h];
  return [sign * Math.cos(pose.yaw), sign * Math.sin(pose.yaw)];
}

/**
 * The point of her end the sub arrives at: her deck edge there, or the
 * first point down her stem or stern post from it that is in the water
 * (under ARRIVAL_TOP_Z) and clear of the floor (FLOOR_MIN_M), so a close
 * arrival is close to what it looks at. An end lying keel up (the
 * Fitzgerald's stern) has its deck edge buried: the point is low on her
 * post, under her propeller and rudder. Null when no point of the post
 * is both (the Concordia's bow, out of the water on the rocks).
 */
function endTip(part: LiePart, x: number, spec: ShipSpec): V3 | null {
  const top = spec.sheerZ(x);
  const steps = 12;
  let wet: V3 | null = null;
  for (let k = 0; k <= steps; k += 1) {
    const p = shipToEarth(part.pose, [x, 0, top * (1 - k / steps)]);
    if (p[2] > ARRIVAL_TOP_Z) continue;
    if (p[2] >= floorAt(spec, p[0], p[1]) + FLOOR_MIN_M) return p;
    // In the water but in the floor: a bow dug in (the Carpathia's) is
    // still looked at from her deck edge.
    wet = wet ?? p;
  }
  return wet;
}

/** How far under ARRIVAL_TOP_Z her plating must be to arrive at it (m). */
const SIDE_UNDER_M = 2;

/**
 * Off her side nearest an end that is out of the water: the highest point
 * of her plating under the sea (SIDE_UNDER_M under ARRIVAL_TOP_Z, clear of
 * the floor) at the station nearest that end that has one, `offM` out
 * along the side's own outward way (level), facing it. Null when none of
 * her is under the sea.
 */
function sideStop(
  part: LiePart,
  x0: number,
  offM: number,
  lie: WreckLie,
  spec: ShipSpec
): DiveStop | null {
  const [lo, hi] = span(part, spec);
  const stations = spec.stations
    .filter((st) => st.x >= lo && st.x <= hi)
    .sort((a, b) => Math.abs(a.x - x0) - Math.abs(b.x - x0));
  for (const st of stations) {
    let best: { p: V3; out: [number, number] } | null = null;
    st.offsets.forEach(([z, hb], j) => {
      if (hb <= 0) return;
      for (const side of [1, -1]) {
        const p = shipToEarth(part.pose, [st.x, side * hb, z]);
        if (p[2] > ARRIVAL_TOP_Z - SIDE_UNDER_M) continue;
        if (p[2] < floorAt(spec, p[0], p[1]) + FLOOR_MIN_M) continue;
        if (best && p[2] <= best.p[2]) continue;
        // Her side's outward way there, level; lying nearly flat (the
        // Normandie's 79°: her side faces up or down), her deck faces the
        // side instead: off her deck edge, the way her deck faces.
        let q = shipToEarth(part.pose, [st.x, side * (hb + 1), z]);
        let h = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (h < 0.2 && j === st.offsets.length - 1) {
          q = shipToEarth(part.pose, [st.x, side * hb, z + 1]);
          h = Math.hypot(q[0] - p[0], q[1] - p[1]);
        }
        if (h < 0.2) continue;
        best = { p, out: [(q[0] - p[0]) / h, (q[1] - p[1]) / h] };
      }
    });
    if (!best) continue;
    const { p, out } = best;
    const want: V3 = [p[0] + out[0] * offM, p[1] + out[1] * offM, p[2]];
    const to = settle(want, out, offM, lie, spec);
    return { to, ...lookAt(to, p) };
  }
  return null;
}

/**
 * By a sandbar, the bar is where she was heading: it would stand between the
 * sub and her stem. The sub arrives off her port side in the channel, a
 * little forward, looking at her middle.
 */
function beamStop(
  part: LiePart,
  offM: number,
  lie: WreckLie,
  spec: ShipSpec
): DiveStop {
  const at = shipToEarth(part.pose, [0, 0, spec.draught * 0.8]);
  const [fx, fy] = headingOf(part.pose, 1);
  const c = Math.cos(1.25);
  const s = Math.sin(1.25);
  const out: [number, number] = [fx * c - fy * s, fx * s + fy * c];
  const m = offM + spec.beam / 2;
  const to = settle(
    [at[0] + out[0] * m, at[1] + out[1] * m, at[2]],
    out,
    offM,
    lie,
    spec
  );
  return { to, ...lookAt(to, at) };
}

/**
 * `offM` off one end of a part, level with her deck edge there (or as
 * `endTip` finds it), facing it; off her side nearest that end where the
 * end is out of the water, or a sandbar lies in front of it.
 */
function endStop(
  part: LiePart,
  end: "stem" | "stern",
  offM: number,
  lie: WreckLie,
  spec: ShipSpec
): DiveStop {
  const st = spec.stations;
  const x = end === "stem" ? st[st.length - 1].x : st[0].x;
  const tip = endTip(part, x, spec);
  if (end === "stem" && spec.sandbar) return beamStop(part, offM, lie, spec);
  if (!tip) {
    const side = sideStop(part, x, offM, lie, spec);
    if (side) return side;
  }
  const at = tip ?? shipToEarth(part.pose, [x, 0, spec.sheerZ(x)]);
  const out = headingOf(part.pose, end === "stem" ? 1 : -1);
  const want: V3 = [at[0] + out[0] * offM, at[1] + out[1] * offM, at[2]];
  const to = settle(want, out, offM, lie, spec);
  return { to, ...lookAt(to, at) };
}

/** Over the debris field: the middle between her parts, along the line. */
function debrisStop(
  stern: LiePart,
  bow: LiePart,
  offM: number,
  lie: WreckLie,
  spec: ShipSpec
): DiveStop {
  const line = partLine(stern.pose, bow.pose);
  const x = (stern.pose.x + bow.pose.x) / 2;
  const y = (stern.pose.y + bow.pose.y) / 2;
  const want: V3 = [x, y, floorAt(spec, x, y) + DEBRIS_STOP_M];
  // Out of her way square to the line (port first), if she is in the way.
  const to = settle(
    want,
    [-line[1], line[0]],
    offM,
    lie,
    spec,
    Math.min(floorRoomM(offM), DEBRIS_STOP_M)
  );
  const ax = to[0] + line[0] * DEBRIS_LOOK_M;
  const ay = to[1] + line[1] * DEBRIS_LOOK_M;
  const look = lookAt(to, [ax, ay, floorAt(spec, ax, ay)]);
  return { to, yaw: Math.atan2(line[1], line[0]), pitch: look.pitch };
}

/** The bow part's stop (or the whole wreck's), or the first part's. */
function bowStop(lie: WreckLie, spec: ShipSpec, offM: number): DiveStop {
  const part =
    partNamed(lie, "bow") ?? partNamed(lie, "whole") ?? lie.parts[0] ?? null;
  if (!part) {
    const z = Math.min(ARRIVAL_TOP_Z, -lie.depthM + FLOOR_ROOM_M);
    return { to: [lie.centre[0], lie.centre[1], z], yaw: 0, pitch: 0 };
  }
  return endStop(part, "stem", offM, lie, spec);
}

/**
 * The lead-in (R10): it ends `arrivalOffM(visibilityM)` off the bow (or
 * the bow part; 0.6 of the site's visibility, 6..25 m), level with her
 * deck edge (at least `floorRoomM` over the floor, at most 4 m under the
 * sea, and `arrivalClearM` clear of her), looking at her stem; it starts
 * 60 m above that (at most 3 m under the sea).
 */
export function arrival(
  lie: WreckLie,
  spec: ShipSpec,
  visibilityM: number
): { from: V3; to: V3; yaw: number; pitch: number } {
  const s = bowStop(lie, spec, arrivalOffM(visibilityM));
  const from: V3 = [
    s.to[0],
    s.to[1],
    Math.min(LEAD_IN_TOP_Z, s.to[2] + ARRIVAL_DROP_M),
  ];
  return { from, to: s.to, yaw: s.yaw, pitch: s.pitch };
}

/**
 * The places the found list's Go buttons take the sub (R31): "wreck" for
 * a whole wreck (the arrival's end); "bow", "stern" and "debris" for a
 * broken one (`arrivalOffM(visibilityM)` off each part's end, facing it;
 * over the middle between them, 5 m over the floor, looking along the
 * line). Each clears her as the arrival does; the stern stop stands
 * nearer (STERN_SHARE) so her propellers and rudder read.
 */
export function partArrivals(
  lie: WreckLie,
  spec: ShipSpec,
  visibilityM: number
): {
  id: "bow" | "stern" | "debris" | "wreck";
  to: V3;
  yaw: number;
  pitch: number;
}[] {
  const off = arrivalOffM(visibilityM);
  const stern = partNamed(lie, "stern");
  const bow = partNamed(lie, "bow");
  if (!lie.broken || !stern || !bow)
    return [{ id: "wreck", ...bowStop(lie, spec, off) }];
  return [
    { id: "bow", ...endStop(bow, "stem", off, lie, spec) },
    { id: "debris", ...debrisStop(stern, bow, off, lie, spec) },
    { id: "stern", ...endStop(stern, "stern", off * STERN_SHARE, lie, spec) },
  ];
}
