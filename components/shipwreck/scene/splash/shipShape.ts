import { buildHull } from "@/lib/shipwreck/sim/geometry";
import {
  isInShip,
  type SolidBox,
  type SplashShape,
  type SplashSpot,
} from "@/lib/shipwreck/people/splashShape";
import type { ShipRecipe } from "../../model/titanicRecipe";

/**
 * Where people can come off a ship, and what is in the way, from her recipe
 * (the drawn ship): her rails along the deck edges, and her hull, houses,
 * boats, funnels, propellers and rudder as boxes. Pure, worked out once a
 * ship.
 */

/** Metres between places along a rail. */
const EVERY_M = 1.6;
/** The furthest across a deck a slide starts from its rail (m). */
const ROOM_M = 14;

const KNOWN = new WeakMap<ShipRecipe, SplashShape>();

export function splashShapeOf(recipe: ShipRecipe): SplashShape {
  let s = KNOWN.get(recipe);
  if (!s) {
    s = build(recipe);
    KNOWN.set(recipe, s);
  }
  return s;
}

function build(r: ShipRecipe): SplashShape {
  const spec = r.spec;
  const hull = buildHull(spec);
  const boxes: SolidBox[] = [];
  const half = spec.beam / 2;
  for (const b of spec.superstructure) {
    const w = (b.halfBreadthM ?? half) + (b.overhangM ?? 0);
    boxes.push({
      x0: b.fromX,
      x1: b.toX,
      y0: -w,
      y1: w,
      z0: b.baseZ ?? spec.sheerZ((b.fromX + b.toX) / 2) - 0.5,
      // (A deck they stand on is its top.)
      z1: b.topZ - 0.4,
    });
  }
  for (const h of r.houses)
    boxes.push({
      x0: Math.min(h.x0, h.x1),
      x1: Math.max(h.x0, h.x1),
      y0: Math.min(h.y0, h.y1),
      y1: Math.max(h.y0, h.y1),
      z0: Math.min(h.z0, h.z1) + 0.3,
      z1: Math.max(h.z0, h.z1) + h.h - 0.4,
    });
  for (const b of r.boats)
    boxes.push({
      x0: b.x - b.length / 2 - 0.6,
      x1: b.x + b.length / 2 + 0.6,
      y0: b.y - b.beam / 2 - 0.3,
      y1: b.y + b.beam / 2 + 0.3,
      z0: b.z - 0.3,
      z1: b.z + b.depth + 1,
    });
  for (const f of r.funnels)
    for (const y of f.twinY ? [-f.twinY, f.twinY] : [f.y ?? 0])
      boxes.push({
        x0: f.x - f.semiA - 1.5,
        x1: f.x + f.semiA,
        y0: y - f.semiB,
        y1: y + f.semiB,
        z0: f.baseZ,
        z1: f.topZ,
      });
  for (const p of r.propellers)
    boxes.push({
      x0: p.hub[0] - 2.5,
      x1: p.hub[0] + 2.5,
      y0: p.hub[1] - p.radius,
      y1: p.hub[1] + p.radius,
      z0: p.hub[2] - p.radius,
      z1: p.hub[2] + p.radius,
    });
  if (r.rudder.outline.length > 0) {
    const xs = r.rudder.outline.map((p) => p[0]);
    const zs = r.rudder.outline.map((p) => p[1]);
    for (const y of r.rudder.ys ?? [0])
      boxes.push({
        x0: Math.min(...xs),
        x1: Math.max(...xs),
        y0: y - 0.8,
        y1: y + 0.8,
        z0: Math.min(...zs),
        z1: Math.max(...zs),
      });
  }
  const shape: SplashShape = {
    hull,
    boxes,
    spots: [],
    reach: Math.max(
      half,
      ...boxes.map((b) => Math.max(Math.abs(b.y0), Math.abs(b.y1)))
    ),
    top: Math.max(...boxes.map((b) => b.z1), ...Array.from(hull.zt)),
    x0: Math.min(hull.xMin, ...boxes.map((b) => b.x0)),
    x1: Math.max(hull.xMax, ...boxes.map((b) => b.x1)),
  };
  const runs = r.rails.map((q) => q.points);
  if (r.rails.length < 2) runs.push(...deckEdges(r, shape));
  runs.forEach((points, run) => railSpots(points, run, shape));
  return shape;
}

/** Her open deck's edges, for a ship with no rails drawn. */
function deckEdges(r: ShipRecipe, s: SplashShape) {
  const out: [number, number, number][][] = [];
  const tops = [
    ...r.spec.superstructure.map((b) => ({
      x0: b.fromX,
      x1: b.toX,
      z: () => b.topZ,
      w: () => b.halfBreadthM ?? r.spec.beam / 2,
    })),
    {
      x0: s.hull.xMin + 3,
      x1: s.hull.xMax - 6,
      z: (x: number) => r.spec.sheerZ(x),
      w: (x: number) => {
        const i = Math.round(
          ((x - s.hull.xMin) / (s.hull.xMax - s.hull.xMin)) * (s.hull.n - 1)
        );
        const nl = s.hull.hb.length / s.hull.n;
        return s.hull.hb[i * nl + nl - 1];
      },
    },
  ];
  for (const t of tops)
    for (const side of [1, -1]) {
      const line: [number, number, number][] = [];
      for (let x = t.x0 + 1; x <= t.x1 - 1; x += 2)
        line.push([x, side * (t.w(x) - 0.15), t.z(x)]);
      if (line.length > 1) out.push(line);
    }
  return out;
}

function railSpots(
  points: readonly (readonly number[])[],
  run: number,
  shape: SplashShape
): void {
  let k = 0;
  for (let i = 0; i + 1 < points.length; i += 1) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    if (len < 0.4) continue;
    const m = Math.max(1, Math.round(len / EVERY_M));
    const isAlong = Math.abs(dx) >= Math.abs(dy) * 0.7;
    for (let j = 0; j < m; j += 1) {
      const u = (j + 0.5) / m;
      const x = a[0] + dx * u;
      const y = a[1] + dy * u;
      const z = a[2] + (b[2] - a[2]) * u;
      // Out over the side; or, on a rail across her, off its open end.
      let nx = dy / len;
      let ny = -dx / len;
      const out = isAlong ? ny * Math.sign(y || 1) : nx * (x < 0 ? -1 : 1);
      if (out < 0) {
        nx = -nx;
        ny = -ny;
      }
      const spot: SplashSpot = { x, y, z, nx, ny, run, k, room: 0 };
      k += 1;
      // Nothing right outboard of it, and somewhere to stand.
      if (isInShip(shape, x + nx * 0.9, y + ny * 0.9, z + 0.9, 0.1)) continue;
      if (isInShip(shape, x - nx * 0.6, y - ny * 0.6, z + 0.9, 0.15)) continue;
      let room = 0.6;
      while (
        room < ROOM_M &&
        !isInShip(
          shape,
          x - nx * (room + 0.5),
          y - ny * (room + 0.5),
          z + 0.9,
          0.3
        ) &&
        // Still her deck, not past its other edge.
        Math.abs(y - ny * (room + 0.5)) < shape.reach - 0.5 &&
        x - nx * (room + 0.5) > shape.hull.xMin + 1 &&
        x - nx * (room + 0.5) < shape.hull.xMax - 1
      )
        room += 0.5;
      spot.room = room;
      shape.spots.push(spot);
    }
  }
}
