"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  CapsuleGeometry,
  Color,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type Group,
} from "three";
import { useStore } from "zustand";
import {
  cannonSound,
  cannonStore,
  setCannons,
} from "@/lib/shipwreck/cannons/store";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import {
  ICECREAM_CHERRY_Z,
  ICECREAM_SCOOPS,
  scoopZ,
} from "@/lib/shipwreck/ships/icecream";
import { meltAt, meltTime } from "@/lib/shipwreck/ships/melt";
import type { ShipSpec, WreckId } from "@/lib/shipwreck/ships/types";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import { hash } from "../arabia/noise";
import { KIND, Puffs } from "../revenge/puffs";
import type { SceneRuntime } from "../runtime";

/**
 * What moves on the Ice Cream Ship, in any story (README, "The Ice Cream
 * Ship's day"): on the hot day her scoops melt down, the cherry pops off,
 * the mint scoop slides over the side and the penguins jump in; anywhere
 * else only the penguins jump, once she is filling up. All of it from the
 * shown time, so it scrubs. And her sprinkle cannons, on the wall clock.
 */

interface IceCreamShipProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  story: WreckId;
  isLow: boolean;
  reducedMotion: boolean;
}

const PENGUINS = ["captain", "mate", "lookout"] as const;
/** The cherry's flight, the mint's slide and a penguin's jump (shown s). */
const POP_S = 9;
const SLIDE_S = 14;
const HOP_S = 7;
/** A melted scoop is this share of its height. */
const FLAT = 0.13;

/** Sprinkles in one shot, and how long the cannons take to fill again. */
const SPRINKLES = 220;
const REFILL_S = 2.2;
const COLOURS = [0xff4f8b, 0xffd83d, 0x3fc1ff, 0x6ee06a, 0xffffff, 0xff8a2b];
const G = 9.81;

const clamp01 = (u: number) => Math.min(1, Math.max(0, u));
const ease = (u: number) => u * u * (3 - 2 * u);

/** When she is filling up in another ship's story (null: she stays dry). */
function fillsAt(track: SimTrack | null, weighsT: number): number | null {
  const f = track?.frames.find((q) => q.waterAboardT > weighsT * 0.55);
  return f ? f.t : null;
}

export default function IceCreamShip({
  store,
  runtime,
  spec,
  story,
  isLow,
  reducedMotion,
}: IceCreamShipProps) {
  const isHome = story === "icecream";
  const choice = useStore(store, (s) => s.snagRun);
  const parts = useMemo(() => {
    const material = new MeshStandardMaterial({ roughness: 0.45 });
    const g = new CapsuleGeometry(0.17, 0.55, 2, 6);
    const n = isLow ? SPRINKLES / 2 : SPRINKLES;
    const mesh = new InstancedMesh(g, material, n);
    const c = new Color();
    for (let i = 0; i < n; i += 1)
      mesh.setColorAt(i, c.setHex(COLOURS[i % COLOURS.length]));
    mesh.name = "sprinkles";
    mesh.frustumCulled = false;
    mesh.visible = false;
    return { mesh, material, puffs: new Puffs(isLow ? 300 : 700) };
  }, [isLow]);
  useEffect(() => {
    const list = runtime.noMirror;
    list.push(parts.puffs.points);
    const u = parts.puffs.material.uniforms;
    (u.uLight.value as Color).setRGB(1, 1, 1);
    (u.uShade.value as Color).setRGB(0.72, 0.84, 0.86);
    (u.uWind.value as Vector3).set(-0.6, 0.4, 0.3);
    return () => {
      const i = list.indexOf(parts.puffs.points);
      if (i >= 0) list.splice(i, 1);
      parts.puffs.dispose();
      parts.mesh.geometry.dispose();
      parts.mesh.dispose();
      parts.material.dispose();
    };
  }, [runtime, parts]);
  useEffect(() => () => setCannons(false, false), []);

  const live = useRef({
    t: NaN,
    orders: cannonStore.getState().orders,
    /** The shot in the air: when, from where, toward which side. */
    from: -Infinity,
    seed: 0,
    at: new Vector3(),
    out: new Vector3(),
    hasLanded: true,
    track: null as SimTrack | null,
    fills: null as number | null,
  });
  const k = useMemo(
    () => ({
      a: new Vector3(),
      b: new Vector3(),
      c: new Vector3(),
      m: new Matrix4(),
      q: new Quaternion(),
      e: new Euler(),
      one: new Vector3(1, 1, 1),
    }),
    []
  );

  useFrame((state) => {
    const s = store.getState();
    const now = state.clock.elapsedTime;
    const wall = reducedMotion ? 0 : now;
    const l = live.current;
    const { puffs, mesh } = parts;
    const diving = runtime.dive !== null;
    const h = state.size.height * state.viewport.dpr;
    const fov = "fov" in state.camera ? (state.camera.fov as number) : 42;
    puffs.frame(now, h / (2 * Math.tan((fov * Math.PI) / 360)));
    if (diving) puffs.points.visible = false;

    const whole = runtime.whole;
    const body = runtime.frame?.bodies[0];
    if (!whole || whole.recipe.spec.id !== "icecream" || !body) {
      setCannons(false, false);
      l.t = s.t;
      return;
    }
    if (l.track !== s.track) {
      l.track = s.track;
      l.fills = fillsAt(s.track, spec.displacementT);
    }
    const pick = choice ?? {};
    const t = s.t;
    const crossed = (at: number | null) =>
      at !== null && s.playing && l.t < at && t >= at && t - l.t < 3 && !diving;
    whole.whole.updateWorldMatrix(true, false);
    const rig = whole.rig;
    /** Ship-frame metres (x forward, y to port, z up) to the scene. */
    const world = (x: number, y: number, z: number, out = k.a) =>
      whole.whole.localToWorld(out.set(x, z, -y));
    /** A rig part set down at a place in the scene. */
    const place = (g: Group, p: Vector3) => {
      g.position.copy(whole.whole.worldToLocal(k.c.copy(p)));
    };
    const splash = (p: Vector3, n: number, up: number) => {
      const many = isLow ? n / 2 : n;
      for (let i = 0; i < many; i += 1) {
        const a = Math.random() * Math.PI * 2;
        const v = Math.random() * up * 0.4;
        puffs.add(
          i % 3 ? KIND.drops : KIND.spray,
          now + Math.random() * 0.12,
          0.8 + Math.random() * 0.7,
          p.x + Math.cos(a) * 0.6,
          0.08,
          p.z + Math.sin(a) * 0.6,
          Math.cos(a) * v,
          up * (0.5 + Math.random() * 0.6),
          Math.sin(a) * v
        );
      }
    };

    // ---------------------------------------------------------------- melting
    const melt = isHome ? meltAt(t, pick) : 0;
    const tall = 1 - (1 - FLAT) * ease(melt);
    const wide = 1 + 0.1 * Math.sin(melt * Math.PI) + 0.04 * melt;
    for (const sc of ICECREAM_SCOOPS) {
      const g = rig[`scoop-${sc.id}`];
      if (!g) continue;
      g.scale.set(wide, tall, wide);
      if (sc.id !== "mint") continue;
      // The mint one goes over the side.
      const at = isHome ? meltTime("slide", pick) : null;
      const u = at === null ? 0 : (t - at) / SLIDE_S;
      const y0 = g.userData.y0 ?? (g.userData.y0 = g.position.y);
      const z0 = g.userData.z0 ?? (g.userData.z0 = g.position.z);
      g.visible = u < 3;
      if (u <= 0) {
        g.position.set(sc.x, y0, z0);
        g.rotation.set(0, 0, 0);
        continue;
      }
      const side = Math.min(1, u) ** 2;
      const outM = 15 * side + 1.5 * Math.max(0, u - 1);
      const over = clamp01((outM - 4.5) / 6);
      g.position.set(sc.x, y0, z0 + outM);
      g.rotation.set(0.9 * Math.sin(over * Math.PI), 0, 0);
      // Down to the sea, where it bobs, and melts away.
      world(sc.x, -outM, y0, k.b);
      const sea = -0.4 + (reducedMotion ? 0 : 0.06 * Math.sin(wall * 1.6));
      k.b.y += (sea - k.b.y) * over * over;
      place(g, k.b);
      const left = 1 - clamp01((u - 1.1) / 1.9);
      const w = wide * (0.35 + 0.65 * left) * (1 - 0.25 * over);
      g.scale.set(w, tall * Math.max(0.05, left), w);
      if (at !== null && crossed(at + SLIDE_S * 0.8)) {
        splash(k.b, 130, 9);
        if (!reducedMotion) runtime.shake(0.25);
      }
    }
    for (const [id, lean] of [
      ["straw", -0.5],
      ["wafer", 0.42],
    ] as const)
      rig[id]?.rotation.set(0.12 * lean * melt, 0, lean * ease(melt));
    rig.shake?.scale.set(
      1 + 0.12 * melt,
      1 - 0.5 * ease(melt),
      1 + 0.12 * melt
    );

    // ------------------------------------------------------------- the cherry
    const cherry = rig.cherry;
    if (cherry) {
      const choc = ICECREAM_SCOOPS[1];
      const top = scoopZ(choc) + choc.r - 7.5;
      const rest = ICECREAM_CHERRY_Z - top * (1 - tall);
      const at = isHome ? meltTime("cherry", pick) : null;
      const age = at === null ? -1 : t - at;
      if (age <= 0) {
        cherry.position.set(choc.x, rest, 0);
        cherry.rotation.set(0, 0, 0);
      } else {
        const u = Math.min(1, age / POP_S);
        world(choc.x, 0, rest, k.a);
        world(choc.x + 7, -14.5, 0, k.b);
        const drift = Math.max(0, age - POP_S);
        const bob = 0.35 + (reducedMotion ? 0 : 0.1 * Math.sin(wall * 1.9));
        k.b.y = bob;
        k.b.x += Math.min(9, drift * 0.02);
        const from = k.a.y;
        k.a.lerp(k.b, u);
        k.a.y = from + (bob - from) * u + 9 * 4 * u * (1 - u);
        place(cherry, k.a);
        cherry.rotation.set(
          u * 5.6 + 0.12 * Math.sin(wall),
          drift * 0.01,
          u * 6
        );
        if (at !== null && crossed(at + POP_S)) splash(k.a, 60, 6);
      }
    }

    // ----------------------------------------------------------- the penguins
    const first = isHome ? meltTime("hop", pick) : l.fills;
    const isWet = !isHome || !(pick.steerClear || pick.doorsClosed);
    PENGUINS.forEach((id, i) => {
      const g = rig[`penguin-${id}`];
      if (!g) return;
      const home =
        (g.userData.home as Vector3 | undefined) ??
        (g.userData.home = g.position.clone());
      const at = first !== null && isWet ? first + i * 6 : null;
      const age = at === null ? -1 : t - at;
      const lookout = i === 2;
      if (age <= 0) {
        // Waddling on the spot; a little hop now and then.
        const w = wall * 2.4 + i * 2;
        const jump = Math.max(0, Math.sin(wall * 0.7 + i * 2.1) - 0.93) * 9;
        g.position.copy(home);
        g.position.y += reducedMotion ? 0 : jump * 0.6;
        g.rotation.set(0.05 * Math.sin(w), 0.1 * Math.sin(w * 0.4), 0);
        return;
      }
      const u = Math.min(1, age / HOP_S);
      const swim = Math.max(0, age - HOP_S);
      const ang = (lookout ? -0.55 : -2.2 - i * 0.35) - swim * 0.006;
      const r = 19 + i * 2;
      k.b.set(
        body.x + r * 1.35 * Math.cos(ang),
        0,
        -(body.y + r * Math.sin(ang))
      );
      k.b.y = -1.15 + (reducedMotion ? 0 : 0.12 * Math.sin(wall * 2.2 + i));
      k.a.copy(home);
      whole.whole.localToWorld(k.a);
      const y0 = k.a.y;
      k.a.lerp(k.b, u);
      k.a.y = y0 + (k.b.y - y0) * u + 5 * 4 * u * (1 - u);
      place(g, k.a);
      g.rotation.set(0, ang - 1.2, -1.2 * Math.sin(u * Math.PI));
      if (at !== null && crossed(at + HOP_S * 0.94)) splash(k.a, 46, 5);
    });
    whole.syncRig();

    // ------------------------------------------------------------- sprinkles
    const deck = world(0, 0, spec.depth, k.b).y;
    const isUp =
      deck > 0.5 &&
      !diving &&
      !s.float.on &&
      t >= -(spec.preRollS ?? 0) - 1 &&
      !runtime.broken;
    const orders = cannonStore.getState().orders;
    if (orders !== l.orders) {
      l.orders = orders;
      if (isUp) {
        l.from = now;
        l.seed += 1;
        l.hasLanded = false;
        const y = whole.whole.worldToLocal(k.a.copy(state.camera.position)).z;
        const side = y > 0 ? -1 : 1;
        world(-5, side * 3, spec.depth + 6, l.at);
        world(-5, side * 4, spec.depth + 6, k.b);
        l.out.copy(k.b).sub(l.at).setY(0).normalize();
        for (let i = 0; i < (isLow ? 8 : 18); i += 1)
          puffs.add(
            KIND.mist,
            now,
            0.7 + Math.random() * 0.5,
            l.at.x,
            l.at.y,
            l.at.z,
            l.out.x * (3 + Math.random() * 6),
            2 + Math.random() * 3,
            l.out.z * (3 + Math.random() * 6)
          );
        cannonSound("boom", 0.6);
        if (!reducedMotion) runtime.shake(0.12);
      }
    }
    const age = now - l.from;
    setCannons(isUp, age < REFILL_S);
    mesh.visible = age < 9 && !diving;
    if (mesh.visible) {
      let down = 0;
      for (let i = 0; i < mesh.count; i += 1) {
        const id = l.seed * 997 + i;
        const speed = 7 + 9 * hash(id, 1);
        const spread = (hash(id, 2) - 0.5) * 1.7;
        const c = Math.cos(spread);
        const n = Math.sin(spread);
        const vx = (l.out.x * c - l.out.z * n) * speed;
        const vz = (l.out.z * c + l.out.x * n) * speed;
        const vy = 9 + 9 * hash(id, 3);
        const a = Math.max(0, age - hash(id, 4) * 0.35);
        // Down on the sea: afloat a while, then gone.
        const land = (vy + Math.sqrt(vy * vy + 2 * G * l.at.y)) / G;
        const fly = Math.min(a, land);
        const y =
          a < land
            ? l.at.y + vy * fly - (G / 2) * fly * fly
            : 0.05 + (reducedMotion ? 0 : 0.04 * Math.sin(now * 2 + i));
        if (a >= land) down += 1;
        const spin = Math.min(a, land) * (3 + 6 * hash(id, 5));
        k.m.compose(
          k.a.set(l.at.x + vx * fly, y, l.at.z + vz * fly),
          k.q.setFromEuler(k.e.set(spin, spin * 0.7 + i, Math.PI / 2)),
          k.b.setScalar(a <= 0 ? 0 : 1 - clamp01((age - 6.5) / 2.5))
        );
        mesh.setMatrixAt(i, k.m);
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (!l.hasLanded && down > mesh.count / 3) {
        l.hasLanded = true;
        cannonSound("splash", 0.5);
      }
    }
    l.t = t;
  }, -0.3);

  return (
    <>
      <primitive object={parts.puffs.points} />
      <primitive object={parts.mesh} />
    </>
  );
}
