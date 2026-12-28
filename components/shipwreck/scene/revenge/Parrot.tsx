"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
  Vector3,
} from "three";
import { Painter } from "@/components/shipwreck/bath/paint";
import { applyBodyPose } from "@/components/shipwreck/model/pose";
import { cannonSound, onCannonSound } from "@/lib/shipwreck/cannons/store";
import { clearPerches, flightS, PERCHES } from "@/lib/shipwreck/pirates/parrot";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { SceneRuntime } from "../runtime";
import { deckUnder } from "./RevengeCrew";

/**
 * Blackbeard's parrot (1.90, made up): perched on his shoulder, the wheel,
 * her tops or a barrel, and off to another one now and then. A tap or her
 * guns make it squawk and take off. On the wall clock, not the run's: it is
 * a toy. With reduced motion it stays put and only squawks.
 */

interface ParrotProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  /** Whether Blackbeard is drawn (his shoulder is a perch). */
  hasCaptain: boolean;
  reducedMotion: boolean;
}

/** A real macaw is 0.9 m from beak to tail; ours is drawn bigger, more so
 *  from far off, so it can be seen and tapped. */
const SIZE = 1.45;
const NEAR_M = 26;
const MOST = 2.1;
/** How big its tap spot is, of its distance (about 24 px each way). */
const TAP = 0.034;
/** Startled by the guns at most this often (s). */
const CALM_S = 5;

const RED = 0xd9241a;
const BLUE = 0x1c58c9;
const YELLOW = 0xf6bd1b;

function build() {
  const bird = new Group();
  bird.name = "revenge-parrot";
  const material = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
    emissive: 0x2a1408,
  });
  const ball = () => new SphereGeometry(1, 12, 9);
  const body = new Painter()
    .add(ball(), RED, [0, 0.27, 0], [0.105, 0.2, 0.1], [0, 0, -0.35])
    .add(ball(), RED, [0.075, 0.5, 0], [0.1, 0.105, 0.092])
    .add(ball(), 0xf4efe2, [0.115, 0.505, 0], [0.066, 0.062, 0.084])
    .add(
      new ConeGeometry(0.052, 0.13, 7),
      0xe9dfc8,
      [0.185, 0.475, 0],
      [1, 1, 0.8],
      [0, 0, -2.45]
    )
    .add(ball(), 0x1b1713, [0.165, 0.445, 0], [0.04, 0.035, 0.036])
    .add(
      new BoxGeometry(0.42, 0.03, 0.09),
      RED,
      [-0.24, 0.0, 0],
      [1, 1, 1],
      [0, 0, 0.75]
    )
    .add(
      new BoxGeometry(0.34, 0.025, 0.05),
      BLUE,
      [-0.36, -0.13, 0],
      [1, 1, 1],
      [0, 0, 0.75]
    );
  for (const s of [-1, 1])
    body
      .add(ball(), 0x111111, [0.14, 0.52, s * 0.073], [0.018, 0.02, 0.014])
      .add(new CylinderGeometry(0.014, 0.018, 0.09, 5), 0x55504a, [
        0.02,
        0.045,
        s * 0.045,
      ]);
  const torso = new Mesh(body.geometry(), material);
  const wings = [-1, 1].map((s) => {
    const p = new Painter()
      .add(new BoxGeometry(0.24, 0.022, 0.18), RED, [-0.02, 0, s * 0.09])
      .add(new BoxGeometry(0.25, 0.02, 0.1), YELLOW, [-0.035, 0, s * 0.225])
      .add(new BoxGeometry(0.23, 0.018, 0.17), BLUE, [-0.055, 0, s * 0.355])
      .add(new BoxGeometry(0.14, 0.016, 0.1), BLUE, [-0.09, 0, s * 0.48]);
    const m = new Mesh(p.geometry(), material);
    m.position.set(0, 0.36, s * 0.075);
    m.rotation.order = "YXZ";
    return m;
  });
  bird.add(torso, ...wings);
  bird.traverse((o) => {
    o.frustumCulled = false;
  });
  const tap = new Mesh(
    new SphereGeometry(1, 8, 6),
    new MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
      colorWrite: false,
    })
  );
  tap.name = "revenge-parrot-tap";
  return { bird, torso, wings, material, tap };
}

export default function Parrot({
  store,
  runtime,
  hasCaptain,
  reducedMotion,
}: ParrotProps) {
  const parts = useMemo(
    () => ({
      ...build(),
      ship: new Object3D(),
      from: new Vector3(),
      to: new Vector3(),
      was: new Vector3(),
      spots: PERCHES.map((p) => ({
        ...p,
        z: p.on === "rig" ? p.up : deckUnder({ x: p.x, on: p.on }) + p.up,
        at: new Vector3(),
      })),
    }),
    []
  );
  const live = useRef({
    perch: 0,
    /** Flying since, for how long, and how far round it goes. */
    from: -Infinity,
    dur: 0,
    swing: 1,
    /** Off again by itself at. */
    next: 9,
    /** Startled (a tap, or the guns): the frame loop takes it off. */
    isStartled: false,
    squawkAt: -Infinity,
    now: 0,
    yaw: 0,
    isShown: false,
  });

  useEffect(() => {
    const list = runtime.noMirror;
    list.push(parts.bird, parts.tap);
    const off = onCannonSound((sound) => {
      const l = live.current;
      if (sound !== "boom" || !l.isShown || l.now - l.squawkAt < CALM_S) return;
      l.squawkAt = l.now;
      l.isStartled = true;
      cannonSound("squawk", 0.8);
    });
    return () => {
      off();
      for (const o of [parts.bird, parts.tap]) {
        const i = list.indexOf(o);
        if (i >= 0) list.splice(i, 1);
      }
      for (const m of [parts.torso, ...parts.wings, parts.tap])
        m.geometry.dispose();
      parts.material.dispose();
      (parts.tap.material as MeshBasicMaterial).dispose();
    };
  }, [parts, runtime]);

  useFrame((state) => {
    const { bird, wings, tap, ship, spots, from, to, was } = parts;
    const l = live.current;
    const s = store.getState();
    const now = state.clock.elapsedTime;
    l.now = now;
    const body = runtime.frame?.bodies[0];
    l.isShown =
      !!body &&
      !runtime.dive &&
      !runtime.shipGone &&
      !s.xray &&
      s.walk.phase === "off";
    bird.visible = l.isShown;
    tap.visible = l.isShown;
    if (!l.isShown || !body) {
      tap.scale.setScalar(1e-4);
      return;
    }
    applyBodyPose(ship, body);
    ship.updateMatrixWorld();
    for (const p of spots)
      p.at.set(p.x, p.z, -p.y).applyMatrix4(ship.matrixWorld);
    const free = clearPerches(
      spots.map((p) => p.at.y),
      hasCaptain && s.t < (runtime.captainT ?? Infinity) - 2
    );
    const cam = state.camera.position;
    const u = l.dur > 0 ? (now - l.from) / l.dur : 1;
    const isFlying = u < 1;
    const mustGo = !free.includes(l.perch);
    if (!isFlying && (l.isStartled || mustGo || now > l.next)) {
      const others = free.filter((i) => i !== l.perch);
      if (others.length > 0 && (!reducedMotion || mustGo)) {
        from.copy(was);
        l.perch = others[Math.floor(Math.random() * others.length)];
        l.from = now;
        l.dur = reducedMotion
          ? 0
          : flightS(from.distanceTo(spots[l.perch].at)) *
            (l.isStartled ? 1.5 : 1);
        // (Round the side of her that is looked at, clear of the sails.)
        const next = spots[l.perch].at;
        const isNear =
          -(next.z - from.z) * (cam.x - from.x) +
            (next.x - from.x) * (cam.z - from.z) >
          0;
        l.swing = (isNear ? 1 : -1) * (l.isStartled ? 1.7 : 1);
        l.next = now + l.dur + 9 + Math.random() * 10;
      } else l.next = now + 9;
    }
    l.isStartled = false;
    // (All her perches under the sea: it goes round over the place.)
    if (free.length === 0) {
      const a = reducedMotion ? 0 : now * 0.5;
      to.set(
        ship.position.x + Math.cos(a) * 9,
        9,
        ship.position.z + Math.sin(a) * 9
      );
    } else to.copy(spots[l.perch].at);
    const v = l.dur > 0 ? Math.min(1, (now - l.from) / l.dur) : 1;
    const isUp = v < 1 || (free.length === 0 && !reducedMotion);
    const at = bird.position;
    if (v < 1) {
      const e = v * v * (3 - 2 * v);
      const arc = Math.sin(Math.PI * v);
      const dx = to.x - from.x;
      const dz = to.z - from.z;
      const d = Math.hypot(dx, dz) || 1;
      const out = arc * l.swing * (4 + d * 0.35);
      at.lerpVectors(from, to, e);
      at.x += (-dz / d) * out;
      at.z += (dx / d) * out;
      at.y += arc * 2.6 * Math.abs(l.swing);
    } else at.copy(to);
    const d = at.distanceTo(cam);
    const k = SIZE * Math.max(1, Math.min(MOST, d / NEAR_M));
    if (isUp) {
      const mx = at.x - was.x;
      const mz = at.z - was.z;
      if (Math.hypot(mx, mz) > 1e-4) l.yaw = Math.atan2(-mz, mx);
    }
    was.copy(at);
    const bob = reducedMotion ? 0 : Math.sin(now * 2.1);
    const chat = now - l.squawkAt < 0.7 && !reducedMotion;
    bird.scale.setScalar(k);
    bird.rotation.set(
      0,
      l.yaw + (isUp || reducedMotion ? 0 : 0.35 * Math.sin(now * 0.7)),
      isUp ? -0.75 : 0.03 * bob + (chat ? 0.2 * Math.sin(now * 34) : 0),
      "YXZ"
    );
    const beat = Math.sin(now * 17);
    wings.forEach((w, i) => {
      const side = i ? 1 : -1;
      if (isUp) w.rotation.set(-side * (0.15 + 0.85 * beat), 0, 0.5);
      // Folded back along its body, each lying on its side of it.
      else w.rotation.set(side * 0.25, -side * 1.36, 0);
    });
    tap.position.set(at.x, at.y + 0.3 * k, at.z);
    tap.scale.setScalar(Math.max(0.5 * k, d * TAP));
  }, -0.38);

  const onTap = (e: ThreeEvent<MouseEvent>) => {
    // (A drag of the camera that ends on it is not a tap.)
    if (e.delta > 8 || !live.current.isShown) return;
    e.stopPropagation();
    const l = live.current;
    if (l.now - l.squawkAt < 0.6) return;
    l.squawkAt = l.now;
    l.isStartled = true;
    cannonSound("squawk", 1);
  };

  return (
    <>
      <primitive object={parts.bird} />
      <primitive object={parts.tap} onClick={onTap} />
    </>
  );
}
