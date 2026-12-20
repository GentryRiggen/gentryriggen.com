"use client";

import { useMemo, type Ref } from "react";
import type { Group } from "three";
import type { PlaneDesign } from "@/lib/wingworks/build/design";
import { layout } from "@/lib/wingworks/build/layout";
import type { Look } from "./materials";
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
  ref?: Ref<Group>;
}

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
  ref,
}: PlaneModelProps) {
  const parts = useMemo(() => layout(design.parts), [design.parts]);
  return (
    <group ref={ref}>
      {parts.map((r) => {
        const uid = r.placed.uid;
        if (only && !only.has(uid)) return null;
        const look: Look =
          ghost ?? (selected?.has(uid) ? "selected" : "normal");
        return (
          <group
            key={uid}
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
              />
            </group>
          </group>
        );
      })}
    </group>
  );
}
