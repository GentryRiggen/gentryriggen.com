"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  Color,
  DoubleSide,
  Mesh,
  MeshLambertMaterial,
  type Object3D,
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
import type { Opening, ShipId, ShipSpec } from "@/lib/shipwreck/ships/types";
import { buildHull, hullHalfBreadth } from "@/lib/shipwreck/sim/geometry";
import {
  createFrame,
  sampleTrackInto,
  type SimTrack,
} from "@/lib/shipwreck/sim/track";
import TitanicModel from "../model/TitanicModel";
import type { ModelQuality } from "../model/buildShip";
import { applyBodyPose } from "../model/pose";
import {
  STAND_IN_PARTS,
  buildRammerGeometry,
  standInPaint,
} from "../model/rammerGeometry";
import { recipeFor, type TitanicHandles } from "../model/shipModel";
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
 * crushed, and her falling astern. One draw call (two with the sea's
 * reflection at the high tier), at every tier, but for a full-model
 * rammer (below); nothing allocated per frame. Hidden behind the title (a preview) and until her run's first
 * frame exists.
 *
 * - HMS Hawke (`hawkeGeometry.ts`): beside, then turning in; her ram bow
 *   smashed and her scripted heel, as on the real afternoon.
 * - Any ship of the game (ram mode): her stand-in (`rammerGeometry.ts`) in
 *   her paint (the save's for her ship, `PlaybackState.ram.livery`),
 *   placed by her own bow (`bowXM`): straight in, then her place and
 *   heading from `rammerPose`, her height, pitch and roll from her own sim
 *   (`rammerTrack`, `rammerBody`: down by the head as her bow floods, to
 *   the floor if she sinks; no scripted heel). Her bow is squashed
 *   `crushM` back over the smash (`STAND_IN_GLSL`) while she drives
 *   `approachM` on, so her crushed stem stays at the side.
 * - A ship of the game with a full model as rammer (`rammerDrawsFullModel`:
 *   the Atlantic Asphalt and the American Heritage, in the river crash
 *   either way round, its What ifs, and ram mode): her own detailed model,
 *   posed exactly where the stand-in goes, with no crush (the tanker's bow
 *   was barely dented: the struck side's damage is the riverboat's; the
 *   riverboat's crush on the tanker is nil; in ram mode she is set back
 *   by her crush, so her stem stays at the side). At every tier: built at high
 *   detail as on the stage (medium and high), at low detail on the low
 *   tier (`rammerModelQuality`: the frame-rate monitor's last step must
 *   still lighten the scene).
 * - The Stockholm and the Andrea Doria (the Doria's night, its crossover
 *   swap and ram mode) are full models too, and their bows crush as the
 *   stand-in's does (`rammerFullModelCrushes`, `rammerCrush.ts`): posed
 *   where the stand-in goes, not set back, the crush on every material
 *   of the model, so the stem stays at the struck side. Their windows
 *   follow a story's days and nights (`runtime.days.lights`).
 */

/** Rammers drawn as their full model, at every tier. */
const FULL_MODEL_RAMMERS: ReadonlySet<RammerKind> = new Set([
  "asphalt",
  "heritage",
  "stockholm",
  "doria",
]);

/** Full-model rammers whose bow crushes (`rammerCrush.ts`). */
const CRUSHING_FULL_MODELS: ReadonlySet<RammerKind> = new Set([
  "stockholm",
  "doria",
]);

/**
 * Whether the rammer `kind` is drawn as her full model (the Atlantic
 * Asphalt, the American Heritage, the Stockholm and the Andrea Doria, at
 * every tier), else her one-draw-call stand-in (every other ship of the
 * game) or the Hawke.
 */
export function rammerDrawsFullModel(kind: RammerKind): boolean {
  return FULL_MODEL_RAMMERS.has(kind);
}

/**
 * Whether the full-model rammer `kind`'s bow crushes as the stand-in's
 * (the Stockholm and the Andrea Doria), so she is never set back; the
 * Atlantic Asphalt and the American Heritage keep theirs whole.
 */
export function rammerFullModelCrushes(kind: RammerKind): boolean {
  return FULL_MODEL_RAMMERS.has(kind) && CRUSHING_FULL_MODELS.has(kind);
}

/**
 * A full-model rammer's detail at a tier: as the ship on the stage
 * (`MODEL_QUALITY`, high) on medium and high, so a step between them
 * never rebuilds her; her low-detail build on the low tier (the riverboat
 * 47k triangles for 126k, the tanker 11k for 52k), rebuilt once when the
 * frame-rate monitor steps down to it.
 */
export function rammerModelQuality(quality: QualityTier): ModelQuality {
  return quality === "low" ? "low" : "high";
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

/**
 * The stand-in's crushed bow and paint (ram mode). Ship frame in three's
 * axes (her keel at y 0). Everything forward of `x0` (her crush plus the
 * pile behind it, aft of her stem) is squashed into `uPile` metres, a
 * crumple on top; her paint by part and by height (bottom, boot-top,
 * topsides), as `standInPaint` gives it.
 */
const standInHead = /* glsl */ `
  attribute float aPart;
  uniform float uSmash;
  uniform float uSide;
  uniform float uBowX;
  uniform float uCrushM;
  uniform float uPile;
  varying vec3 vLocal;
  varying float vPart;
  varying float vCrush;
`;
const standInVertex = /* glsl */ `
  // Her bow crushed: everything forward of x0 squashed into uPile metres.
  float crushLen = uCrushM * uSmash;
  float x0 = uBowX - crushLen - uPile;
  float inPile = step(x0, position.x);
  float k = clamp((position.x - x0) / max(uBowX - x0, 0.001), 0.0, 1.0);
  transformed.x = mix(position.x, x0 + k * uPile, inPile);
  // A crumple over the pile, growing with the crush.
  float amp = k * inPile * clamp(crushLen / 4.0, 0.0, 1.0);
  transformed.z += sin(position.y * 0.9 + position.x * 1.7) * 0.9 * amp * uSide;
  transformed.y -= amp * 1.4 * clamp(position.y / 20.0, 0.0, 1.0);
  vLocal = position;
  vPart = aPart;
  vCrush = amp;
`;
const standInFragmentHead = /* glsl */ `
  uniform vec3 uBottom;
  uniform vec3 uBoot;
  uniform vec3 uTopsides;
  uniform vec3 uDeck;
  uniform vec3 uUpper;
  uniform vec3 uFunnel;
  uniform vec3 uFunnelTop;
  uniform vec3 uMast;
  uniform float uLoadWL;
  uniform float uBootTop;
  varying vec3 vLocal;
  varying float vPart;
  varying float vCrush;
  vec3 standInPaint(vec3 p, float part) {
    if (part > ${(STAND_IN_PARTS.mast - 0.5).toFixed(1)}) return uMast;
    if (part > ${(STAND_IN_PARTS.funnelTop - 0.5).toFixed(1)}) return uFunnelTop;
    if (part > ${(STAND_IN_PARTS.funnel - 0.5).toFixed(1)}) return uFunnel;
    if (part > ${(STAND_IN_PARTS.upper - 0.5).toFixed(1)}) return uUpper;
    if (part > ${(STAND_IN_PARTS.deck - 0.5).toFixed(1)}) return uDeck;
    if (p.y < uLoadWL) return uBottom;
    if (p.y < uLoadWL + uBootTop) return uBoot;
    return uTopsides;
  }
`;

/** The stand-in's GLSL, for the shader guards (`shaderGuards.test.ts`). */
export const STAND_IN_GLSL = {
  vertex: standInHead + standInVertex,
  fragment: standInFragmentHead,
} as const;

/**
 * The pile her crushed bow is squashed into (m): an eighth of the crush,
 * 2 to 8 m (ours: a crumpled bow is metres deep, not a flat face).
 */
export function crushPileM(crushM: number): number {
  return Math.min(8, Math.max(2, crushM / 8));
}

/** A drawn rammer: her mesh, its parts to dispose, and its uniforms. */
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
  /** Her draught (m): her keel under the sea before her sim has a frame. */
  draughtM: number;
  /** A ship of the game (ram mode), posed by her own sim. */
  standIn: boolean;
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
    draughtM: 0,
    standIn: false,
  };
}

/**
 * A ship of the game (ram mode): her stand-in in her paint (`livery`, the
 * save's; null: her default), her bow crushed `crushM` back over the smash.
 */
function buildStandIn(
  id: ShipId,
  livery: string | null,
  crushM: number
): RammerParts {
  const spec = getShip(id);
  const recipe = recipeFor(spec, livery);
  const geo = buildRammerGeometry(spec, bowOf(spec).stemX, recipe);
  const paint = standInPaint(recipe);
  const c = (hex: number) => ({ value: new Color().setHex(hex) });
  const uniforms = {
    uSmash: { value: 0 },
    uSmashSide: { value: 1 },
  };
  const paints = {
    uBowX: { value: bowOf(spec).stemX },
    uCrushM: { value: crushM },
    uPile: { value: crushPileM(crushM) },
    uBottom: c(paint.bottom),
    uBoot: c(paint.boot),
    uTopsides: c(paint.topsides),
    uDeck: c(paint.deck),
    uUpper: c(paint.upper),
    uFunnel: c(paint.funnel),
    uFunnelTop: c(paint.funnelTop),
    uMast: c(paint.mast),
    uLoadWL: { value: paint.loadWaterline },
    uBootTop: { value: paint.bootTop },
  };
  const mat = new MeshLambertMaterial({ color: 0xffffff, side: DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSmash = uniforms.uSmash;
    shader.uniforms.uSide = uniforms.uSmashSide;
    Object.assign(shader.uniforms, paints);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${standInHead}`)
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\n${standInVertex}`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${standInFragmentHead}`)
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
          // Crushed steel at her bow, scraped dark and rusty.
          diffuseColor.rgb = mix(standInPaint(vLocal, vPart), vec3(0.045, 0.03, 0.022), clamp(vCrush * 1.6, 0.0, 0.85));`
      );
  };
  // One program for every ship: her paint is uniforms.
  mat.customProgramCacheKey = () => "shipwreck-rammer-stand-in";
  const mesh = mountMesh(geo, mat);
  // Posed as the sim poses a ship (`applyBodyPose`).
  mesh.rotation.order = "YZX";
  return {
    geo,
    mat,
    mesh,
    uniforms,
    sternM: -spec.stations[0].x,
    draughtM: spec.draught,
    standIn: true,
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
  // Her full model (`TitanicModel` below builds and frees it), else her
  // stand-in or the Hawke.
  const fullId: ShipId | null =
    kind !== "hawke" && rammerDrawsFullModel(kind) ? kind : null;
  const parts = useMemo(
    () =>
      fullId !== null
        ? null
        : kind === "hawke"
          ? buildHawke()
          : buildStandIn(kind, livery, crushM),
    [fullId, kind, livery, crushM]
  );
  const full = useMemo(
    () =>
      fullId === null
        ? null
        : {
            spec: getShip(fullId),
            sternM: -getShip(fullId).stations[0].x,
            draughtM: getShip(fullId).draught,
          },
    [fullId]
  );
  // A full model whose bow crushes (the Stockholm's, the Doria's): her
  // crush's uniforms, on every material of each model built for her.
  const crush = useMemo<BowCrushUniforms | null>(
    () =>
      fullId !== null && rammerFullModelCrushes(fullId)
        ? createBowCrush(bowOf(getShip(fullId)).stemX, crushM)
        : null,
    [fullId, crushM]
  );
  const onReady = useCallback(
    (h: TitanicHandles) => {
      hideUntilPosed(h);
      if (crush) addBowCrush(h.root, crush);
    },
    [crush]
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
    // stand-in's (or the Hawke's) mesh.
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
    // How far her stem is back from her uncrushed bow: the stand-in's
    // crushed bow (and a crushing full model's); in ram mode a full model
    // that cannot crumple is set back as far, so her stem stays at the
    // side as the stand-in's does. In the river crash a full model drives
    // on in (the tanker's bow into the riverboat, R12; the riverboat's
    // crush on the tanker is nil).
    const crushes = parts !== null || crush !== null;
    const back = crushes || s.ram !== null ? rammerCrushBack(r, p.smashed) : 0;
    const setBack = crushes ? 0 : back;
    const bx = p.x - setBack * Math.cos(p.heading);
    const by = p.y - setBack * Math.sin(p.heading);
    if (!parts || parts.standIn) {
      // Her place and heading from the path, the rest from her own sim.
      const rt = s.rammerTrack;
      const bodies =
        rt && rt.frames.length > 0
          ? sampleTrackInto(rt, s.t, st.frame).bodies
          : null;
      const draughtM = parts ? parts.draughtM : full!.draughtM;
      const body = rammerBody(p, bodies, draughtM, st.body);
      body.x = bx;
      body.y = by;
      applyBodyPose(parts ? parts.mesh : h!.whole, body);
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
        quality={rammerModelQuality(quality)}
        livery={livery}
        ref={handles}
        onReady={onReady}
      />
    );
  return parts ? <primitive object={parts.mesh} /> : null;
}

/** A full model stays hidden until the frame loop first poses her; named
 *  as the stand-in's mesh (`isShown("rammer")`). */
function hideUntilPosed(h: TitanicHandles): void {
  h.root.name = "rammer";
  h.root.visible = false;
}
