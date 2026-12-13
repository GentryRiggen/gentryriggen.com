"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshLambertMaterial,
  Vector4,
} from "three";
import { useStore } from "zustand";
import type { PlaybackStore, QualityTier } from "@/lib/shipwreck/playback";
import type { SceneRuntime } from "./runtime";
import { repairZeroNormals } from "../model/geoBuffer";
import {
  boatPoseAt,
  enToThree,
  HARBOUR_BOAT_COUNTS,
  HARBOUR_BOATS,
  islandMiddle,
  shoreInland,
  shoreProfile,
  STOCKHOLM_BLOCKS,
  STOCKHOLM_COUNTS,
  STOCKHOLM_FAR_HILLS,
  STOCKHOLM_ISLANDS,
  STOCKHOLM_SHORES,
  STOCKHOLM_SPIRES,
  stockholmHouses,
  stockholmPeople,
  stockholmTrees,
  stockholmWindmills,
  type BoatPose,
  type HarbourBoat,
  type House,
  type Island,
  type Shore,
} from "./stockholmLayout";
import { rescueOf } from "./vasaMoments";

/**
 * Stockholm harbour round the Vasa, Sunday 10 August 1628 (README "The
 * Vasa's afternoon"; layout in `stockholmLayout.ts`): Södermalm's bluffs
 * with windmills on top, the town on Stadsholmen with the Tre Kronor's
 * tower and the churches' spires, Skeppsholmen, Kastellholmen and
 * Blasieholmen, Djurgården's woods, Beckholmen, and the people on the quay
 * waving her off. One draw (vertex colours, lit by the sun and sky; the
 * waving arms swing in the vertex shader, `aWave`), and the small boats in
 * one more (`aBoat` picks each boat's place from a uniform; the rowing
 * boats' oars swing, `aOar`). Built per tier.
 */

interface StockholmHarbourProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
}

type RGB = readonly [number, number, number];

interface Lists {
  pos: number[];
  col: number[];
  /** The land's: a waving arm's swing (0 still). The boats': the oar's. */
  a: number[];
  /** The boats' only: which boat. */
  b: number[];
  idx: number[];
}

// Colours (linear): summer grass, woods, rock, the quay's stone, the
// town's plaster and timber, roofs, the castle's and churches' walls.
const GRASS: RGB = [0.07, 0.11, 0.03];
const GRASS_DRY: RGB = [0.13, 0.13, 0.05];
const WOOD_GROUND: RGB = [0.035, 0.06, 0.02];
const ROCK: RGB = [0.16, 0.14, 0.11];
const ROCK_DARK: RGB = [0.06, 0.055, 0.045];
const STONE: RGB = [0.22, 0.2, 0.16];
const CASTLE: RGB = [0.5, 0.44, 0.34];
const CHURCH: RGB = [0.34, 0.14, 0.07];
const ROOF_DARK: RGB = [0.07, 0.065, 0.06];
const COPPER: RGB = [0.09, 0.11, 0.09];
const GOLD: RGB = [0.75, 0.5, 0.12];
const MILL: RGB = [0.18, 0.11, 0.06];
const MILL_SAIL: RGB = [0.5, 0.46, 0.38];
const TAR: RGB = [0.05, 0.035, 0.025];
const OAR: RGB = [0.3, 0.2, 0.1];
const CANVAS: RGB = [0.55, 0.48, 0.36];
const SKIN: RGB = [0.48, 0.3, 0.2];

const PLASTER: readonly RGB[] = [
  [0.55, 0.36, 0.14],
  [0.6, 0.5, 0.3],
  [0.42, 0.14, 0.07],
  [0.62, 0.58, 0.48],
  [0.5, 0.42, 0.24],
];
/** Södermalm's timber houses: Falu red, and a few tarred dark. */
const TIMBER: readonly RGB[] = [
  [0.3, 0.06, 0.03],
  [0.34, 0.08, 0.04],
  [0.12, 0.08, 0.05],
];
const ROOFS: readonly RGB[] = [
  [0.3, 0.09, 0.04],
  [0.24, 0.08, 0.04],
  [0.08, 0.07, 0.06],
];
/** Clothes of 1628 (ours): dark wool, a few bright. */
const CLOTHES: readonly RGB[] = [
  [0.05, 0.05, 0.07],
  [0.3, 0.05, 0.04],
  [0.06, 0.1, 0.25],
  [0.45, 0.42, 0.35],
  [0.12, 0.08, 0.04],
];

function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function shade(c: RGB, k: number): RGB {
  return [c[0] * k, c[1] * k, c[2] * k];
}

function mix(a: RGB, b: RGB, u: number): RGB {
  return [
    a[0] + (b[0] - a[0]) * u,
    a[1] + (b[1] - a[1]) * u,
    a[2] + (b[2] - a[2]) * u,
  ];
}

function vert(
  l: Lists,
  x: number,
  y: number,
  z: number,
  c: RGB,
  a = 0,
  b = 0
): number {
  l.pos.push(x, y, z);
  l.col.push(c[0], c[1], c[2]);
  l.a.push(a);
  l.b.push(b);
  return l.pos.length / 3 - 1;
}

function quad(l: Lists, a: number, b: number, c: number, d: number): void {
  l.idx.push(a, b, c, a, c, d);
}

/** A point in a local frame (along, up, across) into scene axes. */
type Local = (a: number, y: number, s: number) => [number, number, number];

function frame(x: number, y: number, z: number, yaw: number): Local {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return (a, up, w) => [x + a * c - w * s, y + up, z + a * s + w * c];
}

/** A box in a local frame, its own vertices per face (flat light). */
function box(
  l: Lists,
  P: Local,
  a0: number,
  a1: number,
  y0: number,
  y1: number,
  s0: number,
  s1: number,
  c: RGB,
  top = true,
  aAt?: (y: number) => number,
  b = 0
): void {
  const corner = (a: number, y: number, s: number) => {
    const p = P(a, y, s);
    return vert(l, p[0], p[1], p[2], c, aAt ? aAt(y) : 0, b);
  };
  const faces: [number, number, number][][] = [
    [
      [a0, y0, s0],
      [a1, y0, s0],
      [a1, y1, s0],
      [a0, y1, s0],
    ],
    [
      [a1, y0, s0],
      [a1, y0, s1],
      [a1, y1, s1],
      [a1, y1, s0],
    ],
    [
      [a1, y0, s1],
      [a0, y0, s1],
      [a0, y1, s1],
      [a1, y1, s1],
    ],
    [
      [a0, y0, s1],
      [a0, y0, s0],
      [a0, y1, s0],
      [a0, y1, s1],
    ],
  ];
  if (top)
    faces.push([
      [a0, y1, s0],
      [a1, y1, s0],
      [a1, y1, s1],
      [a0, y1, s1],
    ]);
  for (const f of faces) {
    const v = f.map(([a, y, s]) => corner(a, y, s));
    quad(l, v[0], v[1], v[2], v[3]);
  }
}

/** A gabled roof over a box: two slopes and two gable ends. */
function gable(
  l: Lists,
  P: Local,
  half: number,
  width: number,
  eaves: number,
  ridge: number,
  roof: RGB,
  wall: RGB
): void {
  const w = width / 2 + 0.4;
  const e0 = P(-half - 0.3, eaves, -w);
  const e1 = P(half + 0.3, eaves, -w);
  const e2 = P(half + 0.3, eaves, w);
  const e3 = P(-half - 0.3, eaves, w);
  const r0 = P(-half - 0.3, ridge, 0);
  const r1 = P(half + 0.3, ridge, 0);
  const v = (p: [number, number, number], c: RGB) =>
    vert(l, p[0], p[1], p[2], c);
  quad(l, v(e0, roof), v(e1, roof), v(r1, roof), v(r0, roof));
  quad(l, v(e2, roof), v(e3, roof), v(r0, roof), v(r1, roof));
  const g0 = P(-half, eaves, -width / 2);
  const g1 = P(-half, eaves, width / 2);
  const g2 = P(-half, ridge, 0);
  l.idx.push(v(g0, wall), v(g1, wall), v(g2, wall));
  const h0 = P(half, eaves, width / 2);
  const h1 = P(half, eaves, -width / 2);
  const h2 = P(half, ridge, 0);
  l.idx.push(v(h0, wall), v(h1, wall), v(h2, wall));
}

/** A shore: rows of rings out from the water's edge, inland to the far land. */
function pushShore(l: Lists, s: Shore, k: number): void {
  const OFFS = [-25, 0, 6, 12, s.cliffM * 0.55, s.cliffM, s.cliffM + 260, 3000];
  const cols: number[][] = [];
  for (let i = 0; i < s.points.length - 1; i += 1) {
    const a = s.points[i];
    const b = s.points[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(1, Math.ceil(len / 70));
    const last = i === s.points.length - 2;
    for (let j = 0; j < steps + (last ? 1 : 0); j += 1) {
      const u = j / steps;
      const na = shoreInland(s, i);
      const nb = shoreInland(s, i + 1);
      const ne = na[0] + (nb[0] - na[0]) * u;
      const nn = na[1] + (nb[1] - na[1]) * u;
      const nl = Math.hypot(ne, nn) || 1;
      const e0 = a[0] + (b[0] - a[0]) * u;
      const n0 = a[1] + (b[1] - a[1]) * u;
      const top = s.heights[i] + (s.heights[i + 1] - s.heights[i]) * u;
      const col: number[] = [];
      const ci = cols.length;
      for (let r = 0; r < OFFS.length; r += 1) {
        // A ragged bluff: its edge in and out, its top in knolls.
        const wob = r >= 4 ? 1 + 0.35 * (hash(ci, k * 7 + 1) - 0.5) : 1;
        const d = OFFS[r] * wob;
        const e = e0 + (ne / nl) * d;
        const n = n0 + (nn / nl) * d;
        const knoll =
          r >= 5
            ? 1 + 0.22 * Math.sin(ci * 0.9 + k) * Math.sin(ci * 0.37 + r)
            : 1;
        const y = shoreProfile(d, top * knoll, s.cliffM) - (r === 0 ? 3 : 0);
        const g = hash(ci * 13 + r, k);
        let c: RGB;
        if (r <= 1) c = ROCK_DARK;
        else if (r <= 3) c = shade(STONE, 0.85 + 0.3 * g);
        else if (r === 4) c = shade(ROCK, 0.8 + 0.4 * g);
        else if (s.cover === "wood") c = shade(WOOD_GROUND, 0.8 + 0.4 * g);
        else c = shade(mix(GRASS, GRASS_DRY, g * 0.6), 0.85 + 0.3 * g);
        const [x, z] = enToThree(e, n);
        col.push(vert(l, x, y, z, c));
      }
      cols.push(col);
    }
  }
  for (let i = 0; i < cols.length - 1; i += 1)
    for (let r = 0; r < OFFS.length - 1; r += 1)
      quad(l, cols[i][r], cols[i + 1][r], cols[i + 1][r + 1], cols[i][r + 1]);
}

/** An island: rings in from its outline under the water to its top. */
function pushIsland(l: Lists, isl: Island, k: number): void {
  const [me, mn] = islandMiddle(isl);
  const rings: [number, number][] = [
    [1.1, -5],
    [1.0, 0.6],
    [0.97, 1.5],
    [0.9, isl.heightM * 0.7],
    [0.78, isl.heightM],
    [0.4, isl.heightM * (isl.cover === "town" ? 1 : 1.15)],
  ];
  const n = isl.outline.length;
  // Each edge split in four, so the outline curves a little.
  const SUB = 4;
  const ringIdx: number[][] = [];
  rings.forEach(([share, y], r) => {
    const ring: number[] = [];
    for (let i = 0; i < n; i += 1) {
      const a = isl.outline[i];
      const b = isl.outline[(i + 1) % n];
      for (let j = 0; j < SUB; j += 1) {
        const u = j / SUB;
        const e = a[0] + (b[0] - a[0]) * u;
        const nn = a[1] + (b[1] - a[1]) * u;
        const g = hash(i * SUB + j + r * 31, k);
        const bump = r >= 4 ? 1 + 0.25 * (g - 0.5) : 1;
        const [x, z] = enToThree(me + (e - me) * share, mn + (nn - mn) * share);
        let c: RGB;
        if (r <= 1) c = ROCK_DARK;
        else if (r === 2) c = shade(STONE, 0.9 + 0.2 * g);
        else if (isl.cover === "rock") c = shade(ROCK, 0.8 + 0.4 * g);
        else if (isl.cover === "wood") c = shade(WOOD_GROUND, 0.8 + 0.4 * g);
        else if (isl.cover === "town") c = shade(STONE, 0.6 + 0.2 * g);
        else c = shade(mix(GRASS, GRASS_DRY, g * 0.5), 0.85 + 0.3 * g);
        ring.push(vert(l, x, y * bump, z, c));
      }
    }
    ringIdx.push(ring);
  });
  const m = n * SUB;
  for (let r = 0; r < ringIdx.length - 1; r += 1)
    for (let i = 0; i < m; i += 1) {
      const i1 = (i + 1) % m;
      quad(
        l,
        ringIdx[r][i],
        ringIdx[r][i1],
        ringIdx[r + 1][i1],
        ringIdx[r + 1][i]
      );
    }
  const [cx, cz] = enToThree(me, mn);
  const top = vert(
    l,
    cx,
    isl.heightM * (isl.cover === "town" ? 1 : 1.2),
    cz,
    isl.cover === "town" ? STONE : isl.cover === "rock" ? ROCK : GRASS
  );
  const last = ringIdx[ringIdx.length - 1];
  for (let i = 0; i < m; i += 1) l.idx.push(top, last[(i + 1) % m], last[i]);
}

/** A far hill: a low mound out to just under the water. */
function pushMound(
  l: Lists,
  h: (typeof STOCKHOLM_FAR_HILLS)[number],
  k: number
) {
  const R = 6;
  const S = 20;
  const [cx, cz] = enToThree(h.e, h.n);
  const top = vert(l, cx, h.heightM, cz, WOOD_GROUND);
  let prev: number[] = [];
  for (let i = 1; i <= R; i += 1) {
    const ring: number[] = [];
    for (let j = 0; j < S; j += 1) {
      const a = (j / S) * Math.PI * 2;
      const r = (h.radiusM * i * (1 + 0.15 * Math.sin(a * 3 + k))) / R;
      const u = i / R;
      const y = i === R ? -4 : h.heightM * (1 - u * u);
      const c = shade(WOOD_GROUND, 0.8 + 0.4 * hash(i * S + j, k));
      ring.push(vert(l, cx + Math.cos(a) * r, y, cz + Math.sin(a) * r, c));
    }
    for (let j = 0; j < S; j += 1) {
      const j1 = (j + 1) % S;
      if (i === 1) l.idx.push(top, ring[j1], ring[j]);
      else quad(l, prev[j], prev[j1], ring[j1], ring[j]);
    }
    prev = ring;
  }
}

/** A house: its walls and its gabled roof. */
function pushHouse(l: Lists, h: House): void {
  const P = frame(h.x, h.y - 3, h.z, h.yaw);
  const timber = h.tone >= 0.5;
  const pick = timber
    ? TIMBER[Math.floor(((h.tone - 0.5) / 0.5) * TIMBER.length) % TIMBER.length]
    : PLASTER[Math.floor((h.tone / 0.5) * PLASTER.length) % PLASTER.length];
  const roof = ROOFS[Math.floor(hash(h.x, h.z) * ROOFS.length)];
  const half = h.d / 2;
  box(l, P, -half, half, 0, h.h + 3, -h.w / 2, h.w / 2, pick, false);
  gable(l, P, half, h.w, h.h + 3, h.h + 3 + h.w * 0.75, roof, pick);
}

/** A tower with its spire (and the castle's crowns). */
function pushSpire(l: Lists, s: (typeof STOCKHOLM_SPIRES)[number]): void {
  const [x, z] = enToThree(s.e, s.n);
  const P = frame(x, 0, z, 0);
  const half = s.sideM / 2;
  const wall = s.crowns ? CASTLE : CHURCH;
  box(l, P, -half, half, 0, s.towerM, -half, half, wall, false);
  // The spire: a tall eight-sided cone.
  const N = 8;
  const base: number[] = [];
  const r = half * 1.05;
  for (let i = 0; i < N; i += 1) {
    const a = (i / N) * Math.PI * 2 + Math.PI / 8;
    const p = P(Math.cos(a) * r, s.towerM, Math.sin(a) * r);
    base.push(vert(l, p[0], p[1], p[2], COPPER));
  }
  const tip = P(0, s.tipM, 0);
  for (let i = 0; i < N; i += 1) {
    const t = vert(l, tip[0], tip[1], tip[2], COPPER);
    l.idx.push(base[i], base[(i + 1) % N], t);
  }
  if (s.crowns) {
    // Three gilded crowns round the spire near its top.
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2;
      const cx = Math.cos(a) * 1.4;
      const cz = Math.sin(a) * 1.4;
      const y = s.tipM - 7;
      box(l, P, cx - 0.9, cx + 0.9, y, y + 1.6, cz - 0.9, cz + 0.9, GOLD);
    }
    const y = s.tipM;
    box(l, P, -0.5, 0.5, y, y + 1.2, -0.5, 0.5, GOLD);
  }
}

/** A big block: the castle's wings, the churches' naves. */
function pushBlock(l: Lists, b: (typeof STOCKHOLM_BLOCKS)[number]): void {
  const [x, z] = enToThree(b.e, b.n);
  // A bearing (° clockwise from north) into a scene-axes angle.
  const [dx, dz] = enToThree(
    Math.sin((b.bearingDeg * Math.PI) / 180),
    Math.cos((b.bearingDeg * Math.PI) / 180)
  );
  const P = frame(x, 0, z, Math.atan2(dz, dx));
  const wall = b.tone === "castle" ? CASTLE : CHURCH;
  const roof = b.tone === "castle" ? COPPER : ROOF_DARK;
  const half = b.lengthM / 2;
  box(l, P, -half, half, 0, b.eavesM, -b.widthM / 2, b.widthM / 2, wall, false);
  gable(l, P, half, b.widthM, b.eavesM, b.ridgeM, roof, wall);
}

/** A post mill: its trestle, its body and roof, its four sails. */
function pushWindmill(
  l: Lists,
  m: ReturnType<typeof stockholmWindmills>[number]
): void {
  const [x, z] = enToThree(m.e, m.n);
  // Turned into the wind, from 190° (south by west): its sails' face.
  const [wx, wz] = enToThree(
    Math.sin((190 * Math.PI) / 180),
    Math.cos((190 * Math.PI) / 180)
  );
  const yaw = Math.atan2(wz, wx);
  const P = frame(x, m.ground - 0.5, z, yaw);
  box(l, P, -1.6, 1.6, 0, 4, -1.6, 1.6, shade(MILL, 0.7));
  box(l, P, -2.2, 2.2, 4, 10, -1.8, 1.8, MILL, false);
  gable(l, P, 2.2, 3.6, 10, 12, ROOF_DARK, MILL);
  // The sails on the windward face, 8 m long, turned `sailAngle`.
  const hub = 2.5;
  const cy = 8.5;
  for (let i = 0; i < 4; i += 1) {
    const a = m.sailAngle + (i * Math.PI) / 2;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const vx = -uy;
    const vy = ux;
    const p = (r: number, w: number) =>
      P(hub, cy + uy * r + vy * w, ux * r + vx * w);
    const c0 = p(0.8, -0.2);
    const c1 = p(8, -0.2);
    const c2 = p(8, 1.4);
    const c3 = p(0.8, 1.4);
    quad(
      l,
      vert(l, c0[0], c0[1], c0[2], MILL_SAIL),
      vert(l, c1[0], c1[1], c1[2], MILL_SAIL),
      vert(l, c2[0], c2[1], c2[2], MILL_SAIL),
      vert(l, c3[0], c3[1], c3[2], MILL_SAIL)
    );
  }
}

/** A tree: a six-sided crown over a short trunk. */
function pushTree(
  l: Lists,
  t: ReturnType<typeof stockholmTrees>[number]
): void {
  const N = 6;
  const g = t.tone;
  const c: RGB = [0.025 + 0.03 * g, 0.05 + 0.04 * g, 0.015 + 0.015 * g];
  const low: number[] = [];
  const y0 = t.y + t.h * 0.22;
  for (let i = 0; i < N; i += 1) {
    const a = (i / N) * Math.PI * 2 + g * 3;
    low.push(
      vert(
        l,
        t.x + Math.cos(a) * t.r,
        y0 + t.h * 0.1,
        t.z + Math.sin(a) * t.r,
        c
      )
    );
  }
  const top = vert(l, t.x, t.y + t.h, t.z, shade(c, 1.25));
  const bottom = vert(l, t.x, y0 - 0.5, t.z, shade(c, 0.6));
  for (let i = 0; i < N; i += 1) {
    const i1 = (i + 1) % N;
    l.idx.push(low[i], low[i1], top);
    l.idx.push(low[i1], low[i], bottom);
  }
}

/** A person on the quay waving (her right arm's top swings: `aWave`). */
function pushPerson(
  l: Lists,
  p: ReturnType<typeof stockholmPeople>[number],
  k: number
): void {
  const P = frame(p.x, p.y, p.z, hash(k, 5) * Math.PI);
  const cloth = CLOTHES[Math.floor(p.tone * CLOTHES.length) % CLOTHES.length];
  box(l, P, -0.15, 0.15, 0, 0.85, -0.1, 0.1, shade(cloth, 0.7));
  box(l, P, -0.2, 0.2, 0.85, 1.45, -0.14, 0.14, cloth);
  box(l, P, -0.12, 0.12, 1.47, 1.72, -0.12, 0.12, SKIN);
  box(l, P, -0.08, 0.08, 0.95, 1.4, -0.3, -0.2, cloth);
  const w = 1 + hash(k, 3);
  box(l, P, -0.06, 0.06, 1.35, 2.0, 0.2, 0.3, cloth, true, (y) =>
    y > 1.9 ? w : 0
  );
}

/** The harbour's land mesh for a tier. */
export function buildStockholmGeometry(tier: QualityTier): BufferGeometry {
  const l: Lists = { pos: [], col: [], a: [], b: [], idx: [] };
  STOCKHOLM_SHORES.forEach((s, k) => pushShore(l, s, k));
  STOCKHOLM_ISLANDS.forEach((s, k) => pushIsland(l, s, k));
  STOCKHOLM_FAR_HILLS.forEach((h, k) => pushMound(l, h, k));
  for (const s of STOCKHOLM_SPIRES) pushSpire(l, s);
  for (const b of STOCKHOLM_BLOCKS) pushBlock(l, b);
  for (const m of stockholmWindmills()) pushWindmill(l, m);
  const n = STOCKHOLM_COUNTS[tier];
  for (const h of stockholmHouses().slice(0, n.houses)) pushHouse(l, h);
  for (const t of stockholmTrees().slice(0, n.trees)) pushTree(l, t);
  stockholmPeople()
    .slice(0, n.people)
    .forEach((p, k) => pushPerson(l, p, k));
  return toGeometry(l, "aWave");
}

/** A boat: her hull, and oars or a mast and sail (local: along, up, across). */
function pushBoat(l: Lists, b: HarbourBoat, k: number): void {
  const P = frame(0, 0, 0, 0);
  const L = b.lengthM;
  const B = b.kind === "row" ? 1.6 : 2.4;
  // The hull: a box with pointed ends (a bow and a narrower stern).
  const y0 = -0.4;
  const y1 = b.kind === "row" ? 0.55 : 0.8;
  const pts: [number, number][] = [
    [L / 2, 0],
    [L * 0.25, B / 2],
    [-L * 0.4, B / 2],
    [-L / 2, B * 0.3],
    [-L / 2, -B * 0.3],
    [-L * 0.4, -B / 2],
    [L * 0.25, -B / 2],
  ];
  const hullC = b.kind === "row" ? TAR : shade(TAR, 1.5);
  for (let i = 0; i < pts.length; i += 1) {
    const [a0, s0] = pts[i];
    const [a1, s1] = pts[(i + 1) % pts.length];
    const p0 = P(a0, y0, s0 * 0.7);
    const p1 = P(a1, y0, s1 * 0.7);
    const p2 = P(a1, y1, s1);
    const p3 = P(a0, y1, s0);
    quad(
      l,
      vert(l, p0[0], p0[1], p0[2], hullC, 0, k),
      vert(l, p1[0], p1[1], p1[2], hullC, 0, k),
      vert(l, p2[0], p2[1], p2[2], hullC, 0, k),
      vert(l, p3[0], p3[1], p3[2], hullC, 0, k)
    );
  }
  // Her inside, a little lighter (the thwarts' floor).
  const floor = pts.map(([a, s]) => {
    const p = P(a * 0.95, y1 - 0.35, s * 0.9);
    return vert(l, p[0], p[1], p[2], shade(OAR, 0.6), 0, k);
  });
  for (let i = 1; i < floor.length - 1; i += 1)
    l.idx.push(floor[0], floor[i + 1], floor[i]);
  if (b.kind === "row") {
    // Two pairs of oars, their blades swinging fore and aft as she rows.
    for (const a of [L * 0.12, -L * 0.15])
      for (const side of [-1, 1]) {
        const oar = (s: number) => (Math.abs(s) > B ? side : 0);
        const s0 = side * (B / 2 - 0.1);
        const s1 = side * (B / 2 + 2.6);
        const pts4 = [
          P(a - 0.05, y1 + 0.05, s0),
          P(a + 0.05, y1 + 0.05, s0),
          P(a + 0.12, 0.0, s1),
          P(a - 0.12, 0.0, s1),
        ];
        const ss = [s0, s0, s1, s1];
        const v = pts4.map((p, i) =>
          vert(l, p[0], p[1], p[2], OAR, oar(ss[i]), k)
        );
        quad(l, v[0], v[1], v[2], v[3]);
      }
    return;
  }
  // A small sailing boat: a mast and a spritsail full of the breeze.
  box(
    l,
    P,
    -0.12,
    0.12,
    y1,
    y1 + L * 0.85,
    -0.12,
    0.12,
    OAR,
    true,
    undefined,
    k
  );
  const sail = [
    P(0.1, y1 + 1, 0.15),
    P(-L * 0.45, y1 + 1, 0.9),
    P(-L * 0.45, y1 + L * 0.75, 0.9),
    P(0.1, y1 + L * 0.82, 0.15),
  ];
  const v = sail.map((p) => vert(l, p[0], p[1], p[2], CANVAS, 0, k));
  quad(l, v[0], v[1], v[2], v[3]);
}

/** The boats' mesh for a tier (each boat about the origin; the shader places them). */
export function buildBoatGeometry(tier: QualityTier): BufferGeometry {
  const l: Lists = { pos: [], col: [], a: [], b: [], idx: [] };
  HARBOUR_BOATS.slice(0, HARBOUR_BOAT_COUNTS[tier]).forEach((b, k) =>
    pushBoat(l, b, k)
  );
  const geo = toGeometry(l, "aOar");
  geo.setAttribute("aBoat", new BufferAttribute(new Float32Array(l.b), 1));
  return geo;
}

/**
 * Every face that looks down turned to look up. The land is built in rings
 * whose winding flips where a ring folds over itself (a concave shore's
 * far offsets, a narrow island's top); mixed, the shared vertices' normals
 * average toward nothing and the ground shades black. Nothing here is seen
 * from below, so a face whose normal points down is wound the other way;
 * walls (level normals) are left as built.
 */
export function uprightWinding(pos: number[], idx: number[]): number[] {
  const out = idx.slice();
  for (let t = 0; t < out.length; t += 3) {
    const a = out[t] * 3;
    const b = out[t + 1] * 3;
    const c = out[t + 2] * 3;
    const ux = pos[b] - pos[a];
    const uy = pos[b + 1] - pos[a + 1];
    const uz = pos[b + 2] - pos[a + 2];
    const vx = pos[c] - pos[a];
    const vy = pos[c + 1] - pos[a + 1];
    const vz = pos[c + 2] - pos[a + 2];
    const ny = uz * vx - ux * vz;
    const len = Math.hypot(uy * vz - uz * vy, ny, ux * vy - uy * vx);
    if (ny < -0.05 * len) {
      out[t + 1] = idx[t + 2];
      out[t + 2] = idx[t + 1];
    }
  }
  return out;
}

function toGeometry(l: Lists, aName: string): BufferGeometry {
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(l.pos), 3));
  geo.setAttribute("color", new BufferAttribute(new Float32Array(l.col), 3));
  geo.setAttribute(aName, new BufferAttribute(new Float32Array(l.a), 1));
  geo.setIndex(uprightWinding(l.pos, l.idx));
  geo.computeVertexNormals();
  repairZeroNormals(geo);
  return geo;
}

/** The land's material: the waving arms swing while `uWaving`. */
function landMaterial(uTime: { value: number }, uWaving: { value: number }) {
  const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.uniforms.uWaving = uWaving;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
attribute float aWave;
uniform float uTime;
uniform float uWaving;`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
if (aWave > 0.0) transformed.x += sin(uTime * 7.0 + aWave * 20.0) * 0.22 * uWaving;`
      );
  };
  mat.customProgramCacheKey = () => "shipwreck-stockholm";
  return mat;
}

/** The boats' material: each boat placed from `uBoat` (x, z, yaw, rowing). */
const BOAT_SLOTS = 9;
function boatMaterial(uTime: { value: number }, uBoat: { value: Vector4[] }) {
  const mat = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uTime;
    shader.uniforms.uBoat = uBoat;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
attribute float aBoat;
attribute float aOar;
uniform float uTime;
uniform vec4 uBoat[${BOAT_SLOTS}];`
      )
      .replace(
        "#include <beginnormal_vertex>",
        `vec4 boatB = uBoat[int(aBoat + 0.5)];
float boatC = cos(boatB.z);
float boatS = sin(boatB.z);
vec3 objectNormal = vec3(normal.x * boatC - normal.z * boatS, normal.y, normal.x * boatS + normal.z * boatC);
#ifdef USE_TANGENT
vec3 objectTangent = vec3(tangent.xyz);
#endif`
      )
      .replace(
        "#include <begin_vertex>",
        `vec3 boatP = position;
boatP.x += aOar * sin(uTime * 2.4 + aBoat * 1.3) * 0.9 * boatB.w;
boatP.y += aOar * aOar * (0.25 * cos(uTime * 2.4 + aBoat * 1.3)) * boatB.w;
vec3 transformed = vec3(
  boatB.x + boatP.x * boatC - boatP.z * boatS,
  boatP.y + sin(uTime * 1.1 + aBoat * 2.0) * 0.06,
  boatB.y + boatP.x * boatS + boatP.z * boatC);`
      );
  };
  mat.customProgramCacheKey = () => "shipwreck-stockholm-boats";
  return mat;
}

export default function StockholmHarbour({
  store,
  runtime,
}: StockholmHarbourProps) {
  const quality = useStore(store, (s) => s.quality);
  const track = useStore(store, (s) => s.track);
  const done = useStore(store, (s) => s.done);
  const parts = useMemo(() => {
    const uTime = { value: 0 };
    const uWaving = { value: 1 };
    const uBoat = {
      value: Array.from({ length: BOAT_SLOTS }, () => new Vector4(0, 0, 0, 0)),
    };
    return {
      uTime,
      uWaving,
      uBoat,
      land: landMaterial(uTime, uWaving),
      boats: boatMaterial(uTime, uBoat),
      pose: { x: 0, z: 0, yaw: 0, rowing: false } as BoatPose,
    };
  }, []);
  const meshes = useMemo(() => {
    const land = new Mesh(buildStockholmGeometry(quality), parts.land);
    land.name = "stockholm-harbour";
    land.frustumCulled = false;
    const boats = new Mesh(buildBoatGeometry(quality), parts.boats);
    boats.name = "stockholm-boats";
    boats.frustumCulled = false;
    return { land, boats, count: HARBOUR_BOAT_COUNTS[quality] };
  }, [quality, parts]);
  useEffect(
    () => () => {
      meshes.land.geometry.dispose();
      meshes.boats.geometry.dispose();
    },
    [meshes]
  );
  useEffect(
    () => () => {
      parts.land.dispose();
      parts.boats.dispose();
    },
    [parts]
  );
  // Where the rowing boats make for, once the run is computed (null: she
  // rides it out, or the run is not done).
  const rescue = useMemo(
    () => (track && done ? rescueOf(track) : null),
    [track, done]
  );

  useFrame((state) => {
    const shown = !runtime.dive;
    meshes.land.visible = shown;
    meshes.boats.visible = shown;
    const t = store.getState().t;
    parts.uTime.value = state.clock.elapsedTime;
    // They wave her off; they stop once she goes over.
    parts.uWaving.value = rescue && t >= rescue.t ? 0 : 1;
    for (let k = 0; k < meshes.count; k += 1) {
      const p = boatPoseAt(k, t, rescue, parts.pose);
      parts.uBoat.value[k].set(p.x, p.z, p.yaw, p.rowing ? 1 : 0);
    }
  }, -1.4);

  return (
    <>
      <primitive object={meshes.land} />
      <primitive object={meshes.boats} />
    </>
  );
}
