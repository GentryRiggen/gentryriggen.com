"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  BoxGeometry,
  Color,
  Euler,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from "three";
import { useStore } from "zustand";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  CRACK,
  FREE_LEAD,
  footprintOf,
  freeLeadOpenAt,
  jumpPoolOf,
  jumpPoolOpenAt,
  hash01,
  iceBlocks,
  leadOpenAt,
  leadSizeOf,
  poolSizeOf,
} from "./enduranceIce";
import type { SceneRuntime } from "./runtime";
import { timedLambert, win } from "./timedLambert";

/**
 * The pack ice (spec R9; README "The Endurance's month in the ice"): white
 * floes to the horizon, for any ship in her story. One draw of its own at
 * every tier and no pass of its own:
 *
 * - The floe itself is drawn by the sea (`Sea.tsx`, `ICE`): the same
 *   surface, white where the ice covers it and water only in the leads,
 *   so her waterline and her last dive are the sea's as for every ship and
 *   no second plane fights the sea for depth. This component tells it
 *   (`runtime.ice`) where the lead round her is and how open
 *   (`leadOpenAt`), the pool of new ice round her and the penguins' crack.
 * - The blocks: the pressure ridges and the ice heaped against her, one
 *   instanced mesh of tumbled slabs (`iceBlocks`), each shown from its
 *   time (`aWin`, an attribute, and the shown time: no per-frame uploads).
 *   Not drawn while diving.
 */

/** The snow's brightness over its albedo on the blocks (ours, matched to
 *  the floe's `ICE_BRIGHT`). */
export const BLOCK_BRIGHT = 1.35;

/** A tumbled slab: a box with its corners pushed about (flat faces). */
function slabGeometry(): BufferGeometry {
  const g = new BoxGeometry(1, 1, 1).toNonIndexed();
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    // The same corner moves the same way on every face.
    const k = (x > 0 ? 1 : 0) + (y > 0 ? 2 : 0) + (z > 0 ? 4 : 0);
    p.setXYZ(
      i,
      x * (0.8 + 0.4 * hash01(k, 1)),
      y * (0.7 + 0.6 * hash01(k, 2)) + (y > 0 ? (hash01(k, 3) - 0.5) * 0.4 : 0),
      z * (0.8 + 0.4 * hash01(k, 4))
    );
  }
  g.computeVertexNormals();
  return g;
}

interface PackIceProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
}

export default function PackIce({ store, runtime, spec }: PackIceProps) {
  const sankAtT = useStore(store, (s) => s.track?.sankAtT ?? null);
  // Her What if "The ice lets go" (R8): a long lead ahead, no heaps.
  const free = spec.iceLetsGo === true;
  const fp = useMemo(() => footprintOf(spec), [spec]);

  // The sea's ice: the pool and the crack are fixed, the lead opens.
  const ice = useMemo(() => {
    const a = (CRACK.yawDeg * Math.PI) / 180;
    const [pa, pb] = poolSizeOf(fp);
    return {
      lead: [0, 0, 0, 0] as [number, number, number, number],
      pool: [pa, pb] as [number, number],
      crack: [CRACK.x, CRACK.z, Math.cos(a), Math.sin(a)] as [
        number,
        number,
        number,
        number,
      ],
    };
  }, [fp]);
  useEffect(() => {
    runtime.ice = ice;
    return () => {
      if (runtime.ice === ice) runtime.ice = null;
    };
  }, [runtime, ice]);

  // The blocks.
  const blocks = useMemo(() => {
    const list = iceBlocks(spec, sankAtT, free);
    const geo = slabGeometry();
    const { material, uT } = timedLambert({ bright: BLOCK_BRIGHT });
    const mesh = new InstancedMesh(geo, material, list.length);
    mesh.name = "ice-blocks";
    mesh.frustumCulled = false;
    const winArr = new Float32Array(list.length * 2);
    const m4 = new Matrix4();
    const q = new Quaternion();
    const e = new Euler();
    const v = new Vector3();
    const s = new Vector3();
    const c = new Color();
    const white = new Color(0.9, 0.93, 0.97);
    const blue = new Color(0.55, 0.72, 0.86);
    list.forEach((b, i) => {
      e.set(b.roll, b.yaw, b.tilt, "YXZ");
      q.setFromEuler(e);
      m4.compose(v.set(b.x, b.y, b.z), q, s.set(b.sx, b.sy, b.sz));
      mesh.setMatrixAt(i, m4);
      mesh.setColorAt(i, c.copy(white).lerp(blue, b.shade * 0.5));
      winArr[i * 2] = win(b.from);
      winArr[i * 2 + 1] = win(b.to);
    });
    geo.setAttribute("aWin", new InstancedBufferAttribute(winArr, 2));
    mesh.instanceMatrix.needsUpdate = true;
    return { mesh, geo, material, uT };
  }, [spec, sankAtT, free]);
  useEffect(
    () => () => {
      blocks.geo.dispose();
      blocks.material.dispose();
      blocks.mesh.dispose();
    },
    [blocks]
  );

  const [la, lb] = useMemo(
    () => (free ? FREE_LEAD : leadSizeOf(fp)),
    [fp, free]
  );
  const pool = useMemo(() => jumpPoolOf(fp, free), [fp, free]);
  useFrame(() => {
    const t = store.getState().t;
    blocks.uT.value = t;
    const open = free ? freeLeadOpenAt(t) : leadOpenAt(t, sankAtT);
    // Everybody jumps: it opens wider still, off her port side.
    const wide = jumpPoolOpenAt(t, runtime.splash.plan?.bursts ?? []);
    ice.lead[0] = pool.x * wide;
    ice.lead[1] = pool.z * wide;
    ice.lead[2] = la * open + (pool.a - la * open) * wide;
    ice.lead[3] = lb * open + (pool.b - lb * open) * wide;
    blocks.mesh.visible = !runtime.dive;
  }, -0.6);

  return <primitive object={blocks.mesh} />;
}
