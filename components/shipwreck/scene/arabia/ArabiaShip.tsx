"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Color,
  Euler,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from "three";
import { useStore } from "zustand";
import { ARABIA_BURST } from "@/components/shipwreck/model/arabiaRecipe";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { ARABIA_WHEEL } from "@/lib/shipwreck/ships/arabia";
import { SNAG_TIMES, atSnag } from "@/lib/shipwreck/ships/snag";
import type { ShipSpec, WreckId } from "@/lib/shipwreck/ships/types";
import { KIND, Puffs } from "../revenge/puffs";
import type { SceneRuntime } from "../runtime";
import { hash } from "./noise";
import { cargoAfloat } from "./riverMesh";

/**
 * What moves on the Arabia, in any story (README, "The Arabia's evening"):
 * her paddle wheels, by how fast she goes; and, when the tree breaks her,
 * planks and splinters flying, the hole in her deck, her fires going out in
 * a cloud of steam, and barrels and boxes floating off down the river.
 */

interface ArabiaShipProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  story: WreckId;
  day: boolean;
  isLow: boolean;
  reducedMotion: boolean;
}

/** Her wheels slip in the water: they turn this much faster than she goes. */
const SLIP = 1.4;
/** No faster than this between two frames (rad), or they seem to stand. */
const MAX_TURN = 0.21;
/** They thrash on for a while after she is stuck (shown s). */
const THRASH_S = 14;
/** The river's drift on what floats off her (m/s). */
const DRIFT_MS = 0.55;
const CARGO = 18;

export default function ArabiaShip({
  store,
  runtime,
  spec,
  story,
  day,
  isLow,
  reducedMotion,
}: ArabiaShipProps) {
  const isHome = story === "arabia";
  const choice = useStore(store, (s) => s.snagRun);
  const run = useMemo(
    () => (isHome && spec.snag ? atSnag(spec.snag, choice ?? {}) : null),
    [isHome, spec, choice]
  );
  const holed = run?.holed === true;
  const sinks = holed && !choice?.doorsClosed;

  const parts = useMemo(() => {
    const wood = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
    });
    const make = (kind: "barrel" | "crate") => {
      const m = new InstancedMesh(cargoAfloat(kind), wood, CARGO / 2);
      m.name = `arabia-${kind}s-afloat`;
      m.frustumCulled = false;
      m.visible = false;
      return m;
    };
    return {
      puffs: new Puffs(isLow ? 500 : 1100),
      wood,
      cargo: isHome ? [make("barrel"), make("crate")] : [],
    };
  }, [isHome, isLow]);
  useEffect(() => {
    const list = runtime.noMirror;
    list.push(parts.puffs.points);
    return () => {
      const i = list.indexOf(parts.puffs.points);
      if (i >= 0) list.splice(i, 1);
      parts.puffs.dispose();
      for (const m of parts.cargo) {
        m.geometry.dispose();
        m.dispose();
      }
      parts.wood.dispose();
    };
  }, [runtime, parts]);
  useEffect(() => {
    const u = parts.puffs.material.uniforms;
    (u.uLight.value as Color).setRGB(
      ...((day ? [1, 0.92, 0.78] : [0.2, 0.22, 0.27]) as [
        number,
        number,
        number,
      ])
    );
    (u.uShade.value as Color).setRGB(
      ...((day ? [0.62, 0.56, 0.5] : [0.07, 0.08, 0.11]) as [
        number,
        number,
        number,
      ])
    );
    (u.uWind.value as Vector3).set(-1.6, 0.9, 0.5);
  }, [parts, day]);

  const live = useRef({ t: NaN, x: NaN, y: NaN, angle: 0.3, last: 0 });
  const scratch = useMemo(
    () => ({
      a: new Vector3(),
      b: new Vector3(),
      m: new Matrix4(),
      q: new Quaternion(),
      e: new Euler(),
      one: new Vector3(1, 1, 1),
      none: new Vector3(0, 0, 0),
      axis: new Vector3(0, 0, 1),
    }),
    []
  );

  useFrame((state) => {
    const s = store.getState();
    const now = state.clock.elapsedTime;
    const l = live.current;
    const k = scratch;
    const { puffs, cargo } = parts;
    const diving = runtime.dive !== null;
    const h = state.size.height * state.viewport.dpr;
    const fov = "fov" in state.camera ? (state.camera.fov as number) : 42;
    puffs.frame(now, h / (2 * Math.tan((fov * Math.PI) / 360)));
    if (diving) puffs.points.visible = false;

    const whole = runtime.whole;
    const body = runtime.frame?.bodies[0];
    const isHers = whole?.recipe.spec.id === "arabia";
    if (!whole || !isHers || !body) {
      l.t = s.t;
      return;
    }
    const W = ARABIA_WHEEL;
    const dt = s.t - l.t;
    // On by as far as she has gone; thrashing while the tree holds her.
    let turn = 0;
    if (s.playing && dt > 0 && dt < 3) {
      const ahead =
        (body.x - l.x) * Math.cos(body.yaw) +
        (body.y - l.y) * Math.sin(body.yaw);
      turn = (ahead * SLIP) / W.r;
      if (holed && s.t > 0 && s.t < THRASH_S)
        turn += 1.1 * (1 - s.t / THRASH_S) * dt;
      turn = Math.max(-MAX_TURN, Math.min(MAX_TURN, turn));
    }
    l.angle -= Number.isFinite(turn) ? turn : 0;
    for (const id of ["wheel-port", "wheel-starboard"]) {
      const wheel = whole.rig[id];
      wheel?.quaternion.setFromAxisAngle(k.axis, l.angle);
    }
    const wound = whole.rig.wound;
    if (wound) wound.visible = holed && s.t >= SNAG_TIMES.through * 0.6;
    whole.syncRig();
    whole.whole.updateWorldMatrix(true, false);

    const at = (x: number, y: number, z: number) =>
      whole.whole.localToWorld(k.a.set(x, z, -y));
    const isSeen = s.playing && !diving && !s.xray;

    // The river flung up by her wheels.
    if (isSeen && Math.abs(turn) > 0.004) {
      const n = isLow ? 1 : 3;
      for (let i = 0; i < n; i += 1)
        for (const side of [1, -1]) {
          const w = side * (W.y0 + Math.random() * (W.y1 - W.y0));
          const p = at(W.x - Math.sign(turn) * (2.2 + Math.random()), w, 0);
          if (p.y > 0.6 || p.y < -3) continue;
          puffs.add(
            Math.random() < 0.5 ? KIND.spray : KIND.drops,
            now,
            0.5 + Math.random() * 0.45,
            p.x,
            0.05,
            p.z,
            -Math.sign(turn) * (0.6 + Math.random() * 2.2),
            1.3 + Math.random() * 2.3,
            (Math.random() - 0.5) * 1.6
          );
        }
    }

    if (run?.strikes) {
      const crossed = (t: number) =>
        s.playing && l.t < t && s.t >= t && s.t - l.t < 3;
      const [bx, by, bz] = ARABIA_BURST;
      if (crossed(0) && !diving) {
        const n = holed ? (isLow ? 60 : 130) : 24;
        for (let i = 0; i < n; i += 1) {
          const p = at(
            23.5 + Math.random() * 2.6,
            0.6 + Math.random() * 2,
            1.4
          );
          puffs.add(
            i % 3 ? KIND.spray : KIND.sand,
            now + Math.random() * (holed ? 1.6 : 0.4),
            1.1 + Math.random() * 0.8,
            p.x,
            0.1,
            p.z,
            (Math.random() - 0.3) * 4,
            2.5 + Math.random() * (holed ? 5 : 1.5),
            -(Math.random() * 5)
          );
        }
      }
      if (holed && crossed(SNAG_TIMES.through * 0.6) && !diving) {
        const n = isLow ? 70 : 170;
        for (let i = 0; i < n; i += 1) {
          const a = Math.random() * Math.PI * 2;
          const p = at(bx + Math.cos(a) * 1.1, by + Math.sin(a), bz + 0.1);
          const out = 1 + Math.random() * 5;
          puffs.add(
            i % 6 ? KIND.wood : KIND.mist,
            now + Math.random() * 0.45,
            1.5 + Math.random() * 1.2,
            p.x,
            p.y,
            p.z,
            Math.cos(a) * out - 1,
            4 + Math.random() * 7.5,
            -Math.sin(a) * out
          );
        }
      }
    }

    // The river gets to her fires: a great cloud of steam.
    if (sinks && isSeen) {
      const f = at(8.5, 0, 2.4);
      const deep = -f.y;
      if (deep > 0.05 && deep < 1.7 && now - l.last > (isLow ? 0.07 : 0.03)) {
        l.last = now;
        const p = at(
          4 + Math.random() * 9,
          (Math.random() - 0.5) * 7,
          3.4 + Math.random()
        );
        puffs.add(
          KIND.smoke,
          now,
          3 + Math.random() * 1.6,
          p.x,
          Math.max(0.6, p.y),
          p.z,
          (Math.random() - 0.5) * 3,
          2.5 + Math.random() * 3.5,
          (Math.random() - 0.5) * 4
        );
      }
    }

    // Her cargo floating off, one after another, down the river.
    for (let c = 0; c < cargo.length; c += 1) {
      const mesh = cargo[c];
      mesh.visible = sinks && s.t > 60 && !diving;
      if (!mesh.visible) continue;
      for (let i = 0; i < mesh.count; i += 1) {
        const id = c * 100 + i;
        const from = 66 + i * 9 + 7 * hash(id, 1);
        const age = s.t - from;
        const side = i % 3 === 0 ? -1 : 1;
        const x = 23 - 15 * hash(id, 2) - DRIFT_MS * Math.max(0, age);
        const y =
          side * (5 + 4.5 * (1 - Math.exp(-Math.max(0, age) / 14))) +
          side * 7 * hash(id, 3) * (1 - Math.exp(-Math.max(0, age) / 40)) +
          (x < 5 ? side * 1.5 : 0);
        const w = reducedMotion ? 0 : now;
        const rise = Math.min(1, Math.max(0, age) / 1.5);
        k.m.compose(
          k.b.set(
            body.x + x,
            -0.7 * (1 - rise) + 0.04 * Math.sin(w * 1.5 + id),
            -(body.y + y)
          ),
          k.q.setFromEuler(
            k.e.set(
              0.16 * Math.sin(w * 1.1 + id),
              hash(id, 4) * 6 + age * 0.05,
              0.14 * Math.sin(w * 1.3 + id * 2)
            )
          ),
          age > 0 ? k.one : k.none
        );
        mesh.setMatrixAt(i, k.m);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }

    l.t = s.t;
    l.x = body.x;
    l.y = body.y;
  }, -0.3);

  return (
    <>
      <primitive object={parts.puffs.points} />
      {parts.cargo.map((m) => (
        <primitive key={m.name} object={m} />
      ))}
    </>
  );
}
