"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Object3D, Vector3 } from "three";
import { applyBodyPose } from "@/components/shipwreck/model/pose";
import { tiltDeg } from "@/lib/shipwreck/people/boatPeople";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { revenge } from "@/lib/shipwreck/ships/revenge";
import { CrewDraw, createCrewMaterial, createCrewPerson } from "../crewMesh";
import type { SceneRuntime } from "../runtime";
import { PIRATES } from "./pirateMesh";

/**
 * Blackbeard and a dozen of his crew on her decks (1.89), until they go to
 * the boats or the rail (`BoatPeople`): he is on the poop, one steers, the
 * others are about her waist and quarterdeck, all well aft of the mast that
 * comes down. Nobody stays on a deck that leans hard.
 */

interface RevengeCrewProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  isOn: boolean;
  reducedMotion: boolean;
}

type Place = "poop" | "quarter" | "waist";
interface Hand {
  /** Ship frame: forward, to port (m). */
  x: number;
  y: number;
  on: Place;
  /** Facing (rad, to port of forward). */
  yaw: number;
}

export const HANDS: readonly Hand[] = [
  { x: -10.7, y: 0.9, on: "poop", yaw: 0.5 },
  { x: -8.6, y: 0, on: "quarter", yaw: 0 },
  { x: -6.3, y: 1.3, on: "quarter", yaw: 1.4 },
  { x: -7.4, y: -1.2, on: "quarter", yaw: -1.5 },
  { x: -5.7, y: -0.9, on: "quarter", yaw: -0.4 },
  { x: -12.2, y: -1.3, on: "poop", yaw: -1.3 },
  { x: -12.6, y: 1.7, on: "poop", yaw: 1.9 },
  { x: -4.4, y: 1.3, on: "waist", yaw: 1.2 },
  { x: -1.9, y: -1.3, on: "waist", yaw: -1.4 },
  { x: 0.4, y: 1.4, on: "waist", yaw: 1.7 },
  { x: 0.7, y: -1.2, on: "waist", yaw: -1.1 },
  { x: 2.6, y: 0.7, on: "waist", yaw: 0.9 },
];
/** They stand down by this much lean (deg). */
const LEAN_DEG = [15, 21] as const;
const NEAR_M = 30;
const SHOWN_M = 600;

/** The deck under a hand (ship frame, m). */
export function deckUnder(h: { x: number; on: Place }): number {
  const upper = revenge.decks.find((d) => d.name === "Upper")!.z;
  const [, quarter, poop] = revenge.superstructure;
  const lift = revenge.sheerZ(h.x) - revenge.depth;
  if (h.on === "waist") return upper + lift + 0.02;
  return (
    upper + lift + (h.on === "poop" ? poop.topZ : quarter.topZ) - revenge.depth
  );
}

function clamp01(u: number): number {
  return u < 0 ? 0 : u > 1 ? 1 : u;
}

export default function RevengeCrew({
  store,
  runtime,
  isOn,
  reducedMotion,
}: RevengeCrewProps) {
  const parts = useMemo(() => {
    const uTime = { value: 0 };
    const material = createCrewMaterial({ uTime, uRow: { value: 0 } }, PIRATES);
    const n = HANDS.length;
    return {
      uTime,
      material,
      far: new CrewDraw("far", n, material, "pirates", PIRATES),
      near: new CrewDraw("near", n, material, "pirates-near", PIRATES),
      person: createCrewPerson(),
      ship: new Object3D(),
      v: new Vector3(),
    };
  }, []);
  useEffect(() => {
    const meshes = [parts.far.mesh, parts.near.mesh];
    runtime.noMirror.push(...meshes);
    return () => {
      for (const o of meshes) {
        const i = runtime.noMirror.indexOf(o);
        if (i >= 0) runtime.noMirror.splice(i, 1);
      }
      parts.far.dispose();
      parts.near.dispose();
      parts.material.dispose();
    };
  }, [parts, runtime]);

  useFrame((frameState) => {
    const { far, near, person: q, ship, v } = parts;
    far.begin();
    near.begin();
    const s = store.getState();
    const body = runtime.frame?.bodies[0];
    const isShown = isOn && !runtime.dive && !runtime.shipGone && !s.xray;
    if (isShown && body) {
      const { t } = s;
      applyBodyPose(ship, body);
      ship.updateMatrixWorld();
      const e = ship.matrixWorld.elements;
      const heading = Math.atan2(-e[2], e[0]);
      const wall = reducedMotion ? 0 : frameState.clock.elapsedTime;
      parts.uTime.value = wall;
      const cam = frameState.camera.position;
      const level = clamp01(
        (LEAN_DEG[1] - tiltDeg(body.pitch, body.roll)) /
          (LEAN_DEG[1] - LEAN_DEG[0])
      );
      // Off to the boats or the rail: the captain the last of them.
      const plan = s.track ? runtime.splash.plan : null;
      const boat = s.track?.events.find((ev) => ev.kind === "boat-lowered");
      const first = Math.min(
        boat ? boat.t - 14 : Infinity,
        plan?.people.reduce((m, p) => Math.min(m, p.showT), Infinity) ??
          Infinity
      );
      HANDS.forEach((h, i) => {
        const goes =
          i === 0 ? (runtime.captainT ?? Infinity) : first + i * 1.3 - 4;
        const there = clamp01((goes - t) / 0.7 + 1) * level;
        if (there <= 0.01) return;
        v.set(h.x, deckUnder(h), -h.y).applyMatrix4(ship.matrixWorld);
        const d = v.distanceTo(cam);
        if (d > SHOWN_M || v.y < 0.4) return;
        q.who = 400 + i * 13;
        q.captain = i === 0;
        q.x = v.x;
        q.y = v.y;
        q.z = v.z;
        q.scale = there * (0.95 + 0.1 * ((i * 0.618) % 1));
        q.phase = i * 1.3;
        q.yaw = heading + h.yaw + 0.25 * Math.sin(wall * 0.3 + i * 2);
        q.lean = 0.03 + 0.02 * Math.sin(wall * 0.7 + i);
        // The one at the wheel holds it.
        q.arms = i === 1 ? 1.25 : 0.12 + 0.06 * Math.sin(wall * 0.9 + i * 2);
        q.wave =
          i > 1 && !reducedMotion
            ? clamp01((Math.sin(wall * 0.4 + i * 2.4) - 0.7) * 6)
            : 0;
        if (s.quality !== "low" && d < NEAR_M && near.add(q)) return;
        far.add(q);
      });
    }
    far.end();
    near.end();
    runtime.people.count += far.count + near.count;
    runtime.people.triangles += far.triangles + near.triangles;
  }, -1.43);

  return (
    <>
      <primitive object={parts.far.mesh} />
      <primitive object={parts.near.mesh} />
    </>
  );
}
