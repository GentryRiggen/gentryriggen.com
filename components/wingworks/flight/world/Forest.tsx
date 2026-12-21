"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  Object3D,
  type BufferGeometry,
  type InstancedMesh,
} from "three";
import type { AirportId, World } from "@/lib/wingworks/world/world";
import {
  scatterRocks,
  scatterTrees,
  type Prop,
  type TreeKind,
} from "./scatter";
import { boulder, palmTree, pineTree, roundTree } from "./shapes";

interface KindProps {
  make: () => BufferGeometry;
  props: Prop[];
  /** Colour for a prop's 0..1 tint (multiplies its own colours). */
  tintOf: (t: number, out: Color) => Color;
  /** How far into the ground it sits, times its size. */
  sink: number;
  /** Rocks tip a little; trees stand straight. */
  tilt?: boolean;
}

/** One kind of decoration, every one of it in a single draw. */
function Kind({ make, props, tintOf, sink, tilt }: KindProps) {
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => make(), [make]);
  useEffect(() => () => geo.dispose(), [geo]);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new Object3D();
    const c = new Color();
    props.forEach((p, i) => {
      o.position.set(p.x, p.y - sink * p.s, p.z);
      o.rotation.set(
        tilt ? (p.tint - 0.5) * 0.5 : 0,
        p.rot,
        tilt ? (p.rot % 1) * 0.3 : 0
      );
      o.scale.setScalar(p.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, tintOf(p.tint, c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [props, sink, tilt, tintOf]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, props.length]}>
      <meshStandardMaterial vertexColors flatShading roughness={0.92} />
    </instancedMesh>
  );
}

// Each tree a little lighter, darker or yellower than the next, all
// leaning warm (the low sun does the rest).
const LEAF_A = new Color(0.8, 0.86, 0.66);
const LEAF_B = new Color(1.2, 1.12, 0.66);
function leafTint(t: number, out: Color): Color {
  return out.copy(LEAF_A).lerp(LEAF_B, t);
}
// Warm stone, from shaded brown to a sunlit sandy beige.
const ROCK_A = new Color("#8c7b6a");
const ROCK_B = new Color("#b59c7e");
function rockTint(t: number, out: Color): Color {
  return out.copy(ROCK_A).lerp(ROCK_B, t);
}

interface ForestProps {
  world: World;
  /** The islands whose woods are drawn. */
  islands: readonly AirportId[];
}

/**
 * The islands' woods, palms and boulders (decoration: they never collide),
 * every island's of a kind in the same draw call.
 */
export default function Forest({ world, islands }: ForestProps) {
  const key = islands.join(",");
  const trees = useMemo(() => {
    const out: Record<TreeKind, Prop[]> = { round: [], pine: [], palm: [] };
    for (const id of key.split(",") as AirportId[]) {
      const t = scatterTrees(world, id);
      out.round.push(...t.round);
      out.pine.push(...t.pine);
      out.palm.push(...t.palm);
    }
    return out;
  }, [world, key]);
  const rocks = useMemo(
    () =>
      (key.split(",") as AirportId[]).flatMap((id) => scatterRocks(world, id)),
    [world, key]
  );
  return (
    <>
      <Kind make={roundTree} props={trees.round} tintOf={leafTint} sink={0.3} />
      <Kind make={pineTree} props={trees.pine} tintOf={leafTint} sink={0.3} />
      <Kind make={palmTree} props={trees.palm} tintOf={leafTint} sink={0.2} />
      <Kind make={boulder} props={rocks} tintOf={rockTint} sink={0.15} tilt />
    </>
  );
}
