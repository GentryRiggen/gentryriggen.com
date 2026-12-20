"use client";

import { useMemo } from "react";
import { BufferGeometry, Color, Float32BufferAttribute } from "three";
import type { World } from "@/lib/wingworks/world/world";
import { hash } from "./hash";
import Landmarks from "./Landmarks";
import { PALETTE } from "./palette";
import Runways from "./Runways";

const SAND = new Color(PALETTE.sand);
const WET_SAND = new Color("#d8c69a");
const GRASS = new Color(PALETTE.grass);
const GRASS_DARK = new Color(PALETTE.grassDark);
const GRASS_DRY = new Color("#a9c77a");
const ROCK = new Color(PALETTE.rock);

export function groundColour(
  h: number,
  slope: number,
  n: number,
  out: Color
): Color {
  if (h < 0.6) return out.copy(WET_SAND);
  if (h < 2.2)
    return out.copy(SAND).lerp(GRASS_DRY, Math.max(0, (h - 1.4) / 0.8));
  out
    .copy(GRASS)
    .lerp(n > 0.5 ? GRASS_DARK : GRASS_DRY, Math.abs(n - 0.5) * 0.9);
  if (slope > 0.55) out.lerp(ROCK, Math.min(1, (slope - 0.55) * 2.5));
  if (h > 95) out.lerp(ROCK, Math.min(0.6, (h - 95) / 60));
  return out;
}

/**
 * Low-poly terrain from the world's height function: a grid that is dense
 * around `focus` (the hangar, or wherever the camera is) and coarse far
 * out, flat shaded, coloured by height and slope.
 */
function terrainGeometry(
  world: World,
  focus: { x: number; z: number },
  reach: number,
  segments: number
): BufferGeometry {
  const coord = (i: number) => {
    const u = (i / segments) * 2 - 1;
    return reach * u * Math.abs(u) * 0.85 + reach * u * 0.15;
  };
  const n = segments + 1;
  const xs = new Float32Array(n);
  for (let i = 0; i < n; i++) xs[i] = coord(i);
  const hs = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      hs[j * n + i] = world.heightAt(focus.x + xs[i], focus.z + xs[j]);
    }
  }
  const pos: number[] = [];
  const col: number[] = [];
  const c = new Color();
  const tri = (a: number[], b: number[], d: number[]) => {
    const h = (a[1] + b[1] + d[1]) / 3;
    // Slope from the face normal's y.
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = d[0] - a[0];
    const vy = d[1] - a[1];
    const vz = d[2] - a[2];
    const nx = uy * vz - uz * vy;
    const ny = uz * vx - ux * vz;
    const nz = ux * vy - uy * vx;
    const slope = 1 - Math.abs(ny) / (Math.hypot(nx, ny, nz) || 1);
    groundColour(
      h,
      slope * 3,
      hash(Math.round(a[0] / 9), Math.round(a[2] / 9)),
      c
    );
    for (const p of [a, b, d]) {
      pos.push(p[0], p[1], p[2]);
      col.push(c.r, c.g, c.b);
    }
  };
  for (let j = 0; j < segments; j++) {
    for (let i = 0; i < segments; i++) {
      const p00 = [xs[i], hs[j * n + i], xs[j]];
      const p10 = [xs[i + 1], hs[j * n + i + 1], xs[j]];
      const p01 = [xs[i], hs[(j + 1) * n + i], xs[j + 1]];
      const p11 = [xs[i + 1], hs[(j + 1) * n + i + 1], xs[j + 1]];
      // Skip cells wholly deep under the sea.
      if (p00[1] < -3 && p10[1] < -3 && p01[1] < -3 && p11[1] < -3) continue;
      tri(p00, p01, p10);
      tri(p10, p01, p11);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

interface IslandProps {
  world: World;
  /** World point drawn at the scene's origin. */
  origin: { x: number; y: number; z: number };
  /** Where the terrain is densest (world x, z). */
  focus?: { x: number; z: number };
  reach?: number;
  segments?: number;
}

/**
 * An island from its world data: terrain, sea, runways and landmarks. The
 * hangar draws it around itself; the flight scene can draw it too.
 */
export default function Island({
  world,
  origin,
  focus,
  reach = 1500,
  segments = 150,
}: IslandProps) {
  const at = focus ?? { x: origin.x, z: origin.z };
  const terrain = useMemo(
    () => terrainGeometry(world, at, reach, segments),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [world, at.x, at.z, reach, segments]
  );
  return (
    <group>
      <mesh
        geometry={terrain}
        position={[at.x - origin.x, -origin.y, at.z - origin.z]}
        receiveShadow
      >
        <meshStandardMaterial vertexColors flatShading roughness={0.95} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[-origin.x, world.seaLevel - origin.y + 0.15, -origin.z]}
      >
        <circleGeometry args={[9000, 48]} />
        <meshStandardMaterial
          color={PALETTE.sea}
          roughness={0.18}
          metalness={0.15}
          transparent
          opacity={0.82}
        />
      </mesh>
      <Runways world={world} origin={origin} />
      <Landmarks world={world} origin={origin} />
    </group>
  );
}
