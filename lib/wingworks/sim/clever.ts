// The clever parts in flight: a balloon lifts without speed, a booster
// pushes hard for a few seconds and drops off, a parachute brings the plane
// down slowly anywhere. (Floats are ground contacts: flight.ts.) Pure and
// deterministic, like the rest of the flight.
import {
  add,
  cross,
  len,
  qConj,
  qRotate,
  scale,
  sub,
  v3,
  type Vec3,
} from "../math";
import type { ResolvedPart } from "../build/layout";
import { cleverOf, type CleverKind } from "../parts/catalog";
import { AIR, G, type Loads } from "./aero";
import { dropOff } from "./damage";
import type { FlightEvent, FlightState } from "./flight";

export interface CleverState {
  /** 0..1, eases over 2 s toward `balloonOn`. */
  balloonFill: number;
  balloonOn: boolean;
  /**
   * Seconds left per booster uid; absent = not lit; dropped boosters are
   * gone from parts.
   */
  boosterLeft: Record<string, number>;
  chuteOpen: boolean;
  /** 0..1 over 1.5 s. */
  chuteOpenness: number;
}

/** Balloons give no lift at this height above the sea, m. */
export const BALLOON_CEILING = 900;
/** Seconds for a balloon to fill or empty. */
const BALLOON_FILL_TIME = 2;
/** A full balloon's whole drag area (Cd x area), m^2. */
const BALLOON_DRAG = 3;
/** Seconds for a parachute to open fully. */
const CHUTE_OPEN_TIME = 1.5;
/**
 * The most an opening parachute pulls, in the plane's weights: it slows
 * the plane hard, never so hard that it snaps it.
 */
const CHUTE_MOST = 2.5;
/**
 * Under an open parachute a touch slower than this (m/s into the ground,
 * on any part) never tears or crashes.
 */
export const CHUTE_SAFE_SINK = 6;

const KINDS: readonly CleverKind[] = [
  "balloon",
  "booster",
  "parachute",
  "floats",
];

export function newCleverState(): CleverState {
  return {
    balloonFill: 1,
    balloonOn: true,
    boosterLeft: {},
    chuteOpen: false,
    chuteOpenness: 0,
  };
}

/** The clever kinds on the plane, in button order. */
export function cleverKinds(parts: ResolvedPart[]): CleverKind[] {
  const on = new Set<CleverKind>();
  for (const p of parts) {
    const k = cleverOf(p.def);
    if (k) on.add(k);
  }
  return KINDS.filter((k) => on.has(k));
}

const liftCache = new WeakMap<ResolvedPart[], number>();

/**
 * Every balloon's full lift together, N, at the sea (0: no balloons).
 * Cached on the parts list, which is replaced whenever a part goes.
 */
export function balloonsLift(parts: ResolvedPart[]): number {
  const hit = liftCache.get(parts);
  if (hit !== undefined) return hit;
  let lift = 0;
  for (const p of parts) if (p.def.balloon) lift += p.def.balloon.lift;
  liftCache.set(parts, lift);
  return lift;
}

/** The balloons' whole upward push now, N (world up). */
export function balloonLift(s: FlightState, altitude: number): number {
  const fade = Math.max(0, 1 - altitude / BALLOON_CEILING);
  return balloonsLift(s.parts) * s.clever.balloonFill * fade;
}

/** Air against a point of the plane (plane-local, still air). */
function airAt(s: FlightState, velBody: Vec3, r: Vec3): Vec3 {
  return scale(add(velBody, cross(s.omega, r)), -1);
}

function drag(air: Vec3, area: number): Vec3 {
  return scale(air, 0.5 * AIR * len(air) * area);
}

/**
 * The clever parts' force and torque, plane-local about the COM (gravity,
 * the air on the ordinary parts and the ground are elsewhere): each
 * balloon's lift straight up (world) and its big drag at its centre, each
 * lit booster's push, and an open parachute's drag: the air at its pack,
 * capped at CHUTE_MOST weights, pulling through the COM (its lines hang
 * the plane level wherever the pack sits, so the helper can hold the nose
 * up: pulled at the pack, a chute on the tail hangs the plane nose down
 * all the way, and one on the roof swings it to the pitch clamp as it
 * opens). On the ground it only brakes: its pull along the ground.
 */
export function cleverLoads(
  s: FlightState,
  velBody: Vec3,
  altitude: number
): Loads {
  let force = v3(0, 0, 0);
  let torque = v3(0, 0, 0);
  const c = s.clever;
  const com = s.mp.com;
  const conj = qConj(s.rot);
  const fade = Math.max(0, 1 - altitude / BALLOON_CEILING);
  const upBody = qRotate(conj, v3(0, 1, 0));
  let chute = v3(0, 0, 0);
  for (const p of s.parts) {
    const r = sub(p.pos, com);
    let f = v3(0, 0, 0);
    const d = p.def;
    if (d.balloon && c.balloonFill > 0) {
      const extra = Math.max(BALLOON_DRAG - d.dragArea, 0) * c.balloonFill;
      f = add(
        scale(upBody, d.balloon.lift * c.balloonFill * fade),
        drag(airAt(s, velBody, r), extra)
      );
    } else if (d.booster && (c.boosterLeft[p.placed.uid] ?? 0) > 0) {
      const dir = d.booster.dir;
      f = scale(
        qRotate(p.rot, p.mirrored ? v3(dir.x, dir.y, -dir.z) : dir),
        d.booster.thrust
      );
    } else if (d.chute && c.chuteOpen && c.chuteOpenness > 0) {
      const pull = drag(
        airAt(s, velBody, r),
        d.chute.dragArea * c.chuteOpenness
      );
      chute = add(chute, pull);
      continue;
    }
    force = add(force, f);
    torque = add(torque, cross(r, f));
  }
  const pull = len(chute);
  if (pull > 1e-9) {
    const most = CHUTE_MOST * s.mp.mass * G;
    const k = pull > most ? most / pull : 1;
    if (s.onGround) {
      // Along the ground only: it brakes, never lifts the plane.
      const w = qRotate(s.rot, scale(chute, k));
      force = add(force, qRotate(conj, v3(w.x, 0, w.z)));
    } else {
      force = add(force, scale(chute, k));
    }
  }
  return { force, torque };
}

/**
 * A clever button pressed (only while rolling or flying): the balloon
 * toggles; the booster lights every booster not yet lit; the parachute
 * opens (once: it can't close; and only once the plane has been in the
 * air, as its button is greyed until then, so a stray tap on the takeoff
 * roll never ends the flight), and on a landing roll it brakes like a
 * touchdown (engines cut; stopped on a runway is `landed`); floats have no
 * button.
 */
export function pressClever(s: FlightState, kind: CleverKind): void {
  if (s.phase !== "rolling" && s.phase !== "flying") return;
  const c = s.clever;
  if (kind === "balloon") {
    if (s.parts.some((p) => p.def.balloon)) c.balloonOn = !c.balloonOn;
  } else if (kind === "booster") {
    for (const p of s.parts) {
      const b = p.def.booster;
      if (b && !(p.placed.uid in c.boosterLeft))
        c.boosterLeft[p.placed.uid] = b.burn;
    }
  } else if (kind === "parachute") {
    if (s.airborneOnce && !c.chuteOpen && s.parts.some((p) => p.def.chute)) {
      c.chuteOpen = true;
      if (s.phase === "rolling") s.braking = true;
    }
  }
}

/**
 * Time passes for the clever parts: balloons fill or empty, an open chute
 * opens further, lit boosters burn, and the ones burnt out drop off
 * together (a `drop` event).
 */
export function advanceClever(s: FlightState, dt: number): FlightEvent[] {
  const c = s.clever;
  const fill = dt / BALLOON_FILL_TIME;
  c.balloonFill = c.balloonOn
    ? Math.min(c.balloonFill + fill, 1)
    : Math.max(c.balloonFill - fill, 0);
  if (c.chuteOpen)
    c.chuteOpenness = Math.min(c.chuteOpenness + dt / CHUTE_OPEN_TIME, 1);
  const out: string[] = [];
  for (const uid of Object.keys(c.boosterLeft)) {
    c.boosterLeft[uid] -= dt;
    if (c.boosterLeft[uid] <= 1e-9) {
      out.push(uid);
      delete c.boosterLeft[uid];
    }
  }
  return out.length > 0 ? dropOff(s, out) : [];
}

/** Lit boosters still pushing. */
export function boosting(s: FlightState): boolean {
  return Object.keys(s.clever.boosterLeft).length > 0;
}
