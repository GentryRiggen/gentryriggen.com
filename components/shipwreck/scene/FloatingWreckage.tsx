"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  Object3D,
} from "three";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import { plungeSources, type PlungeSource } from "./damageFx/plungeWhirl";
import { useWarmProgram } from "./dive/useWarmProgram";
import { BOXY_KINDS, pieceGeometry, type BoxyKind } from "./float/pieceMesh";
import { createRideMaterial } from "./float/rideMesh";
import {
  LIFEBUOY_RING,
  WRECKAGE_COUNT,
  lifebuoyGeometry,
  seedOf,
  shipDrift,
  wreckageAt,
  wreckagePieces,
  type WreckagePiece,
  type WreckagePlace,
} from "./wreckageAfloat";
import type { FloatRuntime, SceneRuntime } from "./runtime";
import { RIDES } from "@/lib/shipwreck/float";

/**
 * Wreckage left floating where she went under (`wreckageAfloat.ts`):
 * planks, deck chairs, crates and lifebuoys popping up over the first
 * minute after each part goes (`plungeSources`, the whirl's places), then
 * drifting slowly outward and with her current, bobbing on the sea, still
 * there at the end. One instanced draw for each kind (`float/pieceMesh.ts`)
 * and one for the lifebuoys (a red and white banded ring,
 * `lifebuoyGeometry`, 1.53), left out of the sea's reflection
 * (`runtime.noMirror`). Placed from the
 * shown time, so seeking shows the same layout. Not drawn before she goes,
 * in X-ray, inside her, diving, under the sea, once she is gone from the
 * stage, or in the pack ice outside the open lead. While the player floats
 * on the wreckage (`FloatRunner`) it is laid out round them instead, and
 * the pieces they paddle into are nudged aside.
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
/** Round a player on the wreckage: how far out it lies, and how near a
 *  piece may come to one of the big ones (m). */
const ROUND_ME_M = 42;
const CLEAR_OF_RIDE_M = 1.1;

export default function FloatingWreckage({
  store,
  runtime,
  spec,
  reducedMotion,
}: FloatingWreckageProps) {
  const parts = useMemo(() => {
    const max = WRECKAGE_COUNT.high;
    const pieces = wreckagePieces(max, seedOf(spec.id));
    const mat = createRideMaterial(runtime.floatLight);
    const color = new Color();
    // Each kind's own draw, and each piece's place in it.
    const slots = new Int32Array(max).fill(-1);
    const meshes = BOXY_KINDS.map((kind) => {
      const mine = pieces.flatMap((p, i) => (p.kind === kind ? [i] : []));
      const mesh = new InstancedMesh(
        pieceGeometry(kind),
        mat,
        Math.max(1, mine.length)
      );
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mine.forEach((i, slot) => {
        slots[i] = slot;
        const p = pieces[i];
        mesh.setColorAt(slot, color.setRGB(p.r, p.g, p.b));
      });
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.visible = false;
      mesh.name = `floating-${kind}s`;
      return mesh;
    });
    // The lifebuoys: rings, their bands in the geometry's colours.
    const buoySlot = new Int32Array(max).fill(-1);
    let buoys = 0;
    pieces.forEach((p, i) => {
      if (p.kind === "buoy") buoySlot[i] = buoys++;
    });
    const ringGeo = lifebuoyGeometry();
    const ringMat = createRideMaterial(runtime.floatLight);
    const rings = new InstancedMesh(ringGeo, ringMat, Math.max(1, buoys));
    rings.instanceMatrix.setUsage(DynamicDrawUsage);
    rings.count = 0;
    rings.frustumCulled = false;
    rings.visible = false;
    rings.name = "floating-lifebuoys";
    return {
      pieces,
      mat,
      meshes,
      slots,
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
  }, [spec.id, runtime]);

  useEffect(() => {
    const list = runtime.noMirror;
    const drawn = [...parts.meshes, parts.rings];
    list.push(...drawn);
    return () => {
      for (const m of drawn) {
        const i = list.indexOf(m);
        if (i >= 0) list.splice(i, 1);
      }
      parts.mat.dispose();
      for (const m of parts.meshes) {
        m.geometry.dispose();
        m.dispose();
      }
      parts.ringGeo.dispose();
      parts.ringMat.dispose();
      parts.rings.dispose();
    };
  }, [parts, runtime]);
  useWarmProgram(parts.meshes[0]);
  useWarmProgram(parts.rings);

  useFrame((state) => {
    const { meshes, slots, pieces, dummy, place, cache } = parts;
    const hide = () => {
      for (const m of meshes) m.visible = false;
      parts.rings.visible = false;
    };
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
      hide();
      return;
    }
    if (cache.track !== track) {
      cache.track = track;
      cache.sources = plungeSources(spec, track);
      cache.drift = shipDrift(spec.id, track.storm?.windKn ?? 0);
    }
    const sources = cache.sources;
    const me = runtime.float;
    if (sources.length === 0 || (!me && s.t < sources[0].t)) {
      hide();
      return;
    }

    const t = s.t;
    const wall = state.clock.elapsedTime * (reducedMotion ? 0.5 : 1);
    const bobAmp = reducedMotion ? 0.04 : 0.12;
    const rock = reducedMotion ? 0.03 : 0.08;
    const count = WRECKAGE_COUNT[s.quality];
    const { rings, buoySlot } = parts;
    let ringsShown = 0;
    let ringCount = 0;
    const counts = [0, 0, 0];
    for (let i = 0; i < count; i += 1) {
      const p = pieces[i];
      const isRing = buoySlot[i] >= 0;
      const k = isRing ? -1 : BOXY_KINDS.indexOf(p.kind as BoxyKind);
      const mesh = isRing ? rings : meshes[k];
      const slot = isRing ? buoySlot[i] : slots[i];
      if (isRing) ringCount = slot + 1;
      else counts[k] = slot + 1;
      const src =
        sources[
          Math.min(sources.length - 1, Math.floor(p.src * sources.length))
        ];
      let x = 0;
      let z = 0;
      if (me) {
        roundMe(p, me, place);
        x = place.x;
        z = place.z;
      } else {
        if (!wreckageAt(p, t - src.t, cache.drift, place)) {
          mesh.setMatrixAt(slot, parts.hidden);
          continue;
        }
        x = src.x + place.x;
        z = src.z + place.z;
      }
      if (lead) {
        const dx = (x - lead[0]) / lead[2];
        const dz = (z - lead[1]) / lead[3];
        if (dx * dx + dz * dz > 0.8) {
          mesh.setMatrixAt(slot, parts.hidden);
          continue;
        }
      }
      const bob = Math.sin(wall * 0.8 + p.phase) * bobAmp;
      const y =
        runtime.seaY(x, z) +
        p.sy * 0.2 -
        (1 - place.rise) * RISE_FROM_M +
        bob * (me ? 0.4 : place.rise);
      dummy.position.set(x, y, z);
      dummy.rotation.set(
        Math.sin(wall * 0.7 + p.phase * 1.3) * rock,
        place.yaw,
        Math.sin(wall * 0.6 + p.phase * 0.7) * rock
      );
      if (isRing) {
        // The ring is built to her size (`LIFEBUOY_RING`): her diameter.
        const r = p.sx / (2 * LIFEBUOY_RING.outerM);
        dummy.scale.set(r, r, r);
        ringsShown += 1;
      } else dummy.scale.set(p.sx, p.sy, p.sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(slot, dummy.matrix);
    }
    meshes.forEach((m, k) => {
      m.count = counts[k];
      m.visible = counts[k] > 0;
      m.instanceMatrix.needsUpdate = true;
    });
    rings.count = ringCount;
    rings.visible = ringsShown > 0;
    rings.instanceMatrix.needsUpdate = true;
  }, -1.4);

  return (
    <>
      {parts.meshes.map((m) => (
        <primitive key={m.name} object={m} />
      ))}
      <primitive object={parts.rings} />
    </>
  );
}

/** A small piece's place round a player on the wreckage (three x, z). */
function roundMe(p: WreckagePiece, me: FloatRuntime, out: WreckagePlace): void {
  const u = (p.r0 - 3) / 18;
  const r = 2.5 + u * ROUND_ME_M;
  let x = Math.cos(p.angle) * r;
  let z = Math.sin(p.angle) * r;
  // Nudged aside by the big ones.
  for (const ride of me.state.rides) {
    const clear =
      (RIDES[ride.kind].length + RIDES[ride.kind].beam) / 4 +
      CLEAR_OF_RIDE_M +
      p.sx * 0.3;
    const dx = x - ride.x;
    const dz = z - ride.z;
    const d = Math.hypot(dx, dz);
    if (d >= clear) continue;
    const k = d > 1e-3 ? clear / d : 0;
    x = ride.x + (k ? dx * k : clear);
    z = ride.z + dz * k;
  }
  out.x = me.x + x;
  out.z = me.z + z;
  out.yaw = p.yaw0;
  out.rise = 1;
}
