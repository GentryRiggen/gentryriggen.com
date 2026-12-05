"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo } from "react";
import { DoubleSide, Mesh, MeshLambertMaterial } from "three";
import type { PlaybackStore } from "@/lib/shipwreck/playback";
import { rammerHitXFor } from "@/lib/shipwreck/ram/hit";
import {
  RAMMER_BOW_X,
  RAM_DEPTH_M,
  createRammerPose,
  rammerPose,
  sideHalfBreadth,
  type RammerTarget,
} from "@/lib/shipwreck/ram/motion";
import type { RammerKind, RammerSpec } from "@/lib/shipwreck/ram/types";
import type { Opening, ShipSpec } from "@/lib/shipwreck/ships/types";
import { buildHull, hullHalfBreadth } from "@/lib/shipwreck/sim/geometry";
import type { SimTrack } from "@/lib/shipwreck/sim/track";
import {
  HAWKE_BOW_X,
  HAWKE_FUNNEL_TOP_M,
  HAWKE_PARTS,
  HAWKE_SMASH_BACK_M,
  HAWKE_SMASH_FROM_X,
  HAWKE_SMASH_SAG_M,
  HAWKE_SMASH_SIDE_M,
  buildHawkeGeometry,
} from "../model/hawkeGeometry";
import type { SceneRuntime } from "./runtime";

/**
 * What struck her (spec R10–R12): the ship `spec.rammer.kind` names (only
 * HMS Hawke now, `hawkeGeometry.ts`), posed from the shown time by
 * `rammerPose` (lib/shipwreck/ram/motion.ts): her run-in beside the struck
 * ship, her turn, the blow at `rammerHitXFor`'s place (a What if's chosen
 * room; the real one otherwise), her bow crushed, her heel, and her
 * falling astern. One draw call (two with the sea's reflection at the
 * high tier), at every tier; nothing allocated per frame. Hidden behind
 * the title (a preview) and until her run's first frame exists.
 */

/** The struck ship's hit is at shown time 0 (her run's first moment). */
const HIT_T = 0;
/** Her speed is read over this long (s). */
const SPEED_DT_S = 0.5;

const vertexHead = /* glsl */ `
  attribute float aPart;
  uniform float uSmash;
  uniform float uSmashSide;
  varying vec3 vLocal;
  varying float vPart;
  varying float vCrush;
`;
const crushVertex = /* glsl */ `
  // Her bow crushed: pulled back and bent, most at the ram's tip.
  float crushK = smoothstep(${HAWKE_SMASH_FROM_X.toFixed(2)}, ${HAWKE_BOW_X.toFixed(2)}, position.x);
  float crush = crushK * uSmash;
  transformed.x -= crush * ${HAWKE_SMASH_BACK_M.toFixed(2)};
  transformed.z += crush * crushK * ${HAWKE_SMASH_SIDE_M.toFixed(2)} * uSmashSide;
  transformed.y -= crush * ${HAWKE_SMASH_SAG_M.toFixed(2)} * clamp(position.y / 8.0, 0.0, 1.0);
  vLocal = position;
  vPart = aPart;
  vCrush = crush;
`;
const fragmentHead = /* glsl */ `
  varying vec3 vLocal;
  varying float vPart;
  varying float vCrush;
  // Royal Navy grey of 1911 (linear) on hull, houses and funnels; a wooden
  // deck; red anti-fouling under a black boot-top; white boats.
  vec3 hawkePaint(vec3 p, float part) {
    vec3 grey = vec3(0.15, 0.16, 0.17);
    if (part > ${(HAWKE_PARTS.boat - 0.5).toFixed(1)}) return vec3(0.62, 0.62, 0.6);
    if (part > ${(HAWKE_PARTS.barrel - 0.5).toFixed(1)}) return vec3(0.05, 0.05, 0.055);
    if (part > ${(HAWKE_PARTS.gun - 0.5).toFixed(1)}) return grey * 1.1;
    if (part > ${(HAWKE_PARTS.mast - 0.5).toFixed(1)}) return grey * 0.85;
    if (part > ${(HAWKE_PARTS.funnel - 0.5).toFixed(1)})
      return p.y > ${(HAWKE_FUNNEL_TOP_M - 1.4).toFixed(1)} ? vec3(0.02, 0.02, 0.022) : grey * 1.05;
    if (part > ${(HAWKE_PARTS.house - 0.5).toFixed(1)}) return grey * 1.2;
    if (part > ${(HAWKE_PARTS.deck - 0.5).toFixed(1)}) return vec3(0.24, 0.19, 0.13);
    if (p.y < -0.4) return vec3(0.16, 0.035, 0.025);
    if (p.y < 0.4) return vec3(0.018, 0.018, 0.02);
    return grey;
  }
`;

/** Her GLSL, for the shader guards (`shaderGuards.test.ts`). */
export const RAMMER_GLSL = {
  vertex: vertexHead + crushVertex,
  fragment: fragmentHead,
} as const;

/** Her hull's model per kind (only the Hawke now; ram mode adds kinds). */
const BUILDERS: Record<RammerKind, typeof buildHawkeGeometry> = {
  hawke: buildHawkeGeometry,
};

interface RammerProps {
  store: PlaybackStore;
  /** The run's spec: her hull and her `rammer` (a crossover's, moved). */
  spec: ShipSpec;
  /** Where she is, for the camera (`SceneRuntime.rammer`). */
  runtime: SceneRuntime;
}

export default function Rammer({ store, spec, runtime }: RammerProps) {
  const rammer = spec.rammer;
  const kind = rammer?.kind ?? "hawke";
  const parts = useMemo(() => {
    const geo = BUILDERS[kind]();
    const uniforms = {
      uSmash: { value: 0 },
      uSmashSide: { value: 1 },
    };
    // Both sides: the hull's flat shapes need no winding care.
    const mat = new MeshLambertMaterial({ color: 0xffffff, side: DoubleSide });
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSmash = uniforms.uSmash;
      shader.uniforms.uSmashSide = uniforms.uSmashSide;
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${vertexHead}`)
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>\n${crushVertex}`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n${fragmentHead}`)
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          // Crushed steel at her bow, scraped dark and rusty.
          diffuseColor.rgb = mix(hawkePaint(vLocal, vPart), vec3(0.045, 0.03, 0.022), clamp(vCrush * 1.6, 0.0, 0.85));`
        );
    };
    mat.customProgramCacheKey = () => `shipwreck-rammer-${kind}`;
    const mesh = new Mesh(geo, mat);
    mesh.name = "rammer";
    mesh.rotation.order = "YXZ";
    mesh.visible = false;
    return { geo, mat, mesh, uniforms };
  }, [kind]);
  useEffect(
    () => () => {
      parts.geo.dispose();
      parts.mat.dispose();
      runtime.rammer.shown = false;
    },
    [parts, runtime]
  );

  const hull = useMemo(() => buildHull(spec), [spec]);
  // The target at the hit, worked out once per run (its openings, first
  // frame): reused every frame after.
  const st = useMemo(
    () => ({
      pose: createRammerPose(),
      // Half a second earlier (her speed, for her wake).
      before: createRammerPose(),
      target: {
        x: 0,
        y: 0,
        heading: 0,
        speedMs: 0,
        halfBreadthM: 0,
      } as RammerTarget,
      openings: null as readonly Opening[] | null,
      track: null as SimTrack | null,
      /** The run's rammer with this run's hit point (a What if's). */
      rammer: null as RammerSpec | null,
    }),
    []
  );

  useFrame(() => {
    const s = store.getState();
    const { mesh, uniforms } = parts;
    const track = s.track;
    const out = runtime.rammer;
    if (!rammer || s.preview || !track || track.frames.length === 0) {
      mesh.visible = false;
      out.shown = false;
      return;
    }
    if (st.openings !== s.openings || st.track !== track) {
      st.openings = s.openings;
      st.track = track;
      const rooms: string[] = [];
      for (const o of s.openings)
        if (!rooms.includes(o.compartmentId)) rooms.push(o.compartmentId);
      const hitX = rammerHitXFor(spec, rooms);
      st.rammer = hitX === rammer.hitX ? rammer : { ...rammer, hitX };
      const b = track.frames[0].bodies[0];
      const tg = st.target;
      tg.x = b.x;
      tg.y = b.y;
      tg.heading = b.yaw;
      tg.speedMs = spec.headway?.startMs ?? 0;
      // Her side at the ram's depth there (her keel is `b.z` under the sea).
      tg.halfBreadthM = sideHalfBreadth(
        hullHalfBreadth(hull, hitX, -RAM_DEPTH_M - b.z)
      );
    }
    const r = st.rammer ?? rammer;
    const p = rammerPose(r, s.t - HIT_T, st.target, st.pose);
    const q = rammerPose(r, s.t - HIT_T - SPEED_DT_S, st.target, st.before);
    // Heeling away from the ship she struck (to her starboard when she
    // struck a starboard side, turning to port into it).
    const away = rammer.side === "starboard" ? 1 : -1;
    mesh.position.set(p.x, 0, -p.y);
    mesh.rotation.set(away * p.heelDeg * (Math.PI / 180), p.heading, 0);
    uniforms.uSmash.value = p.smashed;
    uniforms.uSmashSide.value = away;
    mesh.visible = true;
    out.x = p.x;
    out.z = -p.y;
    out.bowX = p.x + RAMMER_BOW_X * Math.cos(p.heading);
    out.bowZ = -(p.y + RAMMER_BOW_X * Math.sin(p.heading));
    out.heading = p.heading;
    out.speedMs = Math.hypot(p.x - q.x, p.y - q.y) / SPEED_DT_S;
    out.hitX = r.hitX;
    out.shown = true;
    // Before the effects (−1.5: her wake, the blow's spray) and the camera.
  }, -1.6);

  return <primitive object={parts.mesh} />;
}
