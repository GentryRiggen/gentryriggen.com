"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  Color,
  CylinderGeometry,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Object3D,
} from "three";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import { plungeSources, type PlungeSource } from "./damageFx/plungeWhirl";
import { useWarmProgram } from "./dive/useWarmProgram";
import {
  LIFEBUOY_RING,
  WRECKAGE_COUNT,
  lifebuoyGeometry,
  seedOf,
  shipDrift,
  wreckageAt,
  wreckagePieces,
  type WreckagePlace,
} from "./wreckageAfloat";
import type { SceneRuntime } from "./runtime";

/**
 * Wreckage left floating where she went under (`wreckageAfloat.ts`):
 * planks, deck chairs, crates and lifebuoys popping up over the first
 * minute after each part goes (`plungeSources`, the whirl's places), then
 * drifting slowly outward and with her current, bobbing on the sea, still
 * there at the end. One instanced draw (a flat octagon scaled per piece)
 * and one for the lifebuoys (a red and white banded ring,
 * `lifebuoyGeometry`, 1.53), left out of the sea's reflection
 * (`runtime.noMirror`). Placed from the
 * shown time, so seeking shows the same layout. Not drawn before she goes,
 * in X-ray, inside her, diving, under the sea, once she is gone from the
 * stage, or in the pack ice outside the open lead.
 */

interface FloatingWreckageProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  /** A daylit scene (`isDaylit`). The scene's lights do the rest. */
  day: boolean;
  reducedMotion: boolean;
}

/** How far a piece starts under the surface before it bobs up (m). */
const RISE_FROM_M = 1.5;

export default function FloatingWreckage({
  store,
  runtime,
  spec,
  reducedMotion,
}: FloatingWreckageProps) {
  const parts = useMemo(() => {
    const max = WRECKAGE_COUNT.high;
    const pieces = wreckagePieces(max, seedOf(spec.id));
    const geo = new CylinderGeometry(0.5, 0.5, 1, 8, 1);
    const mat = new MeshLambertMaterial();
    const mesh = new InstancedMesh(geo, mat, max);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    const color = new Color();
    pieces.forEach((p, i) => {
      mesh.setColorAt(i, color.setRGB(p.r, p.g, p.b));
    });
    mesh.count = 0;
    mesh.frustumCulled = false;
    mesh.name = "floating-wreckage";
    // The lifebuoys: rings, their bands in the geometry's colours.
    const buoySlot = new Int32Array(max).fill(-1);
    let buoys = 0;
    pieces.forEach((p, i) => {
      if (p.kind === "buoy") buoySlot[i] = buoys++;
    });
    const ringGeo = lifebuoyGeometry();
    const ringMat = new MeshLambertMaterial({ vertexColors: true });
    const rings = new InstancedMesh(ringGeo, ringMat, Math.max(1, buoys));
    rings.instanceMatrix.setUsage(DynamicDrawUsage);
    rings.count = 0;
    rings.frustumCulled = false;
    rings.visible = false;
    rings.name = "floating-lifebuoys";
    return {
      pieces,
      geo,
      mat,
      mesh,
      ringGeo,
      ringMat,
      rings,
      buoySlot,
      buoys,
      dummy: new Object3D(),
      hidden: new Matrix4().makeScale(0, 0, 0),
      place: { x: 0, z: 0, yaw: 0, rise: 0 } as WreckagePlace,
      cache: {
        track: null as SimTrack | null,
        sources: [] as PlungeSource[],
        drift: { x: 0, z: 0 },
      },
    };
  }, [spec.id]);

  useEffect(() => {
    const list = runtime.noMirror;
    list.push(parts.mesh, parts.rings);
    return () => {
      for (const m of [parts.mesh, parts.rings]) {
        const i = list.indexOf(m);
        if (i >= 0) list.splice(i, 1);
      }
      parts.geo.dispose();
      parts.mat.dispose();
      parts.mesh.dispose();
      parts.ringGeo.dispose();
      parts.ringMat.dispose();
      parts.rings.dispose();
    };
  }, [parts, runtime]);
  useWarmProgram(parts.mesh);
  useWarmProgram(parts.rings);

  useFrame((state) => {
    const { mesh, pieces, dummy, place, cache } = parts;
    const s = store.getState();
    const track = s.track;
    const lead = runtime.ice?.lead ?? null;
    const hidden =
      !track ||
      track.frames.length === 0 ||
      s.xray ||
      runtime.dive !== null ||
      runtime.walkInside ||
      runtime.shipGone ||
      runtime.underwater ||
      (lead !== null && (lead[2] <= 0 || lead[3] <= 0));
    if (hidden) {
      mesh.visible = false;
      parts.rings.visible = false;
      return;
    }
    if (cache.track !== track) {
      cache.track = track;
      cache.sources = plungeSources(spec, track);
      cache.drift = shipDrift(spec.id, track.storm?.windKn ?? 0);
    }
    const sources = cache.sources;
    if (sources.length === 0 || s.t < sources[0].t) {
      mesh.visible = false;
      parts.rings.visible = false;
      return;
    }

    const t = s.t;
    const wall = state.clock.elapsedTime * (reducedMotion ? 0.5 : 1);
    const bobAmp = reducedMotion ? 0.04 : 0.12;
    const rock = reducedMotion ? 0.03 : 0.08;
    const count = WRECKAGE_COUNT[s.quality];
    const { rings, buoySlot } = parts;
    let shown = 0;
    let ringsShown = 0;
    let ringCount = 0;
    for (let i = 0; i < count; i += 1) {
      const p = pieces[i];
      const slot = buoySlot[i];
      if (slot >= 0) {
        ringCount = slot + 1;
        // Drawn as a ring (below); never the flat disc.
        mesh.setMatrixAt(i, parts.hidden);
      }
      const src =
        sources[
          Math.min(sources.length - 1, Math.floor(p.src * sources.length))
        ];
      if (!wreckageAt(p, t - src.t, cache.drift, place)) {
        if (slot >= 0) rings.setMatrixAt(slot, parts.hidden);
        else mesh.setMatrixAt(i, parts.hidden);
        continue;
      }
      const x = src.x + place.x;
      const z = src.z + place.z;
      if (lead) {
        const dx = (x - lead[0]) / lead[2];
        const dz = (z - lead[1]) / lead[3];
        if (dx * dx + dz * dz > 0.8) {
          if (slot >= 0) rings.setMatrixAt(slot, parts.hidden);
          else mesh.setMatrixAt(i, parts.hidden);
          continue;
        }
      }
      const bob = Math.sin(wall * 0.8 + p.phase) * bobAmp;
      const y =
        runtime.seaY(x, z) +
        p.sy * 0.2 -
        (1 - place.rise) * RISE_FROM_M +
        bob * place.rise;
      dummy.position.set(x, y, z);
      dummy.rotation.set(
        Math.sin(wall * 0.7 + p.phase * 1.3) * rock,
        place.yaw,
        Math.sin(wall * 0.6 + p.phase * 0.7) * rock
      );
      if (slot >= 0) {
        // The ring is built to her size (`LIFEBUOY_RING`): her diameter.
        const k = p.sx / (2 * LIFEBUOY_RING.outerM);
        dummy.scale.set(k, k, k);
        dummy.updateMatrix();
        rings.setMatrixAt(slot, dummy.matrix);
        ringsShown += 1;
        continue;
      }
      dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      shown += 1;
    }
    mesh.count = count;
    mesh.visible = shown > 0;
    mesh.instanceMatrix.needsUpdate = true;
    rings.count = ringCount;
    rings.visible = ringsShown > 0;
    rings.instanceMatrix.needsUpdate = true;
  }, -1.4);

  return (
    <>
      <primitive object={parts.mesh} />
      <primitive object={parts.rings} />
    </>
  );
}
