/**
 * The cinematic camera's cuts and the life inside each shot (pure; the
 * camera rig drives them each frame).
 *
 * - **Cuts**: a new shot dips to black and back (`CUT_DIP_S`, wall time):
 *   the old shot holds while the dip rises, the camera jumps at the
 *   darkest moment, the new shot shows as it falls (`stepCut`).
 * - **Moves**: each shot drifts a little after its cut, by its kind
 *   (`shotKind`, `shotMove`): bounded (eased to a hold, or a small
 *   periodic swing), so a paused title screen never wanders off.
 * - **Shake**: an impact's kick, a few decimetres at most, gone in 0.5 s
 *   (`decayShake`, `shakeOffset`).
 */
import type { HullBox, V3, View } from "./cameraMath";

// ---------------------------------------------------------------------------
// Cuts

/** A cut's dip to black and back, in all (wall s). */
export const CUT_DIP_S = 0.35;
const HALF_S = CUT_DIP_S / 2;

function smooth(x: number): number {
  const c = x <= 0 ? 0 : x >= 1 ? 1 : x;
  return c * c * (3 - 2 * c);
}

/** The x in 0–1 whose `smooth` is y. */
function unsmooth(y: number): number {
  const c = y <= 0 ? 0 : y >= 1 ? 1 : y;
  return 0.5 - Math.sin(Math.asin(1 - 2 * c) / 3);
}

/** The dip (0 clear – 1 black) this long into a cut (s). */
export function dipAt(sinceChangeS: number): number {
  if (!(sinceChangeS > 0) || sinceChangeS >= CUT_DIP_S) return 0;
  return sinceChangeS < HALF_S
    ? smooth(sinceChangeS / HALF_S)
    : smooth((CUT_DIP_S - sinceChangeS) / HALF_S);
}

/**
 * A cut this long after the shot changed (s): how black the screen is and
 * whether the new shot shows yet (from the darkest moment on).
 */
export function cutDip(sinceChangeS: number): {
  dip: number;
  showNew: boolean;
} {
  return { dip: dipAt(sinceChangeS), showNew: sinceChangeS >= HALF_S };
}

/** The cut running now (kept by the rig, rewritten in place). */
export interface CutState {
  /** The shot on screen ("" before the first). */
  shown: string;
  /** The shot the running dip cuts to. */
  to: string;
  /** Wall time the running dip began (NaN: none). */
  start: number;
  /** The running dip is past its switch (fading back in). */
  switched: boolean;
  /** Out: the dip now (0–1). */
  dip: number;
  /** Out: the shot on screen changed this frame (hard switch). */
  cutNow: boolean;
}

export function createCut(): CutState {
  return {
    shown: "",
    to: "",
    start: Number.NaN,
    switched: false,
    dip: 0,
    cutNow: false,
  };
}

/** Forgets the shot and any dip (the camera left the cinematic one). */
export function resetCut(c: CutState): void {
  c.shown = "";
  c.to = "";
  c.start = Number.NaN;
  c.switched = false;
  c.dip = 0;
  c.cutNow = false;
}

/**
 * One frame of the cinematic cut: `desired` is the shot the story wants
 * now. `instant` (reduced motion, a seek, or the camera's first frame):
 * a plain cut, no dip. Else a change starts a dip; the screen shows
 * `c.shown` and jumps (`c.cutNow`) at the dip's middle to the latest
 * shot wanted. A change back before the jump fades back in from where
 * the dip is; a change while fading in turns the dip round from its
 * current darkness. So the dip never jumps and never loops.
 */
export function stepCut(
  c: CutState,
  desired: string,
  wall: number,
  instant: boolean
): void {
  c.cutNow = false;
  if (instant || c.shown === "") {
    if (desired !== c.shown) {
      c.shown = desired;
      c.cutNow = true;
    }
    c.to = desired;
    c.start = Number.NaN;
    c.switched = false;
    c.dip = 0;
    return;
  }
  if (Number.isNaN(c.start)) {
    if (desired === c.shown) {
      c.dip = 0;
      return;
    }
    c.start = wall;
    c.to = desired;
    c.switched = false;
  }
  let since = Math.max(0, wall - c.start);
  if (!c.switched) {
    if (desired === c.shown && since < HALF_S) {
      // Changed back before the jump: fade back in from this darkness.
      c.start = wall - (CUT_DIP_S - since);
      c.switched = true;
      c.to = desired;
      since = CUT_DIP_S - since;
    } else c.to = desired;
  } else if (desired !== c.shown) {
    // A new change while fading in: dip again from this darkness.
    const level = dipAt(since);
    const back = HALF_S * unsmooth(level);
    c.start = wall - back;
    c.to = desired;
    c.switched = false;
    since = back;
  }
  if (!c.switched && since >= HALF_S) {
    c.switched = true;
    if (c.to !== c.shown) {
      c.shown = c.to;
      c.cutNow = true;
    }
  }
  if (since >= CUT_DIP_S) {
    c.start = Number.NaN;
    c.switched = false;
    c.dip = 0;
  } else c.dip = dipAt(since);
}

// ---------------------------------------------------------------------------
// The life inside each shot

/**
 * How a shot moves after its cut: `establishing` pushes in slowly;
 * `along` slides along her; `wreck` (under water, on the floor, the
 * wreck) swings a little way round its target; `water` (the camera on
 * the sea, the boats) pushes in gently and sways as if held in a boat;
 * `aboard` (on her deck) only sways; `default` pushes in and cranes up.
 */
export type ShotKind =
  "establishing" | "along" | "wreck" | "water" | "aboard" | "default";

/** A camera this close above the sea (m) is on the water. */
export const WATER_BAND_M = 8;

/** Each story's opening (title) shot: establishing. */
const OPENINGS: ReadonlySet<string> = new Set([
  "establishing",
  "afternoon",
  "morning",
  "storm",
  "giglio",
  "poseidon-party",
  "pier-fire",
  "fog-night",
  "river-midday",
  "gulf-calm",
  "ice-calm",
  "doria-night",
  "harbour-night",
]);

/** Shots that stand on her deck. */
const ABOARD: ReadonlySet<string> = new Set(["deck", "astern"]);

/** A shot's kind: by its name where that says, else by where it stands. */
export function shotKind(id: string, view: View): ShotKind {
  if (ABOARD.has(id)) return "aboard";
  if (OPENINGS.has(id)) return "establishing";
  if (id === "along-hull") return "along";
  if (
    id === "wreck" ||
    id === "on-floor" ||
    id === "grounded-below" ||
    id === "dive" ||
    id.endsWith("-wreck") ||
    id.endsWith("-under") ||
    id.endsWith("-floor") ||
    id.endsWith("-dive")
  )
    return "wreck";
  if (id === "lifeboat" || id === "boats" || id.endsWith("-boats"))
    return "water";
  if (view.pos[1] < 0) return "wreck";
  if (view.pos[1] <= WATER_BAND_M) return "water";
  return "default";
}

/** The most a push-in closes (share of the distance), and over (s). */
export const PUSH_IN = { establishing: 0.1, water: 0.05, default: 0.06 };
const PUSH_S = 20;
/** A framed (giant's) shot pulls back this share instead: she still fits. */
export const FRAMED_PULL_BACK = 0.04;
/** The crane up of a default shot: share of the distance, at most (m). */
const CRANE = { share: 0.03, maxM: 4 };
/** The slide along her: share of the distance, at most (m), over (s). */
export const SLIDE = { share: 0.1, framedShare: 0.03, maxM: 30, s: 16 };
/** The swing round a wreck: at most (rad; framed), one swing (s). */
export const ORBIT = {
  maxRad: (10 * Math.PI) / 180,
  framedRad: (5 * Math.PI) / 180,
  periodS: 50,
};
/**
 * The sway of a camera held on the water: the camera's bob and drift
 * (m) and the aim's wander (rad), at 0.23–0.47 Hz.
 */
export const SWAY = { upM: 0.12, sideM: 0.08, aimRad: 0.0025 };
/** On her deck the sway is this share of the water's. */
const ABOARD_SWAY = 0.6;

export interface MoveOptions {
  /** A framed (giant's) view: never closer. */
  framed?: boolean;
  /** Her heading, three.js (horizontal unit): the way `along` slides. */
  along?: readonly number[] | null;
}

const TAU = Math.PI * 2;

/**
 * The shot's view moved by its kind, `sinceCutS` (wall s) after its cut:
 * the view itself at the cut, eased to a hold or swinging within small
 * bounds after (`wall` drives the sway). Written into `out` (no
 * allocation when given). The rig checks the result against her hull,
 * the floor and the sea's surface (`settleMove`).
 */
export function shotMove(
  view: View,
  kind: ShotKind,
  sinceCutS: number,
  wall: number,
  opts: MoveOptions = {},
  out: View = { pos: [0, 0, 0], target: [0, 0, 0] }
): View {
  const [px, py, pz] = view.pos;
  const [tx, ty, tz] = view.target;
  out.pos[0] = px;
  out.pos[1] = py;
  out.pos[2] = pz;
  out.target[0] = tx;
  out.target[1] = ty;
  out.target[2] = tz;
  out.framed = view.framed;
  const since = sinceCutS > 0 ? sinceCutS : 0;
  const dx = tx - px;
  const dy = ty - py;
  const dz = tz - pz;
  const dist = Math.hypot(dx, dy, dz);
  const flat = Math.hypot(dx, dz);
  if (!(dist > 1e-6)) return out;
  // Screen right (horizontal).
  const rx = flat > 1e-6 ? -dz / flat : 1;
  const rz = flat > 1e-6 ? dx / flat : 0;
  const framed = opts.framed === true;

  // Push in (pull back on a framed view).
  const pushMax =
    kind === "establishing"
      ? PUSH_IN.establishing
      : kind === "water"
        ? PUSH_IN.water
        : kind === "default"
          ? PUSH_IN.default
          : 0;
  if (pushMax > 0) {
    const f = (framed ? -FRAMED_PULL_BACK : pushMax) * smooth(since / PUSH_S);
    out.pos[0] += dx * f;
    out.pos[1] += dy * f;
    out.pos[2] += dz * f;
  }
  if (kind === "default" && !framed)
    out.pos[1] +=
      Math.min(CRANE.maxM, CRANE.share * dist) * smooth(since / PUSH_S);

  if (kind === "along") {
    let ax = rx;
    let az = rz;
    const a = opts.along;
    if (a) {
      const n = Math.hypot(a[0], a[2]);
      if (n > 1e-6) {
        ax = a[0] / n;
        az = a[2] / n;
      }
    }
    const m =
      Math.min(SLIDE.maxM, (framed ? SLIDE.framedShare : SLIDE.share) * dist) *
      smooth(since / SLIDE.s);
    out.pos[0] += ax * m;
    out.pos[2] += az * m;
    out.target[0] += ax * m;
    out.target[2] += az * m;
  }

  if (kind === "wreck") {
    const ang =
      (framed ? ORBIT.framedRad : ORBIT.maxRad) *
      Math.sin((TAU * since) / ORBIT.periodS);
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const ox = px - tx;
    const oz = pz - tz;
    out.pos[0] = tx + ox * c - oz * s;
    out.pos[2] = tz + ox * s + oz * c;
  }

  if (kind === "water" || kind === "aboard") {
    const k = (kind === "aboard" ? ABOARD_SWAY : 1) * smooth(since / 1.5);
    const up =
      0.7 * Math.sin(TAU * 0.23 * wall) +
      0.3 * Math.sin(TAU * 0.41 * wall + 1.3);
    const side =
      0.6 * Math.sin(TAU * 0.31 * wall + 0.7) +
      0.4 * Math.sin(TAU * 0.47 * wall + 2.1);
    const aimUp =
      0.6 * Math.sin(TAU * 0.27 * wall + 0.4) +
      0.4 * Math.sin(TAU * 0.44 * wall + 2.6);
    const aimSide =
      0.6 * Math.sin(TAU * 0.21 * wall + 1.9) +
      0.4 * Math.sin(TAU * 0.37 * wall + 0.2);
    out.pos[0] += rx * SWAY.sideM * side * k;
    out.pos[1] += SWAY.upM * up * k;
    out.pos[2] += rz * SWAY.sideM * side * k;
    const aim = SWAY.aimRad * dist * k;
    out.target[0] += rx * aim * aimSide;
    out.target[1] += aim * aimUp;
    out.target[2] += rz * aim * aimSide;
  }
  return out;
}

/**
 * Settles a move: the largest share of it, at most `allowed`, whose
 * camera `ok` accepts (found by halving the gap to the unmoved camera, so
 * a move that meets her hull stops at its edge instead of jumping back),
 * written into `out`. Returns the share used. `ok` gets the candidate
 * camera and the unmoved one (so it can say "not into her, not through
 * the floor or the sea's surface").
 */
export function settleMove(
  unmoved: View,
  moved: View,
  allowed: number,
  ok: (p: V3, unmovedPos: V3) => boolean,
  out: View
): number {
  const hi0 = allowed > 1 ? 1 : allowed > 0 ? allowed : 0;
  out.framed = unmoved.framed;
  if (hi0 > 0) {
    blendView(unmoved, moved, hi0, out);
    if (ok(out.pos, unmoved.pos)) return hi0;
    let lo = 0;
    let hi = hi0;
    for (let i = 0; i < SETTLE_STEPS; i += 1) {
      const mid = (lo + hi) / 2;
      blendView(unmoved, moved, mid, out);
      if (ok(out.pos, unmoved.pos)) lo = mid;
      else hi = mid;
    }
    blendView(unmoved, moved, lo, out);
    return lo;
  }
  blendView(unmoved, moved, 0, out);
  return 0;
}

/** Halvings `settleMove` tries (the edge to 1/64 of the move). */
const SETTLE_STEPS = 6;

function blendView(a: View, b: View, f: number, out: View): void {
  for (let j = 0; j < 3; j += 1) {
    out.pos[j] = a.pos[j] + (b.pos[j] - a.pos[j]) * f;
    out.target[j] = a.target[j] + (b.target[j] - a.target[j]) * f;
  }
}

/** Whether a ship-frame point is inside any of her hull boxes (+margin). */
export function insideBoxes(
  p: readonly number[],
  boxes: readonly HullBox[],
  margin: number
): boolean {
  for (const b of boxes) {
    if (
      p[0] > b.x[0] - margin &&
      p[0] < b.x[1] + margin &&
      p[1] > b.y[0] - margin &&
      p[1] < b.y[1] + margin &&
      p[2] > b.z[0] - margin &&
      p[2] < b.z[1] + margin
    )
      return true;
  }
  return false;
}

/**
 * Whether a moved camera keeps to the same side of the sea's surface as
 * the unmoved one (and at least `clearM` off it, or as far as that one
 * was): a move never dips a camera in and out of the water.
 */
export function sameSideOfSea(
  y: number,
  unmovedY: number,
  clearM = 1
): boolean {
  const need = Math.min(clearM, Math.abs(unmovedY));
  return unmovedY >= 0 ? y >= need : y <= -need;
}

// ---------------------------------------------------------------------------
// Shake

/** A shake dies away from its strongest in this long (s). */
export const SHAKE_S = 0.5;
/** A full shake's camera kick (m) and aim kick (rad). */
export const SHAKE = { posM: 0.25, aimRad: 0.004 };

/** The shake after `dt` more seconds (linear, 1 → 0 in `SHAKE_S`). */
export function decayShake(level: number, dt: number): number {
  const next = level - (dt > 0 ? dt : 0) / SHAKE_S;
  return next > 0 ? next : 0;
}

/**
 * The shake's offsets now: the camera's (m) into `pos` and the aim's (m,
 * for a target `dist` away) into `aim`. Each axis at most
 * `SHAKE.posM` × level² (and `SHAKE.aimRad` × dist × level²).
 */
export function shakeOffset(
  level: number,
  wall: number,
  dist: number,
  pos: number[],
  aim: number[]
): void {
  const l = level > 0 ? (level > 1 ? 1 : level) : 0;
  const k = l * l;
  const n0 =
    0.6 * Math.sin(TAU * 13 * wall) + 0.4 * Math.sin(TAU * 21 * wall + 1.1);
  const n1 =
    0.6 * Math.sin(TAU * 17 * wall + 2.3) +
    0.4 * Math.sin(TAU * 26 * wall + 0.5);
  const n2 =
    0.6 * Math.sin(TAU * 11 * wall + 4.1) +
    0.4 * Math.sin(TAU * 23 * wall + 3.3);
  pos[0] = SHAKE.posM * k * n0;
  pos[1] = SHAKE.posM * k * n1;
  pos[2] = SHAKE.posM * k * n2;
  const a = SHAKE.aimRad * (dist > 0 ? dist : 0) * k;
  aim[0] = a * n1;
  aim[1] = a * n2;
  aim[2] = a * n0;
}
