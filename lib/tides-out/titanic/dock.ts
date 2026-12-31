import type { Solid } from "../shapes";

/**
 * The shipyard in the Ship Graveyard: a flat place between the liner's two
 * old halves, where the new one is mended. She lies along x here, bow at +x;
 * the ring to drive into is beside her, at +z, and the crane between them.
 */
export interface Dock {
  x: number;
  z: number;
  yaw: number;
}
export const YARD = {
  /** Kept clear and flat round her, and round the ring. */
  r: 46,
  ring: { x: 0, z: 47, r: 13 },
  clear: 21,
  crane: { x: 0, z: 22 },
} as const;

/** Half of her, end to end. */
export const HALF_SHIP = 36;

/** A place in the yard, in the world. */
export const inYard = (d: Dock, x: number, z: number) => ({
  x: d.x + x * Math.cos(d.yaw) - z * Math.sin(d.yaw),
  z: d.z + x * Math.sin(d.yaw) + z * Math.cos(d.yaw),
});
export const ringOf = (d: Dock) => inYard(d, YARD.ring.x, YARD.ring.z);

/** As near as there is room to the middle of `a` and `b`, lying along them. */
export function layDock(
  a: { x: number; z: number },
  b: { x: number; z: number },
  isFree: (x: number, z: number, d: number) => boolean
): Dock {
  const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  const along = Math.atan2(b.z - a.z, b.x - a.x);
  for (let far = 0; far < 330; far += 9)
    for (let i = 0; i < (far ? 20 : 1); i += 1)
      for (const turn of [
        0,
        Math.PI,
        0.7,
        Math.PI + 0.7,
        -0.7,
        Math.PI - 0.7,
      ]) {
        const t = (i / 20) * Math.PI * 2;
        const d = {
          x: mid.x + Math.cos(t) * far,
          z: mid.z + Math.sin(t) * far,
          yaw: along + turn,
        };
        const ring = ringOf(d);
        if (isFree(d.x, d.z, YARD.r) && isFree(ring.x, ring.z, YARD.clear))
          return d;
      }
  return { ...mid, yaw: along };
}

/** She and the crane, to the wheels. */
export function dockSolids(d: Dock, foot: number) {
  const solids: (Solid & { foot: number })[] = [];
  const put = (x: number, z: number, r: number, h: number) =>
    solids.push({ ...inYard(d, x, z), r, h, foot });
  for (let x = -31; x <= 31; x += 6.2) put(x, 0, 6.2, 22);
  put(YARD.crane.x, YARD.crane.z, 4, 50);
  return solids;
}
/** Whether a solid is the yard's own: she isn't stopped by where she lay. */
export const isYard = (d: Dock, x: number, z: number) =>
  Math.hypot(x - d.x, z - d.z) < HALF_SHIP + 2;
