"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { Matrix4, Object3D, Vector3 } from "three";
import {
  campPeople,
  olympicPeople,
  staysLevel,
  tentCityPeople,
  type StoryPerson,
} from "@/lib/shipwreck/people/storyPeople";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { isRamSpec } from "@/lib/shipwreck/ram/marker";
import { storyIdOf, type ShipSpec } from "@/lib/shipwreck/ships/types";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import { applyBodyPose } from "@/components/shipwreck/model/pose";
import { CrewDraw, createCrewMaterial, createCrewPerson } from "./crewMesh";
import { useWarmProgram } from "./dive/useWarmProgram";
import { BOATS_NEAR, CAMP, iceBoatPlace, LOOKOUT, TENTS } from "./enduranceIce";
import { HIP } from "./figureMesh";
import type { SceneRuntime } from "./runtime";
import { triumphDeckLayout } from "./triumphDeckLayout";

/**
 * The people of the stories where everyone lived (design 2026-12-25), away
 * from any lifeboat: who, where and when is
 * `lib/shipwreck/people/storyPeople.ts`. They stand about as the lifeboats'
 * people do, in coats, with no lifejackets. One instanced draw, and one
 * more of rounder figures close by.
 */

interface StoryPeopleProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  /** The parent's switch. */
  isOn: boolean;
  reducedMotion: boolean;
}

const NEAR_MAX = 24;
const NEAR_M = 26;
/** Further off than this nobody is drawn (m), at the low tier nearer. */
const SHOWN_M = { high: 700, medium: 500, low: 220 } as const;

/** Whether her story has anybody away from the lifeboats. */
export function hasStoryPeople(spec: ShipSpec): boolean {
  const story = storyIdOf(spec);
  if (story === "endurance") return !spec.iceLetsGo;
  if (story === "triumph") return !spec.fireNeverStarts;
  // (Not when another ship of the game bumps into her: that may sink her.)
  return story === "olympic" && spec.id === "olympic" && !isRamSpec(spec);
}

function peopleOf(spec: ShipSpec): StoryPerson[] {
  const story = storyIdOf(spec);
  if (story === "triumph") return tentCityPeople(triumphDeckLayout(spec).items);
  if (story === "olympic") return olympicPeople(spec);
  // The camp: clear of its tents, boats, stores and look-out.
  const boats = [0, 1, 2].flatMap((i) => {
    const at = iceBoatPlace(i, 1e6)!;
    return [-2.2, 0, 2.2].map((u) => ({
      x: at.x + Math.cos(at.yaw) * u,
      z: at.z - Math.sin(at.yaw) * u,
      r: 1.9,
    }));
  });
  return campPeople(CAMP, BOATS_NEAR, [
    ...boats,
    ...TENTS.map((t) => ({ x: t.x, z: t.z, r: 2.3 * t.size })),
    { x: CAMP.x + 14, z: CAMP.z + 4, r: 2.6 },
    { x: CAMP.x - 2, z: CAMP.z - 6, r: 2.6 },
    { x: LOOKOUT.x, z: LOOKOUT.z, r: 2 },
  ]);
}

export default function StoryPeople({
  store,
  runtime,
  spec,
  isOn,
  reducedMotion,
}: StoryPeopleProps) {
  const parts = useMemo(() => {
    const uTime = { value: 0 };
    const material = createCrewMaterial({ uTime, uRow: { value: 0 } });
    const people = peopleOf(spec);
    return {
      uTime,
      material,
      people,
      far: new CrewDraw("far", people.length, material, "story-people"),
      near: new CrewDraw("near", NEAR_MAX, material, "story-people-near"),
      person: createCrewPerson(),
      ship: new Object3D(),
      inverse: new Matrix4(),
      v: new Vector3(),
      cam: new Vector3(),
      level: { track: null as SimTrack | null, n: 0, isLevel: false },
    };
  }, [spec]);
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
  useWarmProgram(parts.far.mesh);

  useFrame((frameState) => {
    const p = parts;
    p.far.begin();
    p.near.begin();
    const s = store.getState();
    const body = runtime.frame?.bodies[0];
    const isShown =
      isOn && !runtime.dive && !runtime.shipGone && !s.preview && !s.xray;
    if (isShown && body && s.track) {
      const t = s.t;
      // Checked again as the run is worked out.
      const n = s.done ? -1 : Math.floor(s.track.frames.length / 40);
      if (p.level.track !== s.track || p.level.n !== n) {
        p.level.track = s.track;
        p.level.n = n;
        p.level.isLevel = staysLevel(s.track, s.done, t);
      }
      applyBodyPose(p.ship, body);
      p.ship.updateMatrixWorld();
      const heading = p.ship.matrixWorld.elements;
      const shipYaw = Math.atan2(-heading[2], heading[0]);
      const wall = reducedMotion ? 0 : frameState.clock.elapsedTime;
      p.uTime.value = wall;
      const cam = frameState.camera.position;
      const reach = SHOWN_M[s.quality];
      const q = p.person;
      q.orange = -1;
      q.bright = p.people[0]?.on === "deck" && storyIdOf(spec) === "triumph";
      for (let k = 0; k < p.people.length; k += 1) {
        const who = p.people[k];
        if (t < who.from || t > who.to) continue;
        if (who.on === "deck") {
          if (!p.level.isLevel) continue;
          p.v.set(who.x, who.z, -who.y).applyMatrix4(p.ship.matrixWorld);
          q.yaw = who.yaw + shipYaw;
        } else {
          p.v.set(who.x, who.y, who.z);
          q.yaw = who.yaw;
        }
        const far = p.v.distanceTo(cam);
        // (Each shrinks away as the camera leaves; none pops.)
        const u = Math.min(1, (reach - far) / (reach * 0.12));
        const grown = reducedMotion
          ? 1
          : Math.min(1, (t - who.from) / 3 + 0.05);
        if (u <= 0) continue;
        q.who = k * 5 + 11;
        q.scale = u * grown * (0.94 + 0.1 * ((k * 0.618) % 1));
        q.x = p.v.x;
        q.z = p.v.z;
        q.sit = who.pose === "sit" ? 1 : 0;
        // Sitting on the ground: their hips a hand over it.
        q.y = p.v.y - q.sit * (HIP[1] - 0.16) * q.scale;
        q.phase = k * 1.3;
        q.lean = 0.03 + 0.02 * Math.sin(wall * 0.7 + k);
        q.arms = who.pose === "sit" ? 0.8 : 0.1 + 0.05 * Math.sin(wall + k * 2);
        // Now and then somebody waves (all of them at the pier).
        const gust = Math.sin(wall * 0.45 + k * 2.4);
        q.wave =
          t >= (who.wavesFrom ?? Infinity) && !reducedMotion
            ? Math.max(0, Math.min(1, (gust + 0.2) * 4))
            : 0;
        if (s.quality !== "low" && far < NEAR_M && p.near.add(q)) continue;
        p.far.add(q);
      }
    }
    p.far.end();
    p.near.end();
    runtime.people.count += p.far.count + p.near.count;
    runtime.people.triangles += p.far.triangles + p.near.triangles;
  }, -1.44);

  return (
    <>
      <primitive object={parts.far.mesh} />
      <primitive object={parts.near.mesh} />
    </>
  );
}
