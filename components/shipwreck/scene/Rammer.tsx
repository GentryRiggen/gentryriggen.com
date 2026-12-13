"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  DoubleSide,
  Mesh,
  MeshLambertMaterial,
  WebGLRenderTarget,
  type Camera,
  type Object3D,
  type Scene,
  type WebGLRenderer,
} from "three";
import { useStore } from "zustand";
import type { PlaybackStore, QualityTier } from "@/lib/shipwreck/playback";
import { bowOf } from "@/lib/shipwreck/ram/bow";
import { rammerHitXFor } from "@/lib/shipwreck/ram/hit";
import {
  RAMMER_BOW_X,
  RAM_DEPTH_M,
  createRammerBody,
  createRammerPose,
  rammerBody,
  rammerBowX,
  rammerCrushBack,
  rammerPose,
  sideHalfBreadth,
  type RammerTarget,
} from "@/lib/shipwreck/ram/motion";
import type { RammerKind, RammerSpec } from "@/lib/shipwreck/ram/types";
import { getShip } from "@/lib/shipwreck/ships";
import type { Opening, ShipSpec } from "@/lib/shipwreck/ships/types";
import { buildHull, hullHalfBreadth } from "@/lib/shipwreck/sim/geometry";
import {
  createFrame,
  sampleTrackInto,
  type SimTrack,
} from "@/lib/shipwreck/sim/track";
import TitanicModel from "../model/TitanicModel";
import type { ModelQuality } from "../model/buildShip";
import { applyBodyPose } from "../model/pose";
import type { TitanicHandles } from "../model/shipModel";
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
import {
  addBowCrush,
  createBowCrush,
  updateBowCrush,
  type BowCrushUniforms,
} from "./rammerCrush";
import type { SceneRuntime } from "./runtime";

/**
 * What struck her (spec R10–R12; ram mode R14, R15): the ship
 * `spec.rammer.kind` names, posed from the shown time by `rammerPose`
 * (lib/shipwreck/ram/motion.ts): her run-in, the blow at `rammerHitXFor`'s
 * place (a What if's chosen room; the real one otherwise), her bow
 * crushed, and her falling astern. Nothing allocated per frame. Hidden
 * behind the title (a preview) and until her run's first frame exists.
 *
 * - HMS Hawke (`hawkeGeometry.ts`): one draw call (two with the sea's
 *   reflection at the high tier). Beside, then turning in; her ram bow
 *   smashed and her scripted heel, as on the real afternoon.
 * - Every ship of the game (`rammerDrawsFullModel`; ram mode, the story
 *   rammers and their crossovers, since 1.54): her own detailed model in
 *   her paint (the save's for her ship, `PlaybackState.ram.livery`),
 *   placed by her own bow (`bowXM`, her model's stem: its hull is lofted
 *   from the same stations): straight in, then her place and heading from
 *   `rammerPose`, her height, pitch and roll from her own sim
 *   (`rammerTrack`, `rammerBody`: down by the head as her bow floods, to
 *   the floor if she sinks; no scripted heel). Her detail
 *   (`rammerModelQuality`): the story pairs' rammers (the river pair, the
 *   Stockholm and the Andrea Doria) at high detail as on the stage, every
 *   other ship at medium (no rails, rigging or rivets: the high tier draws
 *   her twice, with the sea's reflection, beside a whole liner), on the
 *   medium and high tiers, so a step between them never rebuilds her; at
 *   low detail on the low tier (the frame-rate monitor's last step must
 *   still lighten the scene). Her windows follow a story's days and
 *   nights (`runtime.days.lights`).
 * - Her bow crushes (`rammerFullModelCrushes`, `rammerCrush.ts`), on every
 *   material of the model, `crushM` back over the smash while she drives
 *   `approachM` on, so her crushed stem stays at the struck side: every
 *   ship but the river pair. The Atlantic Asphalt and the American
 *   Heritage keep theirs whole (the tanker's bow was barely dented: the
 *   struck side's damage is the riverboat's; the riverboat's crush on the
 *   tanker is nil); in ram mode they are set back by their crush instead,
 *   so their stem stays at the side.
 */

/** Rammers that keep their bow whole: the river pair (above). */
const UNCRUSHED_FULL_MODELS: ReadonlySet<RammerKind> = new Set([
  "asphalt",
  "heritage",
]);

/**
 * Whether the rammer `kind` is drawn as her full model: every ship of the
 * game, at every tier (1.54; the Atlantic Asphalt, the American Heritage,
 * the Stockholm and the Andrea Doria before), else HMS Hawke's own model.
 */
export function rammerDrawsFullModel(kind: RammerKind): boolean {
  return kind !== "hawke";
}

/**
 * Whether the full-model rammer `kind`'s bow crushes (`rammerCrush.ts`),
 * so she is never set back: every ship of the game but the Atlantic
 * Asphalt and the American Heritage, which keep theirs whole.
 */
export function rammerFullModelCrushes(kind: RammerKind): boolean {
  return rammerDrawsFullModel(kind) && !UNCRUSHED_FULL_MODELS.has(kind);
}

/** Rammers built as the ship on the stage: the story pairs' (above). */
const HIGH_DETAIL_RAMMERS: ReadonlySet<RammerKind> = new Set([
  "asphalt",
  "heritage",
  "stockholm",
  "doria",
]);

/**
 * A full-model rammer `kind`'s detail at a tier, the same on medium and
 * high so a step between them never rebuilds her: a story pair's rammer
 * as the ship on the stage (`MODEL_QUALITY`, high), every other ship at
 * medium (the Fitzgerald 40k triangles for 73k, the Icon 129k for 190k);
 * her low-detail build on the low tier (the riverboat 47k for 126k, the
 * tanker 11k for 52k), rebuilt once when the frame-rate monitor steps
 * down to it.
 */
export function rammerModelQuality(
  quality: QualityTier,
  kind: RammerKind
): ModelQuality {
  if (quality === "low") return "low";
  return HIGH_DETAIL_RAMMERS.has(kind) ? "high" : "medium";
}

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

/** HMS Hawke drawn: her mesh, its parts to dispose, and its uniforms. */
interface RammerParts {
  geo: ReturnType<typeof buildHawkeGeometry>;
  mat: MeshLambertMaterial;
  mesh: Mesh;
  uniforms: {
    uSmash: { value: number };
    uSmashSide: { value: number };
  };
  /** Her stern's distance aft of her origin (m): her wake's start. */
  sternM: number;
}

function mountMesh(geo: RammerParts["geo"], mat: MeshLambertMaterial): Mesh {
  const mesh = new Mesh(geo, mat);
  mesh.name = "rammer";
  mesh.rotation.order = "YXZ";
  mesh.visible = false;
  return mesh;
}

/** HMS Hawke: her own model, painted in the shader. */
function buildHawke(): RammerParts {
  const geo = buildHawkeGeometry();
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
  mat.customProgramCacheKey = () => "shipwreck-rammer-hawke";
  return {
    geo,
    mat,
    mesh: mountMesh(geo, mat),
    uniforms,
    sternM: RAMMER_BOW_X,
  };
}

interface RammerProps {
  store: PlaybackStore;
  /** The run's spec: her hull and her `rammer` (a crossover's, moved). */
  spec: ShipSpec;
  /** Where she is, for the camera (`SceneRuntime.rammer`). */
  runtime: SceneRuntime;
  /** A full model's window lights (as the ship on the stage's: by day
   *  `DAY_LIGHTS`). Missing: lit. */
  lightShare?: number;
}

export default function Rammer({
  store,
  spec,
  runtime,
  lightShare = 1,
}: RammerProps) {
  const rammer = spec.rammer;
  const kind: RammerKind = rammer?.kind ?? "hawke";
  // Her paint: the save's for her ship (ram mode), else her default.
  const livery = useStore(store, (s) => s.ram?.livery ?? null);
  const crushM = rammer?.crushM ?? 0;
  const quality = useStore(store, (s) => s.quality);
  // Her full model (`TitanicModel` below builds and frees it), else the
  // Hawke.
  const fullId = kind !== "hawke" && rammerDrawsFullModel(kind) ? kind : null;
  const parts = useMemo(
    () => (fullId === null ? buildHawke() : null),
    [fullId]
  );
  const full = useMemo(
    () =>
      fullId === null
        ? null
        : {
            kind: fullId,
            spec: getShip(fullId),
            sternM: -getShip(fullId).stations[0].x,
            draughtM: getShip(fullId).draught,
          },
    [fullId]
  );
  // A full model whose bow crushes (all but the river pair's): her crush's
  // uniforms, on every material of each model built for her.
  const crush = useMemo<BowCrushUniforms | null>(
    () =>
      fullId !== null && rammerFullModelCrushes(fullId)
        ? createBowCrush(bowOf(getShip(fullId)).stemX, crushM)
        : null,
    [fullId, crushM]
  );
  const { gl, scene, camera } = useThree();
  const onReady = useCallback(
    (h: TitanicHandles) => {
      if (crush) addBowCrush(h.root, crush);
      warmPrograms(gl, h.root, camera, scene);
      hideUntilPosed(h);
    },
    [crush, gl, camera, scene]
  );
  const handles = useRef<TitanicHandles | null>(null);
  useEffect(
    () => () => {
      parts?.geo.dispose();
      parts?.mat.dispose();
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
      /** Her own sim's frame now, and her pose from it (ram mode). */
      frame: createFrame(),
      body: createRammerBody(),
    }),
    []
  );

  useFrame(() => {
    const s = store.getState();
    const track = s.track;
    const out = runtime.rammer;
    // What is drawn: her full model's root (posed by its `whole`), or the
    // Hawke's mesh.
    const h = full ? handles.current : null;
    const shown: Object3D | null = parts ? parts.mesh : (h?.root ?? null);
    if (!shown || !rammer || s.preview || !track || track.frames.length === 0) {
      if (shown) shown.visible = false;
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
    // How far her stem is back from her uncrushed bow: the Hawke's and a
    // crushing full model's crushed bow; in ram mode a full model that
    // cannot crumple is set back as far, so her stem stays at the side as
    // a crushed one does. In the river crash a full model drives on in
    // (the tanker's bow into the riverboat, R12; the riverboat's crush on
    // the tanker is nil).
    const crushes = parts !== null || crush !== null;
    const back = crushes || s.ram !== null ? rammerCrushBack(r, p.smashed) : 0;
    const setBack = crushes ? 0 : back;
    const bx = p.x - setBack * Math.cos(p.heading);
    const by = p.y - setBack * Math.sin(p.heading);
    if (!parts) {
      // Her place and heading from the path, the rest from her own sim.
      const rt = s.rammerTrack;
      const bodies =
        rt && rt.frames.length > 0
          ? sampleTrackInto(rt, s.t, st.frame).bodies
          : null;
      const body = rammerBody(p, bodies, full!.draughtM, st.body);
      body.x = bx;
      body.y = by;
      applyBodyPose(h!.whole, body);
    } else {
      parts.mesh.position.set(p.x, 0, -p.y);
      parts.mesh.rotation.set(away * p.heelDeg * (Math.PI / 180), p.heading, 0);
    }
    if (parts) {
      parts.uniforms.uSmash.value = p.smashed;
      parts.uniforms.uSmashSide.value = away;
    } else {
      // Her windows: a story's days and nights, else the scene's light.
      h!.setPower(runtime.days ? runtime.days.lights : lightShare);
      if (crush) updateBowCrush(crush, p.smashed, h!.whole);
    }
    shown.visible = true;
    // Her stem: at the side wherever she is crushed or set back.
    const tip = rammerBowX(r) - back;
    out.x = bx;
    out.z = -by;
    out.bowX = p.x + tip * Math.cos(p.heading);
    out.bowZ = -(p.y + tip * Math.sin(p.heading));
    out.sternM = parts ? parts.sternM : full!.sternM;
    out.heading = p.heading;
    out.speedMs = Math.hypot(p.x - q.x, p.y - q.y) / SPEED_DT_S;
    out.hitX = r.hitX;
    out.shown = true;
    // Before the effects (−1.5: her wake, the blow's spray) and the camera.
  }, -1.6);

  if (full)
    return (
      <TitanicModel
        spec={full.spec}
        quality={rammerModelQuality(quality, full.kind)}
        livery={livery}
        ref={handles}
        onReady={onReady}
      />
    );
  return parts ? <primitive object={parts.mesh} /> : null;
}

/**
 * Compiles a built full model's programs now (her crushed ones are her
 * own, `-crush`), so her first frame in the run-in compiles nothing: a
 * whole ship's programs at once stalled the page for seconds in software
 * WebGL. Through a linear render target, as the scene's composer draws
 * (`useWarmProgram`); shown for the call (hidden objects are skipped).
 */
function warmPrograms(
  gl: WebGLRenderer,
  root: Object3D,
  camera: Camera,
  scene: Scene
): void {
  const target = new WebGLRenderTarget(1, 1);
  const before = gl.getRenderTarget();
  root.visible = true;
  try {
    gl.setRenderTarget(target);
    gl.compile(root, camera, scene);
  } catch {
    // Not fatal: her first frame compiles them instead.
  } finally {
    gl.setRenderTarget(before);
    target.dispose();
  }
}

/** A full model stays hidden until the frame loop first poses her; named
 *  as the Hawke's mesh (`isShown("rammer")`). */
function hideUntilPosed(h: TitanicHandles): void {
  h.root.name = "rammer";
  h.root.visible = false;
}
