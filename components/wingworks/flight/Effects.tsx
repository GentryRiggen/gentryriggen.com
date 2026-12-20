"use client";
/* eslint-disable react-hooks/immutability -- three.js materials and meshes are animated every frame */

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import {
  IcosahedronGeometry,
  MeshStandardMaterial,
  Object3D,
  type Group,
  type InstancedMesh,
  type Mesh,
} from "three";
import { surfaceAt } from "@/lib/wingworks/world/world";
import { HOME } from "@/lib/wingworks/world/home";
import type { Burst, Track } from "./track";

const frac = (v: number) => v - Math.floor(v);

/** Seconds each kind lasts, and how many pieces it throws. */
const LIFE = { splash: 5, dust: 2.8, puff: 1.3 } as const;
const DROPS = 90;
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
  const splash = burst.kind === "splash";
  const life = LIFE[burst.kind];
  const count = burst.kind === "splash" ? DROPS : PUFFS[burst.kind];
  const k = Math.min(Math.max(burst.size / 3, 0.6), 1.8);
  const root = useRef<Group>(null);
  const bits = useRef<InstancedMesh>(null);
  const spray = useRef<InstancedMesh>(null);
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
    () => surfaceAt(HOME, burst.at.x, burst.at.z),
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
          const vy = (crown ? 3.2 + 3 * r1 : 4.5 + 4 * r1) * k;
          const vo = (crown ? 2 + 1 * r2 : 1.2 + 4 * r2) * k;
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
    const sp = spray.current;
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
          <instancedMesh
            ref={spray}
            args={[PUFF, mats.spray, SPRAY]}
            frustumCulled={false}
          />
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

interface EffectsProps {
  track: Track;
  /** Bumped when a burst is added. */
  version: number;
}

/** Splashes, dust and touchdown puffs. */
export default function Effects({ track, version }: EffectsProps) {
  // `track.bursts` grows in place; `version` changing re-renders this.
  void version;
  return (
    <>
      {track.bursts.map((b) => (
        <BurstMesh key={b.id} burst={b} track={track} />
      ))}
    </>
  );
}
