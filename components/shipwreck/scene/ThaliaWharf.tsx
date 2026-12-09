"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set from the tier in an effect by design */

import { useEffect, useMemo } from "react";
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  Vector3,
} from "three";
import { useStore } from "zustand";
import type { PlaybackStore, QualityTier } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { pierLayout, type PierLayout } from "./pierLayout";
import {
  LEVEE_Z,
  RIVER_COUNTS,
  WEST_BANK_Y,
  WEST_LAND_Z,
  bridgeMembers,
  riverSkyline,
  westBankTrees,
  type Member,
} from "./riverfront";

/**
 * The Thalia Street Wharf and the Mississippi round it by day (spec R3,
 * R12; README "The American Heritage's afternoon"): the concrete wharf on
 * piles with its fender piles and the long low terminal shed beside her
 * starboard side, the land and downtown's plain blocks behind it, the low
 * green west bank across the river, and the Crescent City Connection's
 * twin truss spans upstream. Two draws (four with the sea's reflection at
 * the high tier): everything solid in one vertex-coloured mesh (its
 * blocks and trees ordered by tier, a draw range), the bridge's members
 * as one instanced box. Lit by the scene's sun and sky (daylight
 * materials, no shader of its own).
 */

interface ThaliaWharfProps {
  store: PlaybackStore;
  /** The ship at the wharf (her `moored`; the American Heritage's or a
   *  crossover's, moved). */
  spec: ShipSpec;
}

type V = readonly [number, number, number];
type RGB = readonly [number, number, number];

interface Lists {
  pos: number[];
  col: number[];
  idx: number[];
}

/** Level frame (x along her, y + port, z up) to three.js (x, z, −y). */
function put(out: number[], p: V): void {
  out.push(p[0], p[2], -p[1]);
}

/**
 * A quad (level frame) wound to face `facing` (three.js's front faces:
 * counter-clockwise seen from that side). The level-to-three map is a
 * rotation, so the winding is worked out in the level frame.
 */
function pushQuad(l: Lists, a: V, b: V, c: V, d: V, col: RGB, facing: V): void {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [
    u[1] * v[2] - u[2] * v[1],
    u[2] * v[0] - u[0] * v[2],
    u[0] * v[1] - u[1] * v[0],
  ];
  const flip = n[0] * facing[0] + n[1] * facing[1] + n[2] * facing[2] < 0;
  const base = l.pos.length / 3;
  for (const p of flip ? [a, d, c, b] : [a, b, c, d]) {
    put(l.pos, p);
    l.col.push(col[0], col[1], col[2]);
  }
  l.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}

/** An axis-aligned box (level frame), five faces (no floor). */
function pushBox(
  l: Lists,
  x0: number,
  x1: number,
  y0: number,
  y1: number,
  z0: number,
  z1: number,
  col: RGB,
  top: RGB = col
): void {
  const xa = Math.min(x0, x1);
  const xb = Math.max(x0, x1);
  const ya = Math.min(y0, y1);
  const yb = Math.max(y0, y1);
  pushQuad(
    l,
    [xa, yb, z0],
    [xb, yb, z0],
    [xb, yb, z1],
    [xa, yb, z1],
    col,
    [0, 1, 0]
  );
  pushQuad(
    l,
    [xa, ya, z0],
    [xb, ya, z0],
    [xb, ya, z1],
    [xa, ya, z1],
    col,
    [0, -1, 0]
  );
  pushQuad(
    l,
    [xb, ya, z0],
    [xb, yb, z0],
    [xb, yb, z1],
    [xb, ya, z1],
    col,
    [1, 0, 0]
  );
  pushQuad(
    l,
    [xa, ya, z0],
    [xa, yb, z0],
    [xa, yb, z1],
    [xa, ya, z1],
    col,
    [-1, 0, 0]
  );
  pushQuad(
    l,
    [xa, ya, z1],
    [xb, ya, z1],
    [xb, yb, z1],
    [xa, yb, z1],
    top,
    [0, 0, 1]
  );
}

/** How far the land runs up and down the river and inland (m): into the
 *  haze, so its edges never show. */
const LAND_M = 9000;

/** Indices per box (five faces, two triangles each). */
export const BOX_INDICES = 5 * 6;

// Colours (linear): weathered concrete, its shadowed underside, timber
// fenders, the shed's pale metal and grey roof, the land, the levee's
// grass and the mud at the water.
const CONCRETE: RGB = [0.3, 0.29, 0.26];
const KERB: RGB = [0.4, 0.39, 0.35];
const UNDER: RGB = [0.022, 0.021, 0.018];
const PILE: RGB = [0.15, 0.14, 0.12];
const TIMBER: RGB = [0.065, 0.048, 0.032];
const BOLLARD: RGB = [0.04, 0.04, 0.042];
const SHED: RGB = [0.42, 0.44, 0.42];
const SHED_ROOF: RGB = [0.19, 0.2, 0.21];
const DOOR: RGB = [0.05, 0.05, 0.055];
const GLASS: RGB = [0.06, 0.08, 0.1];
const PAVED: RGB = [0.16, 0.16, 0.14];
const BANK: RGB = [0.12, 0.11, 0.075];
const MUD: RGB = [0.11, 0.09, 0.06];
const GRASS: RGB = [0.07, 0.11, 0.035];
const FIELD: RGB = [0.06, 0.085, 0.035];

/** Downtown's walls by tone: concrete, glass, brick, white. */
function blockColour(tone: number, tall: boolean): RGB {
  if (tall)
    return tone < 0.5
      ? [0.13, 0.17, 0.21]
      : tone < 0.8
        ? [0.38, 0.36, 0.32]
        : [0.5, 0.5, 0.48];
  if (tone < 0.35) return [0.34, 0.31, 0.26];
  if (tone < 0.6) return [0.27, 0.15, 0.09];
  if (tone < 0.85) return [0.46, 0.45, 0.42];
  return [0.16, 0.19, 0.22];
}

/**
 * The wharf, its shed, the land, both banks, then the far bank's trees and
 * downtown's blocks in tier order. `tierIndices`: how many indices each
 * tier draws.
 */
export function buildRiverfront(
  p: PierLayout,
  seaDepthM: number
): { geo: BufferGeometry; tierIndices: Record<QualityTier, number> } {
  const l: Lists = { pos: [], col: [], idx: [] };
  const o = p.out;
  const face = p.apronY;
  const floor = -seaDepthM;
  const d = p.deckZ;
  // The deck slab, its kerb, and the dark under it.
  pushBox(l, p.x0, p.x1, face + o * 0.4, p.farY, d - 1, d, CONCRETE);
  pushBox(l, p.x0, p.x1, face + o * 0.4, face + o * 0.9, d, d + 0.3, KERB);
  pushBox(l, p.x0, p.x1, face + o * 3, p.farY, floor, d - 1, UNDER);
  // The piles along its front.
  for (let x = p.x0 + 2; x < p.x1; x += 5)
    pushBox(
      l,
      x - 0.35,
      x + 0.35,
      face + o * 0.9,
      face + o * 1.6,
      floor,
      d - 1,
      PILE
    );
  // Fender piles and their wale along the face.
  for (let x = p.x0 + 1; x < p.x1; x += 3.6)
    pushBox(l, x - 0.18, x + 0.18, face, face + o * 0.4, -1.5, d + 0.4, TIMBER);
  pushBox(
    l,
    p.x0,
    p.x1,
    face + o * 0.02,
    face + o * 0.38,
    d - 0.9,
    d - 0.35,
    TIMBER
  );
  // Bollards on the apron.
  for (let x = p.x0 + 9; x < p.x1; x += 18)
    pushBox(
      l,
      x - 0.3,
      x + 0.3,
      face + o * 1.3,
      face + o * 1.9,
      d,
      d + 0.7,
      BOLLARD
    );
  // The terminal shed: walls, eaves, a low ridge, doors and a window band
  // on its river side.
  const sx0 = p.shedX0;
  const sx1 = p.shedX1;
  pushBox(l, sx0, sx1, p.shedNearY, p.shedFarY, d, p.shedZ, SHED, SHED_ROOF);
  pushBox(
    l,
    sx0 - 0.8,
    sx1 + 0.8,
    p.shedNearY - o * 0.8,
    p.shedFarY + o * 0.8,
    p.shedZ - 0.3,
    p.shedZ,
    SHED_ROOF
  );
  const mid = (p.shedNearY + p.shedFarY) / 2;
  const span = Math.abs(p.shedNearY - p.shedFarY) / 2;
  pushBox(
    l,
    sx0,
    sx1,
    mid - span * 0.55,
    mid + span * 0.55,
    p.shedZ,
    p.ridgeZ,
    SHED_ROOF
  );
  const wall = p.shedNearY - o * 0.12;
  for (let x = sx0 + 12; x + 10 < sx1; x += 26)
    pushBox(l, x, x + 10, wall, p.shedNearY, d, d + 6, DOOR);
  pushBox(
    l,
    sx0 + 2,
    sx1 - 2,
    wall,
    p.shedNearY,
    p.shedZ - 2.2,
    p.shedZ - 1.3,
    GLASS
  );
  // The land behind the wharf, and the bank up and down the river from it.
  pushBox(l, -LAND_M, LAND_M, p.farY, p.farY + o * LAND_M, floor, d, PAVED);
  pushBox(l, -LAND_M, p.x0, face + o * 5, p.farY, floor, d - 0.6, BANK);
  pushBox(l, p.x1, LAND_M, face + o * 5, p.farY, floor, d - 0.6, BANK);
  // The west bank: mud at the water, the levee's grass slope, its crest,
  // its back and the flat land behind (facing the river, −y, and up).
  const W = WEST_BANK_Y;
  const X0 = -LAND_M;
  const X1 = LAND_M;
  const up: V = [0, -0.3, 1];
  pushQuad(
    l,
    [X0, W - 40, floor],
    [X1, W - 40, floor],
    [X1, W, 0.4],
    [X0, W, 0.4],
    MUD,
    up
  );
  pushQuad(
    l,
    [X0, W, 0.4],
    [X1, W, 0.4],
    [X1, W + 30, LEVEE_Z],
    [X0, W + 30, LEVEE_Z],
    GRASS,
    up
  );
  pushQuad(
    l,
    [X0, W + 30, LEVEE_Z],
    [X1, W + 30, LEVEE_Z],
    [X1, W + 45, LEVEE_Z],
    [X0, W + 45, LEVEE_Z],
    GRASS,
    [0, 0, 1]
  );
  pushQuad(
    l,
    [X0, W + 45, LEVEE_Z],
    [X1, W + 45, LEVEE_Z],
    [X1, W + 65, WEST_LAND_Z],
    [X0, W + 65, WEST_LAND_Z],
    FIELD,
    [0, 0.3, 1]
  );
  pushQuad(
    l,
    [X0, W + 65, WEST_LAND_Z],
    [X1, W + 65, WEST_LAND_Z],
    [X1, LAND_M, WEST_LAND_Z],
    [X0, LAND_M, WEST_LAND_Z],
    FIELD,
    [0, 0, 1]
  );

  // In tier order: each tier's share of trees and blocks after the last's.
  const trees = westBankTrees();
  const blocks = riverSkyline(p);
  const tierIndices = { low: 0, medium: 0, high: 0 } as Record<
    QualityTier,
    number
  >;
  let tDone = 0;
  let bDone = 0;
  for (const tier of ["low", "medium", "high"] as const) {
    const c = RIVER_COUNTS[tier];
    for (; tDone < Math.min(c.trees, trees.length); tDone += 1) {
      const t = trees[tDone];
      // One in five a low roof among the trees.
      const roof = t.tone > 0.8;
      const col: RGB = roof
        ? [0.3, 0.27, 0.23]
        : [0.07 + t.tone * 0.05, 0.13 + t.tone * 0.06, 0.04 + t.tone * 0.02];
      const h = roof ? 4 + t.h * 0.4 : t.h;
      pushBox(
        l,
        t.x - t.w / 2,
        t.x + t.w / 2,
        t.y - t.w / 2,
        t.y + t.w / 2,
        WEST_LAND_Z - 1,
        WEST_LAND_Z + h,
        col
      );
    }
    for (; bDone < Math.min(c.blocks, blocks.length); bDone += 1) {
      const b = blocks[bDone];
      const col = blockColour(b.tone, b.h > 60);
      const roof: RGB = [col[0] * 0.7, col[1] * 0.7, col[2] * 0.7];
      pushBox(
        l,
        b.x - b.w / 2,
        b.x + b.w / 2,
        b.y - b.d / 2,
        b.y + b.d / 2,
        d - 1,
        d + b.h,
        col,
        roof
      );
    }
    tierIndices[tier] = l.idx.length;
  }

  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(l.pos), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(l.col), 3));
  g.setIndex(l.idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return { geo: g, tierIndices };
}

const STEEL = new Color().setRGB(0.85, 0.87, 0.88);
const PIER_CONCRETE = new Color().setRGB(0.5, 0.48, 0.44);

/** The bridge's members as instances of a unit box (three.js axes). */
export function placeMembers(
  mesh: InstancedMesh,
  members: readonly Member[]
): void {
  const a = new Vector3();
  const b = new Vector3();
  const x = new Vector3();
  const y = new Vector3();
  const z = new Vector3();
  const ref = new Vector3();
  const m = new Matrix4();
  members.forEach((mem, i) => {
    a.set(mem.a[0], mem.a[2], -mem.a[1]);
    b.set(mem.b[0], mem.b[2], -mem.b[1]);
    x.subVectors(b, a);
    const len = Math.max(0.01, x.length());
    x.divideScalar(len);
    ref.set(0, 1, 0);
    if (Math.abs(x.dot(ref)) > 0.99) ref.set(1, 0, 0);
    z.crossVectors(x, ref).normalize();
    y.crossVectors(z, x);
    m.makeBasis(
      x.multiplyScalar(len),
      y.multiplyScalar(mem.h),
      z.multiplyScalar(mem.w)
    );
    m.setPosition((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, mem.steel ? STEEL : PIER_CONCRETE);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

export default function ThaliaWharf({ store, spec }: ThaliaWharfProps) {
  const quality = useStore(store, (s) => s.quality);
  const layout = useMemo(
    () =>
      pierLayout(
        spec,
        spec.moored?.wharf ?? "thalia",
        spec.moored?.side ?? "starboard"
      ),
    [spec]
  );
  const land = useMemo(() => {
    const { geo, tierIndices } = buildRiverfront(layout, spec.seaDepthM);
    const mat = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0,
    });
    const m = new Mesh(geo, mat);
    m.name = "thalia-wharf";
    // Kilometres across: always partly in view.
    m.frustumCulled = false;
    return { m, geo, mat, tierIndices };
  }, [layout, spec.seaDepthM]);
  const bridge = useMemo(() => {
    const { members, core } = bridgeMembers(-spec.seaDepthM);
    const geo = new BoxGeometry(1, 1, 1);
    const mat = new MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.7,
      metalness: 0.1,
    });
    const m = new InstancedMesh(geo, mat, members.length);
    placeMembers(m, members);
    m.name = "crescent-city-connection";
    m.frustumCulled = false;
    return { m, geo, mat, core, all: members.length };
  }, [spec.seaDepthM]);
  useEffect(() => {
    land.geo.setDrawRange(0, land.tierIndices[quality]);
    bridge.m.count = RIVER_COUNTS[quality].bracing ? bridge.all : bridge.core;
  }, [land, bridge, quality]);
  useEffect(
    () => () => {
      land.geo.dispose();
      land.mat.dispose();
    },
    [land]
  );
  useEffect(
    () => () => {
      bridge.geo.dispose();
      bridge.mat.dispose();
      bridge.m.dispose();
    },
    [bridge]
  );
  return (
    <>
      <primitive object={land.m} />
      <primitive object={bridge.m} />
    </>
  );
}
