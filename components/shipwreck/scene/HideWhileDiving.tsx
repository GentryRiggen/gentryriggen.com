"use client";

import { useFrame } from "@react-three/fiber";
import { useRef, type ReactNode } from "react";
import type { Group } from "three";
import type { DiveRuntime, SceneRuntime } from "./runtime";

/** The sea shows while diving this many visibilities under it. */
export const SURFACE_SHOWS = 1.5;

/**
 * Whether a `HideWhileDiving` group is drawn: always outside a dive;
 * while diving only a `nearSurface` one (the sea), and only while the
 * surface is within `SURFACE_SHOWS` × the water's visibility of the sub.
 */
export function shownWhileDiving(
  dive: Pick<DiveRuntime, "depthM" | "water"> | null,
  nearSurface: boolean
): boolean {
  return (
    dive === null ||
    (nearSurface && dive.depthM < dive.water.visibilityM * SURFACE_SHOWS)
  );
}

interface HideWhileDivingProps {
  runtime: SceneRuntime;
  name: string;
  nearSurface?: boolean;
  children: ReactNode;
}

/**
 * Its children not drawn while diving (spec R20: the sky and the sea
 * surface are far beyond the fog): `visible` toggled each frame, never
 * unmounted, so nothing rebuilds on the way in or out. `nearSurface` (the
 * sea) still shows while the surface is within sight of the sub (1.5× the
 * water's visibility, where the fog is all but whole): a shallow wreck
 * like the Concordia's, half out of the water, needs her waterline. Its
 * mirror pass stays off while diving (Sea.tsx).
 */
export default function HideWhileDiving({
  runtime,
  name,
  nearSurface = false,
  children,
}: HideWhileDivingProps) {
  const ref = useRef<Group>(null);
  useFrame(() => {
    const g = ref.current;
    if (!g) return;
    g.visible = shownWhileDiving(runtime.dive, nearSurface);
  }, -0.9);
  return (
    <group ref={ref} name={name}>
      {children}
    </group>
  );
}
