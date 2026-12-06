"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  SphereGeometry,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import {
  GROWTH_MAX,
  fishAt,
  fishHeading,
  growthSpots,
  lifeSpots,
  seedFor,
  type GrowthSpot,
  type LifeKind,
  type LifeShape,
  type LifeSpot,
  type V3,
} from "@/lib/shipwreck/dive";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { GROWTH_LOOK } from "../diveCamera";
import type { DiveRuntime, SceneRuntime } from "../runtime";
import { lampOn } from "./findShapes";
import { useWarmProgram } from "./useWarmProgram";
import { DIVE_BUILD_FRAME, newBuildClock, stepBuild } from "./buildClock";

/**
 * Life on the wreck (spec R16, R34): her site's fish, creatures and
 * encrusting growth, placed once per dive by `lifeSpots` and
 * `growthSpots`. Four instanced draws at most, each only while it has
 * something to draw: small fish, long fish (pollack, rattails, eels,
 * groupers: the same shape stretched or fattened), stars (starfish,
 * brittle stars) and lumps (the growth on her upward faces, anemones,
 * crabs, squat lobsters, sea cucumbers, the octopus). Fish drift round
 * slow loops and turn away from the lamp when it falls on them close
 * by; with reduced motion (R29) they swim at half speed and ease away
 * slowly, never darting. Mounted with the scene and hidden outside a
 * dive (`useWarmProgram`).
 */

/** Each draw's instances at most. */
const FISH_MAX = 64;
const LONG_MAX = 32;
const STAR_MAX = 40;
const LUMP_MAX = GROWTH_MAX + 40;

/** Each kind's colour (sRGB) and its shape's stretch (length, height, width). */
const KIND_LOOK: Record<
  LifeKind,
  { color: number; stretch: readonly [number, number, number] }
> = {
  "small-fish": { color: 0xa3b0b4, stretch: [1, 1, 1] },
  pollack: { color: 0x75805a, stretch: [1, 1, 1] },
  rattail: { color: 0x9a9284, stretch: [1, 0.8, 0.8] },
  sculpin: { color: 0x6e5c48, stretch: [1, 1.1, 1.3] },
  moray: { color: 0x6e5a32, stretch: [1, 0.55, 0.55] },
  grouper: { color: 0x70523a, stretch: [1, 1.7, 1.5] },
  conger: { color: 0x5c5e60, stretch: [1, 0.5, 0.5] },
  starfish: { color: 0xc8763e, stretch: [1, 1, 1] },
  "brittle-star": { color: 0xbfae94, stretch: [1, 0.6, 1] },
  anemone: { color: 0xe4dacb, stretch: [1, 1.6, 1] },
  "sea-cucumber": { color: 0x8a5c4a, stretch: [1.8, 0.7, 0.7] },
  crab: { color: 0x9c4c30, stretch: [1, 0.45, 1.3] },
  "squat-lobster": { color: 0xeae4da, stretch: [1.3, 0.5, 1] },
  octopus: { color: 0xa2623f, stretch: [1, 0.55, 1] },
};

/**
 * A fish shies from the lamp only within this distance (m), or the
 * water's visibility if less, and at most its loop's own room
 * (`FishSwim.shyM`, up to 1 m), so it never swims into her.
 */
const SHY_RANGE_M = 9;
/** How fast it moves away (m/s) and turns (rad/s); reduced motion slower. */
const SHY_MS = 0.6;
const SHY_MS_CALM = 0.25;
const TURN_RAD_S = 1.6;
const TURN_RAD_S_CALM = 0.6;

/** Merges parts into one non-indexed geometry with positions and normals. */
function merged(parts: BufferGeometry[]): BufferGeometry {
  const flat = parts.map((p) => {
    const g = p.index ? p.toNonIndexed() : p;
    if (g !== p) p.dispose();
    g.deleteAttribute("uv");
    return g;
  });
  const out = mergeGeometries(flat);
  for (const g of flat) g.dispose();
  if (!out) throw new Error("Could not build a sea life shape");
  return out;
}

/** A fish 1 m long along +x: a slim body and a tail fin. */
function fishGeometry(segments: number, height: number, width: number) {
  const body = new SphereGeometry(0.5, segments, 4);
  body.scale(1, height, width);
  const tail = new ConeGeometry(0.22, 0.3, 3);
  tail.rotateZ(Math.PI / 2);
  tail.scale(1, 1, 0.25);
  tail.translate(-0.6, 0, 0);
  return merged([body, tail]);
}

/** A five-armed star 1 m across, a little thick, lying flat (y up). */
function starGeometry(): BufferGeometry {
  const pts: number[] = [];
  const ring: [number, number][] = [];
  for (let k = 0; k < 10; k += 1) {
    const a = (k / 10) * Math.PI * 2;
    const r = k % 2 === 0 ? 0.5 : 0.14;
    ring.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  const top = 0.05;
  for (let k = 0; k < 10; k += 1) {
    const [x0, z0] = ring[k];
    const [x1, z1] = ring[(k + 1) % 10];
    // The top fan (raised in the middle), then the rim down to the floor.
    pts.push(0, top, 0, x1, 0.01, z1, x0, 0.01, z0);
    pts.push(x0, 0.01, z0, x1, 0.01, z1, x1, 0, z1);
    pts.push(x0, 0.01, z0, x1, 0, z1, x0, 0, z0);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
  g.computeVertexNormals();
  return g;
}

/** Lump rings round and from the top (40 triangles: 520 lumps ≈ 21k). */
const LUMP_AROUND = 8;
const LUMP_DOWN = 3;

/**
 * A rounded dome 1 m across, 1 m tall before its instance squashes it
 * (the growth, anemones, crabs): eight round and three down, its rim a
 * little under its widest so it sits round on the plating, every vertex
 * but the top nudged in or out so it reads as a lump, not a cut gem.
 */
function lumpGeometry(): BufferGeometry {
  const g = new SphereGeometry(
    0.5,
    LUMP_AROUND,
    LUMP_DOWN,
    0,
    Math.PI * 2,
    0,
    Math.PI * 0.55
  );
  const p = g.getAttribute("position") as BufferAttribute;
  const row = LUMP_AROUND + 1;
  for (let i = 0; i < p.count; i += 1) {
    const ring = Math.floor(i / row);
    if (ring === 0) continue;
    // The seam's two copies of a vertex move together.
    const k = (i % row) % LUMP_AROUND;
    const n = Math.sin(k * 12.9898 + ring * 78.233) * 43758.5453;
    const f = 1 + 0.16 * (n - Math.floor(n) - 0.5);
    p.setXYZ(i, p.getX(i) * f, p.getY(i), p.getZ(i) * f);
  }
  // Sit its rim on y = 0 (the cap reaches a little past the equator).
  g.translate(0, -0.5 * Math.cos(Math.PI * 0.55), 0);
  g.scale(1, 2, 1);
  g.computeVertexNormals();
  return merged([g]);
}

function instanced(
  geo: BufferGeometry,
  mat: MeshStandardMaterial,
  max: number,
  name: string
): InstancedMesh {
  const mesh = new InstancedMesh(geo, mat, max);
  mesh.name = name;
  // Colours from the start: the hidden mesh warms the dive's program.
  mesh.instanceColor = new InstancedBufferAttribute(
    new Float32Array(max * 3),
    3
  );
  mesh.count = 0;
  mesh.visible = false;
  mesh.frustumCulled = false;
  return mesh;
}

interface SeaLifeProps {
  runtime: SceneRuntime;
  spec: ShipSpec;
  reducedMotion: boolean;
}

/** The dive's life, split by draw. */
interface Built {
  fish: LifeSpot[];
  long: LifeSpot[];
  stars: LifeSpot[];
  lumps: LifeSpot[];
  growth: GrowthSpot[];
}

const NONE: Built = { fish: [], long: [], stars: [], lumps: [], growth: [] };

/** Her own pattern in this story (a crossover never copies another's). */
const lifeSeed = (dive: DiveRuntime, spec: ShipSpec) =>
  seedFor(1915, spec.id, dive.site.story);

/** Her life (its draws; no growth yet: `growthSpots` a frame later). */
function build(dive: DiveRuntime, spec: ShipSpec): Built {
  const spots = lifeSpots(dive.site, dive.lie, spec, lifeSeed(dive, spec));
  const of = (shape: LifeShape) => spots.filter((s) => s.shape === shape);
  return {
    fish: of("fish").slice(0, FISH_MAX),
    long: of("long-fish").slice(0, LONG_MAX),
    stars: of("star").slice(0, STAR_MAX),
    lumps: of("lump").slice(0, LUMP_MAX - GROWTH_MAX),
    growth: [],
  };
}

export default function SeaLife({
  runtime,
  spec,
  reducedMotion,
}: SeaLifeProps) {
  const life = useMemo(() => {
    const swim = new MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.45,
      metalness: 0.3,
    });
    const rest = new MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.95,
      metalness: 0,
    });
    const geos = {
      fish: fishGeometry(6, 0.36, 0.16),
      long: fishGeometry(8, 0.22, 0.16),
      star: starGeometry(),
      lump: lumpGeometry(),
    };
    return {
      swim,
      rest,
      geos,
      fish: instanced(geos.fish, swim, FISH_MAX, "dive-fish"),
      long: instanced(geos.long, swim, LONG_MAX, "dive-fish-long"),
      stars: instanced(geos.star, rest, STAR_MAX, "dive-stars"),
      lumps: instanced(geos.lump, rest, LUMP_MAX, "dive-growth"),
    };
  }, []);
  useEffect(
    () => () => {
      for (const m of [life.fish, life.long, life.stars, life.lumps])
        m.dispose();
      for (const g of Object.values(life.geos)) g.dispose();
      life.swim.dispose();
      life.rest.dispose();
    },
    [life]
  );
  useWarmProgram(life.fish);
  useWarmProgram(life.lumps);

  const st = useRef({
    clock: newBuildClock(),
    built: NONE,
    t: 0,
    /** Each swimmer's shy offset (earth, m) and heading (rad), by draw. */
    shy: {
      fish: new Float32Array(FISH_MAX * 3),
      long: new Float32Array(LONG_MAX * 3),
    },
    heading: {
      fish: new Float32Array(FISH_MAX),
      long: new Float32Array(LONG_MAX),
    },
  });

  useFrame((_, rawDt) => {
    const dive = runtime.dive;
    const s = st.current;
    // Placed a piece a frame during the way down (`DIVE_BUILD_FRAME`).
    const step = stepBuild(s.clock, dive);
    if (step === "clear" || (dive && step === DIVE_BUILD_FRAME.life)) {
      s.built = dive && step !== "clear" ? build(dive, spec) : NONE;
      s.t = 0;
      s.shy.fish.fill(0);
      s.shy.long.fill(0);
      s.built.fish.forEach((f, i) => (s.heading.fish[i] = fishHeading(f, 0)));
      s.built.long.forEach((f, i) => (s.heading.long[i] = fishHeading(f, 0)));
      fillResting(life.stars, s.built.stars);
      fillResting(life.lumps, s.built.lumps);
      setColors(life.fish, s.built.fish);
      setColors(life.long, s.built.long);
    } else if (dive && step === DIVE_BUILD_FRAME.growth) {
      s.built = {
        ...s.built,
        growth: growthSpots(
          dive.site,
          dive.lie,
          spec,
          lifeSeed(dive, spec) + 1
        ),
      };
      fillResting(life.lumps, s.built.lumps, s.built.growth, dive);
    }
    const shown = dive !== null;
    life.fish.visible = shown && s.built.fish.length > 0;
    life.long.visible = shown && s.built.long.length > 0;
    life.stars.visible = shown && life.stars.count > 0;
    life.lumps.visible = shown && life.lumps.count > 0;
    if (!dive) return;
    const dt = Number.isFinite(rawDt) ? Math.min(0.1, Math.max(0, rawDt)) : 0;
    // Reduced motion: half speed along their loops.
    s.t += dt * (reducedMotion ? 0.5 : 1);
    swimAll(
      life.fish,
      s.built.fish,
      s.shy.fish,
      s.heading.fish,
      dive,
      s.t,
      dt,
      reducedMotion
    );
    swimAll(
      life.long,
      s.built.long,
      s.shy.long,
      s.heading.long,
      dive,
      s.t,
      dt,
      reducedMotion
    );
  }, -0.7);

  return (
    <>
      <primitive object={life.fish} />
      <primitive object={life.long} />
      <primitive object={life.stars} />
      <primitive object={life.lumps} />
    </>
  );
}

const m4 = new Matrix4();
const pos = new Vector3();
const scl = new Vector3();
const upV = new Vector3();
const Y = new Vector3(0, 1, 0);
const tilt = new Quaternion();
const spin = new Quaternion();
const col = new Color();
const silt = new Color();
const other = new Color();
const at: V3 = [0, 0, 0];
const eye: V3 = [0, 0, 0];

/** Earth (x, y port, z up) to three.js (x, y up, z starboard). */
function toThree(p: readonly number[], out: Vector3): Vector3 {
  return out.set(p[0], p[2], -p[1]);
}

/** One resting thing's matrix: on its face, turned about its up. */
function restMatrix(
  p: readonly number[],
  up: readonly number[],
  yaw: number,
  sx: number,
  sy: number,
  sz: number,
  sink: number
): Matrix4 {
  toThree(up, upV).normalize();
  tilt.setFromUnitVectors(Y, upV);
  spin.setFromAxisAngle(Y, yaw);
  tilt.multiply(spin);
  toThree(p, pos).addScaledVector(upV, -sink);
  return m4.compose(pos, tilt, scl.set(sx, sy, sz));
}

function setColors(mesh: InstancedMesh, spots: readonly LifeSpot[]): void {
  for (let i = 0; i < spots.length; i += 1) {
    col.setHex(KIND_LOOK[spots[i].kind].color);
    col.multiplyScalar(0.9 + 0.2 * ((i * 0.618) % 1));
    mesh.setColorAt(i, col);
  }
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

/** Writes the resting creatures (and the growth, for the lumps) once. */
function fillResting(
  mesh: InstancedMesh,
  spots: readonly LifeSpot[],
  growth: readonly GrowthSpot[] = [],
  dive: DiveRuntime | null = null
): void {
  let n = 0;
  const max = mesh.instanceMatrix.count;
  for (let i = 0; i < spots.length && n < max; i += 1, n += 1) {
    const r = spots[i];
    const [l, h, w] = KIND_LOOK[r.kind].stretch;
    const k = r.size;
    mesh.setMatrixAt(
      n,
      restMatrix(r.pos, r.up, r.yaw, k * l, k * h * 0.5, k * w, k * 0.05)
    );
    col.setHex(KIND_LOOK[r.kind].color);
    mesh.setColorAt(n, col);
  }
  if (dive && growth.length > 0) {
    const look = GROWTH_LOOK[dive.site.growth] ?? GROWTH_LOOK.none;
    silt.setHex(dive.site.sediment);
    other.setHex(look.other);
    for (let i = 0; i < growth.length && n < max; i += 1, n += 1) {
      const g = growth[i];
      // A little sunk into her plating, so it grows out of it.
      mesh.setMatrixAt(
        n,
        restMatrix(
          g.pos,
          g.up,
          g.yaw,
          g.size,
          g.height,
          g.size * 0.85,
          g.height * 0.15
        )
      );
      // Her site's two growth colours, mixed per lump, a little silted.
      const mix = (i * 0.618034) % 1;
      col.setHex(look.color).lerp(other, mix);
      col.multiplyScalar(0.7 + 0.45 * g.shade);
      col.lerp(silt, 0.2 * (1 - g.shade));
      mesh.setColorAt(n, col);
    }
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

/**
 * Moves every swimmer along its loop, shying from the lamp: when the lamp
 * falls on one within SHY_RANGE_M it eases out of the beam, sideways from
 * the look, at most its loop's room (`shyM`), and back once the lamp has gone; it always
 * faces the way it is going, turning at a gentle rate.
 */
function swimAll(
  mesh: InstancedMesh,
  spots: readonly LifeSpot[],
  shy: Float32Array,
  heading: Float32Array,
  dive: DiveRuntime,
  t: number,
  dt: number,
  calm: boolean
): void {
  const sub = dive.sub;
  eye[0] = sub.x;
  eye[1] = sub.y;
  eye[2] = sub.z;
  const cp = Math.cos(sub.pitch);
  const lx = cp * Math.cos(sub.yaw);
  const ly = cp * Math.sin(sub.yaw);
  const lz = Math.sin(sub.pitch);
  const range = Math.min(SHY_RANGE_M, dive.water.visibilityM);
  const step = (calm ? SHY_MS_CALM : SHY_MS) * dt;
  const turn = (calm ? TURN_RAD_S_CALM : TURN_RAD_S) * dt;
  // One draw holds one shape: its kinds' stretches, looked up once a frame.
  let lastKind: LifeKind | null = null;
  let sl = 1;
  let sh = 1;
  let sw = 1;
  for (let i = 0; i < spots.length; i += 1) {
    const f = spots[i];
    fishAt(f, t, at);
    const o = i * 3;
    // Where it would like its offset: out of the beam, or home.
    let tx = 0;
    let ty = 0;
    let tz = 0;
    const lit = f.swim ? lampOn(eye, sub.yaw, sub.pitch, at, range) : 0;
    if (lit > 0) {
      const dx = at[0] - eye[0];
      const dy = at[1] - eye[1];
      const dz = at[2] - eye[2];
      const along = dx * lx + dy * ly + dz * lz;
      let ax = dx - along * lx;
      let ay = dy - along * ly;
      let az = (dz - along * lz) * 0.4;
      const len = Math.hypot(ax, ay, az);
      if (len < 1e-3) {
        // Dead ahead: off to its own side.
        ax = -ly;
        ay = lx;
        az = 0;
      } else {
        ax /= len;
        ay /= len;
        az /= len;
      }
      const k = f.swim ? f.swim.shyM * Math.min(1, lit * 2) : 0;
      tx = ax * k;
      ty = ay * k;
      tz = az * k;
    }
    const ex = tx - shy[o];
    const ey = ty - shy[o + 1];
    const ez = tz - shy[o + 2];
    const gap = Math.hypot(ex, ey, ez);
    const move = gap > step ? step / gap : 1;
    const mx = ex * move;
    const my = ey * move;
    shy[o] += mx;
    shy[o + 1] += my;
    shy[o + 2] += ez * move;
    // Faces where it goes: along its loop, plus its shying.
    let want = fishHeading(f, t);
    if (f.swim) {
      const s = f.swim;
      const speed = Math.abs(s.rate) * s.radius;
      const vx = Math.cos(want) * speed + (dt > 0 ? mx / dt : 0);
      const vy = Math.sin(want) * speed + (dt > 0 ? my / dt : 0);
      if (Math.hypot(vx, vy) > 1e-4) want = Math.atan2(vy, vx);
    }
    let dh = want - heading[i];
    dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    heading[i] += Math.max(-turn, Math.min(turn, dh));
    at[0] += shy[o];
    at[1] += shy[o + 1];
    at[2] += shy[o + 2];
    if (f.kind !== lastKind) {
      lastKind = f.kind;
      const st = KIND_LOOK[f.kind].stretch;
      sl = st[0];
      sh = st[1];
      sw = st[2];
    }
    const k = f.size;
    if (f.swim) {
      toThree(at, pos);
      spin.setFromAxisAngle(Y, heading[i]);
      m4.compose(pos, spin, scl.set(k * sl, k * sh, k * sw));
    } else {
      // Resting on her or the floor (an eel, a grouper in the rocks).
      restMatrix(at, f.up, f.yaw, k * sl, k * sh, k * sw, -k * 0.08);
    }
    mesh.setMatrixAt(i, m4);
  }
  mesh.count = spots.length;
  mesh.instanceMatrix.needsUpdate = true;
}
