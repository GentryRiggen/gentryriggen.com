import type { Compartment, ShipSpec } from "../ships/types";
import type { RamDamage } from "./energy";
import { RAM_ANGLE_DEG, RAM_ANGLE_MAX_DEG, RAM_ANGLE_MIN_DEG } from "./ramSpec";

/**
 * The ram aim's picture (ram mode 2.0, "aim it yourself"): the struck
 * ship from above, bow to the right and her port (left) side at the top,
 * as the editor's plan elsewhere; the rammer's arrow touches her side at
 * the middle of the room her bow hits and points along the rammer's
 * course.
 *
 * Rulings:
 * - The picture is `AIM_VIEW_W` view units wide, whatever her length: the
 *   ship fills the middle `AIM_VIEW_W - 2 * AIM_END_ROOM` (so the arrow
 *   has room past either end at the shallowest aims), her beam to the
 *   same scale. The arrow and its handle are a fixed size in view units,
 *   so a finger finds them on every ship.
 * - The rooms the arrow snaps to are her main rooms (the full-breadth or
 *   centre compartments: the ones the side profile draws), aft to fore;
 *   ram mode accepts any of them.
 * - The rammer's course at angle θ between the two courses (the struck
 *   ship steams to the right): from astern under 90°, from ahead over 90°.
 *   On the screen (y down) her heading is (cos θ, −sin θ) against the
 *   right (lower) side and (cos θ, sin θ) against the left (upper) side.
 */

/** The picture's width (view units). */
export const AIM_VIEW_W = 1000;
/** The room past each end of the ship (view units). */
export const AIM_END_ROOM = 180;
/** The rammer's arrow, tail to bow tip (view units). */
export const AIM_ARROW_LEN = 130;
/** The twist handle's radius (view units: about 28 px on an iPad). */
export const AIM_HANDLE_R = 38;
/** Room beyond the arrow's reach, above and below: the whole handle. */
const AIM_EDGE_ROOM = AIM_HANDLE_R + 4;
/** The angle snaps to this many degrees. */
export const AIM_ANGLE_STEP_DEG = 5;

export type RamSide = "port" | "starboard";

export interface AimPoint {
  x: number;
  y: number;
}

/** A room the arrow snaps to (ship frame, m). */
export interface AimRoom {
  id: string;
  fromX: number;
  toX: number;
  midX: number;
}

/** The picture worked out for one ship (`aimLayout`). */
export interface AimLayout {
  width: number;
  height: number;
  /** View units per metre. */
  k: number;
  /** Her ends (ship frame x, m). */
  x0: number;
  x1: number;
  /** Her centreline's view y. */
  cy: number;
  /** Her widest half-breadth (m). */
  halfB: number;
  /** Her outline from above (an SVG path, view units). */
  outline: string;
  /** Her main rooms, aft to fore. */
  rooms: AimRoom[];
  /** The view x of each main transverse bulkhead (between two rooms). */
  bulkheads: number[];
  /** Her half-breadth at ship-frame x (m, the plan's widest). */
  halfBreadthAt(x: number): number;
}

function isMain(c: Compartment): boolean {
  return !c.span || c.span.side === "centre";
}

/** Ship-frame x (m) to view x. */
export function toViewX(layout: AimLayout, x: number): number {
  return AIM_END_ROOM + (x - layout.x0) * layout.k;
}

/** View x to ship-frame x (m), not clamped. */
export function fromViewX(layout: AimLayout, vx: number): number {
  return layout.x0 + (vx - AIM_END_ROOM) / layout.k;
}

/** Her side's view y at ship-frame x on a side. */
export function sideViewY(layout: AimLayout, x: number, side: RamSide): number {
  const hb = layout.halfBreadthAt(x) * layout.k;
  return side === "port" ? layout.cy - hb : layout.cy + hb;
}

const layouts = new WeakMap<ShipSpec, AimLayout>();

/** The aim picture for a ship (cached per spec). */
export function aimLayout(spec: ShipSpec): AimLayout {
  const hit = layouts.get(spec);
  if (hit) return hit;
  const stations = spec.stations;
  const x0 = stations[0].x;
  const x1 = stations[stations.length - 1].x;
  const k = (AIM_VIEW_W - 2 * AIM_END_ROOM) / (x1 - x0);
  const widest = stations.map(
    (st) => [st.x, Math.max(...st.offsets.map((o) => o[1]))] as const
  );
  const halfB = Math.max(...widest.map(([, b]) => b));
  const cy = AIM_ARROW_LEN + AIM_EDGE_ROOM + halfB * k;
  const halfBreadthAt = (x: number): number => {
    if (x <= widest[0][0]) return widest[0][1];
    for (let i = 1; i < widest.length; i += 1) {
      const [xb, bb] = widest[i];
      if (x <= xb) {
        const [xa, ba] = widest[i - 1];
        const f = xb > xa ? (x - xa) / (xb - xa) : 0;
        return ba + (bb - ba) * f;
      }
    }
    return widest[widest.length - 1][1];
  };
  const vx = (x: number) => AIM_END_ROOM + (x - x0) * k;
  const pt = (x: number, y: number) => `${vx(x).toFixed(1)},${y.toFixed(1)}`;
  const outline =
    `M${widest.map(([x, b]) => pt(x, cy - b * k)).join("L")}` +
    `L${[...widest]
      .reverse()
      .map(([x, b]) => pt(x, cy + b * k))
      .join("L")}Z`;
  const rooms = spec.compartments
    .filter(isMain)
    .map((c) => ({
      id: c.id,
      fromX: c.fromX,
      toX: c.toX,
      midX: (c.fromX + c.toX) / 2,
    }))
    .sort((a, b) => a.midX - b.midX);
  const bulkheads = rooms.slice(1).map((r) => vx(r.fromX));
  const layout: AimLayout = {
    width: AIM_VIEW_W,
    height: Math.ceil(cy * 2),
    k,
    x0,
    x1,
    cy,
    halfB,
    outline,
    rooms,
    bulkheads,
    halfBreadthAt,
  };
  layouts.set(spec, layout);
  return layout;
}

/** The room at ship-frame x: the one holding it, else the nearest. */
export function roomAtX(layout: AimLayout, x: number): AimRoom {
  const { rooms } = layout;
  const holding = rooms.find((r) => r.fromX <= x && x < r.toX);
  if (holding) return holding;
  let best = rooms[0];
  for (const r of rooms) {
    if (Math.abs(r.midX - x) < Math.abs(best.midX - x)) best = r;
  }
  return best;
}

/** The room `step` rooms forward (+) or aft (−) of `id`, kept on her. */
export function stepRoom(layout: AimLayout, id: string, step: number): AimRoom {
  const { rooms } = layout;
  const at = Math.max(
    0,
    rooms.findIndex((r) => r.id === id)
  );
  return rooms[Math.min(rooms.length - 1, Math.max(0, at + step))];
}

/** The rammer's heading on the screen (a unit vector, y down). */
export function aimHeading(angleDeg: number, side: RamSide): AimPoint {
  const a = (angleDeg * Math.PI) / 180;
  return side === "port"
    ? { x: Math.cos(a), y: Math.sin(a) }
    : { x: Math.cos(a), y: -Math.sin(a) };
}

/** The arrow: its bow tip on her side at the room's middle, and its tail. */
export function arrowPose(
  layout: AimLayout,
  room: AimRoom,
  side: RamSide,
  angleDeg: number
): { tip: AimPoint; tail: AimPoint; headingDeg: number } {
  const tip = {
    x: toViewX(layout, room.midX),
    y: sideViewY(layout, room.midX, side),
  };
  const h = aimHeading(angleDeg, side);
  return {
    tip,
    tail: { x: tip.x - h.x * AIM_ARROW_LEN, y: tip.y - h.y * AIM_ARROW_LEN },
    headingDeg: (Math.atan2(h.y, h.x) * 180) / Math.PI,
  };
}

/** An angle snapped to `AIM_ANGLE_STEP_DEG` inside the aim's range. */
export function snapAimAngle(deg: number): number {
  if (!Number.isFinite(deg)) return RAM_ANGLE_DEG;
  const stepped = Math.round(deg / AIM_ANGLE_STEP_DEG) * AIM_ANGLE_STEP_DEG;
  return Math.min(RAM_ANGLE_MAX_DEG, Math.max(RAM_ANGLE_MIN_DEG, stepped));
}

/**
 * The angle the twist handle sets when held at view point `p` (the arrow
 * turns about its bow tip, the handle at its tail): snapped and clamped.
 * Held across her side (behind the tip), the nearer end of the range.
 */
export function angleFromHandle(
  tip: AimPoint,
  p: AimPoint,
  side: RamSide
): number {
  const dx = p.x - tip.x;
  const dy = p.y - tip.y;
  if (Math.hypot(dx, dy) < 1e-6) return RAM_ANGLE_DEG;
  // The tail is at tip − heading: −heading = (−cos θ, ±sin θ).
  const raw = (Math.atan2(side === "port" ? -dy : dy, -dx) * 180) / Math.PI;
  if (raw < 0) return raw < -90 ? RAM_ANGLE_MAX_DEG : RAM_ANGLE_MIN_DEG;
  return snapAimAngle(raw);
}

/**
 * The side a pointer at view y chooses, given the side now: it changes
 * only once the pointer is past her centreline by half her half-breadth,
 * so a drag along her side never flickers between the two.
 */
export function sideFromViewY(
  layout: AimLayout,
  vy: number,
  now: RamSide
): RamSide {
  const band = (layout.halfB * layout.k) / 2;
  if (vy < layout.cy - band) return "port";
  if (vy > layout.cy + band) return "starboard";
  return now;
}

/**
 * A client point (CSS px) in the picture's view units, for an `<svg>`
 * drawn at `rect` with the default `xMidYMid meet` (letterboxed when its
 * box is not the picture's shape).
 */
export function clientToView(
  rect: { left: number; top: number; width: number; height: number },
  viewW: number,
  viewH: number,
  clientX: number,
  clientY: number
): AimPoint {
  const s = Math.min(rect.width / viewW, rect.height / viewH) || 1;
  const ox = rect.left + (rect.width - viewW * s) / 2;
  const oy = rect.top + (rect.height - viewH * s) / 2;
  return { x: (clientX - ox) / s, y: (clientY - oy) / s };
}

/** The gash along her side (ship frame, m), kept on her, or null for none. */
export function gashSpan(
  layout: AimLayout,
  hitX: number,
  damage: Pick<RamDamage, "holed" | "hole"> | null
): { fromX: number; toX: number } | null {
  if (!damage?.holed || damage.hole.lengthM <= 0) return null;
  const fromX = Math.max(layout.x0, hitX + damage.hole.fromM);
  const toX = Math.min(layout.x1, hitX + damage.hole.toM);
  return toX > fromX ? { fromX, toX } : null;
}

/** How the blow comes in, in plain words' terms. */
export type RamAimKind = "square" | "astern" | "ahead";

/** Square on within 15° of 90; else from astern (under) or ahead (over). */
export function ramAimKind(angleDeg: number): RamAimKind {
  if (Math.abs(angleDeg - RAM_ANGLE_DEG) <= 15) return "square";
  return angleDeg < RAM_ANGLE_DEG ? "astern" : "ahead";
}

/** A glancing blow: within 45° of her own course either way. */
export function isGlancing(angleDeg: number): boolean {
  return angleDeg <= 45 || angleDeg >= 135;
}
