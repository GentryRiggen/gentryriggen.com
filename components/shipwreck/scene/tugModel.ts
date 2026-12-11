import { BufferAttribute, BufferGeometry, Color } from "three";

/**
 * A generic harbour tug (spec R9: our own drawing, no company marks), for
 * any story that needs one: a red hull with a black rubber fender along
 * the gunwale, a big bow fender and tyres hung down her sides, a white
 * deckhouse and wheelhouse with dark windows (lit warm at night), a black-topped stack, a
 * mast, and her lights (two white towing lights on the mast, red to port,
 * green to starboard) that glow at night (`aGlow`, the tug material's
 * emissive). About 28 m long, the bow at +x, the waterline at y 0, three
 * axes (z is starboard). About 400 triangles, flat-shaded, non-indexed.
 */

/** Her length overall (m). */
export const TUG_LENGTH_M = 28;

const RED = 0xc23a2b;
const DECK = 0x3d4a44;
const WHITE = 0xf2f1ea;
const BLACK = 0x1c1c1c;
const GLASS = 0x22303a;
const BOTTOM = 0x5a2620;
/** Her windows' warm glow at night (a lit wheelhouse; ours). */
const WINDOW_GLOW: Glow = { hex: 0xffc677, k: 0.9 };

type P = readonly [number, number, number];

/**
 * A face's glow at night: a multiple of its own colour (a light), or a
 * colour of its own (a dark window lit warm from inside).
 */
type Glow = number | { hex: number; k: number };

interface Lists {
  pos: number[];
  col: number[];
  glow: number[];
}

const c = new Color();
const gc = new Color();

function tri(L: Lists, a: P, b: P, d: P, color: number, glow: Glow = 0): void {
  c.setHex(color);
  if (typeof glow === "number") gc.copy(c).multiplyScalar(glow);
  else gc.setHex(glow.hex).multiplyScalar(glow.k);
  for (const p of [a, b, d]) {
    L.pos.push(p[0], p[1], p[2]);
    L.col.push(c.r, c.g, c.b);
    L.glow.push(gc.r, gc.g, gc.b);
  }
}

function quad(
  L: Lists,
  a: P,
  b: P,
  d: P,
  e: P,
  color: number,
  glow: Glow = 0
): void {
  tri(L, a, b, d, color, glow);
  tri(L, a, d, e, color, glow);
}

/** A box: x from x0 to x1, y from y0 to y1, z within ±hz (no bottom). */
function box(
  L: Lists,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  hz: number,
  color: number,
  glow: Glow = 0,
  z = 0
): void {
  const v = (x: number, y: number, k: number): P => [x, y, z + k];
  quad(
    L,
    v(x0, y1, -hz),
    v(x0, y1, hz),
    v(x1, y1, hz),
    v(x1, y1, -hz),
    color,
    glow
  );
  quad(
    L,
    v(x0, y0, hz),
    v(x1, y0, hz),
    v(x1, y1, hz),
    v(x0, y1, hz),
    color,
    glow
  );
  quad(
    L,
    v(x1, y0, -hz),
    v(x0, y0, -hz),
    v(x0, y1, -hz),
    v(x1, y1, -hz),
    color,
    glow
  );
  quad(
    L,
    v(x1, y0, hz),
    v(x1, y0, -hz),
    v(x1, y1, -hz),
    v(x1, y1, hz),
    color,
    glow
  );
  quad(
    L,
    v(x0, y0, -hz),
    v(x0, y0, hz),
    v(x0, y1, hz),
    v(x0, y1, -hz),
    color,
    glow
  );
}

/** The hull's plan (x, half-breadth at the gunwale), stern to bow. */
const PLAN: readonly (readonly [number, number])[] = [
  [-14, 3.6],
  [-13.2, 4.6],
  [-11.5, 5.0],
  [-6, 5.1],
  [3, 5.1],
  [7.5, 4.7],
  [11, 3.6],
  [13.2, 2.0],
  [14, 0.4],
];
const KEEL_Y = -2.2;
const GUNWALE_Y = 2.4;
/** The sheer rises to the bow (m over the gunwale amidships). */
function sheer(x: number): number {
  return x > 4 ? ((x - 4) / 10) ** 2 * 1.1 : 0;
}

export function buildTugGeometry(): BufferGeometry {
  const L: Lists = { pos: [], col: [], glow: [] };
  // The hull: sides from under the water to the gunwale, the deck, the
  // transom and the stem.
  for (let i = 0; i < PLAN.length - 1; i += 1) {
    const [x0, b0] = PLAN[i];
    const [x1, b1] = PLAN[i + 1];
    const g0 = GUNWALE_Y + sheer(x0);
    const g1 = GUNWALE_Y + sheer(x1);
    // The bottom is narrower (a tug's round bilge, cut flat).
    const k0 = b0 * 0.6;
    const k1 = b1 * 0.6;
    for (const s of [1, -1]) {
      const z = (b: number) => s * b;
      const sideA: P[] = [
        [x0, KEEL_Y, z(k0)],
        [x1, KEEL_Y, z(k1)],
        [x1, g1, z(b1)],
        [x0, g0, z(b0)],
      ];
      // Red above the water, a dark red bottom below.
      const mid0: P = [x0, -0.2, z(k0 + (b0 - k0) * 0.45)];
      const mid1: P = [x1, -0.2, z(k1 + (b1 - k1) * 0.45)];
      if (s > 0) {
        quad(L, sideA[0], sideA[1], mid1, mid0, BOTTOM);
        quad(L, mid0, mid1, sideA[2], sideA[3], RED);
      } else {
        quad(L, sideA[1], sideA[0], mid0, mid1, BOTTOM);
        quad(L, mid1, mid0, sideA[3], sideA[2], RED);
      }
      // The black rubber fender along the gunwale, a little proud.
      const f0 = b0 + 0.35;
      const f1 = b1 + 0.35;
      const fa: P = [x0, g0 - 0.7, z(f0)];
      const fb: P = [x1, g1 - 0.7, z(f1)];
      const fc: P = [x1, g1 + 0.15, z(f1)];
      const fd: P = [x0, g0 + 0.15, z(f0)];
      if (s > 0) quad(L, fa, fb, fc, fd, BLACK);
      else quad(L, fb, fa, fd, fc, BLACK);
      // A low bulwark (red) round the deck.
      const ba: P = [x0, g0, z(b0)];
      const bb: P = [x1, g1, z(b1)];
      const bc: P = [x1, g1 + 0.9, z(b1)];
      const bd: P = [x0, g0 + 0.9, z(b0)];
      if (s > 0) quad(L, ba, bb, bc, bd, RED);
      else quad(L, bb, ba, bd, bc, RED);
    }
    // The deck.
    quad(L, [x0, g0, b0], [x1, g1, b1], [x1, g1, -b1], [x0, g0, -b0], DECK);
  }
  // The transom.
  {
    const [x, b] = PLAN[0];
    quad(
      L,
      [x, KEEL_Y, -b * 0.6],
      [x, KEEL_Y, b * 0.6],
      [x, GUNWALE_Y + 0.9, b],
      [x, GUNWALE_Y + 0.9, -b],
      RED
    );
  }
  // The bow fender: a big black pad over the stem.
  box(L, 13, 14.8, -0.2, 3.9, 1.3, BLACK);
  // Tyres hung down her sides (four a side) and across her stern.
  for (const s of [1, -1])
    for (const x of [-9, -3, 3, 8]) {
      const b = 5.1 + 0.45;
      box(L, x - 0.45, x + 0.45, 0.4, 1.9, 0.22, BLACK, 0, s * b);
    }
  box(L, -14.5, -14.1, 0.6, 2.0, 2.2, BLACK);
  // The deckhouse, the wheelhouse over it, its window bands.
  box(L, -6.5, 5.5, GUNWALE_Y, 5.3, 3.7, WHITE);
  box(L, -2, 4.5, 5.3, 8.1, 3.0, WHITE);
  box(L, -2.05, 4.55, 6.6, 7.6, 3.05, GLASS, WINDOW_GLOW);
  box(L, -6.55, 5.55, 4.0, 4.7, 3.75, GLASS, WINDOW_GLOW);
  // The wheelhouse roof's overhang (a little visor) and the stack.
  box(L, -2.2, 5.0, 8.1, 8.35, 3.3, WHITE);
  box(L, -5.6, -3.4, 5.3, 8.6, 1.0, RED);
  box(L, -5.65, -3.35, 8.6, 9.7, 1.05, BLACK);
  // The towing winch aft and its bitts.
  box(L, -11, -9, GUNWALE_Y, 3.4, 1.4, 0x7a7f84);
  box(L, -13, -12.4, GUNWALE_Y, 3.6, 0.3, BLACK);
  // The mast, a yard, her lights: two white towing lights, the sides'.
  box(L, 1.1, 1.4, 8.35, 13.5, 0.15, WHITE);
  box(L, 0.9, 1.6, 11.3, 11.5, 1.6, WHITE);
  box(L, 0.95, 1.55, 12.4, 13.0, 0.3, 0xfff6e0, 4);
  box(L, 0.95, 1.55, 13.2, 13.8, 0.3, 0xfff6e0, 4);
  box(L, 3.2, 3.8, 7.0, 7.5, 0.25, 0xff2a20, 4, -3.4);
  box(L, 3.2, 3.8, 7.0, 7.5, 0.25, 0x20ff60, 4, 3.4);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(L.pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(L.col), 3));
  g.setAttribute("aGlow", new BufferAttribute(new Float32Array(L.glow), 3));
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}
