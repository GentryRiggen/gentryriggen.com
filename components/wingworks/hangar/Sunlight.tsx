"use client";

import { useEffect, useMemo } from "react";
import {
  AdditiveBlending,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  SRGBColorSpace,
  Vector3,
} from "three";
import { SKY, SUN } from "../look/goldenHour";
import { HANGAR } from "./HangarBuilding";

/** Which way the sunlight travels: in through the doors, down and back. */
const IN = SUN.clone().negate();

/**
 * The beams through the doorway: where each enters the door's plane
 * (x across, y up, m), its width (m) and its strength. They fall along the
 * sunlight from near the top of the opening down toward the floor, each
 * whole beam (and its dust) inside the opening.
 */
export const DOOR_BEAMS: readonly {
  x: number;
  y: number;
  width: number;
  strength: number;
}[] = [
  { x: -3, y: 8.2, width: 2.6, strength: 0.8 },
  { x: 5.5, y: 8.6, width: 1.6, strength: 0.6 },
  { x: 11, y: 7.8, width: 3, strength: 1 },
];

/** How far along the sunlight a beam runs before it reaches the floor, m. */
export function beamLength(y: number): number {
  return y / -IN.y;
}

/** A point `t` metres along a beam from where it enters. */
export function alongBeam(
  beam: (typeof DOOR_BEAMS)[number],
  t: number
): [number, number, number] {
  return [beam.x + IN.x * t, beam.y + IN.y * t, -HANGAR.halfD + IN.z * t];
}

/**
 * One quad per beam, (along 0 at the door .. 1 at the floor, side -1..1),
 * with the beam's entry point, length, width and strength per vertex.
 */
function beamGeometry(): BufferGeometry {
  const pos: number[] = [];
  const start: number[] = [];
  const shape: number[] = [];
  const index: number[] = [];
  DOOR_BEAMS.forEach((b, i) => {
    for (const [along, side] of [
      [0, -1],
      [0, 1],
      [1, -1],
      [1, 1],
    ]) {
      pos.push(along, side, 0);
      start.push(b.x, b.y, -HANGAR.halfD);
      shape.push(beamLength(b.y), b.width, b.strength);
    }
    const k = i * 4;
    index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
  });
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("aStart", new Float32BufferAttribute(start, 3));
  g.setAttribute("aShape", new Float32BufferAttribute(shape, 3));
  g.setIndex(index);
  // The quads are placed in the shader: bound them by the doorway and the
  // floor they reach, so they are culled like any mesh.
  g.computeBoundingSphere();
  g.boundingSphere!.center.set(0, 4, 0);
  g.boundingSphere!.radius = 40;
  return g;
}

// Each beam is a long quad along the sunlight, turned about its own axis to
// face the camera, so it reads as a soft shaft from anywhere.
const VERTEX = /* glsl */ `
  uniform vec3 uIn;
  attribute vec3 aStart;
  attribute vec3 aShape;
  varying vec2 vUv;
  varying float vStrength;
  varying float vNear;
  void main() {
    vec3 p = aStart + uIn * aShape.x * position.x;
    vec3 axis = normalize(cross(uIn, cameraPosition - p));
    // A little narrower where it comes in at the door.
    p += axis * position.y * aShape.y * 0.5 * mix(0.75, 1.0, position.x);
    vUv = position.xy;
    vStrength = aShape.z;
    vNear = length(cameraPosition - p);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;

// Soft across, fading in past the doorway and out before the floor, and
// gone where the camera is up close to it.
const FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uStrength;
  varying vec2 vUv;
  varying float vStrength;
  varying float vNear;
  void main() {
    float across = 1.0 - vUv.y * vUv.y;
    across *= across;
    float along = smoothstep(0.0, 0.12, vUv.x) * (1.0 - smoothstep(0.45, 0.95, vUv.x));
    float near = smoothstep(1.5, 6.0, vNear);
    gl_FragColor = vec4(uColor, across * along * near * vStrength * uStrength);
    #include <colorspace_fragment>
  }
`;

/** How many motes of dust hang in the beams. */
export const MOTES = 320;

/** A deterministic 0..1 sequence. */
function seq(i: number): number {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

/**
 * Dust in the sunbeams: each mote somewhere along a beam (not right at the
 * door nor down at the floor), within its width, with a brightness.
 */
export function dustMotes(): { positions: number[]; colours: number[] } {
  const positions: number[] = [];
  const colours: number[] = [];
  // Two directions across the sunlight.
  const a = IN.clone()
    .cross(new Vector3(0, 1, 0))
    .normalize();
  const b = a.clone().cross(IN).normalize();
  for (let i = 0; i < MOTES; i++) {
    const beam = DOOR_BEAMS[i % DOOR_BEAMS.length];
    const t = beamLength(beam.y) * (0.1 + 0.55 * seq(i * 4));
    const ang = seq(i * 4 + 1) * Math.PI * 2;
    // Thicker toward the beam's middle.
    const r = beam.width * 0.45 * seq(i * 4 + 2) ** 1.5;
    const [x, y, z] = alongBeam(beam, t);
    positions.push(
      x + (a.x * Math.cos(ang) + b.x * Math.sin(ang)) * r,
      y + (a.y * Math.cos(ang) + b.y * Math.sin(ang)) * r,
      z + (a.z * Math.cos(ang) + b.z * Math.sin(ang)) * r
    );
    const k = 0.35 + 0.65 * seq(i * 4 + 3);
    colours.push(k, k, k);
  }
  return { positions, colours };
}

/** A small soft round dot. */
function dotTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 32;
  c.height = 32;
  const g = c.getContext("2d");
  if (!g) return null;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, "rgba(255,255,255,1)");
  grad.addColorStop(0.35, "rgba(255,255,255,0.6)");
  grad.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

/**
 * The low sun coming in through the open doors: a few soft beams of light
 * (one mesh) and still dust hanging in them (one set of points). Nothing
 * here moves or asks for a frame: the hangar draws only when something
 * changes, and the dust never drifts.
 */
export default function Sunlight() {
  const beams = useMemo(() => beamGeometry(), []);
  useEffect(() => () => beams.dispose(), [beams]);
  const uniforms = useMemo(
    () => ({
      uIn: { value: IN.clone() },
      uColor: { value: new Color(SKY.glow) },
      uStrength: { value: 0.24 },
    }),
    []
  );
  const dust = useMemo(() => {
    const { positions, colours } = dustMotes();
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(positions, 3));
    g.setAttribute("color", new Float32BufferAttribute(colours, 3));
    return g;
  }, []);
  useEffect(() => () => dust.dispose(), [dust]);
  const dot = useMemo(() => dotTexture(), []);
  useEffect(() => () => dot?.dispose(), [dot]);
  return (
    <>
      <mesh geometry={beams} renderOrder={5}>
        <shaderMaterial
          vertexShader={VERTEX}
          fragmentShader={FRAGMENT}
          uniforms={uniforms}
          transparent
          depthWrite={false}
          blending={AdditiveBlending}
          side={DoubleSide}
          fog={false}
          toneMapped={false}
        />
      </mesh>
      <points geometry={dust} renderOrder={6}>
        <pointsMaterial
          map={dot}
          color={SKY.sun}
          vertexColors
          size={0.035}
          sizeAttenuation
          transparent
          opacity={0.55}
          depthWrite={false}
          blending={AdditiveBlending}
          fog={false}
          toneMapped={false}
        />
      </points>
    </>
  );
}
