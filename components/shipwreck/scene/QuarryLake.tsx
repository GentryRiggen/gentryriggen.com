"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry, Group, Mesh } from "three";
import { useStore } from "zustand";
import {
  SLINGS,
  SLING_XS,
  type DollarPeoplePlan,
  type MotorboatState,
  motorboatAt,
} from "@/lib/shipwreck/leaky/people";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { shipToThreeInto, type V3 } from "./cameraMath";
import {
  CRANE,
  craneAwayAt,
  landRise,
  shoreNear,
  type P2,
} from "./quarryLayout";
import { createQuarryMaterial } from "./quarryMaterial";
import {
  buildCraneGeometry,
  buildMotorboatGeometry,
  buildQuarryGeometry,
  MAT,
} from "./quarryMesh";
import type { SceneRuntime } from "./runtime";

/**
 * The $1 Yacht's quarry lake (README "The $1 Yacht's quarry"): the granite
 * ledge, cliffs, woods, shed, buoys and the crane's carrier in one draw;
 * the crane's jib, which swings away once she is down; its rope, hook and
 * two slings (slack, then up and away); and the little white motorboat.
 * `scale` times as big for a bigger ship in her story, whose crane has
 * nothing to lift and who brings no motorboat.
 */

interface QuarryLakeProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  /** `lakeScaleFor` the ship on the stage (1: her own size). */
  scale: number;
  /** Her own story: the launch and the motorboat. */
  isHers: boolean;
  /** Who jumps when (null: nobody does). */
  plan: DollarPeoplePlan | null;
  reducedMotion: boolean;
}

/** The title and a paused first moment show the lake with her settled. */
const PREVIEW_T = 60;
const BASE_Y = (() => {
  const { point, inland } = shoreNear(CRANE.x, CRANE.z);
  return point.top + landRise(inland);
})();
const REACH = Math.hypot(CRANE.tipX - CRANE.x, CRANE.tipZ - CRANE.z);
/** The jib's turn (three's rotation.y) with its tip over her. */
const OVER_HER = Math.atan2(-(CRANE.tipZ - CRANE.z), CRANE.tipX - CRANE.x);
/** The hook's height over her keel while she hangs (m). */
const HOOK_Z = 13;

/** Straps and rope, as square tubes rewritten each frame. */
const MAX_BEAMS = 24;
const SLING_POINTS = 9;
const STRAP: V3 = [0.85, 0.62, 0.04];
const ROPE: V3 = [0.05, 0.05, 0.055];
const HOOK: V3 = [0.75, 0.36, 0.02];

class Beams {
  readonly geometry = new BufferGeometry();
  private readonly pos = new Float32Array(MAX_BEAMS * 24 * 3);
  private readonly nor = new Float32Array(MAX_BEAMS * 24 * 3);
  private readonly col = new Float32Array(MAX_BEAMS * 24 * 3);
  private n = 0;

  constructor() {
    const g = this.geometry;
    g.setAttribute("position", new BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new BufferAttribute(this.nor, 3));
    g.setAttribute("color", new BufferAttribute(this.col, 3));
    g.setAttribute(
      "aMat",
      new BufferAttribute(new Float32Array(MAX_BEAMS * 24).fill(MAT.plain), 1)
    );
  }

  start(): void {
    this.n = 0;
  }

  /** A tube from a to b, `w` and `h` its half-sizes. */
  add(a: readonly number[], b: readonly number[], half: number, c: V3): void {
    if (this.n >= MAX_BEAMS * 24) return;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const dz = b[2] - a[2];
    const l = Math.hypot(dx, dy, dz);
    if (l < 1e-4) return;
    // Two directions across the tube.
    const flat = Math.hypot(dx, dz);
    const sx = flat > 1e-3 ? -dz / flat : 1;
    const sz = flat > 1e-3 ? dx / flat : 0;
    const tx = (dy / l) * sz;
    const ty = ((dz / l) * sx - (dx / l) * sz) as number;
    const tz = -(dy / l) * sx;
    const put = (p: readonly number[], i: number, nx: V3) => {
      const u = i === 0 || i === 3 ? -half : half;
      const v = i < 2 ? -half : half;
      const k = this.n * 3;
      this.pos[k] = p[0] + sx * u + tx * v;
      this.pos[k + 1] = p[1] + ty * v;
      this.pos[k + 2] = p[2] + sz * u + tz * v;
      this.nor.set(nx, k);
      this.col.set(c, k);
      this.n += 1;
    };
    const normals: V3[] = [
      [-tx, -ty, -tz],
      [sx, 0, sz],
      [tx, ty, tz],
      [-sx, 0, -sz],
    ];
    for (let i = 0; i < 4; i += 1) {
      const j = (i + 1) % 4;
      const n = normals[i];
      put(a, i, n);
      put(a, j, n);
      put(b, j, n);
      put(a, i, n);
      put(b, j, n);
      put(b, i, n);
    }
  }

  finish(): void {
    this.geometry.setDrawRange(0, this.n);
    for (const name of ["position", "normal", "color"])
      this.geometry.attributes[name].needsUpdate = true;
  }
}

function clamp01(u: number): number {
  return u < 0 ? 0 : u > 1 ? 1 : u;
}
function smooth(u: number): number {
  const c = clamp01(u);
  return c * c * (3 - 2 * c);
}

/** The jib's tip in scene axes for its turn away (0..1). */
function tipAt(away: number, out: V3): V3 {
  const a = OVER_HER - CRANE.awayRad * away;
  out[0] = CRANE.x + Math.cos(a) * REACH;
  out[1] = CRANE.tipY;
  out[2] = CRANE.z - Math.sin(a) * REACH;
  return out;
}

/** A sling's points round her hull, port gunwale under the keel to
 *  starboard (ship-frame y, z), from the hook and back to it. */
const WRAP: readonly (P2 | null)[] = [
  null,
  [1.6, 6.2],
  [2.36, 2.62],
  [2.3, 0.95],
  [0, -0.06],
  [-2.3, 0.95],
  [-2.36, 2.62],
  [-1.6, 6.2],
  null,
];

export default function QuarryLake({
  store,
  runtime,
  scale,
  isHers,
  plan,
  reducedMotion,
}: QuarryLakeProps) {
  const quality = useStore(store, (s) => s.quality);
  const material = useMemo(() => createQuarryMaterial(), []);
  useEffect(() => () => material.dispose(), [material]);
  const land = useMemo(() => {
    const m = new Mesh(buildQuarryGeometry(quality), material);
    m.name = "quarry";
    m.frustumCulled = false;
    return m;
  }, [quality, material]);
  useEffect(() => () => land.geometry.dispose(), [land]);

  const moving = useMemo(() => {
    const jib = new Mesh(
      buildCraneGeometry(REACH, CRANE.tipY - BASE_Y),
      material
    );
    jib.name = "quarry-crane";
    jib.position.set(CRANE.x, BASE_Y, CRANE.z);
    const beams = new Beams();
    const rig = new Mesh(beams.geometry, material);
    rig.name = "quarry-slings";
    rig.frustumCulled = false;
    const boat = new Mesh(buildMotorboatGeometry(), material);
    boat.name = "quarry-motorboat";
    const group = new Group();
    group.add(jib, rig, boat);
    return {
      group,
      jib,
      rig,
      boat,
      beams,
      state: { x: 0, y: 0, yaw: 0, speed: 0 } as MotorboatState,
      tip: [0, 0, 0] as V3,
      hook: [0, 0, 0] as V3,
      block: [0, 0, 0] as V3,
      p: [0, 0, 0] as number[],
      a: [0, 0, 0] as V3,
      b: [0, 0, 0] as V3,
      drawn: NaN,
    };
  }, [material]);
  useEffect(
    () => () => {
      moving.jib.geometry.dispose();
      moving.rig.geometry.dispose();
      moving.boat.geometry.dispose();
    },
    [moving]
  );

  useFrame((state) => {
    const shown = !runtime.dive;
    land.visible = shown;
    moving.group.visible = shown;
    if (!shown) return;
    const s = store.getState();
    const t = s.preview ? PREVIEW_T : s.t;
    const m = moving;
    const away = isHers ? craneAwayAt(t) : 1;
    m.jib.rotation.y = OVER_HER - CRANE.awayRad * away;

    m.boat.visible = isHers;
    if (isHers) {
      const b = motorboatAt(plan, t, m.state);
      const clock = reducedMotion ? 0 : state.clock.elapsedTime;
      const up = Math.min(1, b.speed / 4);
      m.boat.position.set(b.x, 0.035 * Math.sin(clock * 1.7), -b.y);
      m.boat.rotation.set(
        0.025 * Math.sin(clock * 1.3),
        b.yaw,
        0.07 * up + 0.015 * Math.sin(clock * 1.9)
      );
    }

    // The rope, the hook and the slings: the same picture once she is
    // afloat and the jib has swung away.
    const still = !isHers || t > 40 ? 99 : t;
    const pose = runtime.frame?.bodies[0];
    if (m.drawn === still || (still < SLINGS.awayS && !pose)) return;
    m.drawn = still;
    const tip = tipAt(away, m.tip);
    const hookedY = HOOK_Z - 0.83;
    // Down a little as the slings go slack, then up out of the way.
    const lift = pose && isHers ? Math.max(0, pose.z + 0.83) : 0;
    const rise = smooth((t - SLINGS.slackS) / (SLINGS.awayS - SLINGS.slackS));
    const hook = m.hook;
    hook[0] = tip[0];
    hook[2] = tip[2];
    hook[1] =
      still === 99
        ? CRANE.tipY - 5
        : hookedY +
          (t < 0 ? lift : 0) -
          1.1 * smooth(t / SLINGS.slackS) * (1 - rise) +
          (CRANE.tipY - 5 - hookedY) * rise;
    const beams = m.beams;
    beams.start();
    beams.add(tip, hook, 0.05, ROPE);
    m.block[0] = hook[0];
    m.block[1] = hook[1] - 0.9;
    m.block[2] = hook[2];
    beams.add(hook, m.block, 0.3, HOOK);
    if (pose && still < SLINGS.awayS) {
      // From round her hull to hanging straight down from the hook.
      const free = smooth((t - SLINGS.dropS) / 3);
      const slack = smooth(t / SLINGS.slackS) * (1 - free);
      for (const x of SLING_XS) {
        for (let i = 0; i < SLING_POINTS; i += 1) {
          const w = WRAP[i];
          const out = i % 2 === 0 ? m.a : m.b;
          if (w) {
            const sag = Math.abs(w[1]) > 6 ? slack : 0;
            m.p[0] = x + (w[1] > 5 ? (m.hook[0] - x) * 0.36 : 0);
            m.p[1] = w[0] * (1 + 0.6 * sag);
            m.p[2] = w[1] - 1.4 * sag;
            shipToThreeInto(pose, m.p, out);
          } else {
            out[0] = m.block[0];
            out[1] = m.block[1];
            out[2] = m.block[2];
          }
          // The port end stays on the hook; the rest falls free below it.
          const down = (i / (SLING_POINTS - 1)) * 12;
          out[0] += (m.block[0] + x * 0.03 - out[0]) * free;
          out[1] += (m.block[1] - down - out[1]) * free;
          out[2] += (m.block[2] - out[2]) * free;
          if (i > 0) {
            const from = i % 2 === 0 ? m.b : m.a;
            beams.add(from, out, 0.07, STRAP);
          }
        }
      }
    }
    beams.finish();
  }, -1.4);

  return (
    <group scale={scale}>
      <primitive object={land} />
      <primitive object={moving.group} />
    </group>
  );
}
