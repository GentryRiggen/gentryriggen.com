import { HALF, indexAt, isOnMap } from "@/lib/floodgate/grid";
import { heightAt, waterAt } from "@/lib/floodgate/sim";
import { KINDS } from "@/lib/floodgate/things";
import type { Session } from "@/lib/floodgate/types";

/** Where whoever goes about the valley on foot may go: animals and folk. */

export const roll = (a: number, b: number) => a + (b - a) * Math.random();
/** The short way round from one heading to another. */
export const turnTo = (from: number, to: number) => {
  const d = (to - from) % (Math.PI * 2);
  return d > Math.PI ? d - Math.PI * 2 : d < -Math.PI ? d + Math.PI * 2 : d;
};

interface Place {
  x: number;
  z: number;
}

/** Dry, level enough, and on the map. */
export function isGood(s: Session, x: number, z: number): boolean {
  if (Math.abs(x) > HALF - 5 || Math.abs(z) > HALF - 5) return false;
  const { field: f } = s;
  if (f.lava[indexAt(x, z)] > 0.01) return false;
  if (waterAt(f, x, z) > 0.12) return false;
  const h = heightAt(f, x, z);
  const e = 1.4;
  const steep = Math.max(
    Math.abs(heightAt(f, x + e, z) - h),
    Math.abs(heightAt(f, x, z + e) - h),
    Math.abs(heightAt(f, x - e, z) - h),
    Math.abs(heightAt(f, x, z - e) - h)
  );
  return steep < 1.1;
}

/** Something stands there. */
export function isTaken(
  s: Session,
  x: number,
  z: number,
  room: number
): boolean {
  for (const t of s.things)
    if (
      t.state === "fixed" &&
      Math.hypot(t.x - x, t.z - z) < KINDS[t.kind].r * t.size * 0.85 + room
    )
      return true;
  return false;
}

/** Somewhere good between `from` and `to` away from `at`. */
export function near(
  s: Session,
  at: Place,
  from: number,
  to: number
): Place | null {
  for (let k = 0; k < 24; k += 1) {
    const a = roll(0, 6.28);
    const r = roll(from, to);
    const [x, z] = [at.x + Math.sin(a) * r, at.z + Math.cos(a) * r];
    if (isGood(s, x, z) && !isTaken(s, x, z, 0.8)) return { x, z };
  }
  return null;
}

/** The best way out of the wet: high, dry and not far. */
export function uphill(s: Session, at: Place): Place {
  const f = s.field;
  let best = -1e9;
  const to = { x: at.x, z: at.z };
  const from = heightAt(f, at.x, at.z);
  for (let i = 0; i < 16; i += 1) {
    const way = (i / 16) * Math.PI * 2;
    for (const r of [3, 7]) {
      const [x, z] = [at.x + Math.sin(way) * r, at.z + Math.cos(way) * r];
      if (!isOnMap(x, z)) continue;
      const good =
        Math.min(4, heightAt(f, x, z) - from) -
        Math.min(2, waterAt(f, x, z)) * 4 -
        (f.lava[indexAt(x, z)] > 0.01 ? 60 : 0) -
        r * 0.1;
      if (good <= best) continue;
      best = good;
      to.x = at.x + Math.sin(way) * 9;
      to.z = at.z + Math.cos(way) * 9;
    }
  }
  return to;
}

/** Not through a house. `wide`: half of who walks. */
export function roundThings(s: Session, a: Place, wide: number): void {
  for (const t of s.things) {
    if (t.state !== "fixed" || t.kind === "bridge" || t.kind === "bush")
      continue;
    const room = KINDS[t.kind].r * t.size * 0.8 + wide;
    const dx = a.x - t.x;
    const dz = a.z - t.z;
    const d2 = dx * dx + dz * dz;
    if (d2 >= room * room || d2 < 1e-4) continue;
    const d = Math.sqrt(d2);
    a.x = t.x + (dx / d) * room;
    a.z = t.z + (dz / d) * room;
  }
}
