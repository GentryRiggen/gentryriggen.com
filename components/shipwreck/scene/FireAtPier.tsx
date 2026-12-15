"use client";
/* eslint-disable react-hooks/immutability -- three.js objects and the scene runtime are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  MeshStandardMaterial,
  NormalBlending,
  PlaneGeometry,
  PointLight,
  ShaderMaterial,
} from "three";
import { useStore } from "zustand";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { storyClockS } from "@/lib/shipwreck/ships/clockLapse";
import type { ShipSpec, WreckId } from "@/lib/shipwreck/ships/types";
import type { BodyPose } from "@/lib/shipwreck/sim/track";
import { shipToThreeInto, type V3 } from "./cameraMath";
import {
  arcPlans,
  arcPoint,
  FIRE_COUNTS,
  FIREBOAT,
  FIREBOAT_AWAY_M,
  fireboatSideAway,
  fireboatSpots,
  fireLookFor,
  fireOutT,
  fireSpots,
  flameIntensity,
  hoseStrength,
  PIER_FIRE,
  smokeIntensity,
  smokeWet,
  spotLevel,
  windToThree,
  type ArcPlan,
  type FireSpot,
} from "./fireEffects";
import { pierLayout } from "./pierLayout";
import type { SceneRuntime } from "./runtime";

/**
 * The fire at Pier 88 (spec R14; README "The Normandie's night at Pier
 * 88"): flames over her burning decks (additive billboards), thick smoke
 * leaning with the north-west wind and steam where the water lands
 * (blended billboards), the hoses' arcs from the pier and the fireboats'
 * monitors (one ribbon mesh) while `SimFrame.hoseM3s` runs, the fireboats
 * on her river side, and the fire's glow (one point light). Four draws at
 * every tier (the counts are `FIRE_COUNTS`). The flames and smoke ride
 * with her pose (her list); the arcs leave world-fixed nozzles and land on
 * her decks wherever they are now. Animation runs on the wall clock (the
 * smoke does not race at ×60); what burns, how hard and the hoses come
 * from her story clock (`storyClockS`: shown time with no lapse).
 *
 * Her story picks the fire's look (`fireLookFor`): at Pier 88 the pier's
 * hoses play on her starboard side; out in Hong Kong harbour (the Queen
 * Elizabeth) fireboats lie on both sides, the fires start in several
 * places at once, burn on after the hoses stop, and each side's boats
 * back off as she heels toward them (`fireboatSideAway`): five draws.
 */

interface FireAtPierProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  /** Her scene's heading (true °): the wind's way. */
  headingDeg: number;
  /** Her wreck's story: the fire's look. */
  story: WreckId;
}

const BILLBOARD_VERTEX = /* glsl */ `
  attribute vec3 iPos;
  attribute vec4 iColor;
  attribute vec3 iSize;
  uniform float uStretch;
  varying vec2 vUv;
  varying vec4 vColor;
  varying float vSeed;
  void main() {
    vUv = uv;
    vColor = iColor;
    vSeed = iSize.z;
    vec4 mv = viewMatrix * vec4(iPos, 1.0);
    float c = cos(iSize.y);
    float s = sin(iSize.y);
    vec2 q = vec2(c * position.x - s * position.y, s * position.x + c * position.y);
    mv.xy += q * iSize.x * vec2(1.0, uStretch);
    gl_Position = projectionMatrix * mv;
  }
`;

/** A tongue of flame: hot core, narrowing up (additive). */
const FLAME_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec4 vColor;
  varying float vSeed;
  void main() {
    vec2 p = vUv - vec2(0.5, 0.36);
    p.x *= 1.0 + max(0.0, p.y) * 2.4;
    float r = length(p * vec2(2.3, 1.55));
    float a = 1.0 - smoothstep(0.3, 1.0, r);
    if (a <= 0.0) discard;
    float core = 1.0 - smoothstep(0.0, 0.5, r);
    vec3 col = vColor.rgb * a + vec3(1.0, 0.82, 0.45) * core * core * 1.4;
    gl_FragColor = vec4(col * vColor.a, 1.0);
  }
`;

/** A soft puff (blended): two overlapping discs, so it reads as a cloud. */
const SMOKE_FRAGMENT = /* glsl */ `
  varying vec2 vUv;
  varying vec4 vColor;
  varying float vSeed;
  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    vec2 off = vec2(cos(vSeed * 6.283), sin(vSeed * 6.283)) * 0.35;
    float d1 = clamp(1.0 - dot(p, p), 0.0, 1.0);
    vec2 q = (p - off) * 1.45;
    float d2 = clamp(1.0 - dot(q, q), 0.0, 1.0);
    float a = max(d1 * d1, d2 * d2 * 0.85);
    if (a <= 0.003) discard;
    gl_FragColor = vec4(vColor.rgb, vColor.a * a);
  }
`;

const ARC_VERTEX = /* glsl */ `
  attribute vec3 aTan;
  attribute vec4 aInfo;
  varying float vU;
  varying float vAcross;
  varying float vAlpha;
  varying float vSeed;
  void main() {
    vU = aInfo.x;
    vAcross = aInfo.y;
    vAlpha = aInfo.w;
    vSeed = fract(aInfo.z * 7.13);
    vec3 view = normalize(cameraPosition - position);
    vec3 side = cross(aTan, view);
    side = side / max(length(side), 0.0001);
    vec3 p = position + side * aInfo.y * aInfo.z * 0.5;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

const ARC_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uGlow;
  varying float vU;
  varying float vAcross;
  varying float vAlpha;
  varying float vSeed;
  void main() {
    float edge = 1.0 - smoothstep(0.35, 1.0, abs(vAcross));
    float s1 = 0.5 + 0.5 * sin(vU * 70.0 - uTime * 11.0 + vSeed * 20.0);
    float s2 = 0.5 + 0.5 * sin(vU * 23.0 - uTime * 6.0 + vAcross * 2.5 + vSeed * 9.0);
    float streak = mix(0.45, 1.0, s1 * s2);
    float a = vAlpha * edge * streak;
    if (a <= 0.003) discard;
    gl_FragColor = vec4(uColor + uGlow * (1.0 - vU * 0.4), a);
  }
`;

/** Her shaders, for the NaN guards (`shaderGuards.test.ts`). */
export const FIRE_GLSL = {
  billboardVertex: BILLBOARD_VERTEX,
  flameFragment: FLAME_FRAGMENT,
  smokeFragment: SMOKE_FRAGMENT,
  arcVertex: ARC_VERTEX,
  arcFragment: ARC_FRAGMENT,
} as const;

/** A billboard set: one instanced quad, `n` instances, its attributes. */
export function billboards(n: number) {
  const quad = new PlaneGeometry(1, 1);
  const geo = new InstancedBufferGeometry();
  geo.index = quad.index;
  geo.setAttribute("position", quad.getAttribute("position"));
  geo.setAttribute("uv", quad.getAttribute("uv"));
  const pos = new InstancedBufferAttribute(new Float32Array(n * 3), 3);
  const col = new InstancedBufferAttribute(new Float32Array(n * 4), 4);
  const size = new InstancedBufferAttribute(new Float32Array(n * 3), 3);
  for (const a of [pos, col, size]) a.setUsage(DynamicDrawUsage);
  geo.setAttribute("iPos", pos);
  geo.setAttribute("iColor", col);
  geo.setAttribute("iSize", size);
  geo.instanceCount = n;
  return { geo, pos, col, size, quad };
}

/** The arcs' ribbon: two vertices per point along each arc. */
export function arcRibbon(arcs: number, segments: number) {
  const verts = arcs * (segments + 1) * 2;
  const geo = new BufferGeometry();
  const pos = new BufferAttribute(new Float32Array(verts * 3), 3);
  const tan = new BufferAttribute(new Float32Array(verts * 3), 3);
  const info = new BufferAttribute(new Float32Array(verts * 4), 4);
  for (const a of [pos, tan, info]) a.setUsage(DynamicDrawUsage);
  geo.setAttribute("position", pos);
  geo.setAttribute("aTan", tan);
  geo.setAttribute("aInfo", info);
  const idx: number[] = [];
  for (let a = 0; a < arcs; a += 1)
    for (let j = 0; j < segments; j += 1) {
      const v = (a * (segments + 1) + j) * 2;
      idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
    }
  geo.setIndex(idx);
  return { geo, pos, tan, info };
}

/** The fireboats: low hulls, a white deckhouse, a monitor tower (level frame). */
function fireboatGeometry(spots: readonly { x: number; y: number }[]) {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const box = (
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    c: readonly [number, number, number]
  ) => {
    // Level (x, y, z) → three (x, z, −y); faces wound to face out.
    const P = (x: number, y: number, z: number) => pos.push(x, z, -y);
    const faces: [number, number, number][][] = [
      [
        [x0, y1, z0],
        [x1, y1, z0],
        [x1, y1, z1],
        [x0, y1, z1],
      ],
      [
        [x1, y0, z0],
        [x0, y0, z0],
        [x0, y0, z1],
        [x1, y0, z1],
      ],
      [
        [x1, y1, z0],
        [x1, y0, z0],
        [x1, y0, z1],
        [x1, y1, z1],
      ],
      [
        [x0, y0, z0],
        [x0, y1, z0],
        [x0, y1, z1],
        [x0, y0, z1],
      ],
      [
        [x0, y1, z1],
        [x1, y1, z1],
        [x1, y0, z1],
        [x0, y0, z1],
      ],
    ];
    for (const f of faces) {
      const base = pos.length / 3;
      for (const [x, y, z] of f) {
        P(x, y, z);
        col.push(c[0], c[1], c[2]);
      }
      idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
    }
  };
  // Ours: a 1930s New York fireboat's shape, red hull, white house.
  const HULL = [0.16, 0.025, 0.02] as const;
  const BOOT = [0.02, 0.02, 0.02] as const;
  const HOUSE = [0.55, 0.52, 0.46] as const;
  const TOWER = [0.2, 0.03, 0.025] as const;
  const L = FIREBOAT.lengthM;
  const B = FIREBOAT.beamM;
  for (const s of spots) {
    const x = s.x;
    const y = s.y;
    box(x - L / 2, x + L / 2 - 6, y - B / 2, y + B / 2, -1.5, 0.4, BOOT);
    box(x - L / 2, x + L / 2 - 6, y - B / 2, y + B / 2, 0.4, 2.2, HULL);
    // Her bow, narrower.
    box(x + L / 2 - 6, x + L / 2, y - B / 3, y + B / 3, -1.5, 2.6, HULL);
    box(x - 8, x + 6, y - B / 2 + 1, y + B / 2 - 1, 2.2, 5, HOUSE);
    box(x - 1, x + 1, y - 1, y + 1, 5, FIREBOAT.towerM, TOWER);
    box(x - 7, x - 5, y - 0.8, y + 0.8, 5, 8, TOWER);
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  geo.setAttribute("color", new BufferAttribute(new Float32Array(col), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function hash(a: number, b = 0): number {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function smooth(a: number, b: number, v: number): number {
  const u = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
}

/** The most fireboats any tier draws (their places do not move by tier). */
const MAX_BOATS = FIRE_COUNTS.high.fireboats;

export default function FireAtPier({
  store,
  runtime,
  spec,
  headingDeg,
  story,
}: FireAtPierProps) {
  const quality = useStore(store, (s) => s.quality);
  const reducedMotion = usePrefersReducedMotion();
  const counts = FIRE_COUNTS[quality];
  const look = fireLookFor(story);
  // At Pier 88 the pier's hoses; out in the harbour, fireboats both sides.
  const atPier = look === PIER_FIRE;
  // When the hoses stop, on her story clock (her spec's times are shown s).
  const outT = useMemo(() => storyClockS(spec, fireOutT(spec.hoses)), [spec]);
  const layout = useMemo(() => pierLayout(spec), [spec]);
  const boatSpots = useMemo(() => fireboatSpots(spec, MAX_BOATS), [spec]);
  const starboardSpots = useMemo(
    () => (atPier ? [] : fireboatSpots(spec, MAX_BOATS, -1)),
    [spec, atPier]
  );
  const spots = useMemo(
    () => fireSpots(spec, FIRE_COUNTS.high.flames, look),
    [spec, look]
  );
  const plans = useMemo(
    () =>
      arcPlans(
        spec,
        counts,
        atPier
          ? {
              apronY: layout.apronY,
              roofZ: layout.ridgeZ,
              deckZ: layout.deckZ,
            }
          : null
      ),
    [spec, counts, layout, atPier]
  );
  const wind = useMemo(
    () => windToThree(headingDeg, look.windFromDeg),
    [headingDeg, look]
  );

  // Materials: built once (a tier step rebuilds geometry, not programs).
  const mats = useMemo(() => {
    const flame = new ShaderMaterial({
      vertexShader: BILLBOARD_VERTEX,
      fragmentShader: FLAME_FRAGMENT,
      uniforms: { uStretch: { value: 1.7 } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const smoke = new ShaderMaterial({
      vertexShader: BILLBOARD_VERTEX,
      fragmentShader: SMOKE_FRAGMENT,
      uniforms: { uStretch: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
    });
    const arc = new ShaderMaterial({
      vertexShader: ARC_VERTEX,
      fragmentShader: ARC_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: [0.42, 0.47, 0.54] },
        uGlow: { value: [0, 0, 0] },
      },
    });
    const boat = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.7,
      metalness: 0.05,
    });
    return { flame, smoke, arc, boat };
  }, []);
  useEffect(
    () => () => {
      mats.flame.dispose();
      mats.smoke.dispose();
      mats.arc.dispose();
      mats.boat.dispose();
    },
    [mats]
  );

  const flames = useMemo(() => {
    const b = billboards(counts.flames);
    const m = new Mesh(b.geo, mats.flame);
    m.name = "fire-flames";
    m.frustumCulled = false;
    m.renderOrder = 3;
    return { ...b, m };
  }, [counts.flames, mats]);
  const smoke = useMemo(() => {
    const b = billboards(counts.smoke);
    const m = new Mesh(b.geo, mats.smoke);
    m.name = "fire-smoke";
    m.frustumCulled = false;
    m.renderOrder = 2;
    return {
      ...b,
      m,
      // Kept from frame to frame: last frame's order is nearly right.
      order: Int32Array.from({ length: counts.smoke }, (_, i) => i),
      depth: new Float32Array(counts.smoke),
      // Each puff's place, colour and size before the depth sort.
      px: new Float32Array(counts.smoke * 3),
      pc: new Float32Array(counts.smoke * 4),
      ps: new Float32Array(counts.smoke * 3),
    };
  }, [counts.smoke, mats]);
  const arcs = useMemo(() => {
    const r = arcRibbon(Math.max(1, plans.length), counts.arcSegments);
    const m = new Mesh(r.geo, mats.arc);
    m.name = "hose-arcs";
    m.frustumCulled = false;
    m.renderOrder = 2.5;
    return { ...r, m };
  }, [plans.length, counts.arcSegments, mats]);
  const boats = useMemo(() => {
    const geo = fireboatGeometry(boatSpots.slice(0, counts.fireboats));
    const m = new Mesh(geo, mats.boat);
    m.name = "fireboats";
    return { geo, m };
  }, [boatSpots, counts.fireboats, mats]);
  // Her starboard side's fireboats (out in the harbour only).
  const starboardBoats = useMemo(() => {
    if (starboardSpots.length === 0) return null;
    const geo = fireboatGeometry(starboardSpots.slice(0, counts.fireboats));
    const m = new Mesh(geo, mats.boat);
    m.name = "fireboats-starboard";
    return { geo, m };
  }, [starboardSpots, counts.fireboats, mats]);
  useEffect(
    () => () => {
      flames.geo.dispose();
      flames.quad.dispose();
    },
    [flames]
  );
  useEffect(
    () => () => {
      smoke.geo.dispose();
      smoke.quad.dispose();
    },
    [smoke]
  );
  useEffect(() => () => arcs.geo.dispose(), [arcs]);
  useEffect(() => () => boats.geo.dispose(), [boats]);
  useEffect(() => () => starboardBoats?.geo.dispose(), [starboardBoats]);

  // The fire's glow on her, the pier, the water and the smoke's underside.
  const glow = useMemo(() => {
    const l = new PointLight(0xff7a30, 0, 900, 1.3);
    l.name = "fire-glow";
    return l;
  }, []);

  const scratch = useMemo(
    () => ({
      p: [0, 0, 0] as V3,
      a: [0, 0, 0],
      b: [0, 0, 0],
      q: [0, 0, 0],
      r: [0, 0, 0],
      sp: [0, 0, 0] as [number, number, number],
      burning: new Int32Array(FIRE_COUNTS.high.flames),
    }),
    []
  );

  useFrame((state) => {
    const frame = runtime.frame;
    const s = store.getState();
    // Her story clock: the fire's timeline and her hoses' times are on it.
    const t = storyClockS(spec, s.t);
    const wall = state.clock.elapsedTime * (reducedMotion ? 0.5 : 1);
    const flame = frame ? flameIntensity(t, outT, look) : 0;
    const smokeK = frame ? smokeIntensity(t, outT, look) : 0;
    const breakX = s.track?.breakX ?? null;
    const bodies = frame?.bodies ?? [];
    const bodyAt = (x: number): BodyPose | null => {
      if (bodies.length === 0) return null;
      if (bodies.length === 1 || breakX === null) return bodies[0];
      const part = x > breakX ? "bow" : "stern";
      return bodies.find((b) => b.part === part) ?? bodies[0];
    };
    const cam = state.camera.position;
    const { p, sp } = scratch;

    // --- Flames: one per spot, while it burns.
    let lit = 0;
    let cx = 0;
    let cy = 0;
    let cz = 0;
    let cw = 0;
    const fPos = flames.pos.array as Float32Array;
    const fCol = flames.col.array as Float32Array;
    const fSize = flames.size.array as Float32Array;
    for (let i = 0; i < counts.flames; i += 1) {
      const spot: FireSpot = spots[i];
      const lv = flame > 0 ? spotLevel(spot, t, outT, look) : 0;
      const body = bodyAt(spot.x);
      if (lv <= 0.01 || !body) {
        fSize[i * 3] = 0;
        fCol[i * 4 + 3] = 0;
        continue;
      }
      scratch.burning[lit] = i;
      lit += 1;
      const life = 0.8 + 0.7 * hash(i, 21);
      const ph = (wall / life + hash(i, 22)) % 1;
      sp[0] = spot.x + (hash(i, 23) - 0.5) * 2;
      sp[1] = spot.y;
      sp[2] = spot.z;
      shipToThreeInto(body, sp, p);
      cx += p[0] * lv;
      cy += p[1] * lv;
      cz += p[2] * lv;
      cw += lv;
      const rise = ph * (3 + 8 * lv);
      fPos[i * 3] = p[0] + wind[0] * ph * 3 + (hash(i, 27) - 0.5) * 2;
      fPos[i * 3 + 1] = p[1] + 1.5 + rise;
      fPos[i * 3 + 2] = p[2] + wind[1] * ph * 3 + (hash(i, 28) - 0.5) * 2;
      fSize[i * 3] =
        (3.5 + 7 * lv) * (1 - 0.5 * ph) * (0.7 + 0.6 * hash(i, 24));
      fSize[i * 3 + 1] = (hash(i, 25) - 0.5) * 0.4;
      fSize[i * 3 + 2] = hash(i, 26);
      fCol[i * 4] = 2.0;
      fCol[i * 4 + 1] = 0.72 - 0.5 * ph;
      fCol[i * 4 + 2] = 0.14 - 0.12 * ph;
      fCol[i * 4 + 3] = lv * Math.pow(Math.sin(Math.PI * ph), 0.6) * 0.34;
    }
    flames.m.visible = lit > 0;
    flames.pos.needsUpdate = true;
    flames.col.needsUpdate = true;
    flames.size.needsUpdate = true;

    // The glow over what burns, flickering gently (slow: no strobe).
    if (cw > 0) {
      glow.position.set(cx / cw, cy / cw + 12, cz / cw);
      const flick =
        0.93 + 0.05 * Math.sin(wall * 7.1) + 0.02 * Math.sin(wall * 13.7);
      glow.intensity = flame * 520 * flick;
    } else glow.intensity = 0;

    // --- Smoke from what burns (or burnt), and steam where water lands.
    const n = counts.smoke;
    const nSteam = counts.steam;
    const wet = smokeWet(t, look);
    // The fire lights its smoke from below: strongly at night, faintly
    // by day (a story with days and nights, `runtime.days`).
    const glowK = runtime.days ? 0.25 + 0.75 * (1 - runtime.days.day) : 1;
    // Spots that have caught (after the fire is out: every one that did).
    let caught = lit;
    if (caught === 0 && smokeK > 0)
      for (let i = 0; i < counts.flames; i += 1)
        if (spots[i].startT <= t && caught < scratch.burning.length) {
          scratch.burning[caught] = i;
          caught += 1;
        }
    let shown = 0;
    for (let i = 0; i < n - nSteam; i += 1) {
      const life = 40 + 24 * hash(i, 31);
      const clock = wall + hash(i, 32) * life;
      const ph = (clock / life) % 1;
      const cycle = Math.floor(clock / life);
      const k = i * 3;
      if (smokeK <= 0 || caught === 0) {
        smoke.ps[k] = 0;
        smoke.pc[i * 4 + 3] = 0;
        continue;
      }
      const spot = spots[scratch.burning[Math.floor(hash(i, cycle) * caught)]];
      const body = bodyAt(spot.x);
      if (!body) {
        smoke.ps[k] = 0;
        smoke.pc[i * 4 + 3] = 0;
        continue;
      }
      sp[0] = spot.x;
      sp[1] = spot.y * 0.6;
      sp[2] = spot.z + 3;
      shipToThreeInto(body, sp, p);
      const age = ph * life;
      const spread = (hash(i, 33) - 0.5) * age * 1.4;
      const rise = look.smokeRiseMs * age * (1 - 0.3 * ph);
      smoke.px[k] = p[0] + wind[0] * look.smokeDriftMs * age - wind[1] * spread;
      smoke.px[k + 1] = p[1] + 4 + rise;
      smoke.px[k + 2] =
        p[2] + wind[1] * look.smokeDriftMs * age + wind[0] * spread;
      smoke.ps[k] = (14 + age * 2) * (0.8 + 0.4 * hash(i, 34));
      smoke.ps[k + 1] = hash(i, 35) * 6.283 + age * 0.03;
      smoke.ps[k + 2] = hash(i, 36);
      // Black-brown while it burns, greyer once wet; lit orange from below
      // by the fire, a little warm grey from the city's glow.
      const under = flame * Math.pow(1 - ph, 4) * 0.55 * glowK;
      const base = 0.008 + 0.07 * wet;
      smoke.pc[i * 4] = base + 0.008 + 0.9 * under;
      smoke.pc[i * 4 + 1] = base + 0.006 + 0.28 * under;
      smoke.pc[i * 4 + 2] = base + 0.006 + 0.06 * under;
      smoke.pc[i * 4 + 3] =
        smokeK * 0.92 * smooth(0, 0.04, ph) * Math.pow(1 - ph, 0.9);
      shown += 1;
    }
    // Steam: each arc's landing, while its hose runs.
    for (let j = 0; j < nSteam; j += 1) {
      const i = n - nSteam + j;
      const k = i * 3;
      const plan: ArcPlan | undefined = plans[j % Math.max(1, plans.length)];
      const strength = plan
        ? hoseStrength(frame?.hoseM3s, spec.hoses, plan.hose)
        : 0;
      const body = plan ? bodyAt(plan.aim[0]) : null;
      if (!plan || strength <= 0 || !body) {
        smoke.ps[k] = 0;
        smoke.pc[i * 4 + 3] = 0;
        continue;
      }
      const life = 6 + 4 * hash(j, 41);
      const ph = ((wall + hash(j, 42) * life) / life) % 1;
      const age = ph * life;
      shipToThreeInto(body, plan.aim, p);
      smoke.px[k] = p[0] + wind[0] * age * 2 + (hash(j, 43) - 0.5) * 6;
      smoke.px[k + 1] = p[1] + 1 + age * 2.4;
      smoke.px[k + 2] = p[2] + wind[1] * age * 2 + (hash(j, 44) - 0.5) * 6;
      smoke.ps[k] = 4 + age * 1.8;
      smoke.ps[k + 1] = hash(j, 45) * 6.283;
      smoke.ps[k + 2] = hash(j, 46);
      const warm = flame * 0.35;
      smoke.pc[i * 4] = 0.22 + warm;
      smoke.pc[i * 4 + 1] = 0.22 + warm * 0.45;
      smoke.pc[i * 4 + 2] = 0.24 + warm * 0.1;
      smoke.pc[i * 4 + 3] =
        Math.min(1, strength) * 0.32 * smooth(0, 0.1, ph) * (1 - ph);
      shown += 1;
    }
    smoke.m.visible = shown > 0;
    if (shown > 0) {
      // Far to near, so the blended puffs stack right.
      for (let i = 0; i < n; i += 1) {
        const dx = smoke.px[i * 3] - cam.x;
        const dy = smoke.px[i * 3 + 1] - cam.y;
        const dz = smoke.px[i * 3 + 2] - cam.z;
        smoke.depth[i] = dx * dx + dy * dy + dz * dz;
      }
      // Insertion sort in place (about a hundred, nearly sorted frame to
      // frame): no allocation.
      const order = smoke.order;
      for (let i = 1; i < n; i += 1) {
        const v = order[i];
        const d = smoke.depth[v];
        let j = i - 1;
        while (j >= 0 && smoke.depth[order[j]] < d) {
          order[j + 1] = order[j];
          j -= 1;
        }
        order[j + 1] = v;
      }
      const sPos = smoke.pos.array as Float32Array;
      const sCol = smoke.col.array as Float32Array;
      const sSize = smoke.size.array as Float32Array;
      for (let o = 0; o < n; o += 1) {
        const i = order[o];
        sPos[o * 3] = smoke.px[i * 3];
        sPos[o * 3 + 1] = smoke.px[i * 3 + 1];
        sPos[o * 3 + 2] = smoke.px[i * 3 + 2];
        sSize[o * 3] = smoke.ps[i * 3];
        sSize[o * 3 + 1] = smoke.ps[i * 3 + 1];
        sSize[o * 3 + 2] = smoke.ps[i * 3 + 2];
        sCol[o * 4] = smoke.pc[i * 4];
        sCol[o * 4 + 1] = smoke.pc[i * 4 + 1];
        sCol[o * 4 + 2] = smoke.pc[i * 4 + 2];
        sCol[o * 4 + 3] = smoke.pc[i * 4 + 3];
      }
      smoke.pos.needsUpdate = true;
      smoke.col.needsUpdate = true;
      smoke.size.needsUpdate = true;
    }

    // --- The fireboats back off once the hoses stop (into the slip at
    // Pier 88), or, in the open harbour, sooner from a side she heels
    // toward.
    const listDeg = frame?.listDeg ?? 0;
    const away = fireboatSideAway(t, outT, listDeg, 1, look);
    boats.m.position.z = -away;
    // Gone once they have backed off.
    boats.m.visible = away < FIREBOAT_AWAY_M - 1;
    const awayS = fireboatSideAway(t, outT, listDeg, -1, look);
    if (starboardBoats) {
      starboardBoats.m.position.z = awayS;
      starboardBoats.m.visible = awayS < FIREBOAT_AWAY_M - 1;
    }

    // --- The arcs, while their hoses run.
    const S = counts.arcSegments;
    const aPos = arcs.pos.array as Float32Array;
    const aTan = arcs.tan.array as Float32Array;
    const aInfo = arcs.info.array as Float32Array;
    let active = 0;
    for (const plan of plans) {
      const strength = hoseStrength(frame?.hoseM3s, spec.hoses, plan.hose);
      const body = bodyAt(plan.aim[0]);
      if (strength <= 0 || !body) continue;
      // The nozzle (world-fixed; a fireboat's moves out with her).
      const a = scratch.a;
      const fromY =
        plan.from[1] +
        (plan.boatSide === 1 ? away : plan.boatSide === -1 ? -awayS : 0);
      a[0] = plan.from[0];
      a[1] = plan.from[2];
      a[2] = -fromY;
      const b = shipToThreeInto(body, plan.aim, scratch.b as V3);
      // A jet wavers a little.
      const sway = Math.sin(wall * (0.7 + plan.seed) + plan.seed * 9) * 1.2;
      b[0] += sway;
      b[2] += sway * 0.6;
      const lift = plan.boat !== null ? 5 : 3;
      const w = (0.8 + 0.6 * plan.seed) * (0.6 + 0.4 * Math.min(1.5, strength));
      const alpha = 0.65 * Math.min(1, strength);
      for (let j = 0; j <= S; j += 1) {
        const u = j / S;
        const q = arcPoint(a, b, lift, u, scratch.q);
        const r = arcPoint(a, b, lift, Math.min(1, u + 0.02), scratch.r);
        const r0 =
          u + 0.02 > 1 ? arcPoint(a, b, lift, u - 0.02, scratch.p) : null;
        let tx = r[0] - q[0];
        let ty = r[1] - q[1];
        let tz = r[2] - q[2];
        if (r0) {
          tx = q[0] - r0[0];
          ty = q[1] - r0[1];
          tz = q[2] - r0[2];
        }
        const tl = Math.hypot(tx, ty, tz) || 1;
        // Wider as the jet breaks up toward the end; fainter at the nozzle.
        const width = w * (0.6 + 2.4 * u * u);
        const fade = smooth(0, 0.06, u) * (1 - 0.35 * u);
        for (let side = 0; side < 2; side += 1) {
          const v = ((active * (S + 1) + j) * 2 + side) | 0;
          aPos[v * 3] = q[0];
          aPos[v * 3 + 1] = q[1];
          aPos[v * 3 + 2] = q[2];
          aTan[v * 3] = tx / tl;
          aTan[v * 3 + 1] = ty / tl;
          aTan[v * 3 + 2] = tz / tl;
          aInfo[v * 4] = u;
          aInfo[v * 4 + 1] = side === 0 ? -1 : 1;
          aInfo[v * 4 + 2] = width;
          aInfo[v * 4 + 3] = alpha * fade;
        }
      }
      active += 1;
    }
    arcs.m.visible = active > 0;
    if (active > 0) {
      arcs.geo.setDrawRange(0, active * S * 6);
      arcs.pos.needsUpdate = true;
      arcs.tan.needsUpdate = true;
      arcs.info.needsUpdate = true;
      const u = mats.arc.uniforms;
      u.uTime.value = wall;
      // Lit by the fire (orange) over the lamps' cool white.
      const g = u.uGlow.value as number[];
      g[0] = 0.55 * flame;
      g[1] = 0.2 * flame;
      g[2] = 0.05 * flame;
    }
  }, -1.5);

  return (
    <>
      <primitive object={smoke.m} />
      <primitive object={flames.m} />
      <primitive object={arcs.m} />
      <primitive object={boats.m} />
      {starboardBoats && <primitive object={starboardBoats.m} />}
      <primitive object={glow} />
    </>
  );
}
