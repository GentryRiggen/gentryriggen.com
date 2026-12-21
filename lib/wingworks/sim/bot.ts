// A robot pilot for the sims. It only moves the finger (FlightInput): it
// asks for a bank and a climb the way a child would, and leaves the rest to
// the flight model, including the auto-approach that lands the plane once it
// is lined up, low and coming down. It presses the clever buttons only when
// told to (`BotGoal.press`). Pure and deterministic.
import { add, qRotate, v3, type Vec3 } from "../math";
import type { CleverKind } from "../parts/catalog";
import { surfaceAt, type Runway, type World } from "../world/world";
import { STEP, attitudeOf, type FlightInput, type FlightState } from "./flight";

export interface BotGoal {
  kind: "climb" | "level" | "land" | "deliver";
  /** Runway to land on (`land`); the home runway (the spawn's) if unset. */
  runway?: string;
  /** `deliver`: the airports it flies from and to. */
  from?: string;
  to?: string;
  /**
   * `deliver`: hold exactly this height (m above the sea) on the way and
   * never look at the ground (a careless pilot). Unset: a cruise height
   * over the highest ground on the straight line still to fly, plus CLEAR.
   */
  cruise?: number;
  /**
   * Clever buttons to tap, each once, on the step whose start is `at`
   * seconds into the flight (or just before it), on the ground or in the
   * air.
   */
  press?: { kind: CleverKind; at: number }[];
}

const DEG = Math.PI / 180;
/** The finger's full pitch asks for this climb (flight.ts WANT_PITCH). */
const FULL_CLIMB = 25 * DEG;
/** Pitch held on the `climb` goal: a steady climb, well clear of a stall. */
const CLIMB_PITCH = 0.6;
/**
 * Metres before the threshold where the bot is lined up on the extended
 * centreline, well before the auto-approach's reach (600 m), so a plane
 * that has just turned in has room to settle onto the line.
 */
const GATE = 1500;
/**
 * `deliver`'s gate, m: nearer, so a delivery is not a long way round. The
 * slowest loaded plane still settles onto the line well inside it.
 */
const DELIVER_GATE = 900;
/** A way in whose ground is no higher than this over the runway is open. */
const OPEN_ABOVE = 4;
/** Past the gate, how far out the bot turns around to come back in. */
const TURN_OUT = 400;
/** Line-following lookahead, m: smaller turns onto the line harder. */
const LOOK = 250;
/**
 * TURN_OUT and LOOK suit a plane up to this fast (m/s); a faster one turns
 * wider (its radius grows with speed squared), so they grow with it.
 */
const WIDE_FROM = 45;
/**
 * Lined up: inside a funnel that narrows toward the runway, this far off
 * the centreline (m) and off its heading (rad) where the descent starts,
 * widening by FUNNEL_CROSS m and FUNNEL_HEADING rad per metre farther out.
 * Outside it the bot goes back out to the gate and comes in again, so it
 * never starts down from too high or too far off the line.
 */
const LINED_CROSS = 60;
const LINED_HEADING = 20 * DEG;
const FUNNEL_CROSS = 0.4;
const FUNNEL_HEADING = 0.05 * DEG;
/** Where the glide path meets the runway (flight.ts AIM_IN). */
const AIM_IN = 120;
/** Height above the runway the bot flies the approach in at, m. */
const HOLD = 55;
/** Height kept above the ground ahead while getting there, m. */
const CLEAR = 60;
/** Before the threshold where it starts down for the auto-approach, m. */
const DESCEND_AT = 640;
/**
 * Lined up also means no more than HIGH metres over HOLD from HIGH_FROM
 * metres before the descent starts: higher, it goes round again.
 */
const HIGH = 25;
const HIGH_FROM = 300;
/** Pitch that starts the descent (the approach latches on the sink). */
const DESCEND_PITCH = -0.3;
/**
 * `deliver`: below this height over the ground (m) and not lined up, it
 * climbs straight out with the wings level before turning (a loaded plane
 * banked just off the runway sinks back onto the grass).
 */
const CLIMB_OUT_AGL = 30;
/** Never this near the destination's runway, though (m past its ends). */
const GATE_NEAR = 300;
/**
 * `deliver`: lined up over the runway it keeps settling until this far
 * from its far end (m), a fast plane floating in ground effect included.
 */
const FLOAT_LEFT = 60;
/** Sink (m/s) it settles onto a runway with if it gets there unlatched. */
const TOUCH_SINK = 1.5;

const clamp = (x: number, lo: number, hi: number): number =>
  x < lo ? lo : x > hi ? hi : x;
function wrap(a: number): number {
  while (a > Math.PI) a -= 2 * Math.PI;
  while (a < -Math.PI) a += 2 * Math.PI;
  return a;
}

/** Roll that turns the nose toward `heading` (bank right to turn right). */
function steerTo(heading: number, now: number): number {
  return clamp(2 * wrap(heading - now), -1, 1);
}

/** Pitch that climbs or sinks toward `height` (m, world y). */
function holdHeight(height: number, y: number, vy: number): number {
  const climb = clamp((height - y) * 0.008 - vy * 0.02, -8 * DEG, 12 * DEG);
  return clamp(climb / FULL_CLIMB, -1, 1);
}

/** Roll that holds the wings level against a lopsided build's pull. */
function wingsLevel(bank: number): number {
  return clamp(-2 * bank, -1, 1);
}

/** Pitch that holds the height, and climbs over ground coming up ahead. */
function clearOf(world: World, s: FlightState, c: Vec3): number {
  const floor = groundAhead(world, c, s.vel, 400) + CLEAR;
  if (s.pos.y < floor) return holdHeight(floor, s.pos.y, s.vel.y);
  return clamp((-s.vel.y * 0.02) / FULL_CLIMB, -1, 1);
}

interface Side {
  /** Heading flown when landing this way. */
  heading: number;
  /** The threshold (where the runway starts, seen flying in). */
  start: Vec3;
  /** Highest terrain on the last GATE metres before the threshold. */
  top: number;
}

const sides = new WeakMap<Runway, [Side, Side]>();

/** Both ways in to a runway, with the highest ground under each. */
function sidesOf(world: World, r: Runway): [Side, Side] {
  const hit = sides.get(r);
  if (hit) return hit;
  const both = [1, -1].map((dir): Side => {
    const heading = wrap(r.heading + (dir < 0 ? Math.PI : 0));
    const ax = Math.cos(heading);
    const az = Math.sin(heading);
    const start = v3(
      r.centre.x - (ax * r.length) / 2,
      r.centre.y,
      r.centre.z - (az * r.length) / 2
    );
    let top = -Infinity;
    for (let d = 0; d <= GATE; d += 25) {
      top = Math.max(top, surfaceAt(world, start.x - ax * d, start.z - az * d));
    }
    return { heading, start, top };
  }) as [Side, Side];
  sides.set(r, both);
  return both;
}

/**
 * Which way to land: over the lower ground (the sea, at home), judged by
 * the highest terrain on the last GATE metres before each threshold. With
 * `from` (a delivery's pickup) and both ways in open, the one whose gate
 * (`gate` metres out) is nearer it, so the bot comes straight in when it
 * can.
 */
function sideOf(
  world: World,
  r: Runway,
  from?: Vec3,
  gate = GATE + TURN_OUT
): Side {
  const both = sidesOf(world, r);
  const low = both[0].top <= both[1].top ? both[0] : both[1];
  if (!from) return low;
  const open = both.filter((x) => x.top < r.centre.y + OPEN_ABOVE);
  if (open.length < 2) return low;
  const far = (x: Side) =>
    Math.hypot(
      x.start.x - Math.cos(x.heading) * gate - from.x,
      x.start.z - Math.sin(x.heading) * gate - from.z
    );
  return far(open[0]) <= far(open[1]) ? open[0] : open[1];
}

/** Highest ground (or sea) under the next `ahead` metres of the path. */
function groundAhead(world: World, c: Vec3, vel: Vec3, ahead: number): number {
  const sp = Math.hypot(vel.x, vel.z);
  const ux = sp > 1 ? vel.x / sp : 0;
  const uz = sp > 1 ? vel.z / sp : 0;
  let top = surfaceAt(world, c.x, c.z);
  for (let d = 50; d <= ahead; d += 50)
    top = Math.max(top, surfaceAt(world, c.x + ux * d, c.z + uz * d));
  return top;
}

/** Highest ground (or sea) on the straight line from (x0,z0) to (x1,z1). */
function lineTop(
  world: World,
  x0: number,
  z0: number,
  x1: number,
  z1: number
): number {
  const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 50));
  let top = -Infinity;
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    top = Math.max(
      top,
      surfaceAt(world, x0 + (x1 - x0) * k, z0 + (z1 - z0) * k)
    );
  }
  return top;
}

/**
 * The finger for one step. `climb`: a steady climb, wings level. `level`:
 * wings level, no climb or sink, and up over any ground coming up ahead
 * (both lean against a lopsided build's pull). `land`: fly out to the gate on the
 * runway's extended centreline, turn in, follow the line at HOLD metres,
 * start down near the approach's reach and then let go, so the flight
 * model's auto-approach lands it. `deliver`: `land` on the destination
 * airport's runway, climbing first to clear the highest ground on the
 * straight line to it by CLEAR (a ridge in the way, say), and holding that
 * until it is behind. On the ground the finger is off: takeoff
 * is automatic and the rollout brakes by itself.
 */
export function botInput(
  s: FlightState,
  world: World,
  goal: BotGoal
): FlightInput {
  const actions = (goal.press ?? [])
    .filter((p) => p.at >= s.t - 1e-9 && p.at < s.t + STEP - 1e-9)
    .map((p) => p.kind);
  const finger = steer(s, world, goal);
  return actions.length > 0 ? { ...finger, actions } : finger;
}

/** The finger alone (no buttons): see `botInput`. */
function steer(s: FlightState, world: World, goal: BotGoal): FlightInput {
  if (s.phase !== "flying") return { pitch: 0, roll: 0 };
  const att = attitudeOf(s.rot);
  const c = add(s.pos, qRotate(s.rot, s.mp.com));
  if (goal.kind === "climb") {
    const pitch = Math.max(CLIMB_PITCH, clearOf(world, s, c));
    return { pitch, roll: wingsLevel(att.bank) };
  }
  if (goal.kind === "level")
    return { pitch: clearOf(world, s, c), roll: wingsLevel(att.bank) };

  const dest =
    goal.kind === "deliver"
      ? world.airports.find((a) => a.id === goal.to)?.runway
      : undefined;
  const id = dest ?? goal.runway ?? world.spawn.runway;
  const r = world.runways.find((x) => x.id === id) ?? world.runways[0];
  if (!r) return { pitch: 0, roll: 0 };
  // Let the auto-approach fly it in.
  if (s.approach) return { pitch: 0, roll: 0 };

  const deliver = goal.kind === "deliver";
  const gate = deliver ? DELIVER_GATE : GATE;
  const fromRw = deliver
    ? world.runways.find(
        (x) => x.id === world.airports.find((a) => a.id === goal.from)?.runway
      )
    : undefined;
  const side = sideOf(world, r, fromRw?.centre, gate + TURN_OUT);
  const speed = Math.hypot(s.vel.x, s.vel.z);
  const wide = Math.max(1, (speed / WIDE_FROM) ** 2);
  const ax = Math.cos(side.heading);
  const az = Math.sin(side.heading);
  const dx = c.x - side.start.x;
  const dz = c.z - side.start.z;
  /** Past the threshold along the way in (negative: still before it). */
  const along = dx * ax + dz * az;
  /** Right of the centreline, seen flying in. */
  const cross = -dx * az + dz * ax;
  const headErr = wrap(att.heading - side.heading);
  const out = Math.max(-along - DESCEND_AT, 0);
  const lined =
    along > -gate &&
    // A delivery floats on down the runway rather than going round.
    along < (deliver ? r.length - FLOAT_LEFT : AIM_IN) &&
    (along < -DESCEND_AT - HIGH_FROM || s.pos.y < r.centre.y + HOLD + HIGH) &&
    Math.abs(cross) < LINED_CROSS + FUNNEL_CROSS * out &&
    Math.abs(headErr) < LINED_HEADING + FUNNEL_HEADING * out;

  if (
    deliver &&
    !lined &&
    s.pos.y - surfaceAt(world, c.x, c.z) < CLIMB_OUT_AGL &&
    Math.hypot(c.x - r.centre.x, c.z - r.centre.z) > r.length / 2 + GATE_NEAR
  )
    return {
      pitch: Math.max(CLIMB_PITCH, clearOf(world, s, c)),
      roll: wingsLevel(att.bank),
    };

  let heading: number;
  // Past the gate but still heading out (a fast plane overshoots it): fly
  // on out and turn round, rather than turning in wide and off the line.
  const inbound = Math.abs(headErr) < Math.PI / 2;
  if ((along <= -gate && inbound) || lined) {
    // Follow the centreline in.
    heading = side.heading + Math.atan2(-cross, LOOK * wide);
  } else {
    // Head out to beyond the gate, then the line brings it round.
    const gx = side.start.x - ax * (gate + TURN_OUT * wide);
    const gz = side.start.z - az * (gate + TURN_OUT * wide);
    heading = Math.atan2(gz - c.z, gx - c.x);
  }
  const roll = steerTo(heading, att.heading);

  let pitch: number;
  if (lined && along >= 0) {
    // Over the runway without the approach: sink gently onto it.
    const sp = Math.max(Math.hypot(s.vel.x, s.vel.y, s.vel.z), 1);
    pitch = -Math.asin(clamp(TOUCH_SINK / sp, 0, 1)) / FULL_CLIMB;
  } else if (lined && along > -DESCEND_AT) {
    pitch = DESCEND_PITCH;
  } else if (!lined && deliver && goal.cruise !== undefined) {
    pitch = holdHeight(goal.cruise, s.pos.y, s.vel.y);
  } else {
    let floor = lined
      ? r.centre.y + HOLD
      : Math.max(r.centre.y + HOLD, groundAhead(world, c, s.vel, 400) + CLEAR);
    if (!lined && deliver)
      floor = Math.max(
        floor,
        lineTop(world, c.x, c.z, r.centre.x, r.centre.z) + CLEAR
      );
    pitch = holdHeight(floor, s.pos.y, s.vel.y);
  }
  return { pitch, roll };
}
