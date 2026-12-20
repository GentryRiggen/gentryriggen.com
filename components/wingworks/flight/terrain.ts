import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import type { World } from "@/lib/wingworks/world/world";
import { hash } from "../look/hash";
import { FLIGHT_SUN } from "./world/look";
import { inFarm, noise, woodiness } from "./world/scatter";

/** Half the side of the square the flight's terrain covers, m. */
export const REACH = 1150;
/** Terrain cells across (about 14.7 m each). */
const LAND_CELLS = 156;
const CELL = (2 * REACH) / LAND_CELLS;

/** The middle of the terrain cell under x (or z). */
function snap(x: number): number {
  return (Math.floor((x + REACH) / CELL) + 0.5) * CELL - REACH;
}

/** The sea by depth, for the map (the sea's shader matches it). */
const SEA_SHALLOW = new Color("#7fe0d4");
const SEA_MID = new Color("#2fb3c9");
const SEA_DEEP = new Color("#1c7fbf");

/** How the sea looks over ground this far below it (m). */
export function seaColour(depth: number, out: Color): Color {
  if (depth <= 0.4) return out.copy(SEA_SHALLOW);
  if (depth < 3)
    return out.copy(SEA_SHALLOW).lerp(SEA_MID, (depth - 0.4) / 2.6);
  return out.copy(SEA_MID).lerp(SEA_DEEP, Math.min(1, (depth - 3) / 4.5));
}

const WET_SAND = new Color("#d6bd8a");
const SAND = new Color("#f2e3b6");
const MEADOW = new Color("#acd46a");
const GRASS = new Color("#7cbd50");
const GRASS_DEEP = new Color("#5c9e42");
const WOOD_FLOOR = new Color("#4a8a3a");
const SCRUB = new Color("#93a656");
const ROCK = new Color("#a39a8c");
const ROCK_LIGHT = new Color("#d3cbbb");
/** Crop fields: ripe wheat, young shoots, ploughed earth, lush green. */
const FIELDS = [
  new Color("#e6cf73"),
  new Color("#b4d665"),
  new Color("#b8976a"),
  new Color("#86bd4e"),
  new Color("#d9b85c"),
];

/**
 * The land from the air, in bands: a sand beach, grass in soft patches
 * (meadows, deeper green in the hollows and under the woods), a farm's
 * patchwork of fields, scrub up the hill, rock on steep faces and a pale
 * rocky top. `slope` is 1 minus the face normal's y (0 flat, 0.13 at 30
 * degrees); `x, z` place the patches.
 */
export function landColour(
  h: number,
  slope: number,
  x: number,
  z: number,
  out: Color
): Color {
  if (h < 0.8) return out.copy(WET_SAND);
  if (h < 2.4) return out.copy(SAND);
  const patch = noise(x, z, 140) * 0.65 + noise(x + 500, z - 300, 45) * 0.35;
  if (patch < 0.45) out.copy(GRASS_DEEP).lerp(GRASS, patch / 0.45);
  else out.copy(GRASS).lerp(MEADOW, Math.min(1, (patch - 0.45) / 0.4));
  // Darker ground where the woods stand.
  const wood = woodiness(x, z);
  if (wood > 0.45) out.lerp(WOOD_FLOOR, Math.min(0.75, (wood - 0.45) * 3));
  // Fields go by whole terrain cells, so their edges run straight.
  const farm = inFarm(snap(x), snap(z));
  if (farm) {
    const fu = Math.floor(farm.u / (CELL * 4));
    const fv = Math.floor(farm.v / (CELL * 3));
    const k = Math.floor(hash(fu * 3.1 + 0.5, fv * 1.7 + 0.5) * FIELDS.length);
    out.copy(FIELDS[k % FIELDS.length]);
  }
  // The first metres up from the beach: drier, sandy grass.
  if (h < 4.5) out.lerp(SAND, 0.55 * (1 - (h - 2.4) / 2.1));
  if (h > 30) out.lerp(SCRUB, Math.min(0.45, (h - 30) / 70));
  // Bare rock only where it's steep, more of it the higher up, in patches.
  const steep =
    slope - 0.13 + Math.max(0, h - 75) * 0.0012 + (patch - 0.5) * 0.04;
  if (steep > 0) out.lerp(ROCK, Math.min(0.85, steep * 9));
  if (h > 112) out.lerp(ROCK_LIGHT, Math.min(0.85, (h - 112) / 18));
  // A little per-facet shimmer, so the low-poly faces read.
  out.offsetHSL(0, 0, (hash(x * 0.37, z * 0.41) - 0.5) * 0.05);
  return out;
}

/**
 * How much brighter or darker a face is painted for the way it faces the
 * sun, on top of the light itself, so the hills read from high up.
 */
function relief(nx: number, ny: number, nz: number): number {
  const s = FLIGHT_SUN;
  const lit = nx * s.x + ny * s.y + nz * s.z - s.y;
  return Math.min(1.18, Math.max(0.7, 1 + lit * 1.5));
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
    const len = Math.hypot(nx, ny, nz) || 1;
    const k = relief(nx / len, ny / len, nz / len);
    if (h > 0) c.multiplyScalar(k);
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
