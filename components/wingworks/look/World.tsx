"use client";

import { useEffect, useMemo } from "react";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ISLANDS, islandReach, WORLD } from "@/lib/wingworks/world/archipelago";
import { HANGAR_POS } from "@/lib/wingworks/world/home";
import type {
  AirportId,
  World as WorldData,
} from "@/lib/wingworks/world/world";
import { landGeometry } from "../flight/terrain";
import { once, share } from "../flight/world/buildCache";
import Buildings from "../flight/world/Buildings";
import Clouds from "../flight/world/Clouds";
import Forest from "../flight/world/Forest";
import Sea from "../flight/world/Sea";
import SunShafts from "../flight/world/SunShafts";
import Runways from "./Runways";

const ZERO = { x: 0, y: 0, z: 0 };
const ALL: readonly AirportId[] = ISLANDS.map((d) => d.id);

/**
 * The world with only what stands on the given islands: their runways and
 * landmarks (each inside its island's square).
 */
function only(ids: readonly AirportId[]): WorldData {
  const reaches = ISLANDS.filter((d) => ids.includes(d.id)).map(islandReach);
  const inside = (p: { x: number; z: number }) =>
    reaches.some(
      (r) => Math.abs(p.x - r.cx) <= r.half && Math.abs(p.z - r.cz) <= r.half
    );
  return {
    ...WORLD,
    runways: WORLD.runways.filter((w) => inside(w.centre)),
    landmarks: WORLD.landmarks.filter((l) => inside(l.pos)),
  };
}

/**
 * Every island in `ids`' land in one geometry (one draw call however
 * many), built once per page load (`share` wraps it for each mount).
 */
export function landTemplate(ids: readonly AirportId[]) {
  return once(WORLD, `land:${ids.join(",")}`, () => {
    const parts = ISLANDS.filter((d) => ids.includes(d.id)).map((d) =>
      landGeometry(WORLD, islandReach(d))
    );
    if (parts.length === 1) return parts[0];
    const g = mergeGeometries(parts, false);
    for (const p of parts) p.dispose();
    if (!g) throw new Error("wingworks: land could not be merged");
    return g;
  });
}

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
  /**
   * The islands drawn (default every one). The hangar draws only home: its
   * doors face inland, and the others are behind it.
   */
  islands?: readonly AirportId[];
  /** The sea's waves and glitter, the sails and the falls hold still. */
  reducedMotion?: boolean;
  /** The long sun shafts over the sea (the flight's sky). */
  shafts?: boolean;
}

/**
 * The archipelago at golden hour, as both screens draw it: each island's
 * land, the sea with its shallows round every island, the runways and
 * home's apron, the woods, the buildings and landmarks, and the clouds
 * (and the sun shafts when asked). The flight draws it where it is; the
 * hangar draws home round itself, so what you see out of the open doors is
 * where you take off. The hangar's shed is not here: the flight adds it,
 * and in the hangar you are inside it.
 */
export default function World({
  origin,
  islands = ALL,
  reducedMotion = false,
  shafts = false,
}: WorldProps) {
  const key = islands.join(",");
  const ids = useMemo(() => key.split(",") as AirportId[], [key]);
  const view = useMemo(
    () => once(WORLD, `view:${ids.join(",")}`, () => only(ids)),
    [ids]
  );
  const land = useMemo(() => share(landTemplate(ids)), [ids]);
  useEffect(() => () => land.dispose(), [land]);
  return (
    <>
      <group position={[-origin.x, -origin.y, -origin.z]}>
        <mesh geometry={land} receiveShadow>
          <meshStandardMaterial vertexColors flatShading roughness={0.95} />
        </mesh>
        <Sea
          world={WORLD}
          islands={ids}
          origin={origin}
          reducedMotion={reducedMotion}
        />
        <Runways world={view} origin={ZERO} />
        {ids.includes("home") && <Apron />}
        <Forest world={WORLD} islands={ids} />
        <Buildings
          world={WORLD}
          islands={ids}
          landmarks={view.landmarks}
          reducedMotion={reducedMotion}
        />
        <Clouds origin={origin} />
      </group>
      {/* Placed round the camera in its own shader, so not offset. */}
      {shafts && <SunShafts />}
    </>
  );
}
