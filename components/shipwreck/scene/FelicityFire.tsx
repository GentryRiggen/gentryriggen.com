"use client";
/* eslint-disable react-hooks/immutability -- three.js objects and the scene runtime are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { useStore } from "zustand";
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  NormalBlending,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  SRGBColorSpace,
  ShaderMaterial,
} from "three";
import usePrefersReducedMotion from "@/components/game-kit/usePrefersReducedMotion";
import { createHullSurface } from "@/components/shipwreck/model/hullSurface";
import {
  felicityShell,
  KNUCKLE_Z,
  SHELL_P,
} from "@/components/shipwreck/model/felicityShape";
import { applyBodyPose } from "@/components/shipwreck/model/pose";
import {
  alarmLevel,
  FIRE_DECKS,
  fireState,
} from "@/lib/shipwreck/felicity/fireState";
import type { PlaybackStore, QualityTier } from "@/lib/shipwreck/playback";
import { storyClockS } from "@/lib/shipwreck/ships/clockLapse";
import {
  FELICITY_DECK_Z,
  FELICITY_TOP_Z,
  FELICITY_TOW,
} from "@/lib/shipwreck/ships/felicity";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { shipToThreeInto, type V3 } from "./cameraMath";
import { arcRibbon, billboards, FIRE_GLSL } from "./FireAtPier";
import { arcPoint } from "./fireEffects";
import { fireVents, rand } from "./felicityLayout";
import type { SceneRuntime } from "./runtime";
import {
  createTowState,
  TUG_LEAD,
  TUG_STERN,
  towStateInto,
  type TowTimes,
} from "./towMotion";
import { towHullOf } from "./Tugs";

/**
 * Her fire seen from outside: the scorch spreading over her paint, flames
 * at her vents, the smoke on the wind, hazard lights blinking in her
 * openings, comic HONK!s and POP!s, and the salvors' tugs' water on her.
 * Six draws. What burns comes from her story clock (`fireState`);
 * flicker and drift run on the wall clock. Reduced motion: nothing
 * flickers, blinks or bounces.
 */

const COUNTS: Record<
  QualityTier,
  { flames: number; smoke: number; words: number }
> = {
  high: { flames: 64, smoke: 110, words: 12 },
  medium: { flames: 44, smoke: 72, words: 10 },
  low: { flames: 26, smoke: 40, words: 7 },
};

// ---------------------------------------------------------------------------
// The scorch: her shell again, a hand's breadth off her paint.

const SCORCH_VERTEX = /* glsl */ `
  attribute float aDeck;
  uniform float uHeat[${FIRE_DECKS}];
  uniform float uBurnt[${FIRE_DECKS}];
  varying float vHeat;
  varying float vBurnt;
  varying vec3 vP;
  varying vec3 vN;
  void main() {
    int a = int(floor(aDeck));
    int b = min(a + 1, ${FIRE_DECKS - 1});
    float f = fract(aDeck);
    vHeat = mix(uHeat[a], uHeat[b], f);
    vBurnt = mix(uBurnt[a], uBurnt[b], f);
    vP = position;
    vN = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const SCORCH_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uLight;
  varying float vHeat;
  varying float vBurnt;
  varying vec3 vP;
  varying vec3 vN;
  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }
  void main() {
    vec2 q = vec2(vP.x + vP.z * 0.7, vP.y);
    // Big blotches, then streaks running up from where the heat got out.
    float n = noise(q * vec2(0.055, 0.09)) * 0.55
      + noise(q * vec2(0.22, 0.12)) * 0.3
      + noise(q * vec2(0.9, 0.25)) * 0.15;
    float far = abs(vP.x - 12.0) / 110.0;
    float s = vBurnt * 1.35 - n * 0.75 - far * 0.45;
    float a = smoothstep(0.0, 0.3, s);
    float deep = smoothstep(0.15, 0.6, s);
    vec3 rust = mix(vec3(0.34, 0.17, 0.08), vec3(0.2, 0.12, 0.075), noise(q * 0.35));
    vec3 ash = vec3(0.036, 0.032, 0.03);
    vec3 pale = vec3(0.3, 0.28, 0.25);
    vec3 col = mix(rust, ash, deep);
    // Ash-pale where the paint burned right off: ragged upright streaks.
    float bare = noise(q * vec2(0.42, 0.07) + 9.0) * 0.5
      + noise(q * vec2(1.3, 0.16) + 3.0) * 0.3 + noise(q * 0.9) * 0.2;
    col = mix(col, pale, smoothstep(0.52, 0.8, bare) * deep * 0.5);
    float lit = 0.55 + 0.35 * max(0.0, vN.y) + 0.25 * max(0.0, dot(vN, normalize(vec3(0.4, 0.5, 0.7))));
    col *= lit * uLight;
    // Plates glowing where it burns hardest: patches a few metres over,
    // crackled, each framed by its darker seams.
    vec2 w = q * vec2(0.28, 0.42) + vec2(noise(q * 0.6) * 1.4, -uTime * 0.16);
    float g = noise(q * vec2(0.045, 0.1) + vec2(uTime * 0.02, 4.0)) * 0.55
      + noise(w) * 0.3 + noise(w * 2.7 + 5.0) * 0.15;
    float ember = smoothstep(0.52, 0.8, g) * vHeat * a;
    vec2 seam = abs(fract(q * vec2(0.17, 0.34)) - 0.5);
    ember *= 1.0 - 0.45 * smoothstep(0.46, 0.49, max(seam.x, seam.y));
    col += mix(vec3(0.85, 0.1, 0.015), vec3(1.9, 0.75, 0.16), ember) * ember;
    float alpha = a * 0.95;
    if (alpha < 0.01) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

function deckOf(z: number): number {
  for (let i = FELICITY_DECK_Z.length - 1; i >= 0; i -= 1)
    if (z >= FELICITY_DECK_Z[i]) {
      const top = FELICITY_DECK_Z[i + 1] ?? FELICITY_TOP_Z + 0.01;
      return Math.min(
        FIRE_DECKS - 1,
        i + (z - FELICITY_DECK_Z[i]) / (top - FELICITY_DECK_Z[i])
      );
    }
  return 0;
}

/** Her sides, transom and top deck, 0.12 m out (three axes, ship frame). */
function scorchGeometry(spec: ShipSpec): BufferGeometry {
  const hull = createHullSurface(spec);
  const shell = felicityShell(hull, spec.beam);
  const pos: number[] = [];
  const nor: number[] = [];
  const deck: number[] = [];
  const idx: number[] = [];
  const OUT = 0.14;
  const put = (p: V3, n: readonly number[]) => {
    pos.push(p[0] + n[0] * OUT, p[2] + n[2] * OUT, -(p[1] + n[1] * OUT));
    nor.push(n[0], n[2], -n[1]);
    deck.push(deckOf(p[2]));
    return pos.length / 3 - 1;
  };
  const grid = (rows: number[][]) => {
    for (let i = 0; i < rows.length - 1; i += 1)
      for (let j = 0; j < rows[i].length - 1; j += 1)
        idx.push(
          rows[i][j],
          rows[i + 1][j],
          rows[i][j + 1],
          rows[i + 1][j],
          rows[i + 1][j + 1],
          rows[i][j + 1]
        );
  };
  const zs = [17, 19.2, 21.5, 24.6, 27.4, KNUCKLE_Z, 32.5, FELICITY_TOP_Z];
  for (const s of [1, -1] as const)
    grid(
      SHELL_P.map((p) => {
        const foot = hull.zTop(shell.point(p, 0)[0]) + 0.1;
        return [foot, 15, ...zs].map((z) => {
          const a = shell.point(p, z);
          const n = shell.normal(p, z);
          return put([a[0], s * a[1], a[2]], [n[0], s * n[1], n[2]]);
        });
      })
    );
  grid(
    [-1, -0.5, 0, 0.5, 1].map((k) =>
      [13.5, ...zs].map((z) => {
        const a = shell.point(0, z);
        return put([a[0], k * a[1], z], [-1, 0, 0]);
      })
    )
  );
  // Her top deck, over its plate.
  grid(
    SHELL_P.map((p) => {
      const a = shell.point(p, FELICITY_TOP_Z);
      return [-1, -0.5, 0, 0.5, 1].map((k) =>
        put([a[0], k * a[1], FELICITY_TOP_Z], [0, 0, 1])
      );
    })
  );
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new BufferAttribute(new Float32Array(nor), 3));
  g.setAttribute("aDeck", new BufferAttribute(new Float32Array(deck), 1));
  g.setIndex(idx);
  return g;
}

// ---------------------------------------------------------------------------
// The comic words: an atlas of five, one instanced quad each.

const WORDS = [
  ["HONK!", "#ffd21f", "#b3121d"],
  ["BEEP BEEP!", "#ffffff", "#1c5fb8"],
  ["WEE-OO!", "#7ff0ff", "#5a1d8c"],
  ["POP!", "#ff8a1c", "#5b1408"],
  ["SIZZLE!", "#ffe9a8", "#a33a08"],
] as const;
/** The words from here on are the fire's, not the alarms'. */
const FIRST_HOT_WORD = 3;

function wordAtlas(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128 * WORDS.length;
  const g = c.getContext("2d");
  if (!g) return null;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  g.font = "900 92px 'Arial Black', 'Arial Rounded MT Bold', Arial, sans-serif";
  WORDS.forEach(([word, fill, edge], i) => {
    const y = i * 128 + 66;
    g.lineWidth = 26;
    g.strokeStyle = edge;
    g.strokeText(word, 256, y, 470);
    g.fillStyle = fill;
    g.fillText(word, 256, y, 470);
  });
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const WORD_VERTEX = /* glsl */ `
  attribute vec3 iPos;
  attribute vec4 iWord;
  varying vec2 vUv;
  varying float vA;
  void main() {
    // iWord: which word, its size, its tilt, how solid.
    vUv = vec2(uv.x, 1.0 - (iWord.x + 1.0 - uv.y) / ${WORDS.length.toFixed(1)});
    vA = iWord.w;
    vec4 mv = modelViewMatrix * vec4(iPos, 1.0);
    float grow = clamp(-mv.z / 190.0, 0.7, 2.4) * iWord.y;
    float c = cos(iWord.z);
    float s = sin(iWord.z);
    vec2 q = vec2(position.x * 30.0, position.y * 7.5);
    mv.xy += vec2(c * q.x - s * q.y, s * q.x + c * q.y) * grow;
    gl_Position = projectionMatrix * mv;
  }
`;
const WORD_FRAGMENT = /* glsl */ `
  uniform sampler2D uMap;
  varying vec2 vUv;
  varying float vA;
  void main() {
    vec4 t = texture2D(uMap, vUv);
    float a = t.a * vA;
    if (a < 0.02) discard;
    gl_FragColor = vec4(t.rgb, a);
  }
`;

// ---------------------------------------------------------------------------
// Hazard lights in her openings.

const LIGHT_VERTEX = /* glsl */ `
  attribute float aSeed;
  uniform float uTime;
  uniform float uAlarm;
  uniform float uScale;
  varying float vA;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float beat = step(0.5, fract(uTime * (1.2 + aSeed * 0.9) + aSeed * 9.0));
    vA = step(aSeed, uAlarm) * beat;
    gl_PointSize = vA > 0.0 ? clamp(2.6 * uScale / max(1.0, -mv.z), 3.0, 60.0) : 0.0;
  }
`;
const LIGHT_FRAGMENT = /* glsl */ `
  varying float vA;
  void main() {
    float r = length(gl_PointCoord * 2.0 - 1.0);
    float a = exp(-r * r * 3.5) * vA;
    if (a < 0.02) discard;
    gl_FragColor = vec4(vec3(2.4, 1.1, 0.15) * a, 1.0);
  }
`;

/** The tugs' jets: two from each of the two tugs. */
const JETS: readonly { tug: number; aim: V3; seed: number }[] = [
  { tug: TUG_LEAD, aim: [34, -10, 34], seed: 0.2 },
  { tug: TUG_LEAD, aim: [12, -15, 28], seed: 0.7 },
  { tug: TUG_STERN, aim: [-14, -10, 34], seed: 0.4 },
  { tug: TUG_STERN, aim: [-40, -15, 27], seed: 0.9 },
];
const JET_SEGMENTS = 22;
/** The wind at her (m/s, three axes): a westerly, so from over her bow as
 *  she first lay, carrying the smoke east. */
const WIND: V3 = [-5.2, 0, -1.6];

const smooth01 = (v: number) => {
  const u = Math.min(1, Math.max(0, v));
  return u * u * (3 - 2 * u);
};

interface FelicityFireProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  times: TowTimes;
}

export default function FelicityFire({
  store,
  runtime,
  spec,
  times,
}: FelicityFireProps) {
  const reducedMotion = usePrefersReducedMotion();
  const quality = useStore(store, (s) => s.quality);
  const n = COUNTS[quality];
  const vents = useMemo(() => fireVents(spec), [spec]);
  const alongVents = useMemo(
    () => [...vents].sort((p, q) => p.x - q.x),
    [vents]
  );
  const hull = useMemo(() => towHullOf(spec), [spec]);

  const parts = useMemo(() => {
    const group = new Group();
    group.name = "felicity-fire";
    // The scorch (her own hull only).
    const scorchGeo = spec.id === "felicity" ? scorchGeometry(spec) : null;
    const scorchMat = new ShaderMaterial({
      vertexShader: SCORCH_VERTEX,
      fragmentShader: SCORCH_FRAGMENT,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: {
        uHeat: { value: new Array<number>(FIRE_DECKS).fill(0) },
        uBurnt: { value: new Array<number>(FIRE_DECKS).fill(0) },
        uTime: { value: 0 },
        uLight: { value: 1 },
      },
    });
    const scorch = scorchGeo ? new Mesh(scorchGeo, scorchMat) : null;
    if (scorch) {
      scorch.name = "felicity-scorch";
      scorch.frustumCulled = false;
      scorch.renderOrder = 1;
      group.add(scorch);
    }
    // Hazard lights: four to an opening in her side.
    const spots = vents.filter((v) => v.out !== 0);
    const lp = new Float32Array(spots.length * 4 * 3);
    const ls = new Float32Array(spots.length * 4);
    spots.forEach((v, i) => {
      for (let k = 0; k < 4; k += 1) {
        const j = i * 4 + k;
        lp.set(
          [
            v.x + (k - 1.5) * 1.7,
            v.z + (rand(j, 1) - 0.5) * 0.7,
            -(v.y + v.out * 0.3),
          ],
          j * 3
        );
        ls[j] = rand(j, 2);
      }
    });
    const lightGeo = new BufferGeometry();
    lightGeo.setAttribute("position", new BufferAttribute(lp, 3));
    lightGeo.setAttribute("aSeed", new BufferAttribute(ls, 1));
    const lightMat = new ShaderMaterial({
      vertexShader: LIGHT_VERTEX,
      fragmentShader: LIGHT_FRAGMENT,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAlarm: { value: 0 },
        uScale: { value: 600 },
      },
    });
    const lights = new Points(lightGeo, lightMat);
    lights.name = "felicity-hazards";
    lights.frustumCulled = false;
    lights.renderOrder = 3;
    group.add(lights);
    // The words.
    const atlas = wordAtlas();
    const quad = new PlaneGeometry(1, 1);
    const wordGeo = new InstancedBufferGeometry();
    wordGeo.index = quad.index;
    wordGeo.setAttribute("position", quad.getAttribute("position"));
    wordGeo.setAttribute("uv", quad.getAttribute("uv"));
    const wPos = new InstancedBufferAttribute(new Float32Array(n.words * 3), 3);
    const wWord = new InstancedBufferAttribute(
      new Float32Array(n.words * 4),
      4
    );
    wordGeo.setAttribute("iPos", wPos);
    wordGeo.setAttribute("iWord", wWord);
    wordGeo.instanceCount = n.words;
    const wordMat = new ShaderMaterial({
      vertexShader: WORD_VERTEX,
      fragmentShader: WORD_FRAGMENT,
      transparent: true,
      depthWrite: false,
      uniforms: { uMap: { value: atlas } },
    });
    const words = new Mesh(wordGeo, wordMat);
    words.name = "felicity-words";
    words.frustumCulled = false;
    words.renderOrder = 9;
    group.add(words);
    // In the world: flames, smoke, the jets.
    const flameB = billboards(n.flames);
    const flameMat = new ShaderMaterial({
      vertexShader: FIRE_GLSL.billboardVertex,
      // (Out in the open here: its foot fades before its square ends.)
      fragmentShader: FIRE_GLSL.flameFragment.replace(
        "float a = 1.0 - smoothstep(0.3, 1.0, r);",
        "float a = (1.0 - smoothstep(0.3, 1.0, r)) * smoothstep(0.02, 0.26, vUv.y);"
      ),
      uniforms: { uStretch: { value: 1.7 } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    });
    const flames = new Mesh(flameB.geo, flameMat);
    flames.name = "felicity-flames";
    flames.frustumCulled = false;
    flames.renderOrder = 5;
    const smokeB = billboards(n.smoke);
    const smokeMat = new ShaderMaterial({
      vertexShader: FIRE_GLSL.billboardVertex,
      fragmentShader: FIRE_GLSL.smokeFragment,
      uniforms: { uStretch: { value: 1 } },
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
    });
    const smoke = new Mesh(smokeB.geo, smokeMat);
    smoke.name = "felicity-smoke";
    smoke.frustumCulled = false;
    smoke.renderOrder = 6;
    const jets = arcRibbon(JETS.length, JET_SEGMENTS);
    const jetMat = new ShaderMaterial({
      vertexShader: FIRE_GLSL.arcVertex,
      fragmentShader: FIRE_GLSL.arcFragment,
      transparent: true,
      depthWrite: false,
      side: DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: [0.88, 0.94, 1] },
        uGlow: { value: [0, 0, 0] },
      },
    });
    const jet = new Mesh(jets.geo, jetMat);
    jet.name = "felicity-jets";
    jet.frustumCulled = false;
    jet.renderOrder = 7;
    return {
      group,
      scorch,
      scorchGeo,
      scorchMat,
      lightGeo,
      lightMat,
      atlas,
      quad,
      wordGeo,
      wordMat,
      words,
      wPos,
      wWord,
      flameB,
      flameMat,
      flames,
      smokeB,
      smokeMat,
      smoke,
      jets,
      jetMat,
      jet,
      order: Int32Array.from({ length: n.smoke }, (_, i) => i),
      depth: new Float32Array(n.smoke),
      px: new Float32Array(n.smoke * 3),
      pc: new Float32Array(n.smoke * 4),
      ps: new Float32Array(n.smoke * 3),
      tow: createTowState(),
      a: [0, 0, 0] as V3,
      b: [0, 0, 0] as V3,
      q: [0, 0, 0],
      r: [0, 0, 0],
      sp: [0, 0, 0] as [number, number, number],
    };
  }, [spec, vents, n]);

  useEffect(() => {
    const list = runtime.noMirror;
    const all = [parts.group, parts.smoke, parts.flames, parts.jet];
    list.push(...all);
    return () => {
      for (const o of all) {
        const i = list.indexOf(o);
        if (i >= 0) list.splice(i, 1);
      }
      parts.scorchGeo?.dispose();
      parts.scorchMat.dispose();
      parts.lightGeo.dispose();
      parts.lightMat.dispose();
      parts.atlas?.dispose();
      parts.quad.dispose();
      parts.wordGeo.dispose();
      parts.wordMat.dispose();
      for (const b of [parts.flameB, parts.smokeB]) {
        b.geo.dispose();
        b.quad.dispose();
      }
      parts.flameMat.dispose();
      parts.smokeMat.dispose();
      parts.jets.geo.dispose();
      parts.jetMat.dispose();
    };
  }, [parts, runtime]);

  useFrame((state) => {
    const s = store.getState();
    const body = runtime.frame?.bodies[0];
    const shown = Boolean(body) && !runtime.dive;
    parts.group.visible = shown;
    if (!shown || !body) {
      parts.flames.visible = parts.smoke.visible = parts.jet.visible = false;
      return;
    }
    applyBodyPose(parts.group, body);
    const t = s.t;
    const clock = storyClockS(spec, t);
    const fire = fireState(clock, spec);
    const alarm = alarmLevel(clock, spec);
    const wall = reducedMotion ? 0 : state.clock.elapsedTime;
    const light = runtime.days ? runtime.days.white : 1;
    let heat = 0;
    let burnt = 0;
    for (let i = 0; i < FIRE_DECKS; i += 1) {
      heat += fire.decks[i] / FIRE_DECKS;
      burnt += fire.burnt[i] / FIRE_DECKS;
    }

    if (parts.scorch) {
      parts.scorch.visible = !s.xray && burnt > 0.002;
      const u = parts.scorchMat.uniforms;
      u.uHeat.value = fire.decks;
      u.uBurnt.value = fire.burnt;
      u.uTime.value = wall;
      u.uLight.value = 0.12 + 0.88 * light;
    }
    const lu = parts.lightMat.uniforms;
    lu.uTime.value = wall;
    // A flooded deck's alarms are done: none once she lies far over.
    lu.uAlarm.value = alarm;
    const cam = state.camera as PerspectiveCamera;
    lu.uScale.value =
      (state.size.height * state.viewport.dpr) /
      (2 * Math.tan(((cam.fov ?? 42) * Math.PI) / 360));

    // The words: each pops up at an opening, hangs, and fades.
    const hot = fire.flames * 0.75;
    parts.words.visible = Math.max(alarm, hot) > 0.03;
    if (parts.words.visible) {
      const W = parts.wWord.array as Float32Array;
      const P = parts.wPos.array as Float32Array;
      for (let i = 0; i < n.words; i += 1) {
        const life = 2.1 + rand(i, 11) * 1.3;
        // Reduced motion: one word each, held still and fully shown.
        const run = wall / life + rand(i, 12);
        const turn = Math.floor(run);
        const u = reducedMotion ? 0.4 : run - turn;
        const r = rand(i + turn * 17, 13);
        const isHot = rand(i + turn * 7, 14) < hot / (alarm + hot + 1e-6);
        const level = isHot ? hot : alarm;
        // Each word keeps to its own stretch of her, so they spread out.
        const v =
          alongVents[
            Math.floor(((i + rand(i + turn * 5, 15)) / n.words) * vents.length)
          ];
        const lift = reducedMotion ? 5 : 4 + 9 * u;
        P[i * 3] = v.x;
        P[i * 3 + 1] = v.z + lift;
        P[i * 3 + 2] = -(v.y + v.out * 7);
        W[i * 4] = isHot
          ? FIRST_HOT_WORD + Math.floor(r * (WORDS.length - FIRST_HOT_WORD))
          : Math.floor(r * FIRST_HOT_WORD);
        const pop = reducedMotion
          ? 1
          : u < 0.12
            ? 1.25 * smooth01(u / 0.12)
            : 1 + 0.25 * (1 - smooth01((u - 0.12) / 0.1));
        W[i * 4 + 1] = pop * (0.75 + 0.5 * rand(i, 16));
        W[i * 4 + 2] = (r - 0.5) * 0.7;
        const on = rand(i + turn * 3, 17) < level;
        W[i * 4 + 3] = on
          ? smooth01(u * 12) * (1 - smooth01((u - 0.65) / 0.35))
          : 0;
      }
      parts.wPos.needsUpdate = true;
      parts.wWord.needsUpdate = true;
    }

    // Flames at her vents and hatches.
    parts.flames.visible = fire.flames > 0.01 && !s.xray;
    const { sp, a, b } = parts;
    if (parts.flames.visible) {
      const P = parts.flameB.pos.array as Float32Array;
      const C = parts.flameB.col.array as Float32Array;
      const S = parts.flameB.size.array as Float32Array;
      for (let i = 0; i < n.flames; i += 1) {
        const v = vents[i % vents.length];
        const k = fire.decks[v.deck] * Math.min(1, fire.flames * 1.6);
        const seed = rand(i, 21);
        const ph = reducedMotion
          ? 0.35
          : (wall * (0.8 + seed * 0.7) + seed * 5) % 1;
        sp[0] = v.x + (rand(i, 22) - 0.5) * 5;
        sp[1] = v.y + v.out * (3.4 + ph * 2);
        sp[2] = v.z + (v.out === 0 ? 2 : 1.2) + ph * 8;
        shipToThreeInto(body, sp, a);
        P.set(a, i * 3);
        const glow = k * (1 - ph) * (0.65 + 0.35 * seed);
        C[i * 4] = 1;
        C[i * 4 + 1] = 0.42 - 0.2 * ph;
        C[i * 4 + 2] = 0.08;
        C[i * 4 + 3] = glow;
        S[i * 3] =
          (v.out === 0 ? 13 : 9) * (0.6 + 0.8 * seed) * (0.5 + k * 0.5);
        S[i * 3 + 1] = (seed - 0.5) * 0.5;
        S[i * 3 + 2] = seed;
      }
      parts.flameB.pos.needsUpdate = true;
      parts.flameB.col.needsUpdate = true;
      parts.flameB.size.needsUpdate = true;
    }

    // Smoke on the wind; white steam where the jets land.
    const cooling =
      smooth01((t - FELICITY_TOW.coolingFrom) / 20) *
      (1 - smooth01((t - FELICITY_TOW.coolingTo + 20) / 20));
    // She goes out as the sea comes over her.
    const under = body.z < -60 ? 0 : 1;
    const smokeK = Math.max(fire.flames, heat * 0.4, cooling * 0.5) * under;
    parts.smoke.visible = smokeK > 0.01 && !s.xray;
    if (parts.smoke.visible) {
      const cp = state.camera.position;
      const { px, pc, ps, depth, order } = parts;
      const clockW = state.clock.elapsedTime * (reducedMotion ? 0.15 : 1);
      for (let i = 0; i < n.smoke; i += 1) {
        const seed = rand(i, 31);
        const life = 13 + 8 * seed;
        const ph = (clockW / life + rand(i, 32)) % 1;
        const age = ph * life;
        const v = vents[(i * 7) % vents.length];
        sp[0] = v.x;
        sp[1] = v.y;
        sp[2] = v.z + 1;
        shipToThreeInto(body, sp, a);
        const steam = i % 3 === 0 ? cooling : 0;
        const k = Math.max(
          fire.decks[v.deck] * Math.max(fire.flames, 0.4),
          steam * 0.7
        );
        const x = a[0] + WIND[0] * age + (rand(i, 33) - 0.5) * 6;
        const y = a[1] + 3.6 * age * (1 - 0.25 * ph);
        const z = a[2] + WIND[2] * age + (rand(i, 34) - 0.5) * 8;
        px[i * 3] = x;
        px[i * 3 + 1] = y;
        px[i * 3 + 2] = z;
        const dark = fire.flames * (1 - ph * 0.55) * (1 - steam);
        const g = (0.82 - 0.7 * dark) * (0.1 + 0.9 * light);
        // Lit from below by the fire at night.
        const under0 =
          fire.flames * (1 - light) * Math.max(0, 1 - ph * 3) * 0.5;
        pc[i * 4] = g * 1.02 + under0;
        pc[i * 4 + 1] = g * 0.99 + under0 * 0.4;
        pc[i * 4 + 2] = g * 0.96 + under0 * 0.08;
        pc[i * 4 + 3] =
          k *
          under *
          Math.pow(Math.sin(Math.PI * Math.min(1, ph * 0.97 + 0.03)), 0.8) *
          0.62;
        ps[i * 3] = 7 + 44 * ph * (0.7 + 0.6 * seed);
        ps[i * 3 + 1] = seed * 6.283 + (reducedMotion ? 0 : wall * 0.04);
        ps[i * 3 + 2] = seed;
        const dx = x - cp.x;
        const dy = y - cp.y;
        const dz = z - cp.z;
        depth[i] = dx * dx + dy * dy + dz * dz;
      }
      for (let i = 1; i < n.smoke; i += 1) {
        const o = order[i];
        const d = depth[o];
        let j = i - 1;
        while (j >= 0 && depth[order[j]] < d) {
          order[j + 1] = order[j];
          j -= 1;
        }
        order[j + 1] = o;
      }
      const P = parts.smokeB.pos.array as Float32Array;
      const C = parts.smokeB.col.array as Float32Array;
      const S = parts.smokeB.size.array as Float32Array;
      for (let k = 0; k < n.smoke; k += 1) {
        const i = order[k];
        for (let c = 0; c < 3; c += 1) {
          P[k * 3 + c] = px[i * 3 + c];
          S[k * 3 + c] = ps[i * 3 + c];
        }
        for (let c = 0; c < 4; c += 1) C[k * 4 + c] = pc[i * 4 + c];
      }
      parts.smokeB.pos.needsUpdate = true;
      parts.smokeB.col.needsUpdate = true;
      parts.smokeB.size.needsUpdate = true;
    }

    // The tugs' water.
    parts.jet.visible = cooling > 0.02;
    if (parts.jet.visible) {
      const tow = towStateInto(t, body, hull, parts.tow, times);
      const pos = parts.jets.pos.array as Float32Array;
      const tan = parts.jets.tan.array as Float32Array;
      const info = parts.jets.info.array as Float32Array;
      const kx = spec.loa / 200;
      const top = spec.id === "felicity" ? 1 : (spec.depth + 4) / 34;
      JETS.forEach((j, n0) => {
        const tug = tow.tugs[j.tug];
        a[0] = tug.x;
        a[1] = 11;
        a[2] = tug.z;
        sp[0] = j.aim[0] * kx;
        sp[1] = (j.aim[1] * spec.beam) / 32;
        sp[2] = j.aim[2] * top;
        shipToThreeInto(body, sp, b);
        b[0] += Math.sin(wall * (0.6 + j.seed) + j.seed * 9) * 2;
        const alpha = tug.shown ? 0.7 * cooling : 0;
        for (let i = 0; i <= JET_SEGMENTS; i += 1) {
          const u = i / JET_SEGMENTS;
          const q = arcPoint(a, b, 5, u, parts.q);
          const r = arcPoint(a, b, 5, u + 0.02, parts.r);
          const tx = r[0] - q[0];
          const ty = r[1] - q[1];
          const tz = r[2] - q[2];
          const len = Math.hypot(tx, ty, tz) || 1;
          for (let side = 0; side < 2; side += 1) {
            const v = (n0 * (JET_SEGMENTS + 1) + i) * 2 + side;
            pos[v * 3] = q[0];
            pos[v * 3 + 1] = q[1];
            pos[v * 3 + 2] = q[2];
            tan[v * 3] = tx / len;
            tan[v * 3 + 1] = ty / len;
            tan[v * 3 + 2] = tz / len;
            info[v * 4] = u;
            info[v * 4 + 1] = side === 0 ? -1 : 1;
            info[v * 4 + 2] = 0.9 + 3.2 * u * u;
            info[v * 4 + 3] = alpha * smooth01(u / 0.06) * (1 - 0.35 * u);
          }
        }
      });
      parts.jets.pos.needsUpdate = true;
      parts.jets.tan.needsUpdate = true;
      parts.jets.info.needsUpdate = true;
      const u = parts.jetMat.uniforms;
      u.uTime.value = wall;
      const w = 0.2 + 0.8 * light;
      u.uColor.value[0] = 0.88 * w;
      u.uColor.value[1] = 0.94 * w;
      u.uColor.value[2] = w;
    }
  }, -1.4);

  return (
    <>
      <primitive object={parts.group} />
      <primitive object={parts.flames} />
      <primitive object={parts.smoke} />
      <primitive object={parts.jet} />
    </>
  );
}
