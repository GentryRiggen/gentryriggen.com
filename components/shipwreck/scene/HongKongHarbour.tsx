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
} from "three";
import { useStore } from "zustand";
import type { PlaybackStore, QualityTier } from "@/lib/shipwreck/playback";
import { windowTexture } from "./CruiseTerminal";
import {
  cityBlocks,
  HK_COUNTS,
  HK_DISTRICTS,
  HK_HILLS,
  hillHeight,
  junks,
  toThree,
  type CityBlock,
  type Junk,
} from "./harbourLayout";
import type { SceneRuntime } from "./runtime";

/**
 * Hong Kong harbour round the Queen Elizabeth (README "The Queen
 * Elizabeth's day and night"; layout in `harbourLayout.ts`): the green
 * hills all round, the city along the shores of Kowloon, the Island and
 * Tsuen Wan, and junks at anchor with their brown battened sails. One
 * draw: everything in one vertex-coloured mesh, built for the tier (fewer
 * blocks and junks lower down), lit by the scene's sun and sky; at night
 * the blocks' windows light up (a small window texture, `uLights` from
 * her story clock's light, `runtime.days`), so the city glows behind the
 * burning ship.
 */

interface HongKongHarbourProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
}

type RGB = readonly [number, number, number];

interface Lists {
  pos: number[];
  col: number[];
  uv: number[];
  win: number[];
  idx: number[];
}

// Colours (linear): the hills' greens and their rock, the land, the
// sea walls, the blocks' pale concrete, the junks' timber and sails.
const GREEN_LOW: RGB = [0.04, 0.075, 0.03];
const GREEN_HIGH: RGB = [0.055, 0.085, 0.04];
const ROCK: RGB = [0.13, 0.12, 0.095];
const LAND: RGB = [0.12, 0.115, 0.1];
const SEAWALL: RGB = [0.2, 0.19, 0.17];
const ROOF: RGB = [0.16, 0.155, 0.145];
const HULL: RGB = [0.07, 0.04, 0.022];
const SAIL: RGB = [0.3, 0.1, 0.04];
const MAST: RGB = [0.05, 0.035, 0.02];

function blockColour(tone: number): RGB {
  if (tone < 0.3) return [0.5, 0.48, 0.43];
  if (tone < 0.55) return [0.4, 0.4, 0.38];
  if (tone < 0.8) return [0.56, 0.54, 0.49];
  return [0.33, 0.3, 0.26];
}

function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function vert(
  l: Lists,
  x: number,
  y: number,
  z: number,
  c: RGB,
  u = 0,
  v = 0,
  w = 0
): number {
  l.pos.push(x, y, z);
  l.col.push(c[0], c[1], c[2]);
  l.uv.push(u, v);
  l.win.push(w);
  return l.pos.length / 3 - 1;
}

function quad(l: Lists, a: number, b: number, c: number, d: number): void {
  l.idx.push(a, b, c, a, c, d);
}

/** A hill: rings out from its top, down to just under the water. */
function pushHill(l: Lists, h: (typeof HK_HILLS)[number], k: number): void {
  const [cx, cz] = toThree(h.bearingDeg, h.distM);
  const R = 12;
  const S = 28;
  const top = vert(l, cx, hillHeight(h, 0), cz, ROCK);
  let prev: number[] = [];
  for (let i = 1; i <= R; i += 1) {
    const ring: number[] = [];
    for (let j = 0; j < S; j += 1) {
      const a = (j / S) * Math.PI * 2;
      // A ragged outline and ridges, so it reads as hills, not a cone.
      const wob =
        1 + 0.18 * Math.sin(a * 3 + k) + 0.1 * Math.sin(a * 7 + k * 2);
      const r = (h.radiusM * i * wob) / R;
      const bump =
        1 + 0.12 * Math.sin(a * 5 + i * 0.9 + k) * Math.sin(i * 1.7 + k);
      const y = i === R ? -4 : hillHeight(h, (h.radiusM * i) / R) * bump - 0.5;
      const up = Math.max(0, Math.min(1, y / h.heightM));
      const g = hash(i * 31 + j, k);
      const base: RGB = [
        GREEN_LOW[0] + (GREEN_HIGH[0] - GREEN_LOW[0]) * up,
        GREEN_LOW[1] + (GREEN_HIGH[1] - GREEN_LOW[1]) * up,
        GREEN_LOW[2] + (GREEN_HIGH[2] - GREEN_LOW[2]) * up,
      ];
      const rock = up > 0.75 && g > 0.6 ? 0.6 : 0;
      const c: RGB = [
        (base[0] + (ROCK[0] - base[0]) * rock) * (0.85 + 0.3 * g),
        (base[1] + (ROCK[1] - base[1]) * rock) * (0.85 + 0.3 * g),
        (base[2] + (ROCK[2] - base[2]) * rock) * (0.85 + 0.3 * g),
      ];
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

/** A district's ground: a low shore with a sea wall along its front. */
function pushLand(l: Lists, d: (typeof HK_DISTRICTS)[number]): void {
  const span = (d.toDeg - d.fromDeg + 360) % 360 || 360;
  const n = 16;
  const near: number[] = [];
  const far: number[] = [];
  const wall: number[] = [];
  for (let i = 0; i <= n; i += 1) {
    const b = d.fromDeg - 6 + ((span + 12) * i) / n;
    const [nx, nz] = toThree(b, d.nearM - 90);
    const [fx, fz] = toThree(b, d.farM + 900);
    near.push(vert(l, nx, 2.5, nz, LAND));
    far.push(vert(l, fx, 2.5, fz, LAND));
    wall.push(vert(l, nx, -3, nz, SEAWALL));
  }
  const wallTop: number[] = near.map((_, i) => {
    const p = near[i] * 3;
    return vert(l, l.pos[p], 2.5, l.pos[p + 2], SEAWALL);
  });
  for (let i = 0; i < n; i += 1) {
    quad(l, near[i], far[i], far[i + 1], near[i + 1]);
    quad(l, wall[i], wallTop[i], wallTop[i + 1], wall[i + 1]);
  }
}

/** A block: four walls with windows (cells of 4 m by 3.2 m) and a roof. */
function pushBlock(l: Lists, b: CityBlock): void {
  const c = blockColour(b.tone);
  const x0 = b.x - b.w / 2;
  const x1 = b.x + b.w / 2;
  const z0 = b.z - b.d / 2;
  const z1 = b.z + b.d / 2;
  const y0 = 2.5;
  const y1 = 2.5 + b.h;
  const rows = b.h / 3.2;
  // Each wall's corners and its length in window cells; `off` shifts its
  // window pattern so neighbours do not match.
  const walls: [number, number, number, number, number][] = [
    [x0, z0, x1, z0, b.w],
    [x1, z0, x1, z1, b.d],
    [x1, z1, x0, z1, b.w],
    [x0, z1, x0, z0, b.d],
  ];
  const off = Math.floor(b.tone * 977) % 32;
  walls.forEach(([ax, az, bx, bz, len], i) => {
    const cols = len / 4;
    const u0 = off + i * 7;
    const a = vert(l, ax, y0, az, c, u0, off, 1);
    const bb = vert(l, bx, y0, bz, c, u0 + cols, off, 1);
    const cc = vert(l, bx, y1, bz, c, u0 + cols, off + rows, 1);
    const d = vert(l, ax, y1, az, c, u0, off + rows, 1);
    quad(l, a, bb, cc, d);
  });
  const r0 = vert(l, x0, y1, z0, ROOF);
  const r1 = vert(l, x1, y1, z0, ROOF);
  const r2 = vert(l, x1, y1, z1, ROOF);
  const r3 = vert(l, x0, y1, z1, ROOF);
  quad(l, r0, r3, r2, r1);
}

/** A junk at anchor: her hull, high stern, masts and battened sails. */
function pushJunk(l: Lists, j: Junk): void {
  const fx = Math.cos(j.yaw);
  const fz = Math.sin(j.yaw);
  // Local (along, up, across to starboard) into scene axes.
  const P = (a: number, y: number, s: number, c: RGB) =>
    vert(l, j.x + a * fx - s * fz, y, j.z + a * fz + s * fx, c);
  const box = (
    a0: number,
    a1: number,
    s0: number,
    s1: number,
    y0: number,
    y1: number,
    c: RGB
  ) => {
    const v = [
      P(a0, y0, s0, c),
      P(a1, y0, s0, c),
      P(a1, y0, s1, c),
      P(a0, y0, s1, c),
      P(a0, y1, s0, c),
      P(a1, y1, s0, c),
      P(a1, y1, s1, c),
      P(a0, y1, s1, c),
    ];
    quad(l, v[0], v[1], v[5], v[4]);
    quad(l, v[1], v[2], v[6], v[5]);
    quad(l, v[2], v[3], v[7], v[6]);
    quad(l, v[3], v[0], v[4], v[7]);
    quad(l, v[4], v[5], v[6], v[7]);
  };
  const L = j.lengthM;
  const B = L * 0.24;
  box(-L / 2, L / 2, -B / 2, B / 2, -1.2, 1.8, HULL);
  // Her high stern and raised bow.
  box(-L / 2, -L / 2 + L * 0.22, -B / 2, B / 2, 1.8, 4, HULL);
  box(L / 2 - L * 0.12, L / 2, -B / 2.6, B / 2.6, 1.8, 2.8, HULL);
  // Three masts, the main the tallest, each with a battened lug sail.
  const masts: [number, number][] = [
    [L * 0.3, L * 0.55],
    [0, L * 0.8],
    [-L * 0.3, L * 0.5],
  ];
  for (const [a, h] of masts) {
    box(a - 0.2, a + 0.2, -0.2, 0.2, 1.8, 1.8 + h, MAST);
    const w = h * 0.55;
    const s0 = P(a - w * 0.75, 3, 0.3, SAIL);
    const s1 = P(a + w * 0.25, 3, 0.3, SAIL);
    const s2 = P(a + w * 0.3, 1.8 + h, 0.3, SAIL);
    const s3 = P(a - w * 0.95, 1.8 + h * 0.85, 0.3, SAIL);
    quad(l, s0, s1, s2, s3);
  }
}

/** The harbour's mesh for a tier: hills, shores, blocks, junks. */
export function buildHarbourGeometry(tier: QualityTier): BufferGeometry {
  const l: Lists = { pos: [], col: [], uv: [], win: [], idx: [] };
  HK_HILLS.forEach((h, k) => pushHill(l, h, k));
  for (const d of HK_DISTRICTS) pushLand(l, d);
  const counts = HK_COUNTS[tier];
  for (const b of cityBlocks().slice(0, counts.blocks)) pushBlock(l, b);
  for (const j of junks().slice(0, counts.junks)) pushJunk(l, j);
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(l.pos), 3));
  geo.setAttribute("color", new BufferAttribute(new Float32Array(l.col), 3));
  geo.setAttribute("uv", new BufferAttribute(new Float32Array(l.uv), 2));
  geo.setAttribute("aWin", new BufferAttribute(new Float32Array(l.win), 1));
  geo.setIndex(l.idx);
  geo.computeVertexNormals();
  return geo;
}

export default function HongKongHarbour({
  store,
  runtime,
}: HongKongHarbourProps) {
  const quality = useStore(store, (s) => s.quality);
  const parts = useMemo(() => {
    const win = windowTexture();
    const uLights = { value: 0 };
    const uWin = { value: win };
    const mat = new MeshLambertMaterial({
      vertexColors: true,
      side: DoubleSide,
    });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uLights = uLights;
      shader.uniforms.uWin = uWin;
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
attribute float aWin;
varying float vWin;
varying vec2 vWinUv;`
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
vWin = aWin;
vWinUv = uv;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
uniform float uLights;
uniform sampler2D uWin;
varying float vWin;
varying vec2 vWinUv;`
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
vec3 winC = texture2D(uWin, vWinUv / 32.0).rgb;
totalEmissiveRadiance += winC * vWin * uLights * 1.3;`
        );
    };
    mat.customProgramCacheKey = () => "shipwreck-hong-kong";
    return { win, uLights, mat };
  }, []);
  const mesh = useMemo(() => {
    const m = new Mesh(buildHarbourGeometry(quality), parts.mat);
    m.name = "hong-kong-harbour";
    m.frustumCulled = false;
    return m;
  }, [quality, parts]);
  useEffect(() => () => mesh.geometry.dispose(), [mesh]);
  useEffect(
    () => () => {
      parts.mat.dispose();
      parts.win?.dispose();
    },
    [parts]
  );

  useFrame(() => {
    mesh.visible = !runtime.dive;
    const days = runtime.days;
    const night = days ? 1 - days.day : 1;
    // The city lights up from dusk; a few windows lit by day too.
    parts.uLights.value = 0.03 + 0.97 * night;
  }, -1.4);

  return <primitive object={mesh} />;
}
