"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  CylinderGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  ConeGeometry,
  Euler,
  Vector3,
  type Group,
} from "three";
import { useStore } from "zustand";
import { Painter } from "@/components/shipwreck/bath/paint";
import { RIG_WIRES_LET_GO } from "@/components/shipwreck/model/shipModel";
import {
  barrelRow,
  broadside,
  dryGuns,
  isAfloat,
  LEAST_GUNS,
  recoil,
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
import { flagStore } from "@/lib/shipwreck/pirates/flags";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { REVENGE_GUNS, REVENGE_STEM_X } from "@/lib/shipwreck/ships/revenge";
import { atSandbar } from "@/lib/shipwreck/ships/sandbar";
import type { ShipSpec, WreckId } from "@/lib/shipwreck/ships/types";
import type { SceneRuntime } from "../runtime";
import { wavingFlag } from "./flag";
import { FALL_YAW, MAST_CRACK_T, MAST_SPLASH_T, mastFallen } from "./mastFall";
import { KIND, Puffs } from "./puffs";

/**
 * What moves on the Queen Anne's Revenge, in any story (README,
 * "Blackbeard's evening"): her waving flag, her guns (`cannons.ts`: a
 * rolling broadside at floating barrels), and, when the sandbar breaks her,
 * her foremast coming down and her broken planks.
 */

interface RevengeShipProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  story: WreckId;
  day: boolean;
  isLow: boolean;
  reducedMotion: boolean;
}

/** How far a gun kicks back (m). */
const KICK_M = 0.95;
/** The wind on the smoke (m/s; ours, a light one, so it hangs). */
const SMOKE_MS = 2.6;

function barrelMesh(count: number): InstancedMesh {
  const p = new Painter();
  // Lying on its side, a pennant on a stick so a child can see it.
  p.add(
    new CylinderGeometry(0.5, 0.42, 0.55, 10),
    0x8a5a30,
    [0, 0.1, 0.27],
    [1, 1, 1],
    [Math.PI / 2, 0, 0]
  );
  p.add(
    new CylinderGeometry(0.42, 0.5, 0.55, 10),
    0x7d5029,
    [0, 0.1, -0.27],
    [1, 1, 1],
    [Math.PI / 2, 0, 0]
  );
  for (const z of [-0.42, 0, 0.42])
    p.add(
      new CylinderGeometry(z ? 0.47 : 0.52, z ? 0.47 : 0.52, 0.09, 10),
      0x2a2624,
      [0, 0.1, z],
      [1, 1, 1],
      [Math.PI / 2, 0, 0]
    );
  p.add(new CylinderGeometry(0.04, 0.04, 1.7, 5), 0xd8c8a0, [0, 1.3, 0]);
  p.add(
    new ConeGeometry(0.34, 1, 3),
    0xc6281c,
    [0.5, 1.88, 0],
    [1, 1, 0.12],
    [0, 0, -Math.PI / 2]
  );
  const m = new InstancedMesh(
    p.geometry(),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    count
  );
  m.name = "revenge-barrels";
  m.frustumCulled = false;
  return m;
}

export default function RevengeShip({
  store,
  runtime,
  spec,
  story,
  day,
  isLow,
  reducedMotion,
}: RevengeShipProps) {
  const isHome = story === "revenge";
  const choice = useStore(store, (s) => s.barRun);
  const holed = useMemo(
    () =>
      isHome &&
      !spec.kraken &&
      !!spec.sandbar &&
      atSandbar(spec.sandbar, choice ?? {}).holed,
    [isHome, spec, choice]
  );
  const parts = useMemo(() => {
    const row = barrelRow(-135, isHome ? 60 : 0);
    return {
      flag: wavingFlag(),
      puffs: new Puffs(isLow ? 520 : 1100),
      row,
      barrels: isHome ? barrelMesh(row.length) : null,
    };
  }, [isHome, isLow]);
  useEffect(
    () => () => {
      parts.flag.mesh.removeFromParent();
      parts.flag.dispose();
      parts.puffs.dispose();
      if (parts.barrels) {
        parts.barrels.geometry.dispose();
        (parts.barrels.material as MeshStandardMaterial).dispose();
        parts.barrels.dispose();
      }
    },
    [parts]
  );
  useEffect(() => {
    const list = runtime.noMirror;
    list.push(parts.puffs.points);
    return () => {
      for (const o of [parts.puffs.points]) {
        const i = list.indexOf(o);
        if (i >= 0) list.splice(i, 1);
      }
    };
  }, [runtime, parts]);
  useEffect(() => {
    // Golden light on the smoke by day; a dim blue by night.
    const u = parts.puffs.material.uniforms;
    (u.uLight.value as Color).setRGB(
      ...((spec.kraken
        ? [0.6, 0.6, 0.57]
        : day
          ? [1.02, 0.9, 0.74]
          : [0.2, 0.22, 0.27]) as [number, number, number])
    );
    (u.uShade.value as Color).setRGB(
      ...((spec.kraken
        ? [0.26, 0.28, 0.29]
        : day
          ? [0.46, 0.42, 0.46]
          : [0.07, 0.08, 0.11]) as [number, number, number])
    );
    const w = spec.heel?.wind;
    const a = ((w?.fromDeg ?? 215) * Math.PI) / 180;
    (u.uWind.value as Vector3).set(
      -Math.cos(a) * SMOKE_MS,
      0,
      Math.sin(a) * SMOKE_MS
    );
  }, [parts, day, spec]);
  useEffect(() => () => setCannons(false, false), []);

  const live = useRef({
    orders: cannonStore.getState().orders,
    /** The broadside rolling: when it was ordered, and what is left. */
    from: 0,
    shots: [] as Shot[],
    done: 0,
    until: -Infinity,
    /** Balls in the air: when and where they come down. */
    falls: [] as {
      at: number;
      x: number;
      y: number;
      z: number;
      barrel: number | null;
      /** The kraken's arm it strikes. */
      arm: number | null;
    }[],
    /** When each gun last fired (port, then starboard). */
    fired: new Float64Array(REVENGE_GUNS.length * 2).fill(-Infinity),
    t: NaN,
    seed: 1,
    seen: null as Group | null,
  });
  const scratch = useMemo(
    () => ({
      a: new Vector3(),
      b: new Vector3(),
      m: new Matrix4(),
      q: new Quaternion(),
      e: new Euler(),
      one: new Vector3(1.5, 1.5, 1.5),
      zero: new Vector3(0, 0, 0),
      v: new Vector3(),
      axis: new Vector3(),
      turn: new Quaternion(),
    }),
    []
  );

  useFrame((state) => {
    const s = store.getState();
    const now = state.clock.elapsedTime;
    const l = live.current;
    const k = scratch;
    const whole = runtime.whole;
    const diving = runtime.dive !== null;
    const { puffs, flag, barrels, row } = parts;
    const h = state.size.height * state.viewport.dpr;
    const fov = "fov" in state.camera ? (state.camera.fov as number) : 42;
    puffs.frame(now, h / (2 * Math.tan((fov * Math.PI) / 360)));
    if (diving) puffs.points.visible = false;

    const isHers = whole?.recipe.spec.id === "revenge";
    if (whole && isHers) {
      if (flag.mesh.parent !== whole.whole) whole.whole.add(flag.mesh);
      const still = whole.rig.flag;
      if (still) still.visible = false;
      flag.mesh.visible = !diving && !s.xray;
      flag.hoist(flagStore.getState().flag);
      flag.wave(reducedMotion ? 0.8 : now, 1);
      // Her foremast, and her planks.
      const fore = whole.rig.fore;
      if (fore) {
        const over = holed ? mastFallen(s.t) : 0;
        // Three's axes: forward +x, starboard +z.
        fore.quaternion.setFromAxisAngle(
          k.axis.set(-Math.sin(FALL_YAW), 0, -Math.cos(FALL_YAW)),
          over
        );
        fore.userData[RIG_WIRES_LET_GO] = over > 0.03;
        fore.visible = !(diving && over > 1);
      }
      const wound = whole.rig.wound;
      if (wound) wound.visible = holed && s.t >= 0;
      for (let i = 0; i < REVENGE_GUNS.length; i += 1)
        for (const side of [0, 1]) {
          const g = whole.rig[`gun-${side ? "starboard" : "port"}-${i}`];
          if (!g) continue;
          const kick = reducedMotion
            ? 0
            : recoil(now - l.fired[side * REVENGE_GUNS.length + i]) * KICK_M;
          const y = REVENGE_GUNS[i].y - kick;
          g.position.z = side ? y : -y;
        }
      whole.syncRig();
      if (l.seen !== whole.whole) {
        l.seen = whole.whole;
        whole.whole.updateWorldMatrix(true, false);
      }
    }

    // The strike and the mast's fall, as they are played (never scrubbed).
    if (whole && isHers && holed && !diving) {
      const crossed = (t: number) =>
        s.playing && l.t < t && s.t >= t && s.t - l.t < 3;
      const at = (x: number, y: number, z: number) =>
        whole.whole.localToWorld(k.a.set(x, z, -y));
      if (crossed(0)) {
        const n = isLow ? 60 : 130;
        for (let i = 0; i < n; i += 1) {
          const side = i % 2 ? 1 : -1;
          const x = REVENGE_STEM_X - 1.5 - Math.random() * 9;
          const p = at(x, side * (1 + (REVENGE_STEM_X - x) * 0.32), 3.9);
          puffs.add(
            i % 3 ? KIND.sand : KIND.spray,
            now + Math.random() * 2.2,
            1.6 + Math.random() * 0.9,
            p.x,
            0.1,
            p.z,
            (Math.random() - 0.25) * 4,
            4 + Math.random() * 5.5,
            -side * (1.5 + Math.random() * 5)
          );
        }
      }
      if (crossed(0) || crossed(MAST_CRACK_T)) {
        const isMast = s.t >= MAST_CRACK_T;
        for (let i = 0; i < 46; i += 1) {
          const p = isMast
            ? at(9.4, 0, 10.2)
            : at(9 + Math.random() * 2, 3, 4.6);
          puffs.add(
            KIND.wood,
            now + Math.random() * 0.3,
            1.7 + Math.random(),
            p.x,
            p.y,
            p.z,
            (Math.random() - 0.4) * 7,
            2 + Math.random() * 7,
            (Math.random() - 0.3) * 8
          );
        }
      }
      if (crossed(MAST_SPLASH_T)) {
        const n = isLow ? 60 : 140;
        for (let i = 0; i < n; i += 1) {
          const out = 5 + Math.random() * 15;
          const p = at(
            9.4 + Math.cos(FALL_YAW) * out,
            Math.sin(FALL_YAW) * out,
            4
          );
          puffs.add(
            KIND.spray,
            now + Math.random() * 0.25,
            1.3 + Math.random(),
            p.x + (Math.random() - 0.5) * 5,
            0.1,
            p.z + (Math.random() - 0.5) * 5,
            (Math.random() - 0.5) * 4,
            4 + Math.random() * 6,
            (Math.random() - 0.5) * 4
          );
        }
        if (!reducedMotion) runtime.shake(0.5);
      }
    }
    l.t = s.t;

    // ----------------------------------------------------------------- guns
    const isUp =
      !!whole &&
      isHers &&
      !runtime.broken &&
      !diving &&
      !s.float.on &&
      s.kraken !== "lost" &&
      s.t >= -(spec.preRollS ?? 0) - 1;
    const guns: Record<GunSide, GunNow[]> = { port: [], starboard: [] };
    let camSide: GunSide = "port";
    const rolling = l.done < l.shots.length;
    const asked = cannonStore.getState().orders !== l.orders;
    if (isUp) {
      const g3 = whole.whole;
      const y = g3.worldToLocal(k.a.copy(state.camera.position)).z;
      camSide = y > 0 ? "starboard" : "port";
      for (const side of ["port", "starboard"] as const) {
        const sy = side === "port" ? 1 : -1;
        REVENGE_GUNS.forEach((g, index) => {
          g3.localToWorld(k.a.set(g.x, g.z, -g.y * sy));
          g3.localToWorld(k.b.set(g.x, g.z, -(g.y + 1) * sy));
          const ux = k.b.x - k.a.x;
          const uy = -(k.b.z - k.a.z);
          const n = Math.hypot(ux, uy) || 1;
          guns[side].push({
            index,
            x: k.a.x,
            y: -k.a.z,
            z: k.a.y,
            ux: ux / n,
            uy: uy / n,
          });
        });
        guns[side] = dryGuns(guns[side]);
      }
    }
    // The kraken: at its arms, on the side that has them.
    const kraken = runtime.kraken;
    const fight = s.kraken === "fight" ? (kraken?.fight ?? null) : null;
    if (fight && kraken) camSide = sideToFire(fight, kraken.aims, camSide);
    const other = camSide === "port" ? "starboard" : "port";
    const side =
      guns[camSide].length >= LEAST_GUNS
        ? camSide
        : guns[other].length >= LEAST_GUNS
          ? other
          : null;
    // Nobody in the water or in a boat, and no other ship about.
    const people = runtime.splash.plan?.people;
    const isLive =
      isHome &&
      !(people?.some((p) => s.t > p.showT - 8) ?? false) &&
      !(
        s.track?.events.some(
          (e) => e.kind === "boat-lowered" && s.t > e.t - 12
        ) ?? false
      );
    if (asked) {
      l.orders = cannonStore.getState().orders;
      if (side && !rolling) {
        l.seed += 1;
        l.from = now;
        l.done = 0;
        l.shots =
          fight && kraken
            ? krakenBroadside(guns[side], side, l.seed)
            : broadside(
                guns[side],
                side,
                // (Out on the kraken's sea there are no barrels.)
                s.kraken ? [] : row,
                now,
                isLive,
                l.seed
              );
        if (kraken) kraken.hasFired = true;
        const last = l.shots[l.shots.length - 1];
        l.until = now + (last?.delay ?? 0) + RELOAD_S;
      }
    }
    while (l.done < l.shots.length && now >= l.from + l.shots[l.done].delay) {
      const shot = l.shots[l.done];
      l.done += 1;
      const g = guns[shot.side].find((q) => q.index === shot.gun.index);
      if (!g) continue;
      const i = shot.side === "port" ? g.index : REVENGE_GUNS.length + g.index;
      l.fired[i] = now;
      // (Among the kraken's arms it blows clear, or it would hide them.)
      const thin = s.kraken ? 0.42 : 1;
      const n = Math.round((isLow ? 12 : 26) * thin);
      for (let j = 0; j < n; j += 1) {
        const out = 5 + 19 * Math.random() ** 1.5;
        const wide = out * 0.2;
        puffs.add(
          KIND.smoke,
          now + Math.random() * 0.08,
          (6 + Math.random() * 5) * thin,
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
            g.x + g.ux * (0.3 + j * 0.55),
            g.z,
            -(g.y + g.uy * (0.3 + j * 0.55)),
            g.ux * 9,
            0,
            -g.uy * 9
          );
      if (fight && kraken) {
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
          barrel: null,
          arm: a.arm,
        });
      } else if (shot.v) {
        puffs.add(
          KIND.ball,
          now,
          shot.flight,
          g.x,
          g.z,
          -g.y,
          shot.v[0],
          shot.v[2],
          -shot.v[1]
        );
        l.falls.push({
          at: now + shot.flight,
          x: shot.at[0],
          y: shot.at[1],
          z: 0,
          barrel: shot.barrel,
          arm: null,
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
        kraken?.struck(f.arm, f.x, f.y, f.z);
        continue;
      }
      const hit = f.barrel !== null;
      const n = isLow ? 14 : 30;
      for (let j = 0; j < n; j += 1) {
        const a = Math.random() * Math.PI * 2;
        const r = Math.random() * 1.7;
        puffs.add(
          KIND.spray,
          now + Math.random() * 0.08,
          1.1 + Math.random() * 0.8,
          f.x + Math.cos(a) * 0.4,
          0.05,
          -f.y + Math.sin(a) * 0.4,
          Math.cos(a) * r,
          4 + Math.random() * 8,
          Math.sin(a) * r
        );
      }
      if (hit) {
        row[f.barrel!].burstAt = now;
        for (let j = 0; j < (isLow ? 16 : 34); j += 1) {
          const a = Math.random() * Math.PI * 2;
          const r = 2 + Math.random() * 6;
          puffs.add(
            KIND.wood,
            now,
            1.4 + Math.random() * 0.9,
            f.x,
            0.4,
            -f.y,
            Math.cos(a) * r,
            5 + Math.random() * 8,
            Math.sin(a) * r
          );
        }
        cannonStore.setState((c) => ({ barrels: c.barrels + 1 }));
      }
      cannonSound(hit ? "burst" : "splash", 1);
    }
    setCannons(side !== null && isUp, now < l.until || rolling);

    // The barrels, bobbing; none in the dive, or once boats are about.
    if (barrels) {
      barrels.visible = !diving && !s.float.on && !s.xray && !s.kraken;
      const bob = reducedMotion ? 0 : now;
      row.forEach((b, i) => {
        const up = Math.min(1, Math.max(0, (now - b.burstAt - 10) / 2));
        const isThere = isAfloat(b, now) || up > 0;
        k.q.setFromEuler(
          k.e.set(
            0.13 * Math.sin(bob * 1.3 + b.seed * 20),
            b.seed * 6.3,
            0.16 * Math.sin(bob * 1.05 + b.seed * 33)
          )
        );
        k.v.set(
          b.x,
          0.06 * Math.sin(bob * 1.7 + b.seed * 11) - (1 - up) * 2.4,
          -b.y
        );
        barrels.setMatrixAt(i, k.m.compose(k.v, k.q, isThere ? k.one : k.zero));
      });
      barrels.instanceMatrix.needsUpdate = true;
    }
  }, -0.4);

  return (
    <>
      <primitive object={parts.puffs.points} />
      {parts.barrels && <primitive object={parts.barrels} />}
    </>
  );
}
