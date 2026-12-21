import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import type { World } from "@/lib/wingworks/world/world";
import { hash } from "../look/hash";
import { SUN } from "../look/goldenHour";
import { CELL, LAND_CELLS, REACH, snap } from "./world/lattice";
import {
  headland,
  inFarm,
  inOrchard,
  lookAt,
  noise,
  woodiness,
} from "./world/scatter";

export { REACH };

/**
 * The sea by depth (glowing turquoise shallows, as if lit from below, into
 * deep teal-blue), for the map; the sea's shader (world/Sea.tsx) uses the same.
 */
export const SEA = {
  shallow: "#5fe8d6",
  mid: "#1fb0bc",
  deep: "#1392b2",
  /** Broad darker patches far out. */
  far: "#0e6a90",
} as const;
const SEA_SHALLOW = new Color(SEA.shallow);
const SEA_MID = new Color(SEA.mid);
const SEA_DEEP = new Color(SEA.deep);

/** How the sea looks over ground this far below it (m). */
export function seaColour(depth: number, out: Color): Color {
  return out
    .copy(SEA_SHALLOW)
    .lerp(SEA_MID, smoothstep(0.3, 4, depth))
    .lerp(SEA_DEEP, smoothstep(3.5, 8, depth));
}

const WET_SAND = new Color("#d2b37a");
const SAND = new Color("#f0d9a0");
const MEADOW = new Color("#a6cc45");
const GRASS = new Color("#6aab3a");
const GRASS_DEEP = new Color("#3f7a30");
const WOOD_FLOOR = new Color("#356b2c");
const SCRUB = new Color("#7d9c40");
const ROCK = new Color("#8c7b6a");
const ROCK_LIGHT = new Color("#b59c7e");
const ROCK_PALE = new Color("#cbb79a");
/** An orchard: shade under the rows of trees, mown grass between. */
const ORCHARD_ROW = new Color("#5f9a36");
const ORCHARD_ALLEY = new Color("#a9cc4c");
/** Crop fields: ripe wheat, young shoots, ploughed earth, lush green. */
const FIELDS = [
  new Color("#e2c35e"),
  new Color("#b3cc55"),
  new Color("#b08a5c"),
  new Color("#7fb443"),
  new Color("#d6ad4e"),
];

const rockHere = new Color();

/** 0 below `a`, 1 above `b`, smooth between. */
function smoothstep(a: number, b: number, t: number): number {
  const k = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return k * k * (3 - 2 * k);
}

/**
 * The land from the air, in bands: a sand beach (rock instead along the
 * headlands), grass in soft patches (meadows, deeper green in the hollows
 * and under the woods), a farm's patchwork of fields, scrub up the hill,
 * rock on steep faces and a pale rocky top. Each facet is a shade lighter
 * or darker and a touch warmer or cooler than the next, so the faces read.
 * `slope` is 1 minus the face normal's y (0 flat, 0.13 at 30 degrees);
 * `x, z` place the patches.
 */
export function landColour(
  h: number,
  slope: number,
  x: number,
  z: number,
  out: Color
): Color {
  const tone = hash(x * 0.37, z * 0.41);
  const hue = hash(z * 0.53 + 3.1, x * 0.29 - 1.7);
  const patch = noise(x, z, 140) * 0.65 + noise(x + 500, z - 300, 45) * 0.35;
  // Each island's beach goes up to its own height (Palm Key's is wide).
  const look = lookAt(x, z);
  const sand = look.sand;
  if (h < 0.8) out.copy(WET_SAND);
  else if (h < sand) out.copy(SAND);
  else {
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
      const k = Math.floor(
        hash(fu * 3.1 + 0.5, fv * 1.7 + 0.5) * FIELDS.length
      );
      out.copy(FIELDS[k % FIELDS.length]);
    }
    // Orchards in stripes: a row of trees on every other cell.
    const row = inOrchard(x, z);
    if (row !== null) out.copy(row ? ORCHARD_ROW : ORCHARD_ALLEY);
    // The first metres up from the beach: drier, sandy grass.
    if (h < sand + 1.6) out.lerp(SAND, 0.6 * (1 - (h - sand) / 1.6));
    if (h > 30) out.lerp(SCRUB, Math.min(0.35, (h - 30) / 80));
  }
  // Rock instead of sand along the headlands, from the water up.
  const rocky = smoothstep(0.4, 0.65, headland(x, z));
  if (rocky > 0) {
    rockHere
      .copy(ROCK)
      .lerp(ROCK_LIGHT, (0.3 + tone * 0.7) * (1 - Math.min(1, slope * 6)));
    out.lerp(rockHere, rocky);
  }
  // Bare rock where it's steep, more of it the higher up, in patches.
  const steep =
    slope -
    look.steepFrom +
    Math.max(0, h - 75) * 0.0012 +
    (patch - 0.5) * 0.04;
  if (steep > 0) out.lerp(ROCK, Math.min(0.85, steep * 9));
  if (h > look.rockTop)
    out.lerp(ROCK_PALE, Math.min(0.85, (h - look.rockTop) / 18));
  // Each facet its own tone: up to 8% lighter or darker, a little warmer
  // or cooler.
  out.multiplyScalar(1 + (tone - 0.5) * 0.16);
  out.offsetHSL((hue - 0.5) * 0.025, 0, 0);
  return out;
}

/** How far each facet's paint is tipped, as if the ground were crumpled. */
const CRUMPLE = 0.32;

/**
 * Paints a face for the way it faces the low sun, on top of the light
 * itself, so the land reads from high up: faces turned to the sun go
 * warmer and brighter (green toward the art's fresh yellow-green), faces
 * turned away go deep and cool. Each face is painted as if tipped a few degrees,
 * in soft swells, so even flat meadow breaks into lit and shaded facets
 * like the art's.
 */
function relief(
  nx: number,
  ny: number,
  nz: number,
  x: number,
  z: number,
  out: Color
): Color {
  const s = SUN;
  // Mostly in soft swells a few cells across, a little per face.
  const tx =
    nx +
    (noise(x + 210, z - 40, 48) - 0.5) * CRUMPLE * 2 +
    (hash(x * 0.71 + 3.3, z * 0.13) - 0.5) * CRUMPLE * 0.35;
  const tz =
    nz +
    (noise(x - 130, z + 260, 48) - 0.5) * CRUMPLE * 2 +
    (hash(z * 0.67 - 8.1, x * 0.19) - 0.5) * CRUMPLE * 0.35;
  const len = Math.hypot(tx, ny, tz);
  const lit = (tx * s.x + ny * s.y + tz * s.z) / len - s.y;
  if (lit > 0) {
    const k = Math.min(0.16, lit);
    out.r *= 1 + k * 2.4;
    out.g *= 1 + k * 1.9;
    out.b *= 1 + k * 0.4;
    return out;
  }
  // Shade is deep; on grass it is also a little cool (red goes first), so
  // it reads deep green, never muddy. Sand, rock and fields just darken.
  const f = Math.max(0.38, 1 + lit * 4.5);
  const green = Math.min(1, Math.max(0, ((out.g - out.r) / (out.g || 1)) * 4));
  out.r *= f * Math.pow(f, green);
  out.g *= f;
  out.b *= Math.pow(f, 1 - green * 0.5);
  return out;
}

/** The square an island's land is drawn over (`islandReach`). */
export interface Reach {
  cx: number;
  cz: number;
  half: number;
}

/** Home's patch, as 0.3.0 drew it. */
export const HOME_REACH: Reach = { cx: 0, cz: 0, half: REACH };

/**
 * The grid over a reach: its edges moved out to the cell lines of home's
 * grid, so every island's cells are 0.3.0's size and line up with home's.
 */
function grid(world: World, reach: Reach) {
  // Cell lines of home's grid, counted from its west (north) edge.
  const line = (i: number) => -REACH + (2 * REACH * i) / LAND_CELLS;
  const first = (c: number) =>
    Math.floor((c - reach.half + REACH) / CELL + 1e-6);
  const last = (c: number) => Math.ceil((c + reach.half + REACH) / CELL - 1e-6);
  const i0 = first(reach.cx);
  const j0 = first(reach.cz);
  const nx = last(reach.cx) - i0;
  const nz = last(reach.cz) - j0;
  const xs = new Float32Array(nx + 1);
  const zs = new Float32Array(nz + 1);
  for (let i = 0; i <= nx; i++) xs[i] = line(i0 + i);
  for (let j = 0; j <= nz; j++) zs[j] = line(j0 + j);
  const n = nx + 1;
  const hs = new Float32Array(n * (nz + 1));
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) hs[j * n + i] = world.heightAt(xs[i], zs[j]);
  return { nx, nz, n, xs, zs, hs };
}

/**
 * One island's land, world coordinates: an even grid over the world's
 * height function across its reach, flat shaded and coloured by height and
 * slope (sand, grass, rock). Cells wholly under the sea are left out: the
 * sea is opaque. Home's reach (`HOME_REACH`) is 0.3.0's patch exactly.
 */
export function landGeometry(
  world: World,
  reach: Reach = HOME_REACH
): BufferGeometry {
  const { nx, nz, n, xs, zs, hs } = grid(world, reach);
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
    const len = Math.hypot(nx, ny, nz) || 1;
    const cx = (a[0] + b[0] + d[0]) / 3;
    const cz = (a[2] + b[2] + d[2]) / 3;
    landColour(h, slope, cx, cz, c);
    if (h > 0) relief(nx / len, ny / len, nz / len, cx, cz, c);
    for (const p of [a, b, d]) {
      pos.push(p[0], p[1], p[2]);
      col.push(c.r, c.g, c.b);
    }
  };
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const h00 = hs[j * n + i];
      const h10 = hs[j * n + i + 1];
      const h01 = hs[(j + 1) * n + i];
      const h11 = hs[(j + 1) * n + i + 1];
      if (Math.max(h00, h10, h01, h11) < -0.6) continue;
      const p00 = [xs[i], h00, zs[j]];
      const p10 = [xs[i + 1], h10, zs[j]];
      const p01 = [xs[i], h01, zs[j + 1]];
      const p11 = [xs[i + 1], h11, zs[j + 1]];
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
