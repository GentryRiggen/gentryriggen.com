"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  IcosahedronGeometry,
  Object3D,
  type InstancedMesh,
} from "three";
import { SKY, SUN } from "../../look/goldenHour";

/** A deterministic 0..1 sequence. */
function seq(i: number): number {
  const s = Math.sin(i * 91.7 + 13.1) * 43758.5453;
  return s - Math.floor(s);
}

interface Puff {
  x: number;
  y: number;
  z: number;
  s: number;
}

/**
 * Fair-weather cumulus all round: small ones low over the island, big
 * ones higher and far out towards the horizon. Each is a clump of round
 * puffs, biggest in the middle, flat underneath.
 */
function cloudPuffs(): Puff[] {
  const out: Puff[] = [];
  const COUNT = 38;
  for (let c = 0; c < COUNT; c++) {
    const ang = c * 2.39996 + seq(c) * 0.8;
    // Spread from over the island out to near the horizon.
    const rad = 250 + Math.pow(seq(c + 40), 0.8) * 4300;
    const cx = Math.cos(ang) * rad;
    const cz = Math.sin(ang) * rad;
    const far = rad / 4500;
    const base = 170 + seq(c + 80) * 160 + far * 260;
    const big = (16 + seq(c + 120) * 22) * (1 + far * 1.6);
    const n = 4 + Math.floor(seq(c + 160) * 4 + far * 2);
    const stretch = 2.4 + seq(c + 200) * 1.4;
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) - 0.5 : 0;
      const s =
        big *
        (0.5 + 0.5 * Math.cos(t * Math.PI)) *
        (0.75 + 0.5 * seq(c * 10 + i));
      // Puffs sit on the cloud's flat base, the big ones rise higher.
      out.push({
        x: cx + t * big * stretch,
        y: base + s * 0.35,
        z: cz + (seq(c * 7 + i) - 0.5) * big * 1.1,
        s,
      });
    }
  }
  return out;
}

const VERTEX = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    mat4 m = modelMatrix;
    #ifdef USE_INSTANCING
      m = m * instanceMatrix;
    #endif
    vec4 wp = m * vec4(position, 1.0);
    vWorld = wp.xyz;
    vNormal = normalize(mat3(m) * normal);
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
  }
`;

// Unlit and soft: bright white on top, warm where the sun hits, a cool
// lavender-blue underneath (never grey), fading into the haze far away.
const FRAGMENT = /* glsl */ `
  uniform vec3 uLit;
  uniform vec3 uShade;
  uniform vec3 uWarm;
  uniform vec3 uHaze;
  uniform vec3 uSunDir;
  varying vec3 vNormal;
  varying vec3 vWorld;
  void main() {
    vec3 n = normalize(vNormal);
    float up = n.y * 0.5 + 0.5;
    vec3 col = mix(uShade, uLit, smoothstep(0.05, 0.75, up));
    float sun = max(dot(n, uSunDir), 0.0);
    col = mix(col, uWarm, pow(sun, 3.0) * 0.45);
    // A soft bright rim where the edge turns away from us.
    vec3 V = normalize(cameraPosition - vWorld);
    float rim = pow(1.0 - max(dot(n, V), 0.0), 3.0);
    col = mix(col, uLit, rim * 0.35);
    float d = length(cameraPosition - vWorld);
    col = mix(col, uHaze, smoothstep(2200.0, 6500.0, d) * 0.6);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

/** All the clouds as one instanced mesh. */
export default function Clouds() {
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => new IcosahedronGeometry(1, 1), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const puffs = useMemo(() => cloudPuffs(), []);
  const uniforms = useMemo(
    () => ({
      uLit: { value: new Color("#ffffff") },
      uShade: { value: new Color("#c9d7ec") },
      uWarm: { value: new Color("#fff0d2") },
      uHaze: { value: new Color(SKY.horizon) },
      uSunDir: { value: SUN.clone() },
    }),
    []
  );
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new Object3D();
    puffs.forEach((p, i) => {
      o.position.set(p.x, p.y, p.z);
      o.scale.set(p.s, p.s * 0.62, p.s * 0.9);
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
        toneMapped={false}
      />
    </instancedMesh>
  );
}
