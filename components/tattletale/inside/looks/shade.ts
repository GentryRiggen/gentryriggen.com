import { into, type Ray } from "@/lib/tattletale/inside/solid";
import type { Box, Room } from "@/lib/tattletale/inside/types";

/**
 * How much of the room's own light gets somewhere: lines are sent out from it,
 * and those that soon come up against something say that it is dark there. The
 * plain room is worked out like this as it opens.
 */
const FAR = 1.1;
const LINES: [number, number, number][] = [];
for (let i = 0; i < 26; i += 1) {
  const y = 1 - (i + 0.5) / 13;
  const r = Math.sqrt(Math.max(0, 1 - y * y));
  LINES.push([Math.cos(i * 2.39996) * r, y, Math.sin(i * 2.39996) * r]);
}

export function openness(
  room: Room,
  solids: readonly Box[],
  x: number,
  y: number,
  z: number,
  n: readonly [number, number, number] | null
): number {
  const { bounds: b } = room;
  let sum = 0;
  let all = 0;
  const from = n
    ? { x: x + n[0] * 0.012, y: y + n[1] * 0.012, z: z + n[2] * 0.012 }
    : { x, y, z };
  for (const [dx, dy, dz] of LINES) {
    const w = n ? dx * n[0] + dy * n[1] + dz * n[2] : 1;
    if (w <= 0.02) continue;
    const r: Ray = { ...from, dx, dy, dz };
    let t = FAR;
    for (const s of solids) {
      const h = into(r, s);
      if (h && h.t < t) t = h.t;
    }
    const wall = (p: number, d: number, lo: number, hi: number) => {
      const k = d > 0 ? (hi - p) / d : d < 0 ? (lo - p) / d : FAR;
      if (k > 0 && k < t) t = k;
    };
    wall(from.x, dx, b.x0, b.x1);
    wall(from.y, dy, b.y0, b.y1);
    wall(from.z, dz, b.z0, b.z1);
    sum += w * Math.min(1, 0.06 + t / FAR);
    all += w;
  }
  return all ? sum / all : 1;
}
