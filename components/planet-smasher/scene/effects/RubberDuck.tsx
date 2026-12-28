"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Matrix4, Quaternion, Vector3 } from "three";
import { prefersReducedMotion } from "@/components/game-audio/channels";
import {
  DUCK_HALF_WIDTH,
  duckPath,
  type DuckLanding,
} from "@/lib/planet-smasher/duck";
import { surfaceBasis, uvToDir } from "@/lib/planet-smasher/sphere";
import { useGameStore } from "@/lib/planet-smasher/store";
import { TOOLS } from "@/lib/planet-smasher/tools";
import { playCue } from "../../audio/sfx";
import { getDuckLayers } from "../DamagePainter";
import {
  FlashSprite,
  SurfaceRing,
  approachDir,
  clamp01,
  debris,
  easeOut,
  lerp,
  rand,
  shake,
  stepDt,
  tangentBasisInto,
  toVec,
  useDispose,
  useLatest,
  useSharedParticles,
} from "./particles";
import type { EffectProps } from "./effectQueue";
import { buildDuck } from "./duckModel";
import { shouldWindDown, windDownFactor } from "./windDown";

/** Seconds: the fall, lying squashed, each bounce, and tumbling away. */
const FLIGHT = 1.35;
const HOLD = 0.16;
const HOP = 0.95;
const EXIT = 1.9;
/** After the last landing the dust settles before the effect ends. */
const RING_SECONDS = 0.9;

/** How flat it is pressed at a landing, and how fast it springs back. */
const FLAT = 0.38;

const HEAT: readonly [number, number, number] = [1, 0.7, 0.35];
const HEAT_END: readonly [number, number, number] = [0.8, 0.12, 0.03];
const DUST: readonly [number, number, number] = [0.62, 0.54, 0.44];
const DUST_END: readonly [number, number, number] = [0.4, 0.36, 0.32];

interface Pose {
  n: Vector3;
  /** Lying on its side, looking along the ground like its crater. */
  quat: Quaternion;
}

/** How the duck lies when it makes `landing`'s hole. */
function poseOf(landing: DuckLanding): Pose {
  const p = uvToDir(landing.u, landing.v);
  const { east, north } = surfaceBasis(p);
  const c = Math.cos(landing.tilt);
  const s = Math.sin(landing.tilt);
  const side = landing.isFlipped ? -1 : 1;
  const e = new Vector3(east.x, east.y, east.z).multiplyScalar(side);
  const no = new Vector3(north.x, north.y, north.z);
  const beak = e.clone().multiplyScalar(c).addScaledVector(no, s);
  const top = no.clone().multiplyScalar(c).addScaledVector(e, -s);
  const across = new Vector3().crossVectors(beak, top);
  return {
    n: toVec(p),
    quat: new Quaternion().setFromRotationMatrix(
      new Matrix4().makeBasis(beak, top, across)
    ),
  };
}

const randomAxis = () =>
  new Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize();

const spin = new Quaternion();
const t1 = new Vector3();
const t2 = new Vector3();
const spot = new Vector3();

/**
 * A moon-sized rubber duck: it falls out of space, lands flat on its side with
 * a squeak (a duck-shaped hole), bounces to two or three more spots and
 * tumbles off into space. Every landing is one `onImpact`. About 6 s.
 */
export default function RubberDuck({
  effect,
  planetRadius,
  onImpact,
  onDone,
}: EffectProps) {
  const cb = useLatest({ onImpact, onDone });
  const camera = useThree((s) => s.camera);
  const glow = useSharedParticles(true, 0.8);
  const smoke = useSharedParticles(false, 0);

  const plan = useMemo(() => {
    getDuckLayers();
    const view = camera.position.clone().normalize();
    const path = duckPath(effect.u, effect.v, view, Math.floor(rand(0, 1e9)));
    const poses = path.map(poseOf);
    const isCalm = prefersReducedMotion();
    const turns = (n: number) => (isCalm ? 0 : n) * Math.PI * 2;
    const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
    const up = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
    const last = poses[poses.length - 1].n;
    const way = last.dot(right) < 0 ? -1 : 1;
    const from = rand() < 0.5 ? -0.9 : 0.9;
    return {
      path,
      poses,
      start: poses[0].n
        .clone()
        .addScaledVector(approachDir(camera, poses[0].n, from), 3.4),
      fallAxis: randomAxis(),
      fallSpin: turns(rand(1, 2)),
      hops: poses.map(() => ({
        axis: randomAxis(),
        spin: turns(rand() < 0.5 ? 1 : 2),
        height: rand(0.45, 0.8),
      })),
      exitAxis: randomAxis(),
      exitSpin: turns(rand(1.5, 2.5)),
      // Up off the ground, then away past the side of the planet.
      exitVia: last
        .clone()
        .multiplyScalar(2)
        .addScaledVector(right, way * 1.4)
        .addScaledVector(up, 0.4),
      exitTo: right
        .clone()
        .multiplyScalar(way * rand(6, 7.5))
        .addScaledVector(up, rand(0.5, 3))
        .addScaledVector(view, -4),
    };
  }, [effect, camera]);

  const duck = useMemo(() => buildDuck(), []);
  const ring = useMemo(() => new SurfaceRing(0xffe2a8), []);
  const flash = useMemo(() => new FlashSprite(0xfff0cc), []);
  useDispose(ring, flash);
  useEffect(() => () => duck.material.dispose(), [duck]);

  const live = useLatest({ duck });
  const run = useRef({
    age: 0,
    hits: 0,
    hitAt: -10,
    trail: 0,
    farewell: false,
    done: false,
    leaving: false,
    leavingAt: 0,
    lift: new Vector3(),
    n: new Vector3(0, 1, 0),
  });

  /** Dust thrown flat along the ground from under the duck. */
  function puff(n: Vector3) {
    tangentBasisInto(n, t1, t2);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + rand(-0.2, 0.2);
      const r = 0.2 * planetRadius;
      const c = Math.cos(a);
      const s = Math.sin(a);
      spot
        .copy(n)
        .multiplyScalar(planetRadius * 1.02)
        .addScaledVector(t1, c * r)
        .addScaledVector(t2, s * r);
      const out = rand(0.25, 0.5);
      smoke.emit({
        x: spot.x,
        y: spot.y,
        z: spot.z,
        vx: (t1.x * c + t2.x * s) * out + n.x * 0.12,
        vy: (t1.y * c + t2.y * s) * out + n.y * 0.12,
        vz: (t1.z * c + t2.z * s) * out + n.z * 0.12,
        life: rand(0.7, 1.2),
        size: 0.12,
        endSize: 0.3,
        color: DUST,
        endColor: DUST_END,
        alpha: 0.5,
        drag: 1.4,
      });
    }
  }

  function land(i: number) {
    const { path, poses } = plan;
    const n = poses[i].n;
    const r = run.current;
    r.hitAt = r.age;
    r.n.copy(n);
    r.lift.copy(n).multiplyScalar(planetRadius * 1.03);
    debris(glow, r.lift, n, i === 0 ? 110 : 70, i === 0 ? 1.9 : 1.5, 0.045);
    puff(n);
    shake(i === 0 ? 0.024 : 0.016, 0.5);
    playCue("duckSqueak", i === 0 ? 1.15 : 1);
    cb.current.onImpact(path[i].u, path[i].v, n, {
      angle: path[i].tilt,
      isFlipped: path[i].isFlipped,
    });
  }

  useFrame((_, rawDt) => {
    const dt = stepDt(rawDt);
    const r = run.current;
    r.age += dt;
    const mesh = live.current.duck;
    const { poses, hops } = plan;
    const size = TOOLS.rubberDuck.radius * planetRadius;

    // Each landing happens on its own beat; the last bounce leaves for good.
    const beat = HOLD + HOP;
    if (r.hits < poses.length && r.age >= FLIGHT + r.hits * beat) {
      land(r.hits++);
    }
    if (!r.leaving && shouldWindDown(useGameStore.getState().phase)) {
      r.leaving = true;
      r.leavingAt = r.age;
    }
    const away = r.leaving ? windDownFactor(r.age - r.leavingAt) : 1;

    // Pressed flat on the ground, then springing back with a wobble.
    const since = r.age - r.hitAt;
    let flat = 1;
    if (r.hits > 0) {
      if (since < HOLD) {
        flat = lerp(1, FLAT, easeOut(since / (HOLD * 0.55)));
      } else {
        const s = since - HOLD;
        flat = 1 - (1 - FLAT) * Math.exp(-s * 6) * Math.cos(s * 22);
      }
    }
    const wide = 1 / Math.sqrt(Math.max(0.3, flat));
    mesh.scale
      .set(1 + (wide - 1) * 0.55, 1 + (wide - 1) * 0.55, flat)
      .multiplyScalar(size * away);

    const ground = planetRadius + DUCK_HALF_WIDTH * size * flat;
    if (r.hits === 0) {
      const t = clamp01(r.age / FLIGHT);
      spot.copy(poses[0].n).multiplyScalar(ground);
      mesh.position
        .copy(plan.start)
        .multiplyScalar(planetRadius)
        .lerp(spot, t ** 1.5);
      spin.setFromAxisAngle(plan.fallAxis, plan.fallSpin * (1 - t));
      mesh.quaternion.copy(poses[0].quat).multiply(spin);
      // It glows with heat on the way in.
      r.trail += dt * 90;
      while (r.trail >= 1) {
        r.trail -= 1;
        glow.emit({
          x: mesh.position.x + rand(-size, size) * 0.6,
          y: mesh.position.y + rand(-size, size) * 0.6,
          z: mesh.position.z + rand(-size, size) * 0.6,
          life: rand(0.3, 0.6),
          size: size * 0.5,
          endSize: size * 0.1,
          color: HEAT,
          endColor: HEAT_END,
          alpha: 0.35,
        });
      }
    } else {
      const i = r.hits - 1;
      const here = poses[i];
      const hop = Math.max(0, since - HOLD);
      if (i < poses.length - 1) {
        const next = poses[i + 1];
        const t = clamp01(hop / HOP);
        const h = hops[i].height * 4 * t * (1 - t) * planetRadius;
        mesh.position
          .copy(here.n)
          .lerp(next.n, t)
          .normalize()
          .multiplyScalar(ground + h);
        spin.setFromAxisAngle(hops[i].axis, hops[i].spin * t);
        mesh.quaternion.copy(here.quat).slerp(next.quat, t).multiply(spin);
      } else {
        const t = clamp01(hop / EXIT);
        const k = 1 - t;
        mesh.position
          .copy(here.n)
          .multiplyScalar(ground * k * k)
          .addScaledVector(plan.exitVia, 2 * k * t * planetRadius)
          .addScaledVector(plan.exitTo, t * t * planetRadius);
        spin.setFromAxisAngle(plan.exitAxis, plan.exitSpin * t);
        mesh.quaternion.copy(here.quat).multiply(spin);
        // One last faint squeak from far away.
        if (!r.farewell && t > 0.6 && !r.leaving) {
          r.farewell = true;
          playCue("duckSqueak", 0.25);
        }
        if (t >= 1 && since > RING_SECONDS && !r.done) {
          r.done = true;
          cb.current.onDone();
        }
      }
    }

    if (r.hits > 0) {
      const f = clamp01(since / 0.35);
      flash.set(r.lift, 0.9 + 0.7 * easeOut(f), 0.4 * (1 - f) * away);
      const k = clamp01(since / RING_SECONDS);
      const outer = 0.2 + easeOut(k) * 0.38;
      ring.set(r.n, outer - 0.05, outer, 0.8 * (1 - k) * away);
    }
  });

  return (
    <>
      <primitive object={duck} />
      <primitive object={ring.mesh} />
      <primitive object={flash.sprite} />
    </>
  );
}
