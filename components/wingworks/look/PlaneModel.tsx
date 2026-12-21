"use client";
/* eslint-disable react-hooks/immutability -- three.js materials are animated every frame */

import { useEffect, useMemo, type Ref } from "react";
import { useFrame } from "@react-three/fiber";
import { Color, type Group, type MeshStandardMaterial } from "three";
import type { PlaneDesign } from "@/lib/wingworks/build/design";
import { layout } from "@/lib/wingworks/build/layout";
import { PARTS } from "@/lib/wingworks/parts/catalog";
import {
  BoosterFlame,
  ChuteCanopy,
  JetPlume,
  type LivePlane,
} from "./CleverFx";
import { materialFor, type Look } from "./materials";
import { mergePlane } from "./mergePlane";
import PartMesh from "./PartMesh";

interface PlaneModelProps {
  design: PlaneDesign;
  /** Draw it as a placing ghost: green fits, red doesn't. */
  ghost?: "fits" | "blocked";
  /** Only these parts (the new ones in a ghost). */
  only?: ReadonlySet<string>;
  /** The selected part and its twin glow softly. */
  selected?: ReadonlySet<string>;
  /** Propeller turns a second. */
  spin?: number;
  shadows?: boolean;
  /**
   * In flight: the flight itself, read each frame, for the balloon's fill,
   * the boosters' flames, the parachute's canopy and the jet's glow.
   */
  live?: LivePlane;
  /**
   * Draw every part's still pieces as one mesh per paint (the flying plane);
   * parts then only draw what moves. Not for ghosts or a selection halo.
   */
  merged?: boolean;
  ref?: Ref<Group>;
}

/** The jet's glow idling, and at full throttle. */
const GLOW_IDLE = new Color("#b4421a");
const GLOW_FULL = new Color("#ffc46b");

/**
 * A plane drawn from its design, in plane-local metres (+x nose, +y up,
 * +z right). Each part's group carries `userData.uid` for picking. A
 * left-side twin is its right-hand part reflected across z = 0, exactly as
 * layout() says.
 */
export default function PlaneModel({
  design,
  ghost,
  only,
  selected,
  spin = 0,
  shadows = true,
  live,
  merged = false,
  ref,
}: PlaneModelProps) {
  const parts = useMemo(() => layout(design.parts), [design.parts]);
  const flying = !!live;
  // Its own glow, so one plane's throttle never lights another's jet.
  const glow = useMemo(
    () =>
      flying
        ? (materialFor("glow", "normal") as MeshStandardMaterial).clone()
        : undefined,
    [flying]
  );
  useEffect(() => () => glow?.dispose(), [glow]);
  useFrame(() => {
    if (!glow || !live) return;
    const t = Math.min(Math.max(live.throttle, 0), 1);
    glow.emissive.copy(GLOW_IDLE).lerp(GLOW_FULL, t);
    glow.emissiveIntensity = 0.8 + 1.2 * t;
  });
  const baked = useMemo(
    () => (merged ? mergePlane(parts, only) : []),
    [merged, parts, only]
  );
  useEffect(
    () => () => {
      for (const b of baked) b.geometry.dispose();
    },
    [baked]
  );
  return (
    <group ref={ref}>
      {baked.map((b) => (
        <mesh
          key={b.paint}
          geometry={b.geometry}
          material={materialFor(b.paint, "normal")}
          castShadow={shadows}
          receiveShadow={shadows}
        />
      ))}
      {parts.map((r) => {
        const uid = r.placed.uid;
        if (only && !only.has(uid)) return null;
        const look: Look =
          ghost ?? (selected?.has(uid) ? "selected" : "normal");
        const def = PARTS[r.placed.part];
        return (
          <group key={uid}>
            <group
              userData={{ uid }}
              position={[r.pos.x, r.pos.y, r.pos.z]}
              quaternion={[r.rot.x, r.rot.y, r.rot.z, r.rot.w]}
            >
              <group scale={[1, 1, r.mirrored ? -1 : 1]}>
                <PartMesh
                  part={r.placed.part}
                  look={look}
                  spin={spin}
                  shadows={shadows}
                  fill={
                    live && def.balloon
                      ? () => live.clever.balloonFill
                      : undefined
                  }
                  glowMaterial={glow}
                  merged={merged}
                />
                {live && def.booster && (
                  <BoosterFlame lit={() => uid in live.clever.boosterLeft} />
                )}
                {live && def.engine?.kind === "jet" && (
                  <JetPlume throttle={() => live.throttle} />
                )}
              </group>
            </group>
            {live && def.chute && (
              <group position={[r.pos.x, r.pos.y, r.pos.z]}>
                <ChuteCanopy live={live} />
              </group>
            )}
          </group>
        );
      })}
    </group>
  );
}
