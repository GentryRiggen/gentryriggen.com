import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DataTexture,
  LinearFilter,
  RGBAFormat,
  type Color,
} from "three";
import type { CarSpec } from "../cars/kinds";
import type { Fit } from "./fit";

/** What the neon throws on the ground: brightest at the edge of the car. */
export function poolTexture(): DataTexture {
  const n = 64;
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j += 1)
    for (let i = 0; i < n; i += 1) {
      const x = Math.abs((i + 0.5) / n - 0.5) * 2;
      const y = Math.abs((j + 0.5) / n - 0.5) * 2;
      // Out from a rounded box, to nothing at the edge.
      const dx = Math.max(0, (x - 0.52) / 0.48);
      const dy = Math.max(0, (y - 0.38) / 0.62);
      const off = Math.min(1, Math.hypot(dx, dy));
      const k = (j * n + i) * 4;
      data[k] = data[k + 1] = data[k + 2] = 255;
      data[k + 3] = Math.round(255 * (1 - off) ** 1.7);
    }
  const t = new DataTexture(data, n, n, RGBAFormat);
  t.magFilter = t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return t;
}

function merged(list: readonly BufferGeometry[]): BufferGeometry {
  const p: number[] = [];
  const c: number[] = [];
  for (const g of list) {
    const flat = g.index ? g.toNonIndexed() : g;
    p.push(...flat.getAttribute("position").array);
    const color = flat.getAttribute("color");
    if (color) c.push(...color.array);
    if (flat !== g) flat.dispose();
    g.dispose();
  }
  const out = new BufferGeometry();
  out.setAttribute("position", new BufferAttribute(new Float32Array(p), 3));
  if (c.length)
    out.setAttribute("color", new BufferAttribute(new Float32Array(c), 3));
  return out;
}

/** The tubes themselves, just under her edges. */
export function tubes(f: Fit): BufferGeometry {
  const x0 = f.rear + f.rearR + 0.1;
  const x1 = f.front - f.frontR - 0.1;
  const y = Math.max(0.5, f.sill) - 0.08;
  const z = Math.max(1, f.side((x0 + x1) / 2, f.sill, f.sill + 0.8)) - 0.1;
  return merged(
    [1, -1].map((s) =>
      new CylinderGeometry(0.1, 0.1, Math.max(1, x1 - x0), 7)
        .rotateZ(Math.PI / 2)
        .translate((x0 + x1) / 2, y, s * z)
    )
  );
}

/** Where the headlamps are on a car that has them in a shape of their own. */
export function lampsIn(shape: BufferGeometry): CarSpec["lamps"] {
  const p = shape.getAttribute("position");
  let x = -99;
  for (let i = 0; i < p.count; i += 1) x = Math.max(x, p.getX(i));
  let [y, z, n] = [0, 0, 0];
  for (let i = 0; i < p.count; i += 1)
    if (p.getX(i) > x - 1.5) {
      y += p.getY(i);
      z += Math.abs(p.getZ(i));
      n += 1;
    }
  return [1, -1].map((s) => ({ at: [x - 0.15, y / n, (s * z) / n], r: 0.36 }));
}

/** Light you can see coming out of the headlamps: bright at the glass. */
export function beams(lamps: CarSpec["lamps"]): BufferGeometry {
  return merged(
    lamps.slice(0, 2).map(({ at, r }) => {
      const long = 13;
      const g = new CylinderGeometry(r * 0.85, r + 2.3, long, 18, 5, true);
      const p = g.getAttribute("position");
      const c = new Float32Array(p.count * 3);
      for (let i = 0; i < p.count; i += 1) {
        const u = 0.5 - p.getY(i) / long;
        c.fill(0.09 * (1 - u) ** 1.6, i * 3, i * 3 + 3);
      }
      g.setAttribute("color", new BufferAttribute(c, 3));
      return g
        .rotateZ(Math.PI / 2 - 0.06)
        .translate(at[0] + long / 2, at[1] - 0.4, at[2]);
    })
  );
}
export const BEAM = {
  vertexColors: true,
  transparent: true,
  blending: AdditiveBlending,
  depthWrite: false,
  side: 2,
} as const;

/** Round the rainbow. */
export const cycled = (out: Color, t: number): Color =>
  out.setHSL((t * 0.16) % 1, 1, 0.55);
