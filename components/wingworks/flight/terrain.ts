import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import type { World } from "@/lib/wingworks/world/world";
import { hash } from "../look/hash";

/** Half the side of the square the flight's terrain and shallows cover, m. */
export const REACH = 1150;
/** Terrain cells across (about 13.5 m each). */
const LAND_CELLS = 156;
/** Sea colour cells across (about 29 m each, smooth shaded). */
const SEA_CELLS = 64;

/** The sea by depth: a turquoise lagoon by the beach, deep blue out. */
export const SEA_SHALLOW = new Color("#86d6d2");
export const SEA_MID = new Color("#4fb0cf");
export const SEA_DEEP = new Color("#3a8bc0");

/** How the sea looks over ground this far below it (m). */
export function seaColour(depth: number, out: Color): Color {
  if (depth <= 0.4) return out.copy(SEA_SHALLOW);
  if (depth < 3)
    return out.copy(SEA_SHALLOW).lerp(SEA_MID, (depth - 0.4) / 2.6);
  return out.copy(SEA_MID).lerp(SEA_DEEP, Math.min(1, (depth - 3) / 4.5));
}

/** Smooth value noise, 0..1, about `scale` metres across a bump. */
function noise(x: number, z: number, scale: number): number {
  const fx = x / scale;
  const fz = z / scale;
  const ix = Math.floor(fx);
  const iz = Math.floor(fz);
  const tx = fx - ix;
  const tz = fz - iz;
  const sx = tx * tx * (3 - 2 * tx);
  const sz = tz * tz * (3 - 2 * tz);
  const a = hash(ix, iz);
  const b = hash(ix + 1, iz);
  const c = hash(ix, iz + 1);
  const d = hash(ix + 1, iz + 1);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}

const WET_SAND = new Color("#d9c393");
const SAND = new Color("#eedfb4");
const MEADOW = new Color("#a6cf68");
const GRASS = new Color("#7dba52");
const GRASS_DEEP = new Color("#5f9f43");
const SCRUB = new Color("#8fae5a");
const ROCK = new Color("#a9a196");
const ROCK_LIGHT = new Color("#c9c2b4");

/**
 * The land from the air: a sand beach, grass in soft patches (meadows,
 * deeper green in the hollows), scrub and bare rock on the steep hill, a
 * pale rocky top. `slope` is 1 minus the face normal's y (0 flat, 0.13
 * at 30 degrees); `x, z` place the patches.
 */
export function landColour(
  h: number,
  slope: number,
  x: number,
  z: number,
  out: Color
): Color {
  if (h < 0.8) return out.copy(WET_SAND);
  if (h < 2.6) return out.copy(SAND);
  const patch = noise(x, z, 140) * 0.65 + noise(x + 500, z - 300, 45) * 0.35;
  if (patch < 0.45) out.copy(GRASS_DEEP).lerp(GRASS, patch / 0.45);
  else out.copy(GRASS).lerp(MEADOW, Math.min(1, (patch - 0.45) / 0.4));
  // The first metres up from the beach: drier, sandy grass.
  if (h < 4.5) out.lerp(SAND, 0.45 * (1 - (h - 2.6) / 1.9));
  if (h > 40) out.lerp(SCRUB, Math.min(0.7, (h - 40) / 50));
  if (slope > 0.09) out.lerp(ROCK, Math.min(0.9, (slope - 0.09) * 7));
  if (h > 105) out.lerp(ROCK_LIGHT, Math.min(0.85, (h - 105) / 25));
  // A little per-facet shimmer, so the low-poly faces read.
  out.offsetHSL(0, 0, (hash(x * 0.37, z * 0.41) - 0.5) * 0.035);
  return out;
}

function grid(world: World, cells: number) {
  const n = cells + 1;
  const xs = new Float32Array(n);
  for (let i = 0; i < n; i++) xs[i] = -REACH + (2 * REACH * i) / cells;
  const hs = new Float32Array(n * n);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) hs[j * n + i] = world.heightAt(xs[i], xs[j]);
  return { n, xs, hs };
}

/**
 * The island's land, world coordinates: an even grid over the world's
 * height function, flat shaded and coloured by height and slope (sand,
 * grass, rock). Cells wholly under the sea are left out: the sea is opaque.
 */
export function landGeometry(world: World): BufferGeometry {
  const { n, xs, hs } = grid(world, LAND_CELLS);
  const pos: number[] = [];
  const col: number[] = [];
  const c = new Color();
  const tri = (a: number[], b: number[], d: number[]) => {
    const h = (a[1] + b[1] + d[1]) / 3;
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = d[0] - a[0];
    const vy = d[1] - a[1];
    const vz = d[2] - a[2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const slope = 1 - Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1);
    landColour(h, slope, (a[0] + b[0] + d[0]) / 3, (a[2] + b[2] + d[2]) / 3, c);
    for (const p of [a, b, d]) {
      pos.push(p[0], p[1], p[2]);
      col.push(c.r, c.g, c.b);
    }
  };
  for (let j = 0; j < LAND_CELLS; j++) {
    for (let i = 0; i < LAND_CELLS; i++) {
      const h00 = hs[j * n + i];
      const h10 = hs[j * n + i + 1];
      const h01 = hs[(j + 1) * n + i];
      const h11 = hs[(j + 1) * n + i + 1];
      if (Math.max(h00, h10, h01, h11) < -0.6) continue;
      const p00 = [xs[i], h00, xs[j]];
      const p10 = [xs[i + 1], h10, xs[j]];
      const p01 = [xs[i], h01, xs[j + 1]];
      const p11 = [xs[i + 1], h11, xs[j + 1]];
      tri(p00, p01, p10);
      tri(p10, p01, p11);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * The sea round the island at sea level, world coordinates, smooth vertex
 * colours by the depth below (the shallows glow turquoise). Cells wholly
 * deep (the open sea's own colour) or wholly on dry land are left out.
 */
export function shallowsGeometry(world: World): BufferGeometry {
  const { n, xs, hs } = grid(world, SEA_CELLS);
  const c = new Color();
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const vert = new Int32Array(n * n).fill(-1);
  const at = (i: number, j: number): number => {
    const k = j * n + i;
    if (vert[k] < 0) {
      vert[k] = pos.length / 3;
      pos.push(xs[i], 0, xs[j]);
      seaColour(-hs[k], c);
      col.push(c.r, c.g, c.b);
    }
    return vert[k];
  };
  for (let j = 0; j < SEA_CELLS; j++) {
    for (let i = 0; i < SEA_CELLS; i++) {
      const hh = [
        hs[j * n + i],
        hs[j * n + i + 1],
        hs[(j + 1) * n + i],
        hs[(j + 1) * n + i + 1],
      ];
      if (Math.max(...hh) < -7.6) continue;
      if (Math.min(...hh) > 1.5) continue;
      const a = at(i, j);
      const b = at(i + 1, j);
      const d = at(i, j + 1);
      const e = at(i + 1, j + 1);
      idx.push(a, d, b, b, d, e);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
