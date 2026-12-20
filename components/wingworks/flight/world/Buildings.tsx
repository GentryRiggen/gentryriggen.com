"use client";

import { useEffect, useMemo } from "react";
import { Matrix4, Quaternion, Vector3, type BufferGeometry } from "three";
import type { World } from "@/lib/wingworks/world/world";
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
} from "./shapes";

/** Every building on the island, merged into one geometry. */
function buildingsGeometry(world: World): BufferGeometry {
  const out: BufferGeometry[] = [];
  const m = new Matrix4();
  const q = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const place = (x: number, y: number, z: number, rot: number, s: number) =>
    m.compose(
      new Vector3(x, y, z),
      q.setFromAxisAngle(up, rot),
      new Vector3(s, s, s)
    );
  for (const b of scatterBuildings(world)) {
    const at = place(b.x, b.y, b.z, b.rot, b.s);
    if (b.kind === "house") house(b.tint, out, at);
    else if (b.kind === "barn") barn(out, at);
    else if (b.kind === "silo") silo(out, at);
    else shed(out, at);
  }
  for (const l of world.landmarks) {
    const at = place(l.pos.x, l.pos.y, l.pos.z, l.rot, l.scale);
    if (l.kind === "lighthouse") lighthouse(out, at);
    else if (l.kind === "tower") tower(out, at);
    else if (l.kind === "windsock") windsock(out, at);
  }
  return merged(out);
}

interface BuildingsProps {
  world: World;
}

/**
 * The lighthouse on the point, the control tower and windsock by the
 * runway, a hamlet and two farms: one draw call for all of them.
 */
export default function Buildings({ world }: BuildingsProps) {
  const geo = useMemo(() => buildingsGeometry(world), [world]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial vertexColors flatShading roughness={0.8} />
    </mesh>
  );
}
