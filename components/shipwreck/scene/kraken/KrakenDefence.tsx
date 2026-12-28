"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  DoubleSide,
  Mesh,
  ShaderMaterial,
  Vector3,
  type Object3D,
} from "three";
import {
  RELOAD_S,
  type GunNow,
  type GunSide,
  type Shot,
} from "@/lib/shipwreck/cannons/cannons";
import {
  cannonSound,
  cannonStore,
  setCannons,
} from "@/lib/shipwreck/cannons/store";
import {
  krakenBroadside,
  shootAtKraken,
  sideToFire,
} from "@/lib/shipwreck/kraken/aim";
import {
  armFor,
  bangLight,
  JET_REACH_S,
  JET_S,
  JET_STRIKES_S,
  JETS,
  JETS_AGAIN_S,
  ROCKET_CLIMB_S,
  ROCKET_EACH_S,
  ROCKET_WORTH,
  ROCKETS,
  ROCKETS_AGAIN_S,
} from "@/lib/shipwreck/kraken/defence";
import { isTarget } from "@/lib/shipwreck/kraken/fight";
import { krakenShipOf, type KrakenShip } from "@/lib/shipwreck/kraken/ships";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { arcRibbon, FIRE_GLSL } from "../FireAtPier";
import { KIND, Puffs } from "../revenge/puffs";
import type { SceneRuntime } from "../runtime";

/**
 * How a ship fights the kraken off (`KRAKEN_SHIPS`' `defence`): a broadside
 * from her own guns, white distress rockets with a blast of her whistle, or
 * her fire hoses. One button orders all three (`cannonStore`); each finds
 * the arms by itself, on the side looked at first. The Queen Anne's Revenge
 * fires her guns herself (`RevengeShip`). On the wall clock, as a broadside
 * is. No lights: the rockets' bang goes through `runtime.flash`, once a
 * rocket, and the jets are one draw.
 */
interface DefenceProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  isLow: boolean;
  reducedMotion: boolean;
}

export default function KrakenDefence(props: DefenceProps) {
  const it = krakenShipOf(props.spec.id);
  if (!it || (it.defence === "cannons" && !it.guns)) return null;
  return <Defence {...props} it={it} />;
}

/** Guns a tap, out of all she has a side: every other one or so. */
const GUNS_A_TAP = 12;
const JET_SEGMENTS = 26;

interface Rocket {
  /** When it goes up (s, wall). */
  at: number;
  from: Vector3;
  to: Vector3;
  arm: number | null;
  hasGone: boolean;
  hasBurst: boolean;
}

interface Jet {
  /** Which of her nozzles. */
  nozzle: number;
  arm: number | null;
  /** Where its water lands now (three's axes). */
  at: Vector3;
  strikes: number;
}

function Defence({
  store,
  runtime,
  it,
  isLow,
  reducedMotion,
}: DefenceProps & { it: KrakenShip }) {
  const size = it.scale;
  const pace = Math.sqrt(size);
  const parts = useMemo(() => {
    const puffs = new Puffs(isLow ? 600 : 1300);
    puffs.points.name = "defence-puffs";
    const u = puffs.material.uniforms;
    (u.uLight.value as Color).setRGB(0.6, 0.62, 0.6);
    (u.uShade.value as Color).setRGB(0.28, 0.3, 0.31);
    (u.uWind.value as Vector3).set(1.6 * pace, 0, 0.8 * pace);
    if (it.defence !== "hoses") return { puffs, jets: null };
    const ribbon = arcRibbon(JETS, JET_SEGMENTS);
    const mesh = new Mesh(
      ribbon.geo,
      new ShaderMaterial({
        vertexShader: FIRE_GLSL.arcVertex,
        fragmentShader: FIRE_GLSL.arcFragment,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        uniforms: {
          uTime: { value: 0 },
          uColor: { value: [0.72, 0.8, 0.82] },
          uGlow: { value: [0.1, 0.12, 0.12] },
        },
      })
    );
    mesh.name = "kraken-hoses";
    mesh.frustumCulled = false;
    mesh.renderOrder = 4;
    mesh.visible = false;
    return { puffs, jets: { ribbon, mesh } };
  }, [it, isLow, pace]);
  useEffect(() => {
    const list = runtime.noMirror;
    const mine: Object3D[] = [parts.puffs.points];
    if (parts.jets) mine.push(parts.jets.mesh);
    list.push(...mine);
    return () => {
      for (const o of mine) {
        const i = list.indexOf(o);
        if (i >= 0) list.splice(i, 1);
      }
      parts.puffs.dispose();
      parts.jets?.ribbon.geo.dispose();
      parts.jets?.mesh.material.dispose();
    };
  }, [parts, runtime]);
  useEffect(() => () => setCannons(false, false), []);

  const live = useRef({
    orders: cannonStore.getState().orders,
    seed: 1,
    from: -Infinity,
    until: -Infinity,
    // Her guns.
    shots: [] as Shot[],
    done: 0,
    falls: [] as {
      at: number;
      x: number;
      y: number;
      z: number;
      arm: number | null;
    }[],
    rockets: [] as Rocket[],
    jets: [] as Jet[],
    jetSide: 1 as 1 | -1,
  });
  const k = useMemo(
    () => ({ a: new Vector3(), b: new Vector3(), c: new Vector3() }),
    []
  );

  useFrame((state, delta) => {
    const s = store.getState();
    const now = state.clock.elapsedTime;
    const l = live.current;
    const { puffs, jets } = parts;
    const h = state.size.height * state.viewport.dpr;
    const fov = "fov" in state.camera ? (state.camera.fov as number) : 42;
    puffs.frame(now, (size * h) / (2 * Math.tan((fov * Math.PI) / 360)));
    const whole = runtime.whole;
    const kraken = runtime.kraken;
    const asked = cannonStore.getState().orders !== l.orders;
    l.orders = cannonStore.getState().orders;
    const isUp =
      !!whole &&
      !!kraken &&
      runtime.dive === null &&
      !s.float.on &&
      s.kraken === "fight";
    if (!isUp) {
      puffs.points.visible = false;
      if (jets) jets.mesh.visible = false;
      l.shots = [];
      l.falls = [];
      l.rockets = [];
      l.jets = [];
      l.until = -Infinity;
      setCannons(false, false);
      return;
    }
    const her = whole.whole;
    const fight = kraken.fight;
    let looked: GunSide =
      her.worldToLocal(k.a.copy(state.camera.position)).z > 0
        ? "starboard"
        : "port";
    if (fight) looked = sideToFire(fight, kraken.aims, looked);
    const sy = looked === "port" ? 1 : -1;
    /** A place on her (port side, ship frame), on this side, in the scene. */
    const on = (
      p: readonly [number, number, number],
      side: number,
      to: Vector3
    ) => her.localToWorld(to.set(p[0], p[2], -p[1] * side));
    const aimOf = (arm: number, to: Vector3) => {
      const a = kraken.aims[arm];
      return to.set(a.x, a.z, -a.y);
    };
    const order = asked && now >= l.until;
    if (order) {
      l.from = now;
      l.seed += 1;
      kraken.hasFired = true;
    }

    // -------------------------------------------------------------- her guns
    const guns: GunNow[] = [];
    if (it.guns && (order || l.done < l.shots.length)) {
      const side = order ? sy : l.shots[0].side === "port" ? 1 : -1;
      it.guns.forEach((g, index) => {
        on([g.x, g.y, g.z], side, k.a);
        on([g.x, g.y + 1, g.z], side, k.b);
        const ux = k.b.x - k.a.x;
        const uy = -(k.b.z - k.a.z);
        const n = Math.hypot(ux, uy) || 1;
        guns.push({
          index,
          x: k.a.x,
          y: -k.a.z,
          z: k.a.y,
          ux: ux / n,
          uy: uy / n,
        });
      });
      if (order) {
        l.done = 0;
        l.shots = krakenBroadside(
          guns.filter((g) => g.index % 2 === l.seed % 2).slice(0, GUNS_A_TAP),
          looked,
          l.seed
        );
        l.until = now + (l.shots[l.shots.length - 1]?.delay ?? 0) + RELOAD_S;
      }
    }
    while (l.done < l.shots.length && now >= l.from + l.shots[l.done].delay) {
      const shot = l.shots[l.done];
      l.done += 1;
      const g = guns.find((q) => q.index === shot.gun.index);
      if (!g) continue;
      // (Among its arms the smoke blows clear, or it would hide them.)
      for (let j = 0; j < (isLow ? 5 : 11); j += 1) {
        const out = (5 + 19 * Math.random() ** 1.5) * pace;
        const wide = out * 0.2;
        puffs.add(
          KIND.smoke,
          now + Math.random() * 0.08,
          3 + Math.random() * 2,
          g.x + g.ux * 0.3,
          g.z,
          -(g.y + g.uy * 0.3),
          g.ux * out + (Math.random() - 0.5) * wide,
          (Math.random() - 0.35) * wide,
          -(g.uy * out + (Math.random() - 0.5) * wide)
        );
      }
      if (!reducedMotion)
        for (let j = 0; j < 4; j += 1)
          puffs.add(
            KIND.flash,
            now,
            0.17,
            g.x + g.ux * (0.3 + j * 0.7),
            g.z,
            -(g.y + g.uy * (0.3 + j * 0.7)),
            g.ux * 9,
            0,
            -g.uy * 9
          );
      if (fight) {
        const a = shootAtKraken(
          g,
          fight,
          kraken.aims,
          shot.side,
          Math.random()
        );
        puffs.add(
          KIND.ball,
          now,
          a.flight,
          g.x,
          g.z,
          -g.y,
          a.v[0],
          a.v[2],
          -a.v[1]
        );
        l.falls.push({
          at: now + a.flight,
          x: a.at[0],
          y: a.at[1],
          z: a.at[2],
          arm: a.arm,
        });
      }
      cannonSound("boom", 0.85 + 0.15 * Math.random());
      if (!reducedMotion) runtime.shake(0.16);
    }
    for (let i = l.falls.length - 1; i >= 0; i -= 1) {
      const f = l.falls[i];
      if (now < f.at) continue;
      l.falls.splice(i, 1);
      if (f.arm !== null) {
        kraken.struck(f.arm, f.x, f.y, f.z);
        continue;
      }
      for (let j = 0; j < (isLow ? 12 : 26); j += 1) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * 1.7 * pace;
        puffs.add(
          KIND.spray,
          now + Math.random() * 0.08,
          (1.1 + Math.random() * 0.8) * pace,
          f.x,
          0.05,
          -f.y,
          Math.cos(a) * r,
          (4 + Math.random() * 8) * pace,
          Math.sin(a) * r
        );
      }
      cannonSound("splash", 1);
    }

    // --------------------------------------------- her rockets, her whistle
    if (order && it.defence === "rockets" && it.from) {
      l.rockets = [];
      const taken: number[] = [];
      for (let i = 0; i < ROCKETS; i += 1) {
        const from = on(it.from[i % it.from.length], sy, new Vector3());
        const to = new Vector3();
        const arm = fight
          ? armFor(fight, kraken.aims, looked, from.x, -from.z, taken)
          : null;
        if (arm !== null) {
          taken.push(arm);
          // Bursting just over it, on the way out from her.
          aimOf(arm, to);
          to.y += 7 * size;
          to.z -= kraken.aims[arm].side * 2 * size;
        } else
          to.set(
            from.x + (Math.random() - 0.5) * 60,
            from.y + 60 + 20 * Math.random(),
            from.z - sy * (30 + 30 * Math.random())
          );
        l.rockets.push({
          at: now + 0.25 + i * ROCKET_EACH_S,
          from,
          to,
          arm,
          hasGone: false,
          hasBurst: false,
        });
      }
      cannonSound("kraken-whistle", 1);
      l.until =
        now + (ROCKETS - 1) * ROCKET_EACH_S + ROCKET_CLIMB_S + ROCKETS_AGAIN_S;
    }
    // Her whistle's steam, a white plume up her funnel's front.
    if (it.whistle && now - l.from < 1.7) {
      on(it.whistle, 1, k.a);
      for (let j = 0; j < (isLow ? 2 : 4); j += 1)
        puffs.add(
          KIND.mist,
          now + 0.02 * j,
          1.2 + 0.6 * Math.random(),
          k.a.x,
          k.a.y,
          k.a.z,
          (Math.random() - 0.3) * 5,
          19 + Math.random() * 14,
          (Math.random() - 0.5) * 5
        );
    }
    for (const r of l.rockets) {
      const u = (now - r.at) / ROCKET_CLIMB_S;
      if (u < 0) continue;
      if (!r.hasGone) {
        r.hasGone = true;
        cannonSound("kraken-rocket", 0.9);
      }
      if (u < 1) {
        // Up fast, slower at the top, a trail of sparks behind it.
        for (let j = 0; j < (isLow ? 2 : 4); j += 1) {
          const v = Math.max(0, u - j * 0.012);
          const w = 1 - (1 - v) * (1 - v);
          k.a.lerpVectors(r.from, r.to, v);
          k.a.y = r.from.y + (r.to.y - r.from.y) * w + 5 * size * v * (1 - v);
          puffs.add(
            KIND.star,
            now,
            0.35 + 0.25 * Math.random(),
            k.a.x,
            k.a.y,
            k.a.z,
            (Math.random() - 0.5) * 3,
            -3 * Math.random(),
            (Math.random() - 0.5) * 3
          );
        }
        continue;
      }
      if (!r.hasBurst) {
        r.hasBurst = true;
        cannonSound("boom", 0.75);
        for (let j = 0; j < (isLow ? 70 : 150); j += 1) {
          const z = Math.random() * 2 - 1;
          const a = Math.random() * Math.PI * 2;
          const q = Math.sqrt(1 - z * z);
          const v = (5 + 11 * Math.random()) * size;
          puffs.add(
            KIND.star,
            now + 0.05 * Math.random(),
            1.5 + 1.3 * Math.random(),
            r.to.x,
            r.to.y,
            r.to.z,
            q * Math.cos(a) * v,
            z * v,
            q * Math.sin(a) * v
          );
        }
        if (r.arm !== null) {
          const a = kraken.aims[r.arm];
          kraken.struck(r.arm, a.x, a.y, a.z, ROCKET_WORTH);
        }
        if (!reducedMotion) runtime.shake(0.14);
      }
      runtime.flash = Math.max(
        runtime.flash,
        (reducedMotion ? 0.05 : 0.2) * bangLight(now - r.at - ROCKET_CLIMB_S)
      );
    }

    // -------------------------------------------------------------- her hoses
    if (!jets || !it.from) {
      setCannons(true, now < l.until);
      return;
    }
    const nozzles = it.from;
    if (order) {
      // The three nozzles of the four that are nearest an arm; a different
      // one left out each time when it makes no odds.
      l.jets = [];
      l.jetSide = sy;
      const taken: number[] = [];
      for (let i = 0; i < JETS; i += 1) {
        const nozzle = (l.seed + i) % nozzles.length;
        on(nozzles[nozzle], sy, k.a);
        const arm = fight
          ? armFor(fight, kraken.aims, looked, k.a.x, -k.a.z, taken)
          : null;
        if (arm !== null) taken.push(arm);
        const at = new Vector3();
        if (arm !== null) aimOf(arm, at);
        else
          at.set(
            k.a.x + (Math.random() - 0.5) * 60,
            0,
            k.a.z - sy * (90 + 50 * Math.random())
          );
        l.jets.push({ nozzle, arm, at, strikes: 0 });
      }
      // (Each to the arm nearest it: no two jets cross.)
      const arms = l.jets
        .map((j) => ({ arm: j.arm, at: j.at }))
        .sort((a, b) => b.at.x - a.at.x);
      [...l.jets]
        .sort((a, b) => nozzles[b.nozzle][0] - nozzles[a.nozzle][0])
        .forEach((j, i) => Object.assign(j, arms[i]));
      cannonSound("kraken-hose", 1);
      l.until = now + JET_S + JETS_AGAIN_S;
    }
    const age = now - l.from;
    const plays = age < JET_S && l.jets.length > 0;
    jets.mesh.visible = plays;
    if (plays) {
      const { pos, tan, info } = jets.ribbon;
      (jets.mesh.material as ShaderMaterial).uniforms.uTime.value =
        (reducedMotion ? 0.35 : 1) * (now % 100);
      const reach = Math.min(1, age / JET_REACH_S);
      const fade = Math.min(1, (JET_S - age) / 0.45);
      l.jets.forEach((j, n) => {
        // On along its arm, up and down it; to the next, once it lets go.
        if (
          fight &&
          fight.wonAt === null &&
          (j.arm === null ||
            (!isTarget(fight.arms[j.arm], fight.clock) &&
              fight.clock - (fight.arms[j.arm].hitAt ?? 0) > 0.8))
        ) {
          on(nozzles[j.nozzle], l.jetSide, k.a);
          const next = armFor(
            fight,
            kraken.aims,
            l.jetSide > 0 ? "port" : "starboard",
            k.a.x,
            -k.a.z,
            l.jets.map((q) => q.arm)
          );
          if (next !== null && kraken.aims[next].side === l.jetSide)
            j.arm = next;
        }
        if (j.arm !== null) {
          aimOf(j.arm, k.b);
          const sweep = Math.sin(age * 4.2 + n * 2.1);
          k.b.y = Math.max(0, k.b.y + 2.6 * size * sweep);
          k.b.x += 1.2 * size * Math.cos(age * 3.1 + n);
          j.at.lerp(k.b, 1 - Math.exp(-delta * 6));
        }
        on(nozzles[j.nozzle], l.jetSide, k.a);
        const far = k.a.distanceTo(j.at);
        const lift = 0.13 * far;
        for (let i = 0; i <= JET_SEGMENTS; i += 1) {
          const u = (i / JET_SEGMENTS) * reach;
          k.c.lerpVectors(k.a, j.at, u);
          k.c.y += lift * 4 * u * (1 - u);
          const tx = j.at.x - k.a.x;
          const ty = j.at.y - k.a.y + lift * 4 * (1 - 2 * u);
          const tz = j.at.z - k.a.z;
          const wide = (0.45 + 0.95 * u) * size;
          for (const e of [0, 1]) {
            const v = (n * (JET_SEGMENTS + 1) + i) * 2 + e;
            pos.setXYZ(v, k.c.x, k.c.y, k.c.z);
            tan.setXYZ(v, tx / far, ty / far, tz / far);
            info.setXYZW(v, u, e * 2 - 1, wide, fade * (0.95 - 0.3 * u));
          }
        }
        // The spray where it lands.
        if (reach >= 1)
          for (let i = 0; i < (isLow ? 1 : 3); i += 1)
            puffs.add(
              i === 0 ? KIND.mist : KIND.drops,
              now,
              (0.5 + 0.5 * Math.random()) * pace,
              j.at.x,
              j.at.y,
              j.at.z,
              (Math.random() - 0.5) * 9 * pace,
              (Math.random() - 0.1) * 6 * pace,
              (Math.random() - 0.5) * 9 * pace
            );
        while (
          j.strikes < JET_STRIKES_S.length &&
          age >= JET_STRIKES_S[j.strikes]
        ) {
          j.strikes += 1;
          if (j.arm !== null) kraken.struck(j.arm, j.at.x, -j.at.z, j.at.y);
        }
      });
      pos.needsUpdate = true;
      tan.needsUpdate = true;
      info.needsUpdate = true;
    }
    setCannons(true, now < l.until);
  }, -0.9);

  return (
    <>
      <primitive object={parts.puffs.points} />
      {parts.jets && <primitive object={parts.jets.mesh} />}
    </>
  );
}
