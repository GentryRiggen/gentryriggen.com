"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  Object3D,
  SRGBColorSpace,
  UniformsLib,
  UniformsUtils,
  Vector3,
  type InstancedMesh,
} from "three";
import { SKY, SUN } from "../../look/goldenHour";

/** A deterministic 0..1 sequence. */
function seq(i: number): number {
  const s = Math.sin(i * 91.7 + 13.1) * 43758.5453;
  return s - Math.floor(s);
}

/** A puff's height and depth as shares of its width (a squashed ball). */
export const PUFF_SHAPE = { y: 0.62, z: 0.9 } as const;

/** How far the base row sinks below the base, as a share of its height. */
const SINK = 0.4;

export interface Puff {
  x: number;
  y: number;
  z: number;
  /** The puff's radius across, metres. */
  s: number;
  /** Which cloud it belongs to. */
  clump: number;
  /** That cloud's flat base, metres up: nothing is drawn below it. */
  base: number;
  /** That cloud's middle (x, z) and its height above the base. */
  cx: number;
  cz: number;
  tall: number;
}

/** A ring of clouds: how many, how far out, how high, how big. */
interface Ring {
  count: number;
  /** Metres out from the island's middle. */
  near: number;
  far: number;
  /** The flat base, metres up. */
  low: number;
  high: number;
  /** The cloud's size: its biggest puff's radius, metres. */
  big: [number, number];
  /** Puffs along each side of the base, heaped in the middle, and the
   * small billows crowning it. */
  along: number;
  heap: number;
  crown: number;
  /** Where round the compass the ring starts (radians). */
  turn: number;
}

const RINGS: Ring[] = [
  // A few at the height you fly, near the island.
  {
    count: 5,
    near: 600,
    far: 1250,
    low: 160,
    high: 280,
    big: [50, 66],
    along: 4,
    heap: 3,
    crown: 5,
    turn: 0.6,
  },
  // Big ones higher up, round the middle distance.
  {
    count: 8,
    near: 1300,
    far: 2300,
    low: 260,
    high: 420,
    big: [90, 120],
    along: 4,
    heap: 3,
    crown: 6,
    turn: 2.1,
  },
  // A bank of big ones low toward the horizon, all round.
  {
    count: 11,
    near: 2600,
    far: 4100,
    low: 130,
    high: 250,
    big: [130, 180],
    along: 5,
    heap: 4,
    crown: 6,
    turn: 0.2,
  },
];

/**
 * Big fair-weather cumulus all round: a few at the height you fly near the
 * island, bigger ones higher in the middle distance, and a bank of big ones
 * low toward the horizon. Each is a clump of round puffs: two rows on a
 * flat base, bigger ones heaped in the middle, and small billows crowning
 * the top, so it reads as one cauliflower heap.
 */
export function cloudPuffs(): Puff[] {
  const out: Puff[] = [];
  let clump = 0;
  RINGS.forEach((ring, r) => {
    for (let k = 0; k < ring.count; k++, clump++) {
      const c = r * 100 + k;
      const ang = ring.turn + ((k + seq(c) * 0.6) / ring.count) * Math.PI * 2;
      const rad = ring.near + seq(c + 40) * (ring.far - ring.near);
      const cx = Math.cos(ang) * rad;
      const cz = Math.sin(ang) * rad;
      const base = ring.low + seq(c + 80) * (ring.high - ring.low);
      const big = ring.big[0] + seq(c + 120) * (ring.big[1] - ring.big[0]);
      const stretch = 2.2 + seq(c + 200) * 1.0;
      // The cloud lies across at its own angle.
      const lie = seq(c + 240) * Math.PI;
      const ax = Math.cos(lie);
      const az = Math.sin(lie);
      const mine: { x: number; y: number; z: number; s: number }[] = [];
      /** A puff `t` along the cloud (-0.5..0.5), `side` across, `rise` up. */
      const add = (t: number, side: number, s: number, rise: number) => {
        mine.push({
          x: cx + ax * t * big * stretch - az * side * big,
          y: base + s * PUFF_SHAPE.y + rise,
          z: cz + az * t * big * stretch + ax * side * big,
          s,
        });
      };
      // Two rows along the base, big in the middle, small at the ends, sunk
      // a little so the base (flattened as it is drawn) is one flat floor.
      for (const row of [-1, 1]) {
        for (let i = 0; i < ring.along; i++) {
          const j = c * 10 + i + (row > 0 ? 50 : 0);
          const t = (i + 0.5 * (row > 0 ? 1 : 0)) / ring.along - 0.5;
          const s =
            big * (0.4 + 0.32 * Math.cos(t * Math.PI)) * (0.85 + 0.3 * seq(j));
          add(t, row * (0.3 + 0.2 * seq(j + 7)), s, -s * PUFF_SHAPE.y * SINK);
        }
      }
      // Heaped in the middle.
      for (let i = 0; i < ring.heap; i++) {
        const j = c * 13 + i;
        const t = (seq(j) - 0.5) * 0.45;
        const s = big * (0.72 + 0.28 * seq(j + 3));
        add(t, (seq(j + 5) - 0.5) * 0.4, s, big * (0.2 + 0.2 * seq(j + 9)));
      }
      // Small billows crowning the top.
      for (let i = 0; i < ring.crown; i++) {
        const j = c * 17 + i;
        const t = (i / Math.max(ring.crown - 1, 1) - 0.5) * 0.6;
        const s = big * (0.42 + 0.2 * seq(j));
        const hump = Math.cos(t * Math.PI * 1.4);
        add(
          t + (seq(j + 2) - 0.5) * 0.08,
          (seq(j + 4) - 0.5) * 0.6,
          s,
          big * (0.55 + 0.45 * hump * (0.7 + 0.3 * seq(j + 6)))
        );
      }
      const tall =
        Math.max(...mine.map((p) => p.y + p.s * PUFF_SHAPE.y)) - base;
      for (const p of mine) out.push({ ...p, clump, base, cx, cz, tall });
    }
  });
  return out;
}

const VERTEX = /* glsl */ `
  attribute vec4 aCloud;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying vec3 vBody;
  varying float vHeight;
  void main() {
    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = m * instanceMatrix;
    #endif
    vec4 wp = m * vec4(position, 1.0);
    vNormal = normalize(mat3(m) * normal);
    // Cumulus are flat underneath: whatever hangs below the base is
    // pressed up onto it.
    if (wp.y < aCloud.y) {
      wp.y = aCloud.y;
      vNormal = vec3(0.0, -1.0, 0.0);
    }
    vWorld = wp.xyz;
    // The whole cloud's shape: out from its middle, flattened below.
    vec3 mid = vec3(aCloud.x, aCloud.y + aCloud.w * 0.35, aCloud.z);
    vBody = (wp.xyz - mid) / vec3(1.0, 0.6, 1.0);
    vHeight = clamp((wp.y - aCloud.y) / aCloud.w, 0.0, 1.0);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

// Unlit and soft, like the key art's: bright cream-gold on the sun's side,
// warm peach-cream to dusty rose in the shade, only the very bottom a
// touch cooler, a glowing rim
// when the sun is behind, and the warm haze far away. Each puff is shaded
// mostly as part of its whole cloud, so a clump reads as one soft heap,
// not a pile of balls. The haze is mixed after the colour space
// conversion, in the fog's colour, as the land and the sea are, so the far
// clouds melt into the same gold.
const FRAGMENT = /* glsl */ `
  #include <fog_pars_fragment>
  uniform vec3 uSunlit;
  uniform vec3 uTop;
  uniform vec3 uAway;
  uniform vec3 uUnder;
  uniform vec3 uUnderWarm;
  uniform vec3 uBottom;
  uniform vec3 uRim;
  uniform vec3 uBack;
  uniform vec3 uGlowOut;
  uniform vec3 uSunDir;
  varying vec3 vNormal;
  varying vec3 vWorld;
  varying vec3 vBody;
  varying float vHeight;
  void main() {
    vec3 n = normalize(normalize(vNormal) * 0.15 + normalize(vBody) * 0.85);
    vec3 V = normalize(cameraPosition - vWorld);
    vec2 sunXZ = normalize(uSunDir.xz);
    float side = dot(normalize(n.xz + 1e-4), sunXZ) * 0.5 + 0.5;
    float wrap = dot(n, uSunDir) * 0.5 + 0.5;

    // Peach-cream on the side away from the sun, cream on top, gold
    // where the sun strikes.
    float lit = smoothstep(0.0, 1.0, wrap * 0.75 + n.y * 0.25 + vHeight * 0.15);
    vec3 col = mix(uAway, uTop, lit);
    col = mix(col, uSunlit, smoothstep(0.6, 0.95, wrap) * 0.9);
    // Underneath: dusty rose, warming to peach on the sun's side.
    float under = 1.0 - smoothstep(0.0, 0.45, vHeight + n.y * 0.25);
    col = mix(col, mix(uUnder, uUnderWarm, side), under);
    // Only the very bottom goes a little cooler.
    col = mix(col, uBottom, smoothstep(0.55, 1.0, -n.y) * 0.45);

    // The sun behind: the body dims to a warm dusky mauve and the thin
    // edges glow gold-white.
    float back = pow(max(dot(-V, uSunDir), 0.0), 3.0);
    float edge = pow(1.0 - abs(dot(n, V)), 2.0);
    float billow = pow(1.0 - abs(dot(normalize(vNormal), V)), 3.0) * 0.5;
    col = mix(col, uBack, back * (1.0 - edge) * 0.7);
    col += uRim * max(edge, billow * 0.7) * back * 1.1;

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>

    // The warm haze far out, warmer still on the sun's side of the sky,
    // and the silhouette softened into it, so no cloud has a hard outline.
    #ifdef USE_FOG
    float d = length(cameraPosition - vWorld);
    float haze = smoothstep(1200.0, 6500.0, d) * 0.7;
    haze = max(haze, pow(edge, 3.0) * 0.4 * (1.0 - back));
    vec2 look = normalize(-V.xz + 1e-4);
    float toSun = pow(dot(look, sunXZ) * 0.5 + 0.5, 3.0);
    vec3 hazeCol = mix(fogColor, uGlowOut, toSun * 0.35);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeCol, haze);
    #endif
  }
`;

/** A colour as the screen shows it (for mixing after the conversion). */
function screenColour(hex: string): Vector3 {
  const c = new Color(hex);
  const out = { r: 0, g: 0, b: 0 };
  c.getRGB(out, SRGBColorSpace);
  return new Vector3(out.r, out.g, out.b);
}

const ZERO = { x: 0, y: 0, z: 0 };

interface CloudsProps {
  /**
   * The world point drawn at the scene's origin (the parent offsets the
   * clouds by minus it; their shader's cloud middles are offset to match).
   */
  origin?: { x: number; y: number; z: number };
}

/** All the clouds as one instanced mesh. */
export default function Clouds({ origin = ZERO }: CloudsProps) {
  const ref = useRef<InstancedMesh>(null);
  const puffs = useMemo(() => cloudPuffs(), []);
  const { x: ox, y: oy, z: oz } = origin;
  const geo = useMemo(() => {
    const g = new IcosahedronGeometry(1, 2);
    const a = new Float32Array(puffs.length * 4);
    puffs.forEach((p, i) =>
      a.set([p.cx - ox, p.base - oy, p.cz - oz, p.tall], i * 4)
    );
    g.setAttribute("aCloud", new InstancedBufferAttribute(a, 4));
    return g;
  }, [puffs, ox, oy, oz]);
  useEffect(() => () => geo.dispose(), [geo]);
  const uniforms = useMemo(
    () =>
      UniformsUtils.merge([
        UniformsLib.fog,
        {
          uSunlit: { value: new Color("#ffe2b0") },
          uTop: { value: new Color("#fff4e6") },
          uAway: { value: new Color("#ebcfb6") },
          uUnder: { value: new Color("#d9b8a6") },
          uUnderWarm: { value: new Color("#e2c3aa") },
          uBottom: { value: new Color("#cdb8c6") },
          uRim: { value: new Color("#fff0c8") },
          uBack: { value: new Color("#d6b29e") },
          uGlowOut: { value: screenColour(SKY.glow) },
          uSunDir: { value: SUN.clone() },
        },
      ]),
    []
  );
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new Object3D();
    puffs.forEach((p, i) => {
      o.position.set(p.x, p.y, p.z);
      o.scale.set(p.s, p.s * PUFF_SHAPE.y, p.s * PUFF_SHAPE.z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [puffs]);
  return (
    <instancedMesh
      ref={ref}
      args={[geo, undefined, puffs.length]}
      frustumCulled={false}
    >
      <shaderMaterial
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        uniforms={uniforms}
        fog
        toneMapped={false}
      />
    </instancedMesh>
  );
}
