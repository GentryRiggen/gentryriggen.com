"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  BufferGeometry,
  Float32BufferAttribute,
  LineBasicMaterial,
  LineSegments,
} from "three";
import { useStore } from "zustand";
import {
  rescueLivery,
  rescueShipAt,
  type Rescue,
  type RescueShipState,
} from "@/lib/shipwreck/people/rescue";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { getShip } from "@/lib/shipwreck/ships";
import type { WreckId } from "@/lib/shipwreck/ships/types";
import type { BodyPose } from "@/lib/shipwreck/sim/track";
import TitanicModel from "../model/TitanicModel";
import type { TitanicHandles } from "../model/shipModel";
import { applyBodyPose } from "../model/pose";
import type { SceneRuntime } from "./runtime";

/**
 * The big ship that comes for everybody (1.83): one of the game's own ships
 * at a light tier, posed from `lib/shipwreck/people/rescue.ts`, with her nets
 * down her side. Built as soon as the run knows who she is, so nothing is
 * built in the middle of the rescue.
 */

const ROPE = 0xb09a6c;

interface RescueShipProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  /** Whose wreck it is: her paint is of its year. */
  story: WreckId;
  /** Her window lights (less by day). */
  lightShare: number;
}

export default function RescueShip({
  store,
  runtime,
  story,
  lightShare,
}: RescueShipProps) {
  const ship = useStore(store, (s) => s.rescue?.ship ?? null);
  const quality = useStore(store, (s) => s.quality);
  const handles = useRef<TitanicHandles | null>(null);
  const { gl, scene, camera } = useThree();
  const onReady = useCallback(
    (h: TitanicHandles) => {
      h.root.name = "rescue-ship";
      // Her programs now, not as she comes into sight.
      h.root.visible = true;
      gl.compile(h.root, camera, scene);
      h.root.visible = false;
    },
    [gl, camera, scene]
  );
  const nets = useMemo(() => {
    const mesh = new LineSegments(
      new BufferGeometry(),
      new LineBasicMaterial({ color: ROPE })
    );
    mesh.name = "rescue-nets";
    mesh.frustumCulled = false;
    mesh.visible = false;
    return { mesh, of: null as Rescue | null };
  }, []);
  useEffect(
    () => () => {
      nets.mesh.geometry.dispose();
      (nets.mesh.material as LineBasicMaterial).dispose();
    },
    [nets]
  );
  const st = useMemo(
    () => ({
      at: { back: 0, way: 0, x: 0, y: 0 } as RescueShipState,
      body: {
        part: "whole",
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        pitch: 0,
        roll: 0,
      } as BodyPose,
    }),
    []
  );

  useFrame((state) => {
    const s = store.getState();
    const h = handles.current;
    // (Last frame's plan: this runs before the people.)
    const r = runtime.splash.plan?.rescue ?? null;
    const at = r && !runtime.dive ? rescueShipAt(r, s.t, st.at) : null;
    const isShown = !!r && !!at && s.rescue?.ship === r.ship;
    runtime.rescue = isShown ? r : null;
    nets.mesh.visible = isShown && s.t > r!.alongT - 2;
    if (!h) return;
    h.root.visible = isShown;
    if (!isShown || !r || !at) return;
    const wall = state.clock.elapsedTime;
    const { body } = st;
    body.x = at.x;
    body.y = at.y;
    body.z =
      -r.draughtM + (runtime.sea.storm ? runtime.seaY(at.x, -at.y) * 0.3 : 0);
    body.yaw = r.yaw;
    body.roll = 0.004 * Math.sin(wall * 0.5);
    body.pitch = 0.002 * Math.sin(wall * 0.37);
    applyBodyPose(h.whole, body);
    const lit = runtime.days ? runtime.days.lights : lightShare;
    (nets.mesh.material as LineBasicMaterial).color
      .set(ROPE)
      .multiplyScalar(lit > 0.5 ? 0.22 : 0.8);
    h.setPower(runtime.days ? runtime.days.lights : lightShare);
    if (nets.of !== r) {
      nets.of = r;
      nets.mesh.geometry.dispose();
      nets.mesh.geometry = netGeometry(r);
    }
  }, -1.6);

  if (!ship) return null;
  return (
    <>
      <TitanicModel
        key={ship}
        spec={getShip(ship)}
        quality={quality === "low" ? "low" : "medium"}
        livery={rescueLivery(ship, story)}
        ref={handles}
        onReady={onReady}
      />
      <primitive object={nets.mesh} />
    </>
  );
}

/** Rope squares down her side under each place they climb. */
function netGeometry(r: Rescue): BufferGeometry {
  const pos: number[] = [];
  const vx = Math.cos(r.yaw);
  const vy = Math.sin(r.yaw);
  const HALF = 0.85;
  for (const n of r.nets) {
    const [fx, fy] = n.foot;
    const [tx, ty, tz] = n.top;
    const put = (side: number, z: number) => {
      const u = Math.max(0, z / tz);
      pos.push(
        fx + (tx - fx) * u - r.ux * 0.2 + vx * side,
        z,
        -(fy + (ty - fy) * u - r.uy * 0.2 + vy * side)
      );
    };
    for (let k = 0; k <= 4; k += 1) {
      const w = -HALF + (2 * HALF * k) / 4;
      put(w, -1);
      put(w, tz + 0.2);
    }
    for (let z = 0; z < tz; z += 0.55) {
      put(-HALF, z);
      put(HALF, z);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  return g;
}
