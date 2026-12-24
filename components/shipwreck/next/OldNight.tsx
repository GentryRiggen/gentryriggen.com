"use client";
/* eslint-disable react-hooks/immutability -- the scene's camera is moved in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { PerspectiveCamera } from "three";
import NightScene from "@/components/shipwreck/scene/NightScene";
import {
  createSceneRuntime,
  type SceneRuntime,
} from "@/components/shipwreck/scene/runtime";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { useMemo } from "react";

interface OldNightProps {
  store: PlaybackStore;
  /** The new night's camera, while both share one; null: its own. */
  getCamera: () => PerspectiveCamera | null;
}

/** The game's own scene, untouched, at its best quality. */
export default function OldNight({ store, getCamera }: OldNightProps) {
  const runtime = useMemo(() => createSceneRuntime(), []);
  return (
    <NightScene store={store} runtime={runtime} autoQuality={false}>
      <SharedCamera runtime={runtime} getCamera={getCamera} />
    </NightScene>
  );
}

function SharedCamera({
  runtime,
  getCamera,
}: {
  runtime: SceneRuntime;
  getCamera: OldNightProps["getCamera"];
}) {
  useFrame(({ camera }) => {
    const from = getCamera();
    if (!from || !(camera instanceof PerspectiveCamera)) return;
    camera.position.copy(from.position);
    camera.quaternion.copy(from.quaternion);
    if (camera.fov !== from.fov || camera.near !== from.near) {
      camera.fov = from.fov;
      camera.near = from.near;
      camera.updateProjectionMatrix();
    }
    camera.updateMatrixWorld();
    runtime.underwater = camera.position.y < 0;
    // After the game's camera (-1), before its sea draws the mirror (-0.5):
    // any later and its reflection is of the wrong view.
  }, -0.9);
  return null;
}
