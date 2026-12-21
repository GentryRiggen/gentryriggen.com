"use client";

import { useEffect, useMemo } from "react";
import { ISLANDS, islandReach, WORLD } from "@/lib/wingworks/world/archipelago";
import { HANGAR_POS } from "@/lib/wingworks/world/home";
import type { World as WorldData } from "@/lib/wingworks/world/world";
import { landGeometry } from "../flight/terrain";
import Buildings from "../flight/world/Buildings";
import Clouds from "../flight/world/Clouds";
import Forest from "../flight/world/Forest";
import Sea from "../flight/world/Sea";
import SunShafts from "../flight/world/SunShafts";
import Runways from "./Runways";

const ZERO = { x: 0, y: 0, z: 0 };

/**
 * The world with only what stands on the home island: its runway and
 * landmarks (the land and sea are drawn round the origin only, so the other
 * islands' trees and runways would hang over open water). Drawing the
 * other islands comes later.
 */
const HOME_ONLY: WorldData = (() => {
  const r = islandReach(ISLANDS[0]);
  const inside = (p: { x: number; z: number }) =>
    Math.abs(p.x - r.cx) <= r.half && Math.abs(p.z - r.cz) <= r.half;
  return {
    ...WORLD,
    runways: WORLD.runways.filter((w) => inside(w.centre)),
    landmarks: WORLD.landmarks.filter((l) => inside(l.pos)),
  };
})();

/** The apron in front of the hangar and the taxiway to the runway. */
function Apron() {
  return (
    <group position={[HANGAR_POS.x, HANGAR_POS.y + 0.04, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 26]} receiveShadow>
        <planeGeometry args={[48, 22]} />
        <meshStandardMaterial color="#7a8088" roughness={0.9} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 22]}>
        <planeGeometry args={[0.5, 16]} />
        <meshStandardMaterial color="#f0c341" roughness={0.8} />
      </mesh>
    </group>
  );
}

interface WorldProps {
  /** The world point drawn at the scene's origin. */
  origin: { x: number; y: number; z: number };
  /** The sea's waves and glitter hold still. */
  reducedMotion?: boolean;
  /** The long sun shafts over the sea (the flight's sky). */
  shafts?: boolean;
}

/**
 * The home island at golden hour, as both screens draw it: the land, the
 * sea, the runways and the apron, the woods, the buildings and the clouds
 * (and the sun shafts when asked). The flight draws it where it is; the
 * hangar draws it round itself, so what you see out of the open doors is
 * where you take off. The hangar's shed is not here: the flight adds it,
 * and in the hangar you are inside it.
 */
export default function World({
  origin,
  reducedMotion = false,
  shafts = false,
}: WorldProps) {
  const land = useMemo(() => landGeometry(WORLD), []);
  useEffect(() => () => land.dispose(), [land]);
  return (
    <>
      <group position={[-origin.x, -origin.y, -origin.z]}>
        <mesh geometry={land} receiveShadow>
          <meshStandardMaterial vertexColors flatShading roughness={0.95} />
        </mesh>
        <Sea world={WORLD} origin={origin} reducedMotion={reducedMotion} />
        <Runways world={HOME_ONLY} origin={ZERO} />
        <Apron />
        <Forest world={HOME_ONLY} />
        <Buildings world={HOME_ONLY} />
        <Clouds origin={origin} />
      </group>
      {/* Placed round the camera in its own shader, so not offset. */}
      {shafts && <SunShafts />}
    </>
  );
}
