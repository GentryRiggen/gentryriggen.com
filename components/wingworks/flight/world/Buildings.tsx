"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  Color,
  DoubleSide,
  Matrix4,
  Quaternion,
  UniformsLib,
  UniformsUtils,
  Vector3,
  type BufferGeometry,
  type Mesh,
  type ShaderMaterial,
} from "three";
import type { AirportId, Landmark, World } from "@/lib/wingworks/world/world";
import { once, share, shape } from "./buildCache";
import { scatterBuildings } from "./scatter";
import {
  barn,
  house,
  lighthouse,
  merged,
  shed,
  silo,
  tower,
  windsock,
  type Pieces,
} from "./shapes";
import {
  fallRocks,
  fallWater,
  windmill,
  windmillSails,
  WINDMILL_HUB,
  wreck,
} from "./landmarkShapes";

/**
 * Every building on the islands drawn, merged into one geometry: built
 * once per page load (each mount wraps it with `share`).
 */
export function buildingsTemplate(
  world: World,
  islands: readonly AirportId[],
  landmarks: readonly Landmark[]
): BufferGeometry {
  const key = `buildings:${islands.join(",")}|${landmarks
    .map((l) => `${l.kind}@${l.pos.x},${l.pos.z}`)
    .join(";")}`;
  return once(world, key, () => buildingsGeometry(world, islands, landmarks));
}

function buildingsGeometry(
  world: World,
  islands: readonly AirportId[],
  landmarks: readonly Landmark[]
): BufferGeometry {
  const out: Pieces = [];
  const m = new Matrix4();
  const q = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const place = (x: number, y: number, z: number, rot: number, s: number) =>
    m.compose(
      new Vector3(x, y, z),
      q.setFromAxisAngle(up, rot),
      new Vector3(s, s, s)
    );
  for (const id of islands)
    for (const b of scatterBuildings(world, id)) {
      const at = place(b.x, b.y, b.z, b.rot, b.s);
      if (b.kind === "house") house(b.tint, out, at);
      else if (b.kind === "barn") barn(out, at);
      else if (b.kind === "silo") silo(out, at);
      else shed(out, at);
    }
  for (const l of landmarks) {
    const at = place(l.pos.x, l.pos.y, l.pos.z, l.rot, l.scale);
    if (l.kind === "lighthouse") lighthouse(out, at);
    else if (l.kind === "tower") tower(out, at);
    else if (l.kind === "windsock") windsock(out, at);
    // The new landmarks face their heading (0 along +x, PI/2 along +z).
    else if (l.kind === "wreck")
      wreck(out, place(l.pos.x, l.pos.y, l.pos.z, -l.rot, l.scale));
    else if (l.kind === "windmill")
      windmill(out, place(l.pos.x, l.pos.y, l.pos.z, -l.rot, l.scale));
    else if (l.kind === "waterfall") fallRocks(world, l, out);
  }
  return merged(out);
}

/** Turns per second of the windmill's sails, radians. */
const SAIL_SPEED = 0.45;

/** The windmill's sails, turning slowly into the breeze. */
function Sails({
  mill,
  reducedMotion,
}: {
  mill: Landmark;
  reducedMotion: boolean;
}) {
  const geo = useMemo(() => share(shape(windmillSails)), []);
  useEffect(() => () => geo.dispose(), [geo]);
  const ref = useRef<Mesh>(null);
  useFrame((_, delta) => {
    const m = ref.current;
    if (m && !reducedMotion) m.rotation.x += Math.min(delta, 0.1) * SAIL_SPEED;
  });
  return (
    <group
      position={[mill.pos.x, mill.pos.y, mill.pos.z]}
      rotation={[0, -mill.rot, 0]}
      scale={mill.scale}
    >
      <mesh
        ref={ref}
        geometry={geo}
        position={[WINDMILL_HUB.x, WINDMILL_HUB.y, WINDMILL_HUB.z]}
      >
        <meshStandardMaterial vertexColors flatShading roughness={0.8} />
      </mesh>
    </group>
  );
}

const WATER_VERTEX = /* glsl */ `
  #include <fog_pars_vertex>
  attribute float aFoam;
  varying vec2 vUv;
  varying float vFoam;
  void main() {
    vUv = uv;
    vFoam = aFoam;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;

// White water streaming down in streaks (and out across the pool in
// rings), clearer turquoise at the ribbon's edges and the pool's rim.
const WATER_FRAGMENT = /* glsl */ `
  #include <fog_pars_fragment>
  uniform float uTime;
  uniform vec3 uWater;
  uniform vec3 uFoam;
  varying vec2 vUv;
  varying float vFoam;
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
  void main() {
    float n = vnoise(vec2(vUv.x * 5.0, vUv.y * 4.0 - uTime * 2.2));
    float n2 = vnoise(vec2(vUv.x * 11.0 + 3.0, vUv.y * 9.0 - uTime * 3.1));
    float streak = smoothstep(0.3, 0.8, n * 0.6 + n2 * 0.4);
    float edge = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
    float f = clamp(vFoam * (0.45 + 0.7 * streak) * mix(0.55, 1.0, edge), 0.0, 1.0);
    gl_FragColor = vec4(mix(uWater, uFoam, f), 1.0);
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`;

/** The waterfall's water, its foam streaming (still under reduced motion). */
function FallWater({
  world,
  fall,
  reducedMotion,
}: {
  world: World;
  fall: Landmark;
  reducedMotion: boolean;
}) {
  const geo = useMemo(
    () =>
      share(
        once(world, `fall:${fall.pos.x},${fall.pos.z}`, () =>
          fallWater(world, fall)
        )
      ),
    [world, fall]
  );
  useEffect(() => () => geo.dispose(), [geo]);
  const uniforms = useMemo(
    () =>
      UniformsUtils.merge([
        UniformsLib.fog,
        {
          uTime: { value: 0 },
          uWater: { value: new Color("#86e6dc") },
          uFoam: { value: new Color("#fff8ec") },
        },
      ]),
    []
  );
  const material = useRef<ShaderMaterial>(null);
  useFrame((_, delta) => {
    const m = material.current;
    if (m && !reducedMotion) m.uniforms.uTime.value += Math.min(delta, 0.1);
  });
  return (
    <mesh geometry={geo}>
      <shaderMaterial
        ref={material}
        vertexShader={WATER_VERTEX}
        fragmentShader={WATER_FRAGMENT}
        uniforms={uniforms}
        side={DoubleSide}
        fog
        toneMapped={false}
      />
    </mesh>
  );
}

interface BuildingsProps {
  world: World;
  /** The islands whose buildings are drawn. */
  islands: readonly AirportId[];
  /** The world's landmarks on those islands. */
  landmarks: readonly Landmark[];
  /** The windmill's sails and the waterfall's foam hold still. */
  reducedMotion?: boolean;
}

/**
 * The lighthouse on home's point, each airport's control tower and
 * windsock, the hamlets and farms, the wreck on Palm Key's reef, the
 * windmill on Orchard Isle and the rocks of Ridge Island's waterfall: one
 * draw call for all of them. The windmill's sails and the waterfall's
 * water move, one more call each where they are drawn.
 */
export default function Buildings({
  world,
  islands,
  landmarks,
  reducedMotion = false,
}: BuildingsProps) {
  const key = islands.join(",");
  const geo = useMemo(
    () =>
      share(buildingsTemplate(world, key.split(",") as AirportId[], landmarks)),
    [world, key, landmarks]
  );
  useEffect(() => () => geo.dispose(), [geo]);
  const mill = landmarks.find((l) => l.kind === "windmill");
  const fall = landmarks.find((l) => l.kind === "waterfall");
  return (
    <>
      <mesh geometry={geo}>
        <meshStandardMaterial vertexColors flatShading roughness={0.8} />
      </mesh>
      {mill && <Sails mill={mill} reducedMotion={reducedMotion} />}
      {fall && (
        <FallWater world={world} fall={fall} reducedMotion={reducedMotion} />
      )}
    </>
  );
}
