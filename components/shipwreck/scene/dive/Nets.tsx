"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Mesh,
  MeshStandardMaterial,
  RepeatWrapping,
} from "three";
import { netMesh } from "@/lib/shipwreck/dive";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { DiveRuntime, SceneRuntime } from "../runtime";
import { useWarmProgram } from "./useWarmProgram";

/**
 * Lost fishing nets (spec R17): only where her site lists them (the
 * Lusitania's forecastle and stern; the Carpathia's wells, flagged), a
 * few round sheets of old net draped over her and folding down past her
 * deck's edge (`netMesh`). One draw (all the nets in one mesh), the mesh
 * pattern cut out by an alpha map; built once per dive, hidden outside
 * one (`useWarmProgram`).
 */

/** The net's colour: old twine under silt and a little weed. */
const NET_COLOR = 0x5a6450;
/** Mesh cells per metre of net. */
const CELLS_PER_M = 3;

/** A diamond mesh, white twine on black, for the alpha map. */
function meshTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const g = c.getContext("2d");
  if (!g) return null;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 64, 64);
  g.strokeStyle = "#fff";
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(64, 64);
  g.moveTo(64, 0);
  g.lineTo(0, 64);
  g.stroke();
  const t = new CanvasTexture(c);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.repeat.set(CELLS_PER_M, CELLS_PER_M);
  return t;
}

interface NetsProps {
  runtime: SceneRuntime;
  spec: ShipSpec;
}

export default function Nets({ runtime, spec }: NetsProps) {
  const net = useMemo(() => {
    const alpha = meshTexture();
    const mat = new MeshStandardMaterial({
      color: NET_COLOR,
      roughness: 1,
      metalness: 0,
      alphaMap: alpha,
      alphaTest: 0.5,
      side: DoubleSide,
    });
    const mesh = new Mesh(new BufferGeometry(), mat);
    mesh.name = "dive-nets";
    mesh.visible = false;
    mesh.frustumCulled = false;
    return { mesh, mat, alpha };
  }, []);
  useEffect(
    () => () => {
      net.mesh.geometry.dispose();
      net.mat.dispose();
      net.alpha?.dispose();
    },
    [net]
  );
  useWarmProgram(net.mesh);

  const builtFor = useRef<DiveRuntime | null>(null);
  useFrame(() => {
    const dive = runtime.dive;
    if (dive !== builtFor.current) {
      builtFor.current = dive;
      net.mesh.geometry.dispose();
      net.mesh.geometry = dive
        ? netGeometry(netMesh(dive.site, dive.lie, spec))
        : new BufferGeometry();
    }
    net.mesh.visible = dive !== null && net.mesh.geometry.getIndex() !== null;
  }, -0.7);

  return <primitive object={net.mesh} />;
}

/** The nets in three.js axes (earth x, z up, −y), or an empty geometry. */
function netGeometry(m: ReturnType<typeof netMesh>): BufferGeometry {
  const g = new BufferGeometry();
  if (m.indices.length === 0) return g;
  const n = m.positions.length / 3;
  const p = new Float32Array(n * 3);
  for (let i = 0; i < n; i += 1) {
    p[i * 3] = m.positions[i * 3];
    p[i * 3 + 1] = m.positions[i * 3 + 2];
    p[i * 3 + 2] = -m.positions[i * 3 + 1];
  }
  g.setAttribute("position", new BufferAttribute(p, 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(m.uvs), 2));
  g.setIndex(m.indices);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}
