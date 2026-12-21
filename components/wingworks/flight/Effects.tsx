"use client";
/* eslint-disable react-hooks/immutability -- three.js materials and meshes are animated every frame */

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import {
  IcosahedronGeometry,
  MeshStandardMaterial,
  Object3D,
  Vector3,
  type Group,
  type InstancedMesh,
  type Mesh,
} from "three";
import { surfaceAt } from "@/lib/wingworks/world/world";
import { WORLD } from "@/lib/wingworks/world/archipelago";
import type { Burst, Track } from "./track";

const frac = (v: number) => v - Math.floor(v);

/** Seconds each kind lasts, and how many pieces it throws. */
const LIFE = { splash: 5, dust: 2.8, puff: 1.3, spray: 2.6 } as const;
const DROPS = 90;
/** Floats touching down throw a low fan of spray, no plume. */
const SPRAY_DROPS = 54;
const SPRAY = 12;
const PUFFS = { dust: 18, puff: 7 } as const;

const DROP = new IcosahedronGeometry(1, 1);
const PUFF = new IcosahedronGeometry(1, 1);

/** Soft, see-through and lit a little from within (water and dust read bright). */
function material(
  colour: string,
  opacity: number,
  glow: number
): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: colour,
    emissive: colour,
    emissiveIntensity: glow,
    roughness: 1,
    transparent: true,
    opacity,
    depthWrite: false,
  });
}

/** One splash, dust cloud or puff, played out in flight time. */
function BurstMesh({ burst, track }: { burst: Burst; track: Track }) {
  // Spray is a small, low splash: the same water, no plume.
  const spray = burst.kind === "spray";
  const splash = burst.kind === "splash" || spray;
  const life = LIFE[burst.kind];
  const count =
    burst.kind === "splash"
      ? DROPS
      : burst.kind === "spray"
        ? SPRAY_DROPS
        : PUFFS[burst.kind];
  const k = Math.min(Math.max(burst.size / 3, 0.6), 1.8);
  const root = useRef<Group>(null);
  const bits = useRef<InstancedMesh>(null);
  const plume = useRef<InstancedMesh>(null);
  const ring1 = useRef<Mesh>(null);
  const ring2 = useRef<Mesh>(null);
  const foam = useRef<Mesh>(null);
  const mats = useMemo(
    () => ({
      bits: splash
        ? material("#f4fbff", 0.95, 0.8)
        : material(burst.kind === "dust" ? "#e2d3ad" : "#eeeae2", 0.85, 0.15),
      spray: material("#ffffff", 0.9, 0.5),
      ring1: material("#ffffff", 0.9, 0.4),
      ring2: material("#ffffff", 0.9, 0.4),
      foam: material("#effaf8", 0.75, 0.3),
    }),
    [splash, burst.kind]
  );
  useEffect(
    () => () => {
      for (const m of Object.values(mats)) m.dispose();
    },
    [mats]
  );
  const ground = useMemo(
    () => surfaceAt(WORLD, burst.at.x, burst.at.z),
    [burst.at.x, burst.at.z]
  );
  const o = useMemo(() => new Object3D(), []);

  useFrame((_, delta) => {
    const age = track.time - burst.t0;
    const g = root.current;
    if (!g) return;
    g.visible = age >= 0 && age < life;
    if (!g.visible) return;
    const t = age / life;
    if (splash && age < 1.6) {
      // The wreck skids on after it hits: the splash goes with it a while.
      // (0.25 a frame at 60 fps, whatever the refresh rate.)
      const f = 1 - Math.pow(0.75, Math.min(Math.max(delta, 0), 0.1) * 60);
      g.position.x += (track.com.x - g.position.x) * f;
      g.position.z += (track.com.z - g.position.z) * f;
    }
    const m = bits.current;
    if (m) {
      for (let i = 0; i < count; i++) {
        const a = i * 2.39996;
        const r1 = frac(i * 0.618034);
        const r2 = frac(i * 0.371);
        const r3 = frac(i * 0.7071);
        if (splash) {
          // Droplets thrown up and out in a crown, falling back: two
          // thirds in a ring (the crown), the rest flung wide.
          const crown = i % 3 !== 0;
          const low = spray ? 0.5 : 1;
          const vy = (crown ? 3.2 + 3 * r1 : 4.5 + 4 * r1) * k * low;
          const vo =
            (crown ? 2 + 1 * r2 : 1.2 + 4 * r2) * k * (spray ? 1.3 : 1);
          const y = vy * age - 4.9 * age * age;
          const s = y > 0 ? (0.045 + 0.075 * r3) * k : 0;
          o.position.set(
            Math.cos(a) * vo * age,
            Math.max(y, 0) + 0.1,
            Math.sin(a) * vo * age
          );
          // Streaked along their flight, like spray in a photo.
          o.scale.set(s, s * (crown ? 2.6 : 1.6), s);
        } else {
          // Soft puffs rolling out low and rising a little as they fade.
          const dust = burst.kind === "dust";
          const vo = (dust ? 1.6 + 3.2 * r2 : 0.8 + r2) * k;
          const spread = 1 - Math.exp(-1.6 * age);
          o.position.set(
            (Math.cos(a) * vo * spread) / 1.6 + (r3 - 0.5) * k,
            0.3 + (0.4 + r1 * 1.4) * k * spread,
            (Math.sin(a) * vo * spread) / 1.6
          );
          const grow = dust ? 0.7 + 1.9 * spread : 0.3 + 0.7 * spread;
          o.scale.setScalar(grow * (0.6 + 0.6 * r1) * k);
        }
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
      mats.bits.opacity = splash
        ? 0.95 * Math.min(1, Math.max(0, 1 - (age - 1) / 0.9))
        : 0.85 * (1 - t) * (1 - t);
    }
    if (!splash) return;
    const sp = plume.current;
    if (sp) {
      // A white plume: puffs that leap up the middle and slump back.
      for (let i = 0; i < SPRAY; i++) {
        const r1 = frac(i * 0.618034 + 0.2);
        const r2 = frac(i * 0.4142);
        const a = i * 2.39996;
        const vy = (7 + 8 * r1) * k;
        const y = vy * age - 4.9 * age * age;
        const out = (0.15 + 0.35 * r2) * k * (0.5 + age);
        o.position.set(Math.cos(a) * out, Math.max(y, 0), Math.sin(a) * out);
        const s = y > 0 ? (0.14 + 0.14 * r2) * k : 0;
        o.scale.set(s, s * 2.4, s);
        o.updateMatrix();
        sp.setMatrixAt(i, o.matrix);
      }
      sp.instanceMatrix.needsUpdate = true;
      mats.spray.opacity = 0.9 * Math.max(0, 1 - age / 2.4);
    }
    const ringAt = (
      mesh: Mesh | null,
      mat: MeshStandardMaterial,
      delay: number
    ) => {
      if (!mesh) return;
      const r = Math.max(age - delay, 0);
      mesh.visible = age >= delay;
      mesh.scale.setScalar((1.2 + r * 4.5) * k);
      mat.opacity = 0.85 * Math.max(0, 1 - r / 2.2) ** 1.5;
    };
    ringAt(ring1.current, mats.ring1, 0);
    ringAt(ring2.current, mats.ring2, 0.35);
    if (foam.current) {
      foam.current.scale.setScalar((1.6 + age * 1.1) * k);
      mats.foam.opacity = 0.7 * Math.max(0, 1 - age / 3) ** 2;
    }
  });

  return (
    <group ref={root} position={[burst.at.x, splash ? 0 : ground, burst.at.z]}>
      <instancedMesh
        ref={bits}
        args={[splash ? DROP : PUFF, mats.bits, count]}
        frustumCulled={false}
      />
      {splash && (
        <>
          {!spray && (
            <instancedMesh
              ref={plume}
              args={[PUFF, mats.spray, SPRAY]}
              frustumCulled={false}
            />
          )}
          <mesh
            ref={foam}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.06, 0]}
            material={mats.foam}
          >
            <circleGeometry args={[1, 48]} />
          </mesh>
          <mesh
            ref={ring1}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.09, 0]}
            material={mats.ring1}
          >
            <ringGeometry args={[0.9, 1, 64]} />
          </mesh>
          <mesh
            ref={ring2}
            rotation={[-Math.PI / 2, 0, 0]}
            position={[0, 0.1, 0]}
            material={mats.ring2}
          >
            <ringGeometry args={[0.93, 1, 64]} />
          </mesh>
        </>
      )}
    </group>
  );
}

/** How a trail looks: smoke behind a booster, or foam on the sea. */
interface TrailLook {
  /** Seconds between puffs from each point. */
  every: number;
  life: number;
  max: number;
  /** Size at birth and fully grown, m. */
  from: number;
  to: number;
  /** Height of a puff for its width (foam lies flat). */
  flat: number;
  /** Rises this fast, m/s (smoke drifts up). */
  rise: number;
  /** Spreads out sideways this fast, m/s (a wake widens). */
  spread: number;
  colour: string;
  opacity: number;
  glow: number;
}

const SMOKE: TrailLook = {
  every: 0.016,
  life: 1.8,
  max: 300,
  from: 0.55,
  to: 2.3,
  flat: 1,
  rise: 0.6,
  spread: 0.25,
  colour: "#f3f1ee",
  opacity: 0.8,
  glow: 0.25,
};

const WAKE: TrailLook = {
  every: 0.025,
  life: 3,
  max: 500,
  from: 0.4,
  to: 2.2,
  flat: 0.04,
  rise: 0,
  spread: 0.7,
  colour: "#f4fbff",
  opacity: 0.6,
  glow: 0.3,
};

interface Puff {
  pos: Vector3;
  t0: number;
  /** 0..1, for each puff's own drift and size. */
  r: number;
}

/**
 * Puffs left behind in the world where `points` are each frame: they stay
 * where they were born (so the plane draws a trail), grow, drift and
 * shrink away. One instanced mesh, a ring of `max` puffs.
 */
function Trail({
  track,
  points,
  look,
}: {
  track: Track;
  points: (t: Track) => Vector3[];
  look: TrailLook;
}) {
  const mesh = useRef<InstancedMesh>(null);
  const mat = useMemo(
    () => material(look.colour, look.opacity, look.glow),
    [look]
  );
  useEffect(() => () => mat.dispose(), [mat]);
  // Made once (a ref's starting value would be rebuilt every render).
  const [s] = useState(() => ({
    puffs: Array.from({ length: look.max }, (): Puff => ({
      pos: new Vector3(),
      t0: -1e9,
      r: 0,
    })),
    next: 0,
    acc: 0,
    last: -1,
    born: 0,
    /** Last frame's points, to spread this frame's puffs between. */
    prev: Array.from({ length: 16 }, () => new Vector3()),
    prevN: 0,
  }));
  const o = useMemo(() => new Object3D(), []);
  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const now = track.time;
    const dt = s.last < 0 ? 0 : Math.min(Math.max(now - s.last, 0), 0.1);
    s.last = now;
    const at = points(track);
    // The same points as last frame: this frame's puffs go along the way
    // between (a fast plane leaves a trail, not clumps).
    const same = s.prevN === at.length && dt > 0;
    if (at.length > 0) {
      s.acc += dt;
      while (s.acc >= look.every) {
        s.acc -= look.every;
        const f = same ? 1 - s.acc / dt : 1;
        at.forEach((p, j) => {
          const puff = s.puffs[s.next];
          s.next = (s.next + 1) % s.puffs.length;
          if (same) puff.pos.lerpVectors(s.prev[j], p, Math.max(f, 0));
          else puff.pos.copy(p);
          puff.t0 = now - s.acc;
          puff.r = frac(++s.born * 0.618034);
        });
      }
    } else {
      s.acc = 0;
    }
    s.prevN = Math.min(at.length, s.prev.length);
    for (let j = 0; j < s.prevN; j++) s.prev[j].copy(at[j]);
    // Nothing drawn at all with no puff alive (most of a flight).
    let alive = 0;
    for (const puff of s.puffs) {
      const age = now - puff.t0;
      if (age >= 0 && age <= look.life) alive++;
    }
    m.visible = alive > 0;
    if (!m.visible) return;
    for (let i = 0; i < s.puffs.length; i++) {
      const puff = s.puffs[i];
      const age = now - puff.t0;
      if (age < 0 || age > look.life) {
        o.scale.setScalar(0);
      } else {
        const t = age / look.life;
        const grow = 1 - (1 - t) * (1 - t);
        // Fully grown, then shrinking away over the last third.
        const fade = t < 0.66 ? 1 : 1 - (t - 0.66) / 0.34;
        const size =
          (look.from + (look.to - look.from) * grow) *
          (0.75 + 0.5 * puff.r) *
          fade;
        const a = puff.r * Math.PI * 2;
        const drift = look.spread * age;
        o.position.set(
          puff.pos.x + Math.cos(a) * drift,
          puff.pos.y + look.rise * age,
          puff.pos.z + Math.sin(a) * drift
        );
        o.scale.set(size, size * look.flat, size);
      }
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh
      ref={mesh}
      args={[PUFF, mat, look.max]}
      frustumCulled={false}
    />
  );
}

const smokeOf = (t: Track) => t.smoke;
const wakeOf = (t: Track) => t.wake;

interface EffectsProps {
  track: Track;
  /** Bumped when a burst is added. */
  version: number;
}

/**
 * Splashes, dust, touchdown puffs and spray, and the trails: booster
 * smoke in the air and the wake of floats on the sea.
 */
export default function Effects({ track, version }: EffectsProps) {
  // `track.bursts` grows in place; `version` changing re-renders this.
  void version;
  return (
    <>
      {track.bursts.map((b) => (
        <BurstMesh key={b.id} burst={b} track={track} />
      ))}
      <Trail track={track} points={smokeOf} look={SMOKE} />
      <Trail track={track} points={wakeOf} look={WAKE} />
    </>
  );
}
