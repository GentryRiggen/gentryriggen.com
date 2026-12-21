"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  Color,
  InstancedBufferAttribute,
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
import { once, share, shape } from "./buildCache";
import { boulder, palmTree, pineTree, roundTree } from "./shapes";

/** Where every one of a kind stands and its colour, as instance arrays. */
export interface Placed {
  count: number;
  matrices: Float32Array;
  colours: Float32Array;
}

function place(
  props: readonly Prop[],
  tintOf: (t: number, out: Color) => Color,
  sink: number,
  tilt: boolean
): Placed {
  const matrices = new Float32Array(props.length * 16);
  const colours = new Float32Array(props.length * 3);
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
    o.matrix.toArray(matrices, i * 16);
    tintOf(p.tint, c).toArray(colours, i * 3);
  });
  return { count: props.length, matrices, colours };
}

interface KindProps {
  make: () => BufferGeometry;
  placed: Placed;
}

/** One kind of decoration, every one of it in a single draw. */
function Kind({ make, placed }: KindProps) {
  const ref = useRef<InstancedMesh>(null);
  const geo = useMemo(() => share(shape(make)), [make]);
  useEffect(() => () => geo.dispose(), [geo]);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    m.instanceMatrix.array.set(placed.matrices);
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor = new InstancedBufferAttribute(placed.colours, 3);
    m.computeBoundingSphere();
  }, [placed]);
  return (
    <instancedMesh ref={ref} args={[geo, undefined, placed.count]}>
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
 * Every island in `ids`' trees and rocks of each kind, placed: worked out
 * once per page load (each mount copies the arrays into its own meshes).
 */
export function forestOf(world: World, ids: readonly AirportId[]) {
  return once(world, `forest:${ids.join(",")}`, () => {
    const trees: Record<TreeKind, Prop[]> = { round: [], pine: [], palm: [] };
    const rocks: Prop[] = [];
    for (const id of ids) {
      const t = scatterTrees(world, id);
      trees.round.push(...t.round);
      trees.pine.push(...t.pine);
      trees.palm.push(...t.palm);
      rocks.push(...scatterRocks(world, id));
    }
    return {
      round: place(trees.round, leafTint, 0.3, false),
      pine: place(trees.pine, leafTint, 0.3, false),
      palm: place(trees.palm, leafTint, 0.2, false),
      rock: place(rocks, rockTint, 0.15, true),
    };
  });
}

/**
 * The islands' woods, palms and boulders (decoration: they never collide),
 * every island's of a kind in the same draw call.
 */
export default function Forest({ world, islands }: ForestProps) {
  const key = islands.join(",");
  const kinds = useMemo(
    () => forestOf(world, key.split(",") as AirportId[]),
    [world, key]
  );
  return (
    <>
      <Kind make={roundTree} placed={kinds.round} />
      <Kind make={pineTree} placed={kinds.pine} />
      <Kind make={palmTree} placed={kinds.palm} />
      <Kind make={boulder} placed={kinds.rock} />
    </>
  );
}
