"use client";
/* eslint-disable react-hooks/immutability -- three.js objects and the scene runtime are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import {
  Color,
  BufferAttribute,
  BufferGeometry,
  NormalBlending,
  Points,
  ShaderMaterial,
} from "three";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import { buildHull } from "@/lib/shipwreck/sim/geometry";
import { useWarmProgram } from "./dive/useWarmProgram";
import type { SceneRuntime } from "./runtime";
import { AirBursts } from "./damageFx/airBursts";
import {
  FLAT_SQUASH,
  FX_POOL,
  FxBuffer,
  type DamageEffect,
  type DamageFxFrame,
} from "./damageFx/fxFrame";
import { HitBursts, impactShakeAt } from "./damageFx/hitBursts";

import { HoleJets } from "./damageFx/holeJets";
import { PeopleSplashFx } from "./damageFx/peopleSplash";
import { PlungeWhirl } from "./damageFx/plungeWhirl";
import { WakeFx } from "./damageFx/wakeFx";

/** A jolt this big (m, `impactShakeAt`) is the movie camera's full shake. */
const SHAKE_FULL_M = 0.6;

/**
 * The damage made visible (`damageFx/`): water pouring in at the holes by
 * the sim's own inflow, each hit's burst (and the camera's jolt), air
 * bursting out as her spaces fill, her wake and bow wave by her real
 * speed, and the whirl where she goes under. Every effect reads the track
 * at the shown time (seeking shows the right moment) and writes into one
 * blended points buffer: one draw. Not drawn in X-ray, inside her, while
 * diving or once she is gone from the stage (the Arizona's memorial).
 */

/** Points' light at night (a white foam point would glow in the dark). */
export const FX_NIGHT_LIGHT = 0.45;
/** The largest point by tier (framebuffer pixels). */
const MAX_PX = { high: 72, medium: 56, low: 40 } as const;

const vertex = /* glsl */ `
  attribute vec4 aColor;
  attribute float aSize;
  uniform float uScale;
  uniform float uMaxPx;
  varying vec4 vColor;
  varying float vFlat;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mv;
    vColor = aColor;
    // A negative size: foam lying flat on the water (a streak).
    vFlat = aSize < 0.0 ? 1.0 : 0.0;
    float px = abs(aSize) * uScale / max(1.0, -mv.z);
    // Fade points too small to read rather than drawing 1 px specks.
    vColor.a *= smoothstep(0.6, 1.5, px);
    gl_PointSize = clamp(px, 1.5, uMaxPx);
  }
`;
const fragment = /* glsl */ `
  varying vec4 vColor;
  varying float vFlat;
  uniform float uLight;
  uniform vec3 uTint;
  void main() {
    vec2 p = gl_PointCoord - 0.5;
    p.y *= mix(1.0, ${FLAT_SQUASH.toFixed(1)}, vFlat);
    float r = dot(p, p) * 4.0;
    if (r > 1.0) discard;
    float a = vColor.a * (1.0 - r) * (1.0 - r * 0.4);
    if (a < 0.004) discard;
    // Colour over 1: lit by her own lamps, so it holds up in the dark.
    vec3 c = min(vColor.rgb, vec3(1.0)) * uLight
      + max(vColor.rgb - 1.0, vec3(0.0)) * (1.0 - uLight);
    gl_FragColor = vec4(c * uTint, a);
  }
`;

interface DamageFxProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  spec: ShipSpec;
  /** A daylit scene (`isDaylit`). */
  day: boolean;
  reducedMotion: boolean;
}

export default function DamageFx({
  store,
  runtime,
  spec,
  day,
  reducedMotion,
}: DamageFxProps) {
  const pts = useMemo(() => {
    const buf = new FxBuffer(FX_POOL);
    const g = new BufferGeometry();
    const pos = new BufferAttribute(buf.P, 3);
    const col = new BufferAttribute(buf.C, 4);
    const size = new BufferAttribute(buf.S, 1);
    g.setAttribute("position", pos);
    g.setAttribute("aColor", col);
    g.setAttribute("aSize", size);
    g.setDrawRange(0, 0);
    const mat = new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
      uniforms: {
        uScale: { value: 600 },
        uMaxPx: { value: MAX_PX.high },
        uLight: { value: 1 },
        // A muddy river's foam is tan, not white.
        uTint: {
          value:
            spec.cause === "snag"
              ? new Color(0.72, 0.6, 0.45)
              : new Color(1, 1, 1),
        },
      },
    });
    const points = new Points(g, mat);
    points.frustumCulled = false;
    points.renderOrder = 32;
    points.name = "damage-fx";
    return { buf, g, pos, col, size, mat, points };
  }, [spec.cause]);
  useEffect(
    () => () => {
      pts.g.dispose();
      pts.mat.dispose();
    },
    [pts]
  );
  useWarmProgram(pts.points);

  const fx = useMemo(() => {
    const hull = buildHull(spec);
    const effects: DamageEffect[] = [
      new PeopleSplashFx(),
      new WakeFx(spec, hull),
      new HoleJets(spec, hull),
      // An open wooden hull lets her air out through her gratings.
      ...(spec.id === "revenge" ||
      spec.id === "arabia" ||
      spec.id === "icecream"
        ? []
        : [new AirBursts(spec, hull)]),
      new HitBursts(spec, hull),
      new PlungeWhirl(spec, hull),
    ];
    const frame = { spec, hull, played: 0 } as DamageFxFrame;
    return { effects, frame };
  }, [spec]);

  useFrame((state, dt) => {
    const s = store.getState();
    const buf = pts.buf;
    buf.n = 0;
    const track = s.track;
    const frame = runtime.frame;
    const hidden =
      !track ||
      !frame ||
      track.frames.length === 0 ||
      s.xray ||
      runtime.dive !== null ||
      runtime.walkInside ||
      runtime.shipGone;
    if (hidden) {
      pts.points.visible = false;
      pts.g.setDrawRange(0, 0);
      return;
    }
    const f = fx.frame;
    f.track = track;
    f.frame = frame;
    f.t = s.t;
    f.wall = state.clock.elapsedTime;
    f.dt = Math.min(0.1, dt);
    // Her wake's clock: still while paused (she is not moving).
    if (s.playing) f.played += f.dt;
    f.quality = s.quality;
    f.reducedMotion = reducedMotion;
    f.day = day;
    f.openings = s.openings;
    f.hits = s.hits;
    f.seaY = runtime.seaY;
    f.runtime = runtime;
    for (const e of fx.effects) e.update(f, buf);
    // Each hit's jolt on the movie camera (`runtime.shake`, 0–1, the rig
    // decays it): kept up while the hit's own jolt lasts in shown time;
    // none paused or scrubbing (a still frame never shakes) and none with
    // reduced motion (the rig zeroes it too).
    if (!reducedMotion && s.playing) {
      const jolt = impactShakeAt(f);
      if (jolt > 0) runtime.shake(Math.min(1, jolt / SHAKE_FULL_M));
    }

    const u = pts.mat.uniforms;
    u.uScale.value =
      (state.size.height * state.viewport.dpr) /
      (2 *
        Math.tan(
          ((state.camera as { fov?: number }).fov ?? 42) * (Math.PI / 360)
        ));
    u.uMaxPx.value = MAX_PX[s.quality];
    u.uLight.value = day ? 1 : FX_NIGHT_LIGHT;
    pts.pos.needsUpdate = true;
    pts.col.needsUpdate = true;
    pts.size.needsUpdate = true;
    pts.g.setDrawRange(0, buf.n);
    // Nothing to draw (calm water, no damage yet): no draw call at all.
    pts.points.visible = buf.n > 0;
  }, -1.45);

  return <primitive object={pts.points} />;
}
