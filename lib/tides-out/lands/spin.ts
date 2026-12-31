/** Turning things any way at all, for levels: [x, y, z, w], as three has it. */
export type Quat = [number, number, number, number];
export interface V3 {
  x: number;
  y: number;
  z: number;
}

export function about(x: number, y: number, z: number, angle: number): Quat {
  const far = Math.hypot(x, y, z) || 1;
  const s = Math.sin(angle / 2) / far;
  return [x * s, y * s, z * s, Math.cos(angle / 2)];
}
/** `b` first, then `a`. */
export function times(a: Quat, b: Quat): Quat {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  const q: Quat = [
    aw * bx + ax * bw + ay * bz - az * by,
    aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw,
    aw * bw - ax * bx - ay * by - az * bz,
  ];
  const far = Math.hypot(...q) || 1;
  return [q[0] / far, q[1] / far, q[2] / far, q[3] / far];
}
export function turned(q: Quat, v: V3): V3 {
  const [x, y, z, w] = q;
  const tx = 2 * (y * v.z - z * v.y);
  const ty = 2 * (z * v.x - x * v.z);
  const tz = 2 * (x * v.y - y * v.x);
  return {
    x: v.x + w * tx + y * tz - z * ty,
    y: v.y + w * ty + z * tx - x * tz,
    z: v.z + w * tz + x * ty - y * tx,
  };
}
/** Standing on a ball at `up` (one long), facing `ahead` as nearly as it can. */
export function standing(up: V3, ahead: V3): Quat {
  const k = ahead.x * up.x + ahead.y * up.y + ahead.z * up.z;
  let fx = ahead.x - up.x * k;
  let fy = ahead.y - up.y * k;
  let fz = ahead.z - up.z * k;
  const far = Math.hypot(fx, fy, fz) || 1;
  fx /= far;
  fy /= far;
  fz /= far;
  // Its own x, y and z: forward, up, and the two crossed.
  const sx = fy * up.z - fz * up.y;
  const sy = fz * up.x - fx * up.z;
  const sz = fx * up.y - fy * up.x;
  const m = [fx, up.x, sx, fy, up.y, sy, fz, up.z, sz];
  const t = m[0] + m[4] + m[8];
  let q: Quat;
  if (t > 0) {
    const s = 2 * Math.sqrt(t + 1);
    q = [(m[7] - m[5]) / s, (m[2] - m[6]) / s, (m[3] - m[1]) / s, s / 4];
  } else if (m[0] > m[4] && m[0] > m[8]) {
    const s = 2 * Math.sqrt(1 + m[0] - m[4] - m[8]);
    q = [s / 4, (m[1] + m[3]) / s, (m[2] + m[6]) / s, (m[7] - m[5]) / s];
  } else if (m[4] > m[8]) {
    const s = 2 * Math.sqrt(1 + m[4] - m[0] - m[8]);
    q = [(m[1] + m[3]) / s, s / 4, (m[5] + m[7]) / s, (m[2] - m[6]) / s];
  } else {
    const s = 2 * Math.sqrt(1 + m[8] - m[0] - m[4]);
    q = [(m[2] + m[6]) / s, (m[5] + m[7]) / s, s / 4, (m[3] - m[1]) / s];
  }
  return q;
}
