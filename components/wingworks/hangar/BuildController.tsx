"use client";

import { useEffect, useMemo, useRef, type RefObject } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useStore } from "zustand";
import {
  AdditiveBlending,
  Raycaster,
  Vector2,
  Vector3,
  type Group,
  type Mesh,
  type Object3D,
} from "three";
import {
  ROOT_UID,
  placePart,
  snapTargets,
  swapCockpit,
  withCockpit,
  type PlaneDesign,
} from "@/lib/wingworks/build/design";
import { PARTS } from "@/lib/wingworks/parts/catalog";
import type { CockpitId, PartId } from "@/lib/wingworks/parts/types";
import { PALETTE } from "../look/palette";
import PlaneModel from "../look/PlaneModel";
import type { HangarBridge } from "./bridge";
import type { DragStore } from "./dragStore";

interface BuildControllerProps {
  design: PlaneDesign;
  mirror: boolean;
  bridge: HangarBridge;
  drag: DragStore;
  /** The plane's group: plane-local to world. */
  plane: RefObject<Group | null>;
}

/** A socket within this many metres of the finger (on screen) is in reach. */
const REACH_M = 0.8;
/** ...but never less than this many pixels (small on a far camera)... */
const MIN_REACH_PX = 44;
/** ...nor more. */
const MAX_REACH_PX = 150;

type Target = ReturnType<typeof snapTargets>[number];

/** Finds the part uid a hit object belongs to. */
function uidOf(o: Object3D | null): string | null {
  for (let p = o; p; p = p.parent) {
    if (typeof p.userData?.uid === "string") return p.userData.uid;
  }
  return null;
}

/** Soft dots on every free socket a held part could go to. */
function SocketDots({
  targets,
  hot,
}: {
  targets: Target[];
  hot: string | null;
}) {
  return (
    <group>
      {targets.map((t) => {
        const key = `${t.owner}/${t.socket}`;
        const isHot = key === hot;
        return (
          <group key={key} position={[t.pos.x, t.pos.y, t.pos.z]}>
            <mesh renderOrder={20}>
              <sphereGeometry args={[isHot ? 0.13 : 0.09, 16, 12]} />
              <meshBasicMaterial
                color={isHot ? PALETTE.fits : "#ffffff"}
                depthTest={false}
                transparent
                opacity={0.95}
              />
            </mesh>
            <mesh renderOrder={19}>
              <sphereGeometry args={[isHot ? 0.3 : 0.22, 20, 14]} />
              <meshBasicMaterial
                color={isHot ? PALETTE.fits : PALETTE.blue}
                depthTest={false}
                transparent
                opacity={0.28}
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

const SPARKS = 14;
const SPARK_S = 0.45;

/** A quick burst of sparks where a part has just clunked on. */
function JoinSpark({ at, n }: { at: Vector3; n: number }) {
  const group = useRef<Group>(null);
  const born = useRef(0);
  const dirs = useMemo(() => {
    const out: Vector3[] = [];
    for (let i = 0; i < SPARKS; i++) {
      // Golden-angle spread: even and the same every time.
      const y = 1 - (i + 0.5) / SPARKS;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.39996;
      out.push(
        new Vector3(Math.cos(a) * r, Math.abs(y) * 0.8 + 0.2, Math.sin(a) * r)
      );
    }
    return out;
  }, []);
  useEffect(() => {
    born.current = performance.now();
  }, [n]);
  useFrame(({ invalidate }) => {
    const g = group.current;
    if (!g) return;
    const t = (performance.now() - born.current) / 1000 / SPARK_S;
    g.visible = t < 1;
    if (t >= 1) return;
    g.children.forEach((c, i) => {
      // The glow, after the sparks, has no direction: it only shrinks.
      const d = dirs[i];
      const s = 0.9 * t;
      if (d) c.position.set(d.x * s, d.y * s - 0.6 * t * t, d.z * s);
      c.scale.setScalar(1 - t);
    });
    invalidate();
  });
  return (
    <group ref={group} position={at}>
      {dirs.map((_, i) => (
        <mesh key={i} renderOrder={21}>
          <sphereGeometry args={[0.035, 6, 4]} />
          <meshBasicMaterial
            color={i % 3 ? "#ffd27a" : "#ffffff"}
            blending={AdditiveBlending}
            depthTest={false}
            transparent
          />
        </mesh>
      ))}
      <mesh renderOrder={20}>
        <sphereGeometry args={[0.2, 16, 10]} />
        <meshBasicMaterial
          color="#fff1c9"
          transparent
          opacity={0.5}
          blending={AdditiveBlending}
          depthTest={false}
        />
      </mesh>
    </group>
  );
}

/**
 * Building in the scene: offers the page a socket under the finger (the
 * nearest free one within 0.8 m on screen) and the part under a tap, and
 * draws the socket dots, the ghost (green fits, red doesn't) and the spark
 * of a join. Lives inside the plane's group, so it turns with the plane.
 */
export default function BuildController({
  design,
  mirror,
  bridge,
  drag,
  plane,
}: BuildControllerProps) {
  const camera = useThree((s) => s.camera);
  const gl = useThree((s) => s.gl);
  const invalidate = useThree((s) => s.invalidate);
  const kind = useStore(drag, (s) => s.kind);
  const part = useStore(drag, (s) => s.part);
  const peek = useStore(drag, (s) => s.peek);
  const target = useStore(drag, (s) => s.target);
  const join = useStore(drag, (s) => s.join);

  const shown: PartId | null = kind === "part" ? part : peek;
  const targets = useMemo(
    () => (shown ? snapTargets(design, shown) : []),
    [design, shown]
  );

  // What the page asks of the scene.
  const latest = useRef({ design });
  useEffect(() => {
    latest.current = { design };
  });
  useEffect(() => {
    const cache = new Map<string, Target[]>();
    const targetsFor = (p: PartId) => {
      const d = latest.current.design;
      const key = `${d.updatedAt}:${d.parts.length}:${p}`;
      let t = cache.get(key);
      if (!t) {
        cache.clear();
        t = snapTargets(d, p);
        cache.set(key, t);
      }
      return t;
    };
    const world = new Vector3();
    const edge = new Vector3();
    const right = new Vector3();
    bridge.pickSocket = (clientX, clientY, p) => {
      const g = plane.current;
      if (!g) return null;
      const rect = gl.domElement.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      g.updateWorldMatrix(true, false);
      right.setFromMatrixColumn(camera.matrixWorld, 0).normalize();
      let best: { t: Target; d: number } | null = null;
      for (const t of targetsFor(p)) {
        world.set(t.pos.x, t.pos.y, t.pos.z).applyMatrix4(g.matrixWorld);
        edge.copy(world).addScaledVector(right, REACH_M);
        world.project(camera);
        edge.project(camera);
        if (world.z > 1) continue;
        const sx = ((world.x + 1) / 2) * rect.width;
        const sy = ((1 - world.y) / 2) * rect.height;
        const ex = ((edge.x + 1) / 2) * rect.width;
        const ey = ((1 - edge.y) / 2) * rect.height;
        const reach = Math.min(
          MAX_REACH_PX,
          Math.max(MIN_REACH_PX, Math.hypot(ex - sx, ey - sy))
        );
        const d = Math.hypot(px - sx, py - sy);
        if (d <= reach && (!best || d / reach < best.d))
          best = { t, d: d / reach };
      }
      invalidate();
      return best ? { owner: best.t.owner, socket: best.t.socket } : null;
    };
    const ray = new Raycaster();
    const ndc = new Vector2();
    bridge.pickPart = (clientX, clientY) => {
      const g = plane.current;
      if (!g) return null;
      const rect = gl.domElement.getBoundingClientRect();
      ndc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      ray.setFromCamera(ndc, camera);
      const hits = ray.intersectObject(g, true);
      for (const h of hits) {
        if (!(h.object as Mesh).isMesh || !h.object.visible) continue;
        const uid = uidOf(h.object);
        if (uid && !uid.startsWith("ghost")) return uid;
      }
      return null;
    };
    return () => {
      bridge.pickSocket = undefined;
      bridge.pickPart = undefined;
    };
  }, [bridge, camera, gl, invalidate, plane]);

  // The ghost: the plane as it would be with the part on the target socket.
  const ghost = useMemo(() => {
    if (kind !== "part" || !part || !target) return null;
    if (PARTS[part].cockpit) {
      // The other cockpit snaps over the one in use: green if the swap
      // fits, red if parts would cross.
      const to = part as CockpitId;
      const swapped = swapCockpit(design, to, design.updatedAt);
      return {
        design: swapped.ok
          ? swapped.design
          : withCockpit(design, to, design.updatedAt),
        only: new Set([ROOT_UID]),
        fits: swapped.ok,
      };
    }
    const opts = {
      mirror,
      uid: (() => {
        let n = 0;
        return () => `ghost${++n}`;
      })(),
      now: design.updatedAt,
    };
    const r = placePart(design, part, target.owner, target.socket, opts);
    if (r.ok) return { design: r.design, only: new Set(r.placed), fits: true };
    // Mirror's twin doesn't fit: show the one part, red.
    const single = placePart(design, part, target.owner, target.socket, {
      ...opts,
      mirror: false,
    });
    if (single.ok)
      return {
        design: single.design,
        only: new Set(single.placed),
        fits: false,
      };
    return null;
  }, [kind, part, target, design, mirror]);

  const hot = target ? `${target.owner}/${target.socket}` : null;
  const at = useMemo(
    () => (join ? new Vector3(join.at.x, join.at.y, join.at.z) : null),
    [join]
  );
  return (
    <>
      {shown && <SocketDots targets={targets} hot={ghost ? hot : null} />}
      {ghost && (
        <PlaneModel
          design={ghost.design}
          only={ghost.only}
          ghost={ghost.fits ? "fits" : "blocked"}
          shadows={false}
        />
      )}
      {at && join && <JoinSpark at={at} n={join.n} />}
    </>
  );
}
