"use client";
/* eslint-disable react-hooks/immutability -- three.js objects and the scene runtime are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshLambertMaterial,
  NormalBlending,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  SRGBColorSpace,
  ShaderMaterial,
} from "three";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { applyBodyPose } from "@/components/shipwreck/model/pose";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { shipToThreeInto, type V3 } from "./cameraMath";
import { FIRE_GLSL } from "./FireAtPier";
import type { SceneRuntime } from "./runtime";
import {
  adriftLanternLevel,
  fireGlowAt,
  fireSmokeAt,
  hash01,
  mistAt,
  outOfOrderT,
  smokeDarkAt,
  triumphDeckLayout,
  type DeckItem,
  type TriumphDeckLayout,
} from "./triumphDeckLayout";

/**
 * Her days adrift on her decks (`triumphDeckLayout.ts`; README "The Carnival
 * Triumph's days"): the props (tents, mattresses, bags, the two signs and
 * the door: one vertex-coloured mesh on a small canvas atlas, each piece
 * popping up at its moment), the green stink lines (one instanced
 * shader quad each), the sprites (flies, Tent City's lanterns, the fire's
 * glow at her stern windows and the Valentine's hearts: one `Points`
 * draw) and her fire's smoke and the sprinklers' mist (one billboard
 * draw, in the world: it drifts on the wind). Four draws, none in the
 * sea's reflection (`runtime.noMirror`: they would barely show there).
 * Everything on her rides with her pose (her list included). Reduced
 * motion: all still there, nothing wiggles, flies or floats.
 */

interface TriumphDeckProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

// ---------------------------------------------------------------------------
// The atlas: the two signs' faces and a white patch for everything else.

const ATLAS_W = 512;
const ATLAS_H = 256;
/** UV rectangles [u0, v0, u1, v1] (v up). */
const UV_POOP = [0, 0.5, 1, 1] as const;
// (u runs right to left across the card's quad: read from the front.)
const UV_ORDER = [0.625, 0, 0, 0.5] as const;
const UV_WHITE = [0.8, 0.2, 0.9, 0.3] as const;

function drawAtlas(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = ATLAS_W;
  c.height = ATLAS_H;
  const g = c.getContext("2d");
  if (!g) return null;
  // The POOP DECK board: warm wooden planks, a darker frame, cream
  // letters with a brown outline (ours: a friendly seaside sign).
  g.fillStyle = "#9a6232";
  g.fillRect(0, 0, 512, 128);
  for (let k = 0; k < 4; k += 1) {
    g.fillStyle = k % 2 === 0 ? "#a86c38" : "#8f5a2d";
    g.fillRect(8, 8 + k * 28, 496, 26);
  }
  g.strokeStyle = "#5c3518";
  g.lineWidth = 8;
  g.strokeRect(4, 4, 504, 120);
  g.fillStyle = "#5c3518";
  for (const [x, y] of [
    [18, 18],
    [494, 18],
    [18, 110],
    [494, 110],
  ]) {
    g.beginPath();
    g.arc(x, y, 5, 0, Math.PI * 2);
    g.fill();
  }
  g.font = "bold 70px 'Trebuchet MS', 'Arial Rounded MT Bold', sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.lineWidth = 10;
  g.strokeStyle = "#4a2a10";
  g.strokeText("POOP DECK", 256, 68, 452);
  g.fillStyle = "#fff4d6";
  g.fillText("POOP DECK", 256, 68, 452);
  // OUT OF ORDER: a bright yellow card, black capitals, a red stripe.
  g.fillStyle = "#ffd83a";
  g.fillRect(0, 128, 320, 128);
  g.fillStyle = "#d6262b";
  g.fillRect(0, 128, 320, 16);
  g.fillRect(0, 240, 320, 16);
  g.fillStyle = "#151515";
  g.font = "bold 50px 'Arial Black', 'Arial', sans-serif";
  g.fillText("OUT OF", 160, 170, 290);
  g.fillText("ORDER", 160, 218, 290);
  // White for the rest.
  g.fillStyle = "#ffffff";
  g.fillRect(352, 128, 160, 128);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// ---------------------------------------------------------------------------
// The props: one mesh of quads and triangles (local three axes).

interface PropLists {
  pos: number[];
  nor: number[];
  col: number[];
  uv: number[];
  from: number[];
  centre: number[];
}

type P3 = readonly [number, number, number];

/** Ship frame (x fwd, y port, z up) to the posed group's three axes. */
function local(x: number, y: number, z: number): P3 {
  return [x, z, -y];
}

const tmpC = new Color();

function pushTri(
  L: PropLists,
  a: P3,
  b: P3,
  c: P3,
  color: number,
  shade: number,
  from: number,
  centre: P3,
  uv: readonly [number, number, number, number, number, number] = [
    UV_WHITE[0],
    UV_WHITE[1],
    UV_WHITE[2],
    UV_WHITE[1],
    UV_WHITE[2],
    UV_WHITE[3],
  ]
): void {
  // Flat normal (right-handed: a, b, c counter-clockwise from outside).
  const ux = b[0] - a[0];
  const uy = b[1] - a[1];
  const uz = b[2] - a[2];
  const vx = c[0] - a[0];
  const vy = c[1] - a[1];
  const vz = c[2] - a[2];
  let nx = uy * vz - uz * vy;
  let ny = uz * vx - ux * vz;
  let nz = ux * vy - uy * vx;
  const n = Math.hypot(nx, ny, nz) || 1;
  nx /= n;
  ny /= n;
  nz /= n;
  tmpC.setHex(color).multiplyScalar(shade);
  for (const p of [a, b, c]) {
    L.pos.push(p[0], p[1], p[2]);
    L.nor.push(nx, ny, nz);
    L.col.push(tmpC.r, tmpC.g, tmpC.b);
    L.from.push(from);
    L.centre.push(centre[0], centre[1], centre[2]);
  }
  L.uv.push(...uv);
}

function pushQuad(
  L: PropLists,
  a: P3,
  b: P3,
  c: P3,
  d: P3,
  color: number,
  shade: number,
  from: number,
  centre: P3,
  uvRect?: readonly [number, number, number, number]
): void {
  if (uvRect) {
    const [u0, v0, u1, v1] = uvRect;
    pushTri(L, a, b, c, color, shade, from, centre, [u0, v0, u1, v0, u1, v1]);
    pushTri(L, a, c, d, color, shade, from, centre, [u0, v0, u1, v1, u0, v1]);
  } else {
    pushTri(L, a, b, c, color, shade, from, centre);
    pushTri(L, a, c, d, color, shade, from, centre);
  }
}

/** An item-space point (along, across, up) turned by yaw about (x, y, z). */
function itemPoint(
  it: { x: number; y: number; z: number; yaw: number },
  a: number,
  b: number,
  h: number
): P3 {
  const c = Math.cos(it.yaw);
  const s = Math.sin(it.yaw);
  return local(it.x + c * a - s * b, it.y + s * a + c * b, it.z + h);
}

/** A box in item space: half sizes along, across, and its height range. */
function pushBox(
  L: PropLists,
  it: { x: number; y: number; z: number; yaw: number },
  ha: number,
  hb: number,
  h0: number,
  h1: number,
  color: number,
  from: number,
  centre: P3,
  top = 1
): void {
  const p = (a: number, b: number, h: number) => itemPoint(it, a, b, h);
  // Top, sides (+b, -b, +a, -a); no bottom.
  pushQuad(
    L,
    p(-ha, -hb, h1),
    p(ha, -hb, h1),
    p(ha, hb, h1),
    p(-ha, hb, h1),
    color,
    top,
    from,
    centre
  );
  pushQuad(
    L,
    p(-ha, hb, h0),
    p(ha, hb, h0),
    p(ha, hb, h1),
    p(-ha, hb, h1),
    color,
    0.82,
    from,
    centre
  );
  pushQuad(
    L,
    p(ha, -hb, h0),
    p(-ha, -hb, h0),
    p(-ha, -hb, h1),
    p(ha, -hb, h1),
    color,
    0.78,
    from,
    centre
  );
  pushQuad(
    L,
    p(ha, hb, h0),
    p(ha, -hb, h0),
    p(ha, -hb, h1),
    p(ha, hb, h1),
    color,
    0.9,
    from,
    centre
  );
  pushQuad(
    L,
    p(-ha, -hb, h0),
    p(-ha, hb, h0),
    p(-ha, hb, h1),
    p(-ha, -hb, h1),
    color,
    0.7,
    from,
    centre
  );
}

function pushTent(L: PropLists, it: DeckItem): void {
  const c = local(it.x, it.y, it.z);
  const p = (a: number, b: number, h: number) => itemPoint(it, a, b, h);
  const la = 1.5;
  const wb = 1.15;
  const H = 1.6;
  // Two sloping sheets (the bedsheet over a line), the two ends.
  pushQuad(
    L,
    p(-la, wb, 0),
    p(la, wb, 0),
    p(la, 0, H),
    p(-la, 0, H),
    it.color,
    1,
    it.fromT,
    c
  );
  pushQuad(
    L,
    p(la, -wb, 0),
    p(-la, -wb, 0),
    p(-la, 0, H),
    p(la, 0, H),
    it.color,
    0.8,
    it.fromT,
    c
  );
  pushTri(
    L,
    p(la, wb, 0),
    p(la, -wb, 0),
    p(la, 0, H),
    it.color,
    0.9,
    it.fromT,
    c
  );
  pushTri(
    L,
    p(-la, -wb, 0),
    p(-la, wb, 0),
    p(-la, 0, H),
    it.color,
    0.72,
    it.fromT,
    c
  );
  // The door: a dark triangle a little proud of the front end.
  pushTri(
    L,
    p(la + 0.02, 0.45, 0),
    p(la + 0.02, -0.45, 0),
    p(la + 0.02, 0, 0.75),
    0x3a3030,
    1,
    it.fromT,
    c
  );
}

function pushMattress(L: PropLists, it: DeckItem): void {
  const c = local(it.x, it.y, it.z);
  pushBox(L, it, 1.0, 0.45, 0, 0.2, it.color, it.fromT, c);
  // The pillow at one end.
  pushBox(
    L,
    {
      ...it,
      x: it.x + Math.cos(it.yaw) * 0.68,
      y: it.y + Math.sin(it.yaw) * 0.68,
    },
    0.2,
    0.32,
    0.2,
    0.3,
    0xffffff,
    it.fromT,
    c
  );
}

function pushBag(L: PropLists, it: DeckItem): void {
  const c = local(it.x, it.y, it.z);
  const p = (a: number, b: number, h: number) => itemPoint(it, a, b, h);
  // A round-shouldered bag: a box, a pyramid to the tie, the tie's ears.
  pushBox(L, it, 0.2, 0.16, 0, 0.32, it.color, it.fromT, c);
  const top = p(0, 0, 0.46);
  const q = [
    p(-0.2, -0.16, 0.32),
    p(0.2, -0.16, 0.32),
    p(0.2, 0.16, 0.32),
    p(-0.2, 0.16, 0.32),
  ];
  for (let k = 0; k < 4; k += 1)
    pushTri(
      L,
      q[k],
      q[(k + 1) % 4],
      top,
      it.color,
      0.95 - 0.06 * k,
      it.fromT,
      c
    );
  pushTri(
    L,
    p(0, 0, 0.44),
    p(-0.12, 0.02, 0.56),
    p(-0.03, 0, 0.48),
    0xa01818,
    1,
    it.fromT,
    c
  );
  pushTri(
    L,
    p(0, 0, 0.44),
    p(0.03, 0, 0.48),
    p(0.12, -0.02, 0.56),
    0xa01818,
    1,
    it.fromT,
    c
  );
}

/** The posts and the board, its faces textured front and back. */
function pushPoopSign(L: PropLists, s: TriumphDeckLayout["poopSign"]): void {
  const it = { x: s.x, y: s.y, z: s.z, yaw: 0 };
  const c = local(s.x, s.y, s.z);
  const hw = s.width / 2;
  const hh = 0.5;
  const wood = 0x8f5a2d;
  // Two posts from the deck up to the board's lower edge (not across its
  // faces: the letters stay whole).
  for (const b of [-hw * 0.7, hw * 0.7])
    pushBox(L, { ...it, y: s.y + b }, 0.07, 0.07, -1.75, -hh, 0x6b4220, -1, c);
  // The board's edges, then its faces (aft: −x; forward: +x).
  pushBox(L, it, 0.05, hw, -hh, hh, wood, -1, c);
  const p = (a: number, b: number, h: number) => itemPoint(it, a, b, h);
  pushQuad(
    L,
    p(-0.06, hw, -hh),
    p(-0.06, -hw, -hh),
    p(-0.06, -hw, hh),
    p(-0.06, hw, hh),
    0xffffff,
    1,
    -1,
    c,
    UV_POOP
  );
  pushQuad(
    L,
    p(0.06, -hw, -hh),
    p(0.06, hw, -hh),
    p(0.06, hw, hh),
    p(0.06, -hw, hh),
    0xffffff,
    1,
    -1,
    c,
    UV_POOP
  );
}

/** The Lido door and its sign (the sign from `fromT`). */
function pushOutOfOrder(
  L: PropLists,
  d: TriumphDeckLayout["outOfOrder"],
  fromT: number
): void {
  const f = d.face;
  const it = { x: d.x, y: d.y, z: d.z, yaw: 0 };
  const c = local(d.x, d.y, d.z);
  const p = (a: number, b: number, h: number) => itemPoint(it, a, b, h);
  const doorA = f * 0.04;
  // A blue-grey door (always there), then the yellow card on it.
  pushQuad(
    L,
    p(doorA, f * 0.55, -1.05),
    p(doorA, -f * 0.55, -1.05),
    p(doorA, -f * 0.55, 1.05),
    p(doorA, f * 0.55, 1.05),
    0x4c5f73,
    1,
    -1,
    c
  );
  const cardA = f * 0.07;
  pushQuad(
    L,
    p(cardA, f * 0.5, 0.05),
    p(cardA, -f * 0.5, 0.05),
    p(cardA, -f * 0.5, 0.45),
    p(cardA, f * 0.5, 0.45),
    0xffffff,
    1,
    fromT,
    c,
    UV_ORDER
  );
}

function buildProps(
  layout: TriumphDeckLayout,
  toiletsT: number
): BufferGeometry {
  const L: PropLists = {
    pos: [],
    nor: [],
    col: [],
    uv: [],
    from: [],
    centre: [],
  };
  for (const it of layout.items) {
    if (it.kind === "tent") pushTent(L, it);
    else if (it.kind === "mattress") pushMattress(L, it);
    else pushBag(L, it);
  }
  pushPoopSign(L, layout.poopSign);
  pushOutOfOrder(L, layout.outOfOrder, toiletsT);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(L.pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(L.nor), 3));
  g.setAttribute("color", new BufferAttribute(new Float32Array(L.col), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(L.uv), 2));
  g.setAttribute("aFrom", new BufferAttribute(new Float32Array(L.from), 1));
  g.setAttribute("aCentre", new BufferAttribute(new Float32Array(L.centre), 3));
  g.computeBoundingSphere();
  return g;
}

// ---------------------------------------------------------------------------
// The stink lines: a camera-facing quad each, three wiggly lines rising.

const STINK_VERTEX = /* glsl */ `
  attribute vec3 iPos;
  attribute vec2 iInfo;
  uniform float uT;
  varying vec2 vUv;
  varying float vSeed;
  varying float vIn;
  void main() {
    vUv = uv;
    vSeed = iInfo.y;
    vIn = clamp((uT - iInfo.x) / 3.0, 0.0, 1.0);
    vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
    // 4 m wide, 8 m tall, standing on its spot (cartoon-big), growing with
    // distance (up to 2.2 times from 150 m off) so they still read at the
    // movie camera's distance.
    float grow = clamp(-mv.z / 150.0, 1.0, 2.2);
    mv.xy += vec2(position.x * 4.0, (position.y + 0.5) * 8.0) * grow * step(0.001, vIn);
    gl_Position = projectionMatrix * mv;
  }
`;
const STINK_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uLight;
  varying vec2 vUv;
  varying float vSeed;
  varying float vIn;
  void main() {
    // Three thick wiggly lines, a bright cartoon green with a dark green
    // outline, so they read against white decks and blue sea alike.
    float core = 0.0;
    float edge = 0.0;
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float x0 = 0.22 + 0.28 * fk;
      float ph = vSeed * 6.283 + fk * 2.1;
      float wig = sin(vUv.y * 10.0 - uTime * 2.6 + ph) * 0.06;
      float d = abs(vUv.x - x0 - wig);
      // Dashes drifting up, so the lines rise.
      float f = fract(vUv.y * 1.3 - uTime * 0.32 + vSeed + fk * 0.37);
      float dash = smoothstep(0.0, 0.06, f) * (1.0 - smoothstep(0.66, 0.74, f));
      core = max(core, (1.0 - smoothstep(0.045, 0.065, d)) * dash);
      edge = max(edge, (1.0 - smoothstep(0.075, 0.095, d)) * dash);
    }
    float fade = smoothstep(0.0, 0.1, vUv.y) * (1.0 - smoothstep(0.6, 1.0, vUv.y)) * vIn;
    float a = edge * fade;
    if (a < 0.02) discard;
    float k = 0.6 + 0.4 * uLight;
    vec3 green = mix(vec3(0.05, 0.32, 0.04), vec3(0.42, 1.0, 0.12), core) * k;
    gl_FragColor = vec4(green, a);
  }
`;

// ---------------------------------------------------------------------------
// The sprites: flies, lanterns, the fire's glow and the hearts.

const KIND_FLY = 0;
const KIND_LANTERN = 1;
const KIND_HEART = 2;
const KIND_GLOW = 3;

const SPRITE_VERTEX = /* glsl */ `
  attribute float aKind;
  attribute float aFrom;
  attribute float aSeed;
  uniform float uT;
  uniform float uTime;
  uniform float uScale;
  uniform float uLantern;
  uniform float uGlow;
  varying float vKind;
  varying float vAlpha;
  varying float vSeed;
  void main() {
    vKind = aKind;
    vSeed = aSeed;
    vec3 p = position;
    float size = 0.5;
    float minPx = 1.5;
    float on = step(aFrom, uT);
    vAlpha = on;
    if (aKind < 0.5) {
      // A fly: a little loop round its swarm's middle, darting.
      float a = uTime * (2.4 + 2.0 * aSeed) + aSeed * 40.0;
      float r = 0.6 + 0.9 * fract(aSeed * 7.3);
      p += vec3(cos(a) * r, sin(a * 1.7) * 0.35 + sin(a * 0.31) * 0.25, sin(a * 1.3) * r);
      size = 0.4;
      minPx = 4.0;
    } else if (aKind < 1.5) {
      size = 0.9;
      vAlpha *= uLantern * (0.85 + 0.15 * sin(uTime * 3.0 + aSeed * 20.0));
    } else if (aKind < 2.5) {
      // A heart floating up and fading, then again.
      float u = fract(uTime * 0.07 + aSeed);
      p += vec3(sin(uTime * 0.9 + aSeed * 30.0) * 1.2, u * 30.0, cos(uTime * 0.7 + aSeed * 20.0) * 0.8);
      size = 4.2;
      minPx = 5.0;
      vAlpha *= clamp((uT - aFrom) / 4.0, 0.0, 1.0) * smoothstep(0.0, 0.08, u) * (1.0 - smoothstep(0.6, 1.0, u));
    } else {
      size = 3.4;
      vAlpha *= uGlow * (0.75 + 0.25 * sin(uTime * 7.0 + aSeed * 13.0));
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = vAlpha > 0.003 ? clamp(size * uScale / max(1.0, -mv.z), minPx, 160.0) : 0.0;
  }
`;
const SPRITE_FRAGMENT = /* glsl */ `
  varying float vKind;
  varying float vAlpha;
  varying float vSeed;
  void main() {
    vec2 q = gl_PointCoord * 2.0 - 1.0;
    q.y = -q.y;
    float r = length(q);
    vec3 c;
    float a;
    if (vKind < 0.5) {
      // A cartoon fly: a black body and two pale wings up top.
      vec2 b = q - vec2(0.0, -0.18);
      float body = 1.0 - smoothstep(0.42, 0.5, length(b * vec2(1.0, 0.85)));
      vec2 w = vec2(abs(q.x) - 0.36, q.y - 0.32);
      float wing = 1.0 - smoothstep(0.26, 0.34, length(w * vec2(1.0, 1.5)));
      a = max(body, wing * 0.75);
      c = mix(vec3(0.85, 0.92, 1.0), vec3(0.03, 0.03, 0.03), body);
    } else if (vKind < 1.5) {
      float core = exp(-r * r * 14.0);
      float halo = exp(-r * r * 3.0) * 0.35;
      a = clamp(core + halo, 0.0, 1.0);
      c = vec3(3.2, 1.9, 0.7) * (core * 1.4 + halo);
    } else if (vKind < 2.5) {
      // A heart (two circles over a point), pink with a lighter middle.
      vec2 h = q * 1.15;
      h.y += 0.25;
      float x = abs(h.x);
      float y = h.y - sqrt(max(0.0, x)) * 0.55;
      float d = x * x + y * y;
      a = 1.0 - smoothstep(0.42, 0.5, d);
      c = mix(vec3(1.0, 0.25, 0.55), vec3(1.0, 0.62, 0.8), 1.0 - smoothstep(0.0, 0.35, d)) * 1.25;
    } else {
      a = exp(-r * r * 3.2);
      c = vec3(2.4, 0.95, 0.25) * a;
    }
    a *= vAlpha;
    if (a < 0.01) discard;
    gl_FragColor = vec4(c, a);
  }
`;

// ---------------------------------------------------------------------------
// Smoke and mist: billboards in the world (FireAtPier's shaders).

/** Puffs: smoke from the funnel, smoke and mist from the stern's vents. */
const FUNNEL_PUFFS = 26;
const VENT_PUFFS = 14;
const MIST_PUFFS = 14;
const PUFFS = FUNNEL_PUFFS + VENT_PUFFS + MIST_PUFFS;
/** The wind's drift (m/s, scene axes): from astern, then the side. */
const DRIFT: V3 = [3.2, 0, -1.2];

export default function TriumphDeck({
  store,
  runtime,
  spec,
}: TriumphDeckProps) {
  const reducedMotion = usePrefersReducedMotion();
  const layout = useMemo(() => triumphDeckLayout(spec), [spec]);
  // Her What if with no fire (R11): no glow, smoke or mist either.
  const calm = spec.fireNeverStarts === true;
  const toiletsT = outOfOrderT(spec);
  const parts = useMemo(() => {
    const group = new Group();
    group.name = "triumph-deck";
    // The props.
    const atlas = drawAtlas();
    const propsGeo = buildProps(layout, toiletsT);
    const uT = { value: -1e9 };
    const propsMat = new MeshLambertMaterial({
      vertexColors: true,
      map: atlas,
      side: DoubleSide,
    });
    propsMat.onBeforeCompile = (shader) => {
      shader.uniforms.uT = uT;
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          "#include <common>\nattribute float aFrom;\nattribute vec3 aCentre;\nuniform float uT;"
        )
        .replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nfloat pop = clamp((uT - aFrom) / 1.5, 0.0, 1.0);\ntransformed = aCentre + (transformed - aCentre) * pop;"
        );
    };
    propsMat.customProgramCacheKey = () => "shipwreck-triumph-props";
    const props = new Mesh(propsGeo, propsMat);
    props.name = "triumph-props";
    props.frustumCulled = false;
    // The stink lines.
    const quad = new PlaneGeometry(1, 1);
    const stinkGeo = new InstancedBufferGeometry();
    stinkGeo.index = quad.index;
    stinkGeo.setAttribute("position", quad.getAttribute("position"));
    stinkGeo.setAttribute("uv", quad.getAttribute("uv"));
    const n = layout.stink.length;
    const sPos = new Float32Array(n * 3);
    const sInfo = new Float32Array(n * 2);
    layout.stink.forEach((s, i) => {
      const p = local(s.x, s.y, s.z);
      sPos.set(p, i * 3);
      sInfo[i * 2] = s.fromT;
      sInfo[i * 2 + 1] = hash01(i, 5);
    });
    stinkGeo.setAttribute("iPos", new InstancedBufferAttribute(sPos, 3));
    stinkGeo.setAttribute("iInfo", new InstancedBufferAttribute(sInfo, 2));
    stinkGeo.instanceCount = n;
    const stinkMat = new ShaderMaterial({
      vertexShader: STINK_VERTEX,
      fragmentShader: STINK_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: { uT, uTime: { value: 0 }, uLight: { value: 1 } },
    });
    const stink = new Mesh(stinkGeo, stinkMat);
    stink.name = "triumph-stink";
    stink.frustumCulled = false;
    stink.renderOrder = 4;
    // The sprites.
    const spots: { p: P3; kind: number; from: number }[] = [];
    for (const f of layout.flies)
      for (let k = 0; k < 4; k += 1)
        spots.push({ p: local(f.x, f.y, f.z), kind: KIND_FLY, from: f.fromT });
    for (const l of layout.lanterns)
      spots.push({
        p: local(l.x, l.y, l.z),
        kind: KIND_LANTERN,
        from: l.fromT,
      });
    for (const h of layout.hearts)
      spots.push({ p: local(h.x, h.y, h.z), kind: KIND_HEART, from: h.fromT });
    for (const g of layout.glows)
      spots.push({ p: local(g.x, g.y, g.z), kind: KIND_GLOW, from: g.fromT });
    const spriteGeo = new BufferGeometry();
    spriteGeo.setAttribute(
      "position",
      new BufferAttribute(new Float32Array(spots.flatMap((s) => [...s.p])), 3)
    );
    spriteGeo.setAttribute(
      "aKind",
      new BufferAttribute(new Float32Array(spots.map((s) => s.kind)), 1)
    );
    spriteGeo.setAttribute(
      "aFrom",
      new BufferAttribute(new Float32Array(spots.map((s) => s.from)), 1)
    );
    spriteGeo.setAttribute(
      "aSeed",
      new BufferAttribute(
        new Float32Array(spots.map((_, i) => hash01(i, 9))),
        1
      )
    );
    const spriteMat = new ShaderMaterial({
      vertexShader: SPRITE_VERTEX,
      fragmentShader: SPRITE_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      uniforms: {
        uT,
        uTime: { value: 0 },
        uScale: { value: 600 },
        uLantern: { value: 0 },
        uGlow: { value: 0 },
      },
    });
    const sprites = new Points(spriteGeo, spriteMat);
    sprites.name = "triumph-sprites";
    sprites.frustumCulled = false;
    sprites.renderOrder = 5;
    group.add(props, stink, sprites);
    // Smoke and mist (in the world, not posed).
    const smokeQuad = new PlaneGeometry(1, 1);
    const smokeGeo = new InstancedBufferGeometry();
    smokeGeo.index = smokeQuad.index;
    smokeGeo.setAttribute("position", smokeQuad.getAttribute("position"));
    smokeGeo.setAttribute("uv", smokeQuad.getAttribute("uv"));
    const iPos = new InstancedBufferAttribute(new Float32Array(PUFFS * 3), 3);
    const iColor = new InstancedBufferAttribute(new Float32Array(PUFFS * 4), 4);
    const iSize = new InstancedBufferAttribute(new Float32Array(PUFFS * 3), 3);
    for (const a of [iPos, iColor, iSize]) a.setUsage(DynamicDrawUsage);
    smokeGeo.setAttribute("iPos", iPos);
    smokeGeo.setAttribute("iColor", iColor);
    smokeGeo.setAttribute("iSize", iSize);
    smokeGeo.instanceCount = PUFFS;
    const smokeMat = new ShaderMaterial({
      vertexShader: FIRE_GLSL.billboardVertex,
      fragmentShader: FIRE_GLSL.smokeFragment,
      uniforms: { uStretch: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
    });
    const smoke = new Mesh(smokeGeo, smokeMat);
    smoke.name = "triumph-smoke";
    smoke.frustumCulled = false;
    smoke.renderOrder = 6;
    return {
      group,
      atlas,
      props,
      propsGeo,
      propsMat,
      uT,
      quad,
      stink,
      stinkGeo,
      stinkMat,
      sprites,
      spriteGeo,
      spriteMat,
      smoke,
      smokeQuad,
      smokeGeo,
      smokeMat,
      iPos,
      iColor,
      iSize,
      order: Int32Array.from({ length: PUFFS }, (_, i) => i),
      depth: new Float32Array(PUFFS),
      px: new Float32Array(PUFFS * 3),
      pc: new Float32Array(PUFFS * 4),
      ps: new Float32Array(PUFFS * 3),
    };
  }, [layout, toiletsT]);

  useEffect(() => {
    const list = runtime.noMirror;
    list.push(parts.group, parts.smoke);
    return () => {
      for (const o of [parts.group, parts.smoke]) {
        const i = list.indexOf(o);
        if (i >= 0) list.splice(i, 1);
      }
      parts.atlas?.dispose();
      parts.propsGeo.dispose();
      parts.propsMat.dispose();
      parts.quad.dispose();
      parts.stinkGeo.dispose();
      parts.stinkMat.dispose();
      parts.spriteGeo.dispose();
      parts.spriteMat.dispose();
      parts.smokeQuad.dispose();
      parts.smokeGeo.dispose();
      parts.smokeMat.dispose();
    };
  }, [parts, runtime]);

  const scratch = useMemo(
    () => ({
      src: [0, 0, 0] as V3,
      sp: [0, 0, 0] as [number, number, number],
    }),
    []
  );

  useFrame((state) => {
    const frame = runtime.frame;
    const t = store.getState().t;
    const body = frame?.bodies[0];
    parts.group.visible = Boolean(body) && !runtime.dive;
    if (!body) {
      parts.smoke.visible = false;
      return;
    }
    applyBodyPose(parts.group, body);
    const wall = reducedMotion ? 0 : state.clock.elapsedTime;
    parts.uT.value = t;
    const days = runtime.days;
    const light = days ? days.white : 1;
    parts.stinkMat.uniforms.uTime.value = wall;
    parts.stinkMat.uniforms.uLight.value = light;
    const su = parts.spriteMat.uniforms;
    su.uTime.value = wall;
    const cam = state.camera as PerspectiveCamera;
    su.uScale.value =
      (state.size.height * state.viewport.dpr) /
      (2 * Math.tan(((cam.fov ?? 42) * Math.PI) / 360));
    su.uLantern.value = adriftLanternLevel(t, days ? days.lights : 1);
    su.uGlow.value = calm ? 0 : fireGlowAt(t);

    // Smoke and mist.
    const smokeK = calm ? 0 : fireSmokeAt(t);
    const mistK = calm ? 0 : mistAt(t);
    parts.smoke.visible = (smokeK > 0.005 || mistK > 0.005) && !runtime.dive;
    if (!parts.smoke.visible) return;
    const dark = smokeDarkAt(t);
    const { px, pc, ps, depth, order } = parts;
    const { src, sp } = scratch;
    const cp = state.camera.position;
    const wallS = state.clock.elapsedTime * (reducedMotion ? 0.2 : 1);
    for (let i = 0; i < PUFFS; i += 1) {
      const isMist = i >= FUNNEL_PUFFS + VENT_PUFFS;
      const fromFunnel = i < FUNNEL_PUFFS;
      const life = isMist ? 4 : fromFunnel ? 11 : 8;
      const ph = (wallS / life + hash01(i, 3)) % 1;
      const age = ph * life;
      const v = layout.vents[i % layout.vents.length];
      const f = layout.funnelTop;
      sp[0] = fromFunnel ? f[0] : v[0];
      sp[1] = fromFunnel ? f[1] : v[1];
      sp[2] = fromFunnel ? f[2] : v[2];
      shipToThreeInto(body, sp, src);
      const rise = isMist ? 1.2 : fromFunnel ? 2.6 : 1.8;
      const spread = (hash01(i, 4) - 0.5) * (isMist ? 5 : 3);
      const x = src[0] + DRIFT[0] * age + spread;
      const y = src[1] + rise * age;
      const z = src[2] + DRIFT[2] * age + (hash01(i, 6) - 0.5) * 3;
      px[i * 3] = x;
      px[i * 3 + 1] = y;
      px[i * 3 + 2] = z;
      const k = isMist ? mistK : smokeK;
      const fade = Math.pow(Math.sin(Math.PI * ph), 0.7);
      if (isMist) {
        pc[i * 4] = 0.92 * light;
        pc[i * 4 + 1] = 0.95 * light;
        pc[i * 4 + 2] = 0.97 * light;
        pc[i * 4 + 3] = k * fade * 0.55;
        ps[i * 3] = 3 + 7 * ph;
      } else {
        const g = (0.78 - 0.6 * dark) * light;
        pc[i * 4] = g;
        pc[i * 4 + 1] = g * 0.99;
        pc[i * 4 + 2] = g * 0.97;
        pc[i * 4 + 3] = k * fade * (fromFunnel ? 0.55 : 0.45);
        ps[i * 3] = (fromFunnel ? 5 : 3.5) + (fromFunnel ? 16 : 10) * ph;
      }
      ps[i * 3 + 1] = hash01(i, 7) * 6.283;
      ps[i * 3 + 2] = hash01(i, 8);
      const dx = x - cp.x;
      const dy = y - cp.y;
      const dz = z - cp.z;
      depth[i] = dx * dx + dy * dy + dz * dz;
    }
    // Far to near (insertion sort on last frame's order: nearly sorted).
    for (let i = 1; i < PUFFS; i += 1) {
      const o = order[i];
      const d = depth[o];
      let j = i - 1;
      while (j >= 0 && depth[order[j]] < d) {
        order[j + 1] = order[j];
        j -= 1;
      }
      order[j + 1] = o;
    }
    const P = parts.iPos.array as Float32Array;
    const C = parts.iColor.array as Float32Array;
    const S = parts.iSize.array as Float32Array;
    for (let k = 0; k < PUFFS; k += 1) {
      const i = order[k];
      P[k * 3] = px[i * 3];
      P[k * 3 + 1] = px[i * 3 + 1];
      P[k * 3 + 2] = px[i * 3 + 2];
      C[k * 4] = pc[i * 4];
      C[k * 4 + 1] = pc[i * 4 + 1];
      C[k * 4 + 2] = pc[i * 4 + 2];
      C[k * 4 + 3] = pc[i * 4 + 3];
      S[k * 3] = ps[i * 3];
      S[k * 3 + 1] = ps[i * 3 + 1];
      S[k * 3 + 2] = ps[i * 3 + 2];
    }
    parts.iPos.needsUpdate = true;
    parts.iColor.needsUpdate = true;
    parts.iSize.needsUpdate = true;
  }, -1.5);

  return (
    <>
      <primitive object={parts.group} />
      <primitive object={parts.smoke} />
    </>
  );
}
