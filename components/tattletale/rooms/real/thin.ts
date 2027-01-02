import { BufferAttribute, BufferGeometry, Sphere } from "three";

/** What can be read of its points: whatever they are kept in. */
interface Points {
  getX(i: number): number;
  getY(i: number): number;
  getZ(i: number): number;
}

/**
 * The same shape with far fewer sides, by the same points: all in one little
 * cube become one of them. Far too rough to look at, and nobody can tell from
 * the shadow.
 */
export function thinned(
  at: Points,
  index: ArrayLike<number>,
  cube: number
): number[] {
  const first = new Map<number, number>();
  const one = (i: number): number => {
    const key =
      (Math.round(at.getX(i) / cube) + 512) * 1048576 +
      (Math.round(at.getY(i) / cube) + 512) * 1024 +
      (Math.round(at.getZ(i) / cube) + 512);
    const had = first.get(key);
    if (had === undefined) first.set(key, i);
    return had ?? i;
  };
  const out: number[] = [];
  for (let k = 0; k < index.length; k += 3) {
    const [a, b, c] = [one(index[k]), one(index[k + 1]), one(index[k + 2])];
    if (a !== b && b !== c && c !== a) out.push(a, b, c);
  }
  return out;
}

/** So many little cubes from one end of a thing to the other. */
const ACROSS = 18;

/** For the lamps to draw in place of that: it shares its points. */
export function casterOf(g: BufferGeometry): BufferGeometry {
  if (!g.index) return g;
  if (!g.boundingSphere) g.computeBoundingSphere();
  const points = g.getAttribute("position");
  const cube = (g.boundingSphere!.radius * 2) / ACROSS;
  return sharing(g, thinned(points, g.index.array, cube));
}

export function sharing(
  g: BufferGeometry,
  index: readonly number[]
): BufferGeometry {
  const out = new BufferGeometry();
  out.setAttribute("position", g.getAttribute("position"));
  out.setIndex(new BufferAttribute(new Uint32Array(index), 1));
  out.boundingSphere = g.boundingSphere ?? new Sphere();
  return out;
}
