"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  CircleGeometry,
  DoubleSide,
  Group,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  Vector3,
} from "three";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { glassZ, walkMapFor } from "@/lib/shipwreck/walk";
import type { SceneRuntime } from "../scene/runtime";

/**
 * What a room walked keel up (1.28; walk/README.md "Upside down") adds to
 * the scene: the glass floor across the dome's foot (drawn in her frame, so
 * it is where the walker's feet are) and the room's water as a flat
 * translucent disc at the sea's level in it (Interior draws a deck room
 * without water). Nothing is drawn while no one stands in the turned room.
 */

const GLASS = 0xcfe8ff;
const WATER = 0x2a8c8f;
/** The glass floor's rim: a ring this wide (m). */
const RIM_M = 0.25;

const local = new Vector3();
const flat = new Matrix4();
const lift = new Matrix4();

interface CapsizedRoomProps {
  runtime: SceneRuntime;
  spec: ShipSpec;
}

export default function CapsizedRoom({ runtime, spec }: CapsizedRoomProps) {
  const ud = useMemo(() => walkMapFor(spec.id)?.upsideDown ?? null, [spec]);
  const scene = useThree((s) => s.scene);
  type Parts = {
    group: Group;
    glass: Mesh;
    rim: Mesh;
    water: Mesh;
  };
  const built = useRef<Parts | null>(null);
  // Built and disposed in one effect (a double mount disposes the first).
  useEffect(() => {
    if (!ud) return;
    const group = new Group();
    group.name = "capsized-room";
    group.visible = false;
    const glassMat = new MeshBasicMaterial({
      color: GLASS,
      transparent: true,
      opacity: 0.1,
      side: DoubleSide,
      depthWrite: false,
    });
    const rimMat = new MeshBasicMaterial({
      color: GLASS,
      transparent: true,
      opacity: 0.55,
      side: DoubleSide,
      depthWrite: false,
    });
    const waterMat = new MeshBasicMaterial({
      color: WATER,
      transparent: true,
      opacity: 0.72,
      side: DoubleSide,
      depthWrite: false,
    });
    const glassGeo = new CircleGeometry(ud.radiusM, ud.sides * 2);
    const rimGeo = new RingGeometry(ud.radiusM - RIM_M, ud.radiusM, ud.sides);
    const waterGeo = new CircleGeometry(1, 64);
    const glass = new Mesh(glassGeo, glassMat);
    const rim = new Mesh(rimGeo, rimMat);
    const water = new Mesh(waterGeo, waterMat);
    for (const m of [glass, rim, water]) {
      m.matrixAutoUpdate = false;
      m.frustumCulled = false;
      m.renderOrder = 14;
    }
    water.renderOrder = 13;
    group.add(glass, rim, water);
    scene.add(group);
    built.current = { group, glass, rim, water };
    return () => {
      scene.remove(group);
      built.current = null;
      for (const g of [glassGeo, rimGeo, waterGeo]) g.dispose();
      for (const m of [glassMat, rimMat, waterMat]) m.dispose();
    };
  }, [ud, scene]);

  useFrame(() => {
    const parts = built.current;
    if (!parts || !ud) return;
    const turned = runtime.walkTurned;
    const part = runtime.part("whole");
    const on = turned !== null && part !== null;
    parts.group.visible = on;
    if (!on || !part) return;
    part.updateMatrixWorld();
    // Her frame's (x, y, z) is her part's three-local (x, z, -y); a circle
    // lies in its local xy plane, so lay it flat (about x by -90°).
    flat.makeRotationX(-Math.PI / 2);
    lift.makeTranslation(ud.centre[0], glassZ(ud, spec), 0);
    for (const m of [parts.glass, parts.rim]) {
      m.matrix.copy(part.matrixWorld).multiply(lift).multiply(flat);
      m.matrixWorld.copy(m.matrix);
    }
    // The water lies level in the world at its earth z, over the room's
    // middle, as wide as the room is at that height.
    const r = turned.radiusM;
    parts.water.visible = r > 0;
    if (r > 0) {
      local.set(ud.centre[0], turned.shipZ, 0).applyMatrix4(part.matrixWorld);
      lift.makeTranslation(local.x, turned.waterZ, local.z);
      flat.makeRotationX(-Math.PI / 2);
      parts.water.matrix.copy(lift).multiply(flat);
      parts.water.matrix.scale(local.set(r, r, 1));
      parts.water.matrixWorld.copy(parts.water.matrix);
    }
  });
  return null;
}
