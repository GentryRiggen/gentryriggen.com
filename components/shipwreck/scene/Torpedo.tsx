"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Group,
  Mesh,
  PlaneGeometry,
  ShaderMaterial,
  UniformsLib,
  UniformsUtils,
} from "three";
import {
  stageSpec,
  stageStory,
  type PlaybackStore,
} from "@/lib/shipwreck/playback";
import type { Opening, ShipSpec } from "@/lib/shipwreck/ships/types";
import type { TorpedoHit } from "@/lib/shipwreck/sim/run";
import type { SceneRuntime } from "./runtime";
import { isDaylit, sceneSettingsFor } from "./settings";
import TrackPoses from "./torpedoPose";

/**
 * The torpedoes' tracks: a line of white bubbles on the calm sea for each
 * hit, running in from out of frame on the side it struck (the Lusitania's
 * starboard, the Carpathia's port), square to her course (U-20's diary:
 * "angle of intersection 90°", fired at about 700 m), to where it struck.
 * Each lands at its own time (`PlaybackState.torpedoes`): the Lusitania's
 * What-if hits a few seconds apart (`hitTimeS`, when the sim opens them),
 * the Carpathia's 8 s apart and her third at 10:50 AM, its wake running in
 * for the 40 s before it; each where her side was then. The
 * torpedo itself (3 m down) is not shown, nor the U-boat. The bubbles
 * surface a moment behind the torpedo, so the white head is still running
 * in for a second or two after the hit; then the track spreads and fades
 * over two minutes, left behind as she steams on. One draw call a hit.
 */

/** About 35 knots, and the range it was fired at (m). */
export const TORPEDO_MPS = 18;
export const TORPEDO_RANGE_M = 700;
/** Seconds from the torpedo passing to its bubbles breaking the surface. */
export const BUBBLE_LAG_S = 1.6;
/** The track's froth at night: this much of its daylight white. */
const NIGHT_TRACK_LIGHT = 0.16;
/** Seconds the track stays on the sea. */
const TRACK_LIFE_S = 150;
/** Seconds before its hit that a track's far end first breaks the surface. */
export const RUN_IN_S = TORPEDO_RANGE_M / TORPEDO_MPS + BUBBLE_LAG_S;

/**
 * Whether a track struck at `at` (shown s) is on the sea at `t`: from its
 * far end first breaking the surface (`RUN_IN_S` before the hit) until it
 * has faded (`TRACK_LIFE_S` after).
 */
export function trackShows(at: number, t: number): boolean {
  return t >= at - RUN_IN_S && t - at <= TRACK_LIFE_S;
}

/**
 * Where a torpedo meets her side across her (ship-frame y, + to port): a
 * little outside her half-breadth, on its side (the Lusitania's 1.1 13.4 m
 * to starboard).
 */
export function trackSideY(
  spec: Pick<ShipSpec, "beam">,
  side: "port" | "starboard"
): number {
  const half = // The epsilon keeps a half-way beam from rounding the other way.
    Math.round((spec.beam / 2 + 0.05) * 10 + 1e-9) / 10;
  return side === "port" ? half : -half;
}

/** The torpedo's own hole (the first opening at the first moment). */
/**
 * Whether a ship's scene draws a torpedo's track: a torpedo ship only (a
 * mine has no run-in streak; its column is drawn by the day effects).
 */
export function hasTorpedoTrack(spec: Pick<ShipSpec, "cause">): boolean {
  return spec.cause === "torpedo";
}

export function torpedoHole(openings: readonly Opening[]): Opening | null {
  let best: Opening | null = null;
  for (const o of openings)
    if (o.side === "starboard" && (o.t ?? 0) === 0) {
      best = o;
      break;
    }
  return best;
}

const vertex = /* glsl */ `
  #include <fog_pars_vertex>
  varying vec2 vUv;
  varying vec3 vWorld;
  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vWorld = world.xyz;
    vec4 mvPosition = viewMatrix * world;
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`;
export const TORPEDO_FRAGMENT = /* glsl */ `
  #include <fog_pars_fragment>
  varying vec2 vUv;
  varying vec3 vWorld;
  uniform float uT;
  uniform float uLength;
  uniform float uHalfWidth;
  uniform float uSpeed;
  uniform float uLag;
  uniform float uLife;
  uniform float uLight;
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
               mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
  }
  void main() {
    // s: metres out from the hull along the track; across: from its line.
    float s = vUv.y * uLength;
    float across = (vUv.x - 0.5) * 2.0 * uHalfWidth;
    // When the bubbles here broke the surface (negative: not yet).
    float age = uT + s / uSpeed - uLag;
    // Metres ahead of the surfacing front (the running head's nose).
    float ahead = max(-age, 0.0) * uSpeed;
    if (ahead > 4.0) discard;
    float a0 = max(age, 0.0);
    float head = (1.0 - smoothstep(0.0, 4.0, a0));
    // Narrow where the bubbles are just breaking, opening out behind:
    // the running head comes to a soft point, not a square edge.
    float w = mix(0.9, 3.0, smoothstep(0.0, 3.0, a0)) + a0 * 0.12 + head * 0.8;
    float churn = noise(vWorld.xz * 0.9 + vec2(a0 * 0.3, 0.0)) * 0.6
      + noise(vWorld.xz * 3.1) * 0.4;
    // Ragged edges: the froth's width wanders along the track.
    float ragged = 0.75 + 0.5 * noise(vec2(s * 0.08, a0 * 0.05));
    float wr = w * ragged;
    // At the hull the track ends in a rounded, frayed boil where it struck
    // (no straight cut where the plane ends).
    float capR = wr * 1.4;
    float d = s < capR
      ? length(vec2(across, (capR - s) * 0.8))
      : abs(across);
    float core = exp(-pow(d / wr, 2.0));
    float nose = exp(-pow(ahead / 1.6, 2.0));
    // Never out to the plane's long edges as it spreads.
    float sides = smoothstep(uHalfWidth, uHalfWidth * 0.7, abs(across));
    float fade = exp(-a0 / (uLife * 0.35)) * smoothstep(uLife, uLife * 0.6, a0);
    // The fresh head is the brightest, a white boil.
    float a = core * nose * sides * fade
      * (0.45 + 0.55 * churn) * (0.75 + 0.6 * head);
    // Broken into froth, not a smooth band, toward its edges.
    a *= smoothstep(0.15, 0.55, churn + core * 0.6);
    if (a < 0.01) discard;
    gl_FragColor = vec4(vec3(0.88, 0.93, 0.94) * uLight, clamp(a, 0.0, 0.9));
    #include <fog_fragment>
  }
`;

interface TorpedoProps {
  store: PlaybackStore;
  /**
   * An airstrike's torpedoes (the Lexington's day): one track for each of
   * the run's openings from a torpedo (the planes' aerial torpedoes, then
   * the escort's), at its own time, place and side, in place of
   * `PlaybackState.torpedoes` (her cause is no torpedo ship's).
   */
  airstrike?: boolean;
  /** Days and nights: the froth's light follows the day's white. */
  runtime?: SceneRuntime;
}

/** An airstrike run's torpedoes, from its openings (in landing order). */
export function airstrikeTorpedoes(openings: readonly Opening[]): TorpedoHit[] {
  return openings
    .filter((o) => o.from === "torpedo" || o.from === "scuttle")
    .map((o) => ({ x: o.x, t: o.t ?? 0, side: o.side, finisher: false }))
    .sort((a, b) => a.t - b.t);
}

type TrackMesh = Mesh<PlaneGeometry, ShaderMaterial>;

export default function Torpedo({ store, airstrike, runtime }: TorpedoProps) {
  // An airstrike's torpedoes, worked out once per run (its openings).
  const strikes = useRef<{
    openings: readonly Opening[] | null;
    hits: TorpedoHit[];
  }>({ openings: null, hits: [] });
  const rig = useMemo(() => {
    // Along +y: from the hull (v = 0) out to the firing point (v = 1).
    const geo = new PlaneGeometry(1, 1, 1, 1);
    geo.translate(0, 0.5, 0);
    const mat = new ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: TORPEDO_FRAGMENT,
      transparent: true,
      depthWrite: false,
      fog: true,
      uniforms: UniformsUtils.merge([
        UniformsLib.fog,
        {
          uT: { value: 0 },
          uLength: { value: TORPEDO_RANGE_M },
          uHalfWidth: { value: 24 },
          uSpeed: { value: TORPEDO_MPS },
          uLag: { value: BUBBLE_LAG_S },
          uLife: { value: TRACK_LIFE_S },
          uLight: { value: 1 },
        },
      ]),
    });
    const group = new Group();
    group.name = "torpedo-tracks";
    // One mesh a hit, made as the hits need them (the first is the
    // 1.1 track), each with its own clock.
    const tracks: TrackMesh[] = [];
    const trackFor = (k: number): TrackMesh => {
      while (tracks.length <= k) {
        const m: TrackMesh = new Mesh(
          geo,
          tracks.length === 0 ? mat : mat.clone()
        );
        m.name =
          tracks.length === 0
            ? "torpedo-track"
            : `torpedo-track-${tracks.length}`;
        m.renderOrder = 2;
        m.visible = false;
        group.add(m);
        tracks.push(m);
      }
      return tracks[k];
    };
    return { geo, mat, group, tracks, trackFor, poses: new TrackPoses() };
  }, []);
  useEffect(
    () => () => {
      rig.geo.dispose();
      for (const m of rig.tracks) m.material.dispose();
      rig.mat.dispose();
    },
    [rig]
  );

  useFrame(() => {
    const s = store.getState();
    if (airstrike && strikes.current.openings !== s.openings)
      strikes.current = {
        openings: s.openings,
        hits: airstrikeTorpedoes(s.openings),
      };
    const torpedoes = airstrike ? strikes.current.hits : s.torpedoes;
    const hole =
      airstrike || torpedoes.length > 0 ? null : torpedoHole(s.openings);
    const n = torpedoes.length > 0 ? torpedoes.length : hole ? 1 : 0;
    const ready = s.track !== null && s.track.frames.length > 0;
    const spec = stageSpec(s);
    // The froth is unlit: dim at night (the time button's starry night).
    const light = runtime?.days
      ? Math.max(NIGHT_TRACK_LIGHT, runtime.days.white)
      : isDaylit(sceneSettingsFor(stageStory(s), s.time))
        ? 1
        : NIGHT_TRACK_LIGHT;
    // Where they struck, on the sea at the moment of each hit (they stay
    // there as she steams on).
    for (let k = 0; k < Math.max(n, rig.tracks.length); k += 1) {
      const m = k < n ? rig.trackFor(k) : rig.tracks[k];
      const hit = torpedoes.length > 0 ? torpedoes[k] : null;
      const at = hit ? hit.t : 0;
      if (!ready || k >= n || !trackShows(at, s.t)) {
        m.visible = false;
        continue;
      }
      const x = hit ? hit.x : hole!.x;
      const y = trackSideY(spec, hit ? hit.side : "starboard");
      const pose = rig.poses.poseOf(s.track!, k, at, x, y);
      m.position.set(pose.x, 0.06, pose.z);
      // The plane's +y (in its own frame) lies along the track, flat on the sea.
      m.rotation.set(-Math.PI / 2, 0, pose.rotZ);
      m.scale.set(48, TORPEDO_RANGE_M, 1);
      m.material.uniforms.uT.value = s.t - at;
      m.material.uniforms.uLight.value = light;
      m.visible = true;
    }
  }, -1.4);

  return <primitive object={rig.group} />;
}
