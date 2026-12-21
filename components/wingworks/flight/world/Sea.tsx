"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Color,
  DataTexture,
  LinearFilter,
  type Mesh,
  RGBAFormat,
  type ShaderMaterial,
  UniformsLib,
  UniformsUtils,
  Vector3,
} from "three";
import { ISLANDS, islandReach } from "@/lib/wingworks/world/archipelago";
import type { AirportId, World } from "@/lib/wingworks/world/world";
import { SKY, SUN } from "../../look/goldenHour";
import { SEA } from "../terrain";
import { once } from "./buildCache";

const ZERO = { x: 0, y: 0, z: 0 };

/** The sun's glitter on the water. */
const GLINT = "#ffd08a";

/**
 * Each island's depth picture reaches this far past its land's square, m
 * (home's covers 1200 round the origin, as 0.3.0's).
 */
const PAST_LAND = 50;
const TEXELS = 256;
/** Heights are stored from -RANGE/2 to +RANGE/2 m. */
const RANGE = 20;
/**
 * The sea's side, m: it follows the camera, so this only has to reach
 * past the far plane (7000 m) every way, where the haze is whole.
 */
const SIDE = 16000;

interface Patch {
  cx: number;
  cz: number;
  half: number;
}

/** The square each island's depth picture covers. */
export function patchOf(id: AirportId): Patch {
  const def = ISLANDS.find((d) => d.id === id);
  if (!def) throw new Error(`wingworks: no island ${id}`);
  const r = islandReach(def);
  return { cx: r.cx, cz: r.cz, half: r.half + PAST_LAND };
}

/**
 * The sea floor's height under every texel of each island's picture,
 * packed in a byte, side by side in one texture (one picture per island,
 * TEXELS square), and the open sea's depth at their borders (what the
 * water is outside them).
 */
export function seaDepth(
  world: World,
  patches: readonly Patch[]
): { data: Uint8Array; width: number; open: number } {
  const key = patches.map((p) => `${p.cx},${p.cz},${p.half}`).join(";");
  return once(world, `depth:${key}`, () => depthBytes(world, patches));
}

function depthBytes(
  world: World,
  patches: readonly Patch[]
): { data: Uint8Array; width: number; open: number } {
  const w = TEXELS * patches.length;
  const data = new Uint8Array(w * TEXELS * 4);
  let border = 0;
  let borderCount = 0;
  patches.forEach((p, n) => {
    for (let j = 0; j < TEXELS; j++) {
      for (let i = 0; i < TEXELS; i++) {
        const x = p.cx + ((i + 0.5) / TEXELS) * 2 * p.half - p.half;
        const z = p.cz + ((j + 0.5) / TEXELS) * 2 * p.half - p.half;
        const h = world.heightAt(x, z);
        const v = Math.round(Math.min(1, Math.max(0, h / RANGE + 0.5)) * 255);
        const k = (j * w + n * TEXELS + i) * 4;
        data[k] = v;
        data[k + 1] = v;
        data[k + 2] = v;
        data[k + 3] = 255;
        if (i === 0 || j === 0 || i === TEXELS - 1 || j === TEXELS - 1) {
          border -= (v / 255 - 0.5) * RANGE;
          borderCount++;
        }
      }
    }
  });
  return { data, width: w, open: border / borderCount };
}

/** A texture on the cached depth bytes (one per mount, disposed with it). */
function depthTexture(
  world: World,
  patches: readonly Patch[]
): { texture: DataTexture; open: number } {
  const { data, width, open } = seaDepth(world, patches);
  const t = new DataTexture(data, width, TEXELS, RGBAFormat);
  t.magFilter = LinearFilter;
  t.minFilter = LinearFilter;
  t.needsUpdate = true;
  return { texture: t, open };
}

// vWorld is the world point (the scene's plus the origin it is drawn
// round), so the depth picture and the waves keep their place on the island.
const VERTEX = /* glsl */ `
  #include <fog_pars_vertex>
  uniform vec3 uOrigin;
  varying vec3 vWorld;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorld = wp.xyz + uOrigin;
    vec4 mvPosition = viewMatrix * wp;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

// Colour by depth (glowing turquoise shallows into deep teal-blue, broad
// darker patches far out), small flat wave facets that drift, a crisp foam
// line at the beach with a softer band lapping in and out, the warm horizon
// at grazing angles, a broad gold path of glitter toward the sun with small
// facet sparkles twinkling in it, and the haze far out. The haze is mixed
// after the colour space conversion, as three.js's own materials do: the
// fog colour arrives in the screen's colour space.
const FRAGMENT = /* glsl */ `
  #include <fog_pars_fragment>
  uniform sampler2D uDepth;
  uniform float uOpen;
  // Each island's picture: its centre (x, z) and half side.
  uniform vec3 uPatch[ISLES];
  uniform float uRange;
  uniform float uTime;
  uniform vec3 uShallow;
  uniform vec3 uMid;
  uniform vec3 uDeep;
  uniform vec3 uFar;
  uniform vec3 uFoam;
  uniform vec3 uSky;
  uniform vec3 uGlint;
  uniform vec3 uSunDir;
  uniform vec3 uOrigin;
  varying vec3 vWorld;

  float hash2(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }
  float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash2(i), hash2(i + vec2(1.0, 0.0)), u.x),
               mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
               u.y);
  }
  // A corner of the wave lattice: its height bobs on its own phase.
  vec3 corner(vec2 c, float cell, float amp) {
    float ph = hash2(c) * 6.2831;
    float y = sin(uTime * 0.9 + ph) * amp
      + sin(dot(c, vec2(0.7, 0.45)) + uTime * 0.6) * amp * 0.6;
    return vec3(c.x * cell, y, c.y * cell);
  }

  void main() {
    // Depth from an island's picture near it, the open sea's depth outside
    // them all (eased into near each border, so its edge never shows), and
    // the open sea deepening smoothly away from every island.
    float depth = uOpen;
    float away = 1.0;
    // Half a texel in from each picture's sides, so none bleeds into the next.
    float inset = 0.5 / float(TEXELS);
    for (int n = 0; n < ISLES; n++) {
      vec3 pc = uPatch[n];
      vec2 rel = vWorld.xz - pc.xy;
      vec2 uv = rel / (2.0 * pc.z) + 0.5;
      vec2 fromMid = abs(uv - 0.5) * 2.0;
      float rim = max(fromMid.x, fromMid.y);
      if (rim < 1.0) {
        vec2 at = vec2(
          (float(n) + clamp(uv.x, inset, 1.0 - inset)) / float(ISLES),
          uv.y
        );
        float pic = -(texture2D(uDepth, at).r - 0.5) * uRange;
        depth = mix(pic, uOpen, smoothstep(0.9, 1.0, rim));
      }
      away = min(away, smoothstep(pc.z * 0.85, pc.z * 1.4, length(rel)));
    }
    depth += 2.0 * away;

    vec3 toCam = cameraPosition + uOrigin - vWorld;
    float dist = length(toCam);
    vec3 V = toCam / dist;
    vec3 up = vec3(0.0, 1.0, 0.0);

    // Flat facets of a gently moving triangle lattice, calmer far away.
    float cell = 11.0;
    float amp = 0.3 * (1.0 - smoothstep(90.0, 650.0, dist));
    vec2 p = vWorld.xz / cell;
    vec2 i0 = floor(p);
    vec2 f = p - i0;
    vec3 a = corner(i0, cell, amp);
    vec3 c = corner(i0 + vec2(1.0), cell, amp);
    vec3 b = f.x > f.y
      ? corner(i0 + vec2(1.0, 0.0), cell, amp)
      : corner(i0 + vec2(0.0, 1.0), cell, amp);
    vec3 n = normalize(cross(c - a, b - a));
    if (n.y < 0.0) n = -n;

    // Depth colour, and broad darker patches out at sea.
    vec3 col = mix(uShallow, uMid, smoothstep(0.3, 4.0, depth));
    col = mix(col, uDeep, smoothstep(3.5, 8.0, depth));
    float blot = vnoise(vWorld.xz / 420.0) * 0.6 + vnoise(vWorld.xz / 130.0 + 7.0) * 0.4;
    col = mix(col, uFar, smoothstep(7.0, 9.5, depth) * clamp(blot * 1.6 - 0.5, 0.0, 1.0));

    // Facet light: a touch brighter facing the sun.
    float lit = dot(n, uSunDir) - dot(up, uSunDir);
    col *= 1.0 + lit * 1.3;

    // The warm horizon at grazing angles (mostly the calm surface's, so
    // the facets don't flicker pale).
    vec3 nf = normalize(mix(up, n, 0.25));
    float fres = pow(1.0 - max(dot(nf, V), 0.0), 4.0);
    // Over the coastal water the turquoise stays bright: less sky and
    // sheen there, and what sheen there is takes the water's own colour;
    // the small sparkles below still twinkle white on top.
    float shoal = 1.0 - smoothstep(1.5, 8.5, depth);
    col = mix(col, uSky, fres * 0.32 * (1.0 - 0.7 * shoal));

    // The sun's path: a broad warm sheen on the calm surface, strongest
    // looking toward the sun, broken into glitter by the facets (their
    // slopes steepened, so the glitter breaks up)...
    float sc = max(dot(reflect(-V, nf), uSunDir), 0.0);
    float path = pow(sc, 9.0);
    vec3 ng = normalize(vec3(n.x * 4.0, n.y, n.z * 4.0));
    float sf = max(dot(reflect(-V, ng), uSunDir), 0.0);
    // Near you and over the coastal water the sheen is turquoise and
    // softer; far out toward the sun it stays a gold path.
    float clear = max(shoal, 1.0 - smoothstep(250.0, 700.0, dist));
    vec3 sheen = mix(uGlint, uShallow * 1.15, clear * 0.6);
    col += sheen * path * (0.16 * (1.0 - 0.75 * clear) + pow(sf, 24.0) * 0.7 * (1.0 - 0.6 * clear));

    // ...and small facets that catch it and twinkle, nearly all in the path.
    vec2 q = vWorld.xz / 1.7;
    vec2 qi = floor(q);
    vec2 qf = q - qi;
    float r = hash2(qi + (qf.x > qf.y ? 0.37 : 0.0));
    float tw = sin(uTime * (1.2 + r * 2.5) + r * 60.0);
    float spark = step(0.92, r) * smoothstep(0.4, 0.9, tw)
      * pow(sc, 24.0) * 1.5 * (1.0 - smoothstep(300.0, 1200.0, dist));
    col += mix(uGlint, vec3(1.0), 0.45) * spark;

    // Foam: a crisp white line where the beach meets the sea, and a softer
    // band lapping in and out behind it.
    float wob = vnoise(vWorld.xz / 18.0 + uTime * 0.05);
    float lap = 0.5 + 0.5 * sin(depth * 9.0 - uTime * 1.3 + wob * 4.0);
    float band = (1.0 - smoothstep(0.3, 1.2 + wob * 0.6, depth)) * (0.25 + 0.4 * lap);
    float line = 1.0 - smoothstep(0.16 + wob * 0.1, 0.26 + wob * 0.1, depth);
    col = mix(col, uFoam, clamp(max(band, line), 0.0, 1.0));

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

interface SeaProps {
  world: World;
  /** The islands whose shallows are drawn (default every one). */
  islands?: readonly AirportId[];
  /** The world point drawn at the scene's origin. */
  origin?: { x: number; y: number; z: number };
  /** Waves, glitter and foam hold still. */
  reducedMotion?: boolean;
}

const ALL: readonly AirportId[] = ISLANDS.map((d) => d.id);

/**
 * The sea, one big plane drawn by its own shader, with turquoise shallows,
 * foam and glitter round each island and open sea between them.
 */
export default function Sea({
  world,
  islands = ALL,
  origin = ZERO,
  reducedMotion = false,
}: SeaProps) {
  const key = islands.join(",");
  const patches = useMemo(
    () => key.split(",").map((id) => patchOf(id as AirportId)),
    [key]
  );
  const { texture: depth, open } = useMemo(
    () => depthTexture(world, patches),
    [world, patches]
  );
  useEffect(() => () => depth.dispose(), [depth]);
  const uniforms = useMemo(() => {
    const u = UniformsUtils.merge([
      UniformsLib.fog,
      {
        uDepth: { value: null },
        uOpen: { value: open },
        uPatch: {
          value: patches.map((p) => new Vector3(p.cx, p.cz, p.half)),
        },
        uRange: { value: RANGE },
        uTime: { value: 0 },
        uShallow: { value: new Color(SEA.shallow) },
        uMid: { value: new Color(SEA.mid) },
        uDeep: { value: new Color(SEA.deep) },
        uFar: { value: new Color(SEA.far) },
        uFoam: { value: new Color("#fbfdfa") },
        uSky: { value: new Color(SKY.horizon) },
        uGlint: { value: new Color(GLINT) },
        uSunDir: { value: SUN.clone() },
        uOrigin: { value: new Vector3(origin.x, origin.y, origin.z) },
      },
    ]);
    // Set after the merge, which would clone the texture.
    u.uDepth.value = depth;
    return u;
  }, [depth, open, patches, origin.x, origin.y, origin.z]);
  const defines = useMemo(
    () => ({ ISLES: patches.length, TEXELS }),
    [patches.length]
  );
  const material = useRef<ShaderMaterial>(null);
  const plane = useRef<Mesh>(null);
  useFrame(({ camera }, delta) => {
    const m = material.current;
    if (m && !reducedMotion) m.uniforms.uTime.value += Math.min(delta, 0.1);
    // The sea goes with the camera (drawn round the origin, so the camera's
    // point plus it here), so its edge is always past the far plane and the
    // full haze; it is coloured by the world point, so nothing on it moves.
    const p = plane.current;
    if (p)
      p.position.set(
        camera.position.x + origin.x,
        0,
        camera.position.z + origin.z
      );
  });
  return (
    <mesh ref={plane} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[SIDE, SIDE, 1, 1]} />
      <shaderMaterial
        ref={material}
        key={patches.length}
        vertexShader={VERTEX}
        fragmentShader={FRAGMENT}
        uniforms={uniforms}
        defines={defines}
        fog
        toneMapped={false}
      />
    </mesh>
  );
}
