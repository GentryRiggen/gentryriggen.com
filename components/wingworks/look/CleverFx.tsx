"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  AdditiveBlending,
  NormalBlending,
  ConeGeometry,
  MeshBasicMaterial,
  Quaternion,
  Vector3,
  type Group,
} from "three";
import type { FlightState } from "@/lib/wingworks/sim/flight";
import { materialFor } from "./materials";
import { BOOSTER_NOZZLE_X, canopyPieces } from "./partShapes";

/** What a flying plane's model reads each frame (the flight itself). */
export type LivePlane = Pick<
  FlightState,
  "clever" | "throttle" | "vel" | "rot" | "phase"
>;

/** A cone along -x from x = 0, `length` long (a flame). */
function flame(radius: number, length: number): ConeGeometry {
  const g = new ConeGeometry(radius, length, 14, 1, true);
  // Apex to -x, base at the nozzle.
  g.rotateZ(Math.PI / 2);
  g.translate(-length / 2, 0, 0);
  return g;
}

/** Fire: lit by itself; `add` piles light on what is behind it. */
function hot(colour: string, opacity: number, add = true): MeshBasicMaterial {
  return new MeshBasicMaterial({
    color: colour,
    transparent: true,
    opacity,
    blending: add ? AdditiveBlending : NormalBlending,
    depthWrite: false,
    toneMapped: false,
  });
}

// The outer flame is plain orange (light added over a bright sky would
// wash it white); the hot middle and core add light inside it.
const FLAME_OUTER = flame(0.21, 2.3);
const FLAME_MID = flame(0.14, 1.5);
const FLAME_CORE = flame(0.085, 0.85);
const OUTER = hot("#ff6a1f", 0.85, false);
const MID = hot("#ffb43d", 0.8);
const CORE = hot("#fff1c2", 0.95);
const PLUME = flame(0.19, 1.6);
const PLUME_CORE = flame(0.1, 0.8);
const PLUME_MAT = hot("#ff8a3a", 0.45, false);
const PLUME_CORE_MAT = hot("#ffc070", 0.6);

/** Each flame flickers out of step with the others. */
let flames = 0;

/** A lit booster's flame from its nozzle, flickering. */
export function BoosterFlame({ lit }: { lit: () => boolean }) {
  const g = useRef<Group>(null);
  const [seed] = useState(() => (flames++ * 2.39996) % 10);
  useFrame((state) => {
    const el = g.current;
    if (!el) return;
    el.visible = lit();
    if (!el.visible) return;
    const t = state.clock.elapsedTime + seed;
    const k = 1 + 0.13 * Math.sin(t * 61) + 0.08 * Math.sin(t * 37 + 1.3);
    const w = 1 + 0.06 * Math.sin(t * 53 + 0.7);
    el.scale.set(k, w, w);
  });
  return (
    <group ref={g} position={[BOOSTER_NOZZLE_X, 0, 0]} visible={false}>
      <mesh geometry={FLAME_OUTER} material={OUTER} renderOrder={2} />
      <mesh geometry={FLAME_MID} material={MID} renderOrder={3} />
      <mesh geometry={FLAME_CORE} material={CORE} renderOrder={4} />
    </group>
  );
}

/** Where the jet's exhaust leaves its nozzle, part-local x. */
const JET_NOZZLE_X = -1.0;

/** A jet's faint hot plume, longer with the throttle. */
export function JetPlume({ throttle }: { throttle: () => number }) {
  const g = useRef<Group>(null);
  useFrame((state) => {
    const el = g.current;
    if (!el) return;
    const t = Math.min(Math.max(throttle(), 0), 1);
    el.visible = t > 0.05;
    if (!el.visible) return;
    const f = 1 + 0.05 * Math.sin(state.clock.elapsedTime * 47);
    el.scale.set((0.3 + 0.9 * t) * f, 0.7 + 0.3 * t, 0.7 + 0.3 * t);
  });
  return (
    <group ref={g} position={[JET_NOZZLE_X, 0, 0]} visible={false}>
      <mesh geometry={PLUME} material={PLUME_MAT} renderOrder={2} />
      <mesh geometry={PLUME_CORE} material={PLUME_CORE_MAT} renderOrder={3} />
    </group>
  );
}

const UP = new Vector3(0, 1, 0);
const smooth = (v: number) => {
  const x = Math.min(Math.max(v, 0), 1);
  return x * x * (3 - 2 * x);
};

/**
 * The open parachute over its pack (the caller puts this group at the
 * pack, in the plane's frame). It streams out behind on its lines, then
 * blooms to full as `chuteOpenness` goes to 1, always pointing away from
 * the air the plane moves through (above it as it sinks, behind it on a
 * roll), and slumps over behind once the plane has stopped.
 */
export function ChuteCanopy({ live }: { live: LivePlane }) {
  const pivot = useRef<Group>(null);
  const body = useRef<Group>(null);
  const s = useRef({
    q: new Quaternion(),
    want: new Quaternion(),
    conj: new Quaternion(),
    v: new Vector3(),
    dir: new Vector3(),
    collapse: 0,
    fresh: true,
  });
  useFrame((_, delta) => {
    const p = pivot.current;
    const b = body.current;
    if (!p || !b) return;
    const c = live.clever;
    const open = c.chuteOpen ? c.chuteOpenness : 0;
    p.visible = open > 0;
    const st = s.current;
    if (!p.visible) {
      st.fresh = true;
      st.collapse = 0;
      return;
    }
    const dt = Math.min(Math.max(delta, 0), 0.1);
    // The air in the plane's frame, from its velocity.
    const r = live.rot;
    st.conj.set(r.x, r.y, r.z, r.w).invert();
    st.v.set(live.vel.x, live.vel.y, live.vel.z).applyQuaternion(st.conj);
    const speed = st.v.length();
    const still = speed < 0.5 && live.phase !== "flying";
    st.collapse = Math.min(
      Math.max(st.collapse + (still ? dt / 1.6 : -dt), 0),
      1
    );
    // Away from the air, lifted a little (it is a canopy, not a kite).
    st.dir
      .copy(st.v)
      .multiplyScalar(-1)
      .add(st.v.set(0, 3, 0));
    if (st.dir.lengthSq() < 1e-6) st.dir.set(0, 1, 0);
    st.dir.normalize();
    // Stopped: it slumps over behind the plane.
    if (st.collapse > 0)
      st.dir
        .lerp(st.v.set(-0.95, 0.3, 0).normalize(), smooth(st.collapse))
        .normalize();
    st.want.setFromUnitVectors(UP, st.dir);
    if (st.fresh) {
      st.q.copy(st.want);
      st.fresh = false;
    } else {
      st.q.slerp(st.want, 1 - Math.exp(-5 * dt));
    }
    p.quaternion.copy(st.q);
    // The lines pay out first, then the canopy blooms.
    const reach = 0.2 + 0.8 * smooth(open * 2.2);
    const bloom = 0.06 + 0.94 * smooth((open - 0.2) / 0.8);
    const slump = smooth(st.collapse);
    b.scale.set(
      bloom * (1 + 0.15 * slump),
      reach * (1 - 0.82 * slump),
      bloom * (1 + 0.15 * slump)
    );
  });
  const pieces = canopyPieces();
  return (
    <group ref={pivot} visible={false}>
      <group ref={body}>
        {pieces.map((p, i) => (
          <mesh
            key={i}
            geometry={p.geometry}
            material={materialFor(p.paint, "normal")}
            castShadow
            receiveShadow
          />
        ))}
      </group>
    </group>
  );
}
