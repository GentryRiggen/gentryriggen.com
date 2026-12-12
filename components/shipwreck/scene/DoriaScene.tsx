"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  FogExp2,
  Group,
  Mesh,
  MeshLambertMaterial,
  Points,
  ShaderMaterial,
} from "three";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { planeGeometry } from "./AirRaid";
import {
  ILE,
  ileBoxes,
  ileHalfBreadth,
  ileLights,
  ilePoseInto,
  planePoseInto,
  type IlePose,
} from "./doriaNight";
import type { SceneRuntime } from "./runtime";

/**
 * The Andrea Doria's night around her (spec R10; README "The Andrea
 * Doria's night"): the Île de France standing off with every light on from
 * about 2 AM and steaming away for New York at dawn, fading into the haze
 * (`doriaNight.ts`), and the photographers' small plane
 * circling over her in the morning. Three draws (four more in the sea's
 * reflection at the high tier): the liner (one lofted, vertex-coloured
 * mesh, her white upperworks and red funnels lit by her floodlights at
 * night), her lights (one points draw, fogged by hand: additive light
 * fades with the fog), and the plane. Nothing allocated per frame.
 */

const LIGHT_VERTEX = /* glsl */ `
  attribute float aK;
  uniform float uScale;
  uniform float uLight;
  uniform float uFog;
  varying float vK;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    float d = -mv.z;
    float fog = exp(-(uFog * d) * (uFog * d));
    vK = aK * uLight * fog;
    gl_PointSize = clamp(1.4 * uScale / max(1.0, d), 1.5, 7.0);
  }
`;
const LIGHT_FRAGMENT = /* glsl */ `
  varying float vK;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    float r = dot(p, p) * 4.0;
    if (r > 1.0) discard;
    vec3 warm = vec3(1.0, 0.62, 0.3);
    gl_FragColor = vec4(warm * vK * (1.0 - r), 1.0);
  }
`;

/** Her GLSL, for the shader guards (`shaderGuards.test.ts`). */
export const ILE_LIGHT_GLSL = {
  vertex: LIGHT_VERTEX,
  fragment: LIGHT_FRAGMENT,
} as const;

/** Her hull lofted: sides from just under the sea to her deck, the deck, her transom. */
function hullInto(
  pos: number[],
  col: number[],
  glow: number[],
  color: Color
): void {
  const half = ILE.lengthM / 2;
  const top = ILE.freeboardM;
  const bottom = -1.5;
  const xs: number[] = [];
  for (let x = -half; x < half; x += 6) xs.push(x);
  xs.push(half);
  const tri = (a: number[], b: number[], c: number[]) => {
    for (const p of [a, b, c]) {
      pos.push(p[0], p[1], p[2]);
      col.push(color.r, color.g, color.b);
      glow.push(0);
    }
  };
  for (let i = 0; i < xs.length - 1; i += 1) {
    const x0 = xs[i];
    const x1 = xs[i + 1];
    const h0 = ileHalfBreadth(x0);
    const h1 = ileHalfBreadth(x1);
    for (const s of [1, -1]) {
      // Her side (wound outward on each side).
      const a = [x0, bottom, s * h0];
      const b = [x1, bottom, s * h1];
      const c = [x1, top, s * h1];
      const d = [x0, top, s * h0];
      if (s > 0) {
        tri(a, b, c);
        tri(a, c, d);
      } else {
        tri(a, c, b);
        tri(a, d, c);
      }
    }
    // Her deck.
    tri([x0, top, h0], [x1, top, h1], [x1, top, -h1]);
    tri([x0, top, h0], [x1, top, -h1], [x0, top, -h0]);
  }
  // Her transom.
  const hs = ileHalfBreadth(-half);
  tri([-half, bottom, hs], [-half, top, -hs], [-half, top, hs]);
  tri([-half, bottom, hs], [-half, bottom, -hs], [-half, top, -hs]);
}

function buildIle() {
  const pos: number[] = [];
  const col: number[] = [];
  const glow: number[] = [];
  const c = new Color();
  hullInto(pos, col, glow, c.setHex(0x111214));
  for (const box of ileBoxes()) {
    const g = new BoxGeometry(box.s[0], box.s[1], box.s[2]).toNonIndexed();
    g.translate(box.c[0], box.c[1], box.c[2]);
    const p = g.getAttribute("position").array;
    c.setHex(box.color);
    for (let i = 0; i < p.length; i += 3) {
      pos.push(p[i], p[i + 1], p[i + 2]);
      col.push(c.r, c.g, c.b);
      glow.push(box.glow);
    }
    g.dispose();
  }
  const geo = new BufferGeometry();
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setAttribute("color", new Float32BufferAttribute(col, 3));
  geo.setAttribute("aGlow", new Float32BufferAttribute(glow, 1));
  geo.computeVertexNormals();
  const uFlood = { value: 1 };
  const mat = new MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uFlood = uFlood;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float aGlow;\nvarying float vGlow;"
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvGlow = aGlow;"
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uFlood;\nvarying float vGlow;"
      )
      .replace(
        "#include <emissivemap_fragment>",
        // Her floodlights on her white upperworks and red funnels.
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vGlow * uFlood;"
      );
  };
  mat.customProgramCacheKey = () => "shipwreck-ile-de-france";
  // Fades as she steams away at dawn (opaque until then).
  mat.opacity = 1;
  const mesh = new Mesh(geo, mat);
  mesh.name = "ile-de-france";

  const lights = ileLights();
  const lp: number[] = [];
  const lk: number[] = [];
  for (const l of lights) {
    lp.push(l.p[0], l.p[1], l.p[2]);
    lk.push(l.k);
  }
  const lightGeo = new BufferGeometry();
  lightGeo.setAttribute("position", new Float32BufferAttribute(lp, 3));
  lightGeo.setAttribute("aK", new Float32BufferAttribute(lk, 1));
  const lightMat = new ShaderMaterial({
    vertexShader: LIGHT_VERTEX,
    fragmentShader: LIGHT_FRAGMENT,
    blending: AdditiveBlending,
    depthWrite: false,
    transparent: true,
    uniforms: {
      uScale: { value: 600 },
      uLight: { value: 1 },
      uFog: { value: 0 },
    },
  });
  const points = new Points(lightGeo, lightMat);
  points.name = "ile-de-france-lights";
  points.frustumCulled = false;
  const group = new Group();
  group.name = "ile-de-france-group";
  group.add(mesh, points);
  group.visible = false;
  return { group, geo, mat, lightGeo, lightMat, uFlood };
}

function buildPlane() {
  const geo = planeGeometry();
  const mat = new MeshLambertMaterial({ color: 0x8c8e8a });
  const mesh = new Mesh(geo, mat);
  mesh.name = "doria-plane";
  mesh.rotation.order = "YXZ";
  mesh.visible = false;
  return { geo, mat, mesh };
}

interface DoriaSceneProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
}

export default function DoriaScene({ store, runtime }: DoriaSceneProps) {
  const scene = useThree((s) => s.scene);
  const ile = useMemo(() => buildIle(), []);
  const plane = useMemo(() => buildPlane(), []);
  const st = useMemo(
    () => ({
      ile: { x: 0, y: 0, yaw: 0, shown: 0 } as IlePose,
      plane: { x: 0, y: 0, z: 0, yaw: 0, shown: false },
    }),
    []
  );
  useEffect(
    () => () => {
      ile.geo.dispose();
      ile.mat.dispose();
      ile.lightGeo.dispose();
      ile.lightMat.dispose();
      plane.geo.dispose();
      plane.mat.dispose();
    },
    [ile, plane]
  );

  useFrame((state) => {
    const her = runtime.frame?.bodies[0];
    const s = store.getState();
    if (!her || s.preview || runtime.dive) {
      ile.group.visible = false;
      plane.mesh.visible = false;
      return;
    }
    const t = s.t;
    const p = ilePoseInto(her, t, st.ile);
    ile.group.visible = p.shown > 0;
    if (ile.group.visible) {
      ile.group.position.set(p.x, 0, -p.y);
      ile.group.rotation.set(0, p.yaw, 0);
      const days = runtime.days;
      const night = days ? 1 - days.day : 1;
      ile.uFlood.value = night * p.shown;
      // Fading into the morning haze as she steams away (`shown` < 1).
      const fading = p.shown < 1;
      if (ile.mat.transparent !== fading) {
        ile.mat.transparent = fading;
        ile.mat.depthWrite = !fading;
        ile.mat.needsUpdate = true;
      }
      ile.mat.opacity = p.shown;
      const u = ile.lightMat.uniforms;
      u.uLight.value = (days ? days.lights : 1) * p.shown;
      const fog = scene.fog;
      u.uFog.value = fog instanceof FogExp2 ? fog.density : 0;
      u.uScale.value =
        (state.size.height * state.viewport.dpr) /
        (2 *
          Math.tan(
            ((state.camera as { fov?: number }).fov ?? 42) * (Math.PI / 360)
          ));
    }
    const q = planePoseInto(her, t, st.plane);
    plane.mesh.visible = q.shown;
    if (q.shown) {
      plane.mesh.position.set(q.x, q.z, -q.y);
      // Banked into its circle.
      plane.mesh.rotation.set(0.35, q.yaw, 0, "YXZ");
    }
  }, -1.4);

  return (
    <>
      <primitive object={ile.group} />
      <primitive object={plane.mesh} />
    </>
  );
}
