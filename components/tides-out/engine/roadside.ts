import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Matrix4,
  Sphere,
  SphereGeometry,
  Vector3,
} from "three";
import { roadAt } from "@/lib/tides-out/drive";
import type { RegionId } from "@/lib/tides-out/regions";
import {
  bendAt,
  curveAt,
  nearRoad,
  ROAD,
  wayAt,
  type Road,
} from "@/lib/tides-out/road";
import type { World } from "@/lib/tides-out/world";
import type { Place } from "./crowd";
import type { Model } from "./models";

/**
 * What stands beside the sand road: a stub of driftwood with a white shell
 * on it every so often, closer together round the outside of a bend, and an
 * arrow where a way leaves for another place. None of it can be run into.
 */

/** Shapes joined into one, each in its own flat colour. */
class Heap {
  private readonly p: number[] = [];
  private readonly n: number[] = [];
  private readonly c: number[] = [];
  private readonly hue = new Color();

  /** `shade`: darker at the foot (0: not at all). */
  add(from: BufferGeometry, m: Matrix4, hex: number, shade = 0): void {
    const g = from.index ? from.toNonIndexed() : from;
    g.applyMatrix4(m);
    const at = g.getAttribute("position");
    const up = g.getAttribute("normal");
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    this.hue.set(hex);
    for (let i = 0; i < at.count; i += 1) {
      this.p.push(at.getX(i), at.getY(i), at.getZ(i));
      this.n.push(up.getX(i), up.getY(i), up.getZ(i));
      const high = (at.getY(i) - min.y) / Math.max(0.01, max.y - min.y);
      const k = 1 - shade * (1 - high);
      this.c.push(this.hue.r * k, this.hue.g * k, this.hue.b * k);
    }
    if (g !== from) g.dispose();
    from.dispose();
  }

  done(): BufferGeometry {
    const g = new BufferGeometry();
    const set = (name: string, list: number[]) =>
      g.setAttribute(name, new BufferAttribute(new Float32Array(list), 3));
    set("position", this.p);
    set("normal", this.n);
    set("color", this.c);
    return g;
  }
}

const M = new Matrix4();
const at = (x: number, y: number, z: number) =>
  new Matrix4().setPosition(x, y, z);

/** One marker: a leaning stub, and a scallop shell sat on top of it. */
export function roadPost(): Model {
  const heap = new Heap();
  heap.add(
    new CylinderGeometry(0.24, 0.36, 1.7, 5, 1, true),
    at(0, 0.75, 0),
    0x8b6a48,
    0.45
  );
  heap.add(
    new SphereGeometry(0.62, 6, 3),
    M.makeScale(1, 0.62, 0.8).setPosition(0, 1.78, 0),
    0xfaf4ea,
    0.25
  );
  const body = heap.done();
  // Seen from further off than so small a thing would be (crowd.ts).
  body.boundingSphere = new Sphere(new Vector3(0, 1, 0), 4.6);
  return { body };
}

/** A square's own number, 0 to 1. */
const hash = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** How far from the road's middle its markers stand. */
const OUT = ROAD.wide / 2 + 2.6;
/** One every so far, and between those round the outside of a bend. */
const EVERY = 6;

/** Something stands there, or drives over there. */
function isTaken(world: World, x: number, z: number, r: number): boolean {
  const y = world.ground(x, z);
  if (roadAt(world, x, z, y + 1).isRamp) return true;
  return world
    .solidsNear(x, z)
    .some((s) => Math.hypot(s.x - x, s.z - z) < s.r + r);
}

/** Where the markers stand, both sides of every way. */
export function roadPosts(world: World, road: Road): Place[] {
  const out: Place[] = [];
  road.ways.forEach((w, k) => {
    for (let i = EVERY / 2; i < w.n - 2; i += EVERY / 2) {
      const p = wayAt(w, i);
      const turn = curveAt(w, i);
      const isBend = bendAt(w, i) < 190;
      for (const side of [-1, 1]) {
        // Half way between two, only round the outside.
        if (i % EVERY !== 0 && !(isBend && side * turn < 0)) continue;
        const x = p.x - Math.sin(p.yaw) * OUT * side;
        const z = p.z + Math.cos(p.yaw) * OUT * side;
        // Not in the middle of another way, nor where two part.
        if (nearRoad(road, x, z, OUT + 7, k)) continue;
        if (isTaken(world, x, z, 1)) continue;
        const roll = hash(x, z);
        out.push({
          x,
          y: world.ground(x, z) - 0.1,
          z,
          yaw: roll * 6.3,
          size: 0.9 + 0.35 * hash(z, x),
          lean: (roll - 0.5) * 0.3,
        });
      }
    }
  });
  return out;
}

/** Each place's own colour, on the arrow that points to it. */
const SIGN: Readonly<Record<RegionId, number>> = {
  coral: 0xf2707a,
  wrecks: 0x2f9c8c,
  smokers: 0xe2491f,
  ice: 0x56bfee,
  trench: 0x8a5cf0,
  stunt: 0xf5b82a,
  airport: 0x3c7fd6,
  city: 0x18a68a,
  bones: 0xa87434,
  castle: 0xef9a1c,
  canyon: 0xc8452a,
};

/** A board with a point at one end, flat in x and y. */
function arrow(long: number, high: number, thick: number): BufferGeometry {
  const tip = high * 0.85;
  const ring: [number, number][] = [
    [-long / 2, -high / 2],
    [long / 2 - tip, -high / 2],
    [long / 2, 0],
    [long / 2 - tip, high / 2],
    [-long / 2, high / 2],
  ];
  const p: number[] = [];
  const put = (i: number, z: number) => p.push(ring[i][0], ring[i][1], z);
  const h = thick / 2;
  for (let i = 1; i < ring.length - 1; i += 1) {
    put(0, h);
    put(i, h);
    put(i + 1, h);
    put(0, -h);
    put(i + 1, -h);
    put(i, -h);
  }
  for (let i = 0; i < ring.length; i += 1) {
    const j = (i + 1) % ring.length;
    put(i, h);
    put(i, -h);
    put(j, -h);
    put(i, h);
    put(j, -h);
    put(j, h);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  g.computeVertexNormals();
  return g;
}

/** The arrows at the forks, all of them as one shape where they stand. */
export function roadSigns(world: World, road: Road): Model {
  const heap = new Heap();
  for (const f of road.forks) {
    const w = road.ways[f.way];
    // Beside the way out, on the side it bends away to.
    const far = wayAt(w, Math.min(w.n - 1, 14));
    const side =
      Math.cos(f.yaw) * (far.z - f.z) - Math.sin(f.yaw) * (far.x - f.x) > 0
        ? 1
        : -1;
    let spot: { x: number; z: number; yaw: number } | null = null;
    for (const i of [6, 9, 4, 12, 15]) {
      const p = wayAt(w, Math.min(w.n - 1, i));
      const x = p.x - Math.sin(p.yaw) * (OUT + 2.4) * side;
      const z = p.z + Math.cos(p.yaw) * (OUT + 2.4) * side;
      if (nearRoad(road, x, z, OUT, f.way) || isTaken(world, x, z, 3)) continue;
      spot = { x, z, yaw: p.yaw };
      break;
    }
    if (!spot) continue;
    const y = world.ground(spot.x, spot.z) - 0.3;
    const turned = new Matrix4().makeRotationY(-spot.yaw);
    const stand = (g: BufferGeometry, up: number, hex: number, shade = 0) =>
      heap.add(
        g,
        new Matrix4().setPosition(spot.x, y + up, spot.z).multiply(turned),
        hex,
        shade
      );
    stand(new CylinderGeometry(0.32, 0.46, 10, 6, 1, false), 5, 0x8b6a48, 0.4);
    stand(arrow(10.4, 3.7, 0.36), 8.3, 0xfff3dc);
    stand(arrow(9.2, 2.6, 0.56), 8.3, SIGN[f.to]);
    stand(
      new SphereGeometry(0.7, 6, 3).applyMatrix4(M.makeScale(1, 0.62, 0.8)),
      10.3,
      0xfaf4ea,
      0.25
    );
  }
  return { body: heap.done() };
}
