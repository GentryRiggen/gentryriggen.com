"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Object3D,
  type InstancedMesh,
} from "three";
import type { Landmark, Runway, World } from "@/lib/wingworks/world/world";
import { PALETTE } from "./palette";

/** Deterministic 0..1 hash of a grid cell, for colour variation. */
function hash(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

const SAND = new Color(PALETTE.sand);
const WET_SAND = new Color("#d8c69a");
const GRASS = new Color(PALETTE.grass);
const GRASS_DARK = new Color(PALETTE.grassDark);
const GRASS_DRY = new Color("#a9c77a");
const ROCK = new Color(PALETTE.rock);

function groundColour(h: number, slope: number, n: number, out: Color): Color {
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

/** White runway marks: edges, a dashed centre line, threshold bars. */
function runwayMarks(r: Runway): BufferGeometry {
  const pos: number[] = [];
  const rect = (x0: number, x1: number, z0: number, z1: number) => {
    pos.push(x0, 0, z0, x0, 0, z1, x1, 0, z0, x1, 0, z0, x0, 0, z1, x1, 0, z1);
  };
  const hl = r.length / 2;
  const hw = r.width / 2;
  rect(-hl, hl, hw - 1.2, hw - 0.6);
  rect(-hl, hl, -hw + 0.6, -hw + 1.2);
  for (let x = -hl + 45; x < hl - 45; x += 30) rect(x, x + 15, -0.45, 0.45);
  for (const end of [-1, 1]) {
    for (let k = 0; k < 8; k++) {
      const z = -hw + 2.5 + k * ((r.width - 5) / 7.4);
      const x0 = end < 0 ? -hl + 6 : hl - 36;
      rect(x0, x0 + 30, z, z + 1.8);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

function Trees({
  trees,
  origin,
}: {
  trees: Landmark[];
  origin: { x: number; y: number; z: number };
}) {
  const crowns = useRef<InstancedMesh>(null);
  const trunks = useRef<InstancedMesh>(null);
  const crownGeo = useMemo(() => {
    const g = new IcosahedronGeometry(2.6, 0);
    g.scale(1, 1.35, 1);
    g.translate(0, 5.2, 0);
    return g;
  }, []);
  const trunkGeo = useMemo(() => {
    const g = new CylinderGeometry(0.28, 0.4, 3.2, 6);
    g.translate(0, 1.6, 0);
    return g;
  }, []);
  useLayoutEffect(() => {
    const o = new Object3D();
    const tint = new Color();
    trees.forEach((t, i) => {
      o.position.set(
        t.pos.x - origin.x,
        t.pos.y - origin.y - 0.2,
        t.pos.z - origin.z
      );
      o.rotation.set(0, t.rot, 0);
      o.scale.setScalar(t.scale * 1.4);
      o.updateMatrix();
      crowns.current?.setMatrixAt(i, o.matrix);
      trunks.current?.setMatrixAt(i, o.matrix);
      const k = hash(t.pos.x, t.pos.z);
      tint.set(k > 0.6 ? "#5f9a4c" : k > 0.3 ? "#6fa857" : "#7fb35f");
      crowns.current?.setColorAt(i, tint);
    });
    for (const m of [crowns.current, trunks.current]) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [trees, origin]);
  return (
    <>
      <instancedMesh
        ref={crowns}
        args={[crownGeo, undefined, trees.length]}
        castShadow
      >
        <meshStandardMaterial flatShading roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={trunks} args={[trunkGeo, undefined, trees.length]}>
        <meshStandardMaterial color="#8a6a4f" roughness={0.9} flatShading />
      </instancedMesh>
    </>
  );
}

function Rocks({
  rocks,
  origin,
}: {
  rocks: Landmark[];
  origin: { x: number; y: number; z: number };
}) {
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => {
    const g = new DodecahedronGeometry(1.6, 0);
    g.scale(1.2, 0.7, 1);
    return g;
  }, []);
  useLayoutEffect(() => {
    const o = new Object3D();
    rocks.forEach((r, i) => {
      o.position.set(
        r.pos.x - origin.x,
        r.pos.y - origin.y,
        r.pos.z - origin.z
      );
      o.rotation.set(0.2, r.rot, 0.1);
      o.scale.setScalar(r.scale);
      o.updateMatrix();
      ref.current?.setMatrixAt(i, o.matrix);
    });
    if (ref.current) {
      ref.current.instanceMatrix.needsUpdate = true;
      ref.current.computeBoundingSphere();
    }
  }, [rocks, origin]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, rocks.length]}>
      <meshStandardMaterial color="#b3ada2" roughness={0.95} flatShading />
    </instancedMesh>
  );
}

function Lighthouse() {
  return (
    <group>
      {[0, 1, 2, 3].map((k) => (
        <mesh key={k} position={[0, 2.5 + k * 5, 0]}>
          <cylinderGeometry
            args={[2.6 - k * 0.3 - 0.3, 2.6 - k * 0.3, 5, 14]}
          />
          <meshStandardMaterial
            color={k % 2 ? PALETTE.orange : PALETTE.planeWhite}
            roughness={0.6}
          />
        </mesh>
      ))}
      <mesh position={[0, 21.2, 0]}>
        <cylinderGeometry args={[1.5, 1.5, 2.4, 12]} />
        <meshStandardMaterial
          color="#fff6d8"
          emissive="#ffe9a8"
          emissiveIntensity={0.6}
        />
      </mesh>
      <mesh position={[0, 23.3, 0]}>
        <coneGeometry args={[1.9, 1.8, 12]} />
        <meshStandardMaterial color={PALETTE.charcoal} roughness={0.6} />
      </mesh>
    </group>
  );
}

function Windsock() {
  const sock = useMemo(() => {
    const g = new ConeGeometry(0.55, 2.6, 12, 1, true);
    g.rotateZ(Math.PI / 2);
    g.translate(1.3, 0, 0);
    return g;
  }, []);
  return (
    <group>
      <mesh position={[0, 3, 0]}>
        <cylinderGeometry args={[0.07, 0.09, 6, 8]} />
        <meshStandardMaterial
          color={PALETTE.metal}
          metalness={0.5}
          roughness={0.4}
        />
      </mesh>
      <mesh geometry={sock} position={[0.1, 5.7, 0]} rotation={[0, 0.5, -0.12]}>
        <meshStandardMaterial color={PALETTE.orange} roughness={0.7} side={2} />
      </mesh>
    </group>
  );
}

function Tower() {
  return (
    <group>
      <mesh position={[0, 4.5, 0]} castShadow>
        <boxGeometry args={[4, 9, 4]} />
        <meshStandardMaterial color={PALETTE.wall} roughness={0.7} />
      </mesh>
      <mesh position={[0, 10.1, 0]}>
        <cylinderGeometry args={[3.2, 2.6, 2.2, 8]} />
        <meshStandardMaterial
          color={PALETTE.glass}
          roughness={0.1}
          metalness={0.5}
        />
      </mesh>
      <mesh position={[0, 11.5, 0]}>
        <cylinderGeometry args={[3.6, 3.6, 0.5, 8]} />
        <meshStandardMaterial color={PALETTE.planeWhite} roughness={0.6} />
      </mesh>
      <mesh position={[0, 12.4, 0]}>
        <cylinderGeometry args={[0.05, 0.05, 1.6, 6]} />
        <meshStandardMaterial color={PALETTE.charcoal} />
      </mesh>
    </group>
  );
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
  const marks = useMemo(() => world.runways.map(runwayMarks), [world]);
  const trees = useMemo(
    () => world.landmarks.filter((l) => l.kind === "tree"),
    [world]
  );
  const rocks = useMemo(
    () => world.landmarks.filter((l) => l.kind === "rock"),
    [world]
  );
  const singles = world.landmarks.filter(
    (l) =>
      l.kind === "lighthouse" || l.kind === "windsock" || l.kind === "tower"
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
      {world.runways.map((r, i) => (
        <group
          key={r.id}
          position={[
            r.centre.x - origin.x,
            r.centre.y - origin.y + 0.06,
            r.centre.z - origin.z,
          ]}
          rotation={[0, -r.heading, 0]}
        >
          <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
            <planeGeometry args={[r.length, r.width]} />
            <meshStandardMaterial color={PALETTE.runway} roughness={0.9} />
          </mesh>
          <mesh geometry={marks[i]} position={[0, 0.03, 0]}>
            <meshStandardMaterial color={PALETTE.runwayLine} roughness={0.8} />
          </mesh>
        </group>
      ))}
      <Trees trees={trees} origin={origin} />
      <Rocks rocks={rocks} origin={origin} />
      {singles.map((l) => (
        <group
          key={l.id}
          position={[
            l.pos.x - origin.x,
            l.pos.y - origin.y,
            l.pos.z - origin.z,
          ]}
          rotation={[0, l.rot, 0]}
          scale={l.scale}
        >
          {l.kind === "lighthouse" ? (
            <Lighthouse />
          ) : l.kind === "windsock" ? (
            <Windsock />
          ) : (
            <Tower />
          )}
        </group>
      ))}
    </group>
  );
}
