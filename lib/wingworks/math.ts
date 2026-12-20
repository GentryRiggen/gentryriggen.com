// Pure vector and quaternion maths. +x forward, +y up, +z right.

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}
export interface Quat {
  x: number;
  y: number;
  z: number;
  w: number;
}

export const v3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });
export const ZERO: Vec3 = v3(0, 0, 0);
export const Q_ID: Quat = { x: 0, y: 0, z: 0, w: 1 };

export function add(a: Vec3, b: Vec3): Vec3 {
  return v3(a.x + b.x, a.y + b.y, a.z + b.z);
}
export function sub(a: Vec3, b: Vec3): Vec3 {
  return v3(a.x - b.x, a.y - b.y, a.z - b.z);
}
export function scale(a: Vec3, k: number): Vec3 {
  return v3(a.x * k, a.y * k, a.z * k);
}
export function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
export function cross(a: Vec3, b: Vec3): Vec3 {
  return v3(
    a.y * b.z - a.z * b.y,
    a.z * b.x - a.x * b.z,
    a.x * b.y - a.y * b.x
  );
}
export function len(a: Vec3): number {
  return Math.sqrt(dot(a, a));
}
export function norm(a: Vec3): Vec3 {
  const l = len(a);
  return l > 1e-12 ? scale(a, 1 / l) : ZERO;
}
export function lerp(a: Vec3, b: Vec3, t: number): Vec3 {
  return add(a, scale(sub(b, a), t));
}

export function qMul(a: Quat, b: Quat): Quat {
  return {
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
  };
}
export function qConj(q: Quat): Quat {
  return { x: -q.x, y: -q.y, z: -q.z, w: q.w };
}
export function qNorm(q: Quat): Quat {
  const l = Math.sqrt(q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w);
  if (l < 1e-12) return Q_ID;
  return { x: q.x / l, y: q.y / l, z: q.z / l, w: q.w / l };
}
export function qRotate(q: Quat, v: Vec3): Vec3 {
  const u = v3(q.x, q.y, q.z);
  const t = scale(cross(u, v), 2);
  return add(add(v, scale(t, q.w)), cross(u, t));
}
export function qFromAxisAngle(axis: Vec3, rad: number): Quat {
  const a = norm(axis);
  const s = Math.sin(rad / 2);
  return { x: a.x * s, y: a.y * s, z: a.z * s, w: Math.cos(rad / 2) };
}
/** Body-frame angular velocity, first-order step, kept unit length. */
export function qIntegrate(q: Quat, omegaBody: Vec3, dt: number): Quat {
  const dq = qMul(q, { x: omegaBody.x, y: omegaBody.y, z: omegaBody.z, w: 0 });
  const h = 0.5 * dt;
  return qNorm({
    x: q.x + dq.x * h,
    y: q.y + dq.y * h,
    z: q.z + dq.z * h,
    w: q.w + dq.w * h,
  });
}
/**
 * Shortest-arc rotation taking direction `from` onto `to`. For exactly
 * opposite directions the turn is a half turn about +y (or +x when the
 * vectors run along y), so the result is deterministic and keeps "up" up
 * for anything lying in the horizontal plane.
 */
export function qFromTo(from: Vec3, to: Vec3): Quat {
  const a = norm(from);
  const b = norm(to);
  const d = dot(a, b);
  if (d < -0.999999) {
    const axis = Math.abs(a.y) > 0.9 ? v3(1, 0, 0) : v3(0, 1, 0);
    return qFromAxisAngle(norm(cross(a, cross(axis, a))), Math.PI);
  }
  const c = cross(a, b);
  return qNorm({ x: c.x, y: c.y, z: c.z, w: 1 + d });
}
