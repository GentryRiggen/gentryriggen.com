"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are mutated in the frame loop by design */

import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Quaternion,
  Vector3,
  type Camera,
} from "three";
import {
  findUp,
  findsFor,
  type DiveFind,
  type FindLook,
  type V3,
} from "@/lib/shipwreck/dive";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import type { DiveRuntime, SceneRuntime } from "../runtime";
import {
  FIND_COLOR,
  GLOW_COLOR,
  buildFindShape,
  buildGlint,
  findGlow,
  lampOn,
  type FindGlowIn,
  type FindGlowOut,
} from "./findShapes";
import { useWarmProgram } from "./useWarmProgram";

/**
 * The finds you can see (spec R21, R29, R32): each placed find as its own
 * low-poly shape (`findShapes.ts`), one instanced draw per look present,
 * all on one material (one program); a find her model already draws
 * (`inModel`) is only its glint. Each placed find also has an empty
 * `dive-find-<id>` at its spot (no draw: the e2e's `isShown`, its
 * `userData.glow` and `userData.spark` this frame). Before it is found it is dark but for a soft glint while the
 * lamp is on it (brightest while the beam holds it), so a child spots it
 * in the beam; never through her hull (depth tested). Found, it glows
 * softly and steadily (one pulse on finding, none with reduced motion),
 * on later dives too. One more draw: the glints, additive, for every
 * find lit or found. Mounted with the scene, hidden outside a dive.
 */

/** The most finds a ship has (the save keeps at most 32). */
const FIND_MAX = 32;
/** The glints stand this far toward the eye off the find (m). */
const GLINT_TOWARD_M = 0.4;
/** The glint's size (m across) for the big looks; small ones 1.4 m. */
const GLINT_BIG: Partial<Record<FindLook, number>> = {
  boiler: 4,
  funnel: 4,
  mast: 3,
  hatch: 3.5,
  ledge: 3.5,
  bow: 3.5,
  rudder: 3,
  propeller: 3,
  name: 3,
  anchor: 2.4,
  rock: 2.4,
  window: 2.4,
  plane: 5,
  diveBomber: 5,
  torpedoPlane: 5,
};

/** A soft round spot, bright in the middle (the glint's look). */
function spotTexture(): CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const g = c.getContext("2d");
  if (!g) return null;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "#ffffff");
  r.addColorStop(0.18, "#bbbbbb");
  r.addColorStop(0.5, "#333333");
  r.addColorStop(1, "#000000");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new CanvasTexture(c);
}

/** The markers' material: three's standard plus a per-instance glow. */
function markerMaterial(): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.6,
    metalness: 0.35,
  });
  const glow = { value: new Color(GLOW_COLOR) };
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGlowColor = glow;
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        "#include <common>\nattribute float aGlow;\nvarying float vGlow;"
      )
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvGlow = aGlow;"
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform vec3 uGlowColor;\nvarying float vGlow;"
      )
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += uGlowColor * vGlow;"
      );
  };
  mat.customProgramCacheKey = () => "shipwreck-dive-find";
  return mat;
}

/** A look's mesh: its shape, a glow per instance, hidden until needed. */
function lookMesh(look: FindLook, mat: MeshStandardMaterial): InstancedMesh {
  const geo = buildFindShape(look);
  geo.setAttribute(
    "aGlow",
    new InstancedBufferAttribute(new Float32Array(FIND_MAX), 1)
  );
  const mesh = new InstancedMesh(geo, mat, FIND_MAX);
  mesh.name = `dive-finds-${look}`;
  mesh.instanceColor = new InstancedBufferAttribute(
    new Float32Array(FIND_MAX * 3),
    3
  );
  mesh.count = 0;
  mesh.visible = false;
  mesh.frustumCulled = false;
  return mesh;
}

/** One placed find as the markers draw it. */
interface Marker {
  id: string;
  look: FindLook;
  pos: V3;
  /** Its mesh and instance (null mesh: only its glint). */
  mesh: InstancedMesh | null;
  index: number;
  glint: number;
  /** Its named empty (`dive-find-<id>`). */
  anchor: Object3D;
}

interface FindMarkersProps {
  runtime: SceneRuntime;
  spec: ShipSpec;
  reducedMotion: boolean;
}

export default function FindMarkers({
  runtime,
  spec,
  reducedMotion,
}: FindMarkersProps) {
  const kit = useMemo(() => {
    const mat = markerMaterial();
    const group = new Group();
    group.name = "dive-finds";
    group.visible = false;
    // A hidden mesh on the shared material, so its program is ready.
    const warm = lookMesh("plaque", mat);
    group.add(warm);
    const spot = spotTexture();
    const glintMat = new MeshBasicMaterial({
      map: spot,
      color: 0xffffff,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
      fog: false,
    });
    const glintGeo = buildGlint();
    const glints = new InstancedMesh(glintGeo, glintMat, FIND_MAX);
    glints.name = "dive-find-glints";
    glints.instanceColor = new InstancedBufferAttribute(
      new Float32Array(FIND_MAX * 3),
      3
    );
    glints.count = 0;
    glints.frustumCulled = false;
    // Drawn after the wreck, so the hull in front hides it.
    glints.renderOrder = 2;
    group.add(glints);
    const anchors = new Group();
    anchors.name = "dive-find-spots";
    group.add(anchors);
    return { mat, group, warm, glints, glintGeo, glintMat, spot, anchors };
  }, []);
  const meshes = useRef(new Map<FindLook, InstancedMesh>());
  useEffect(() => {
    const own = meshes.current;
    return () => {
      for (const m of own.values()) {
        m.geometry.dispose();
        m.dispose();
      }
      own.clear();
      kit.warm.geometry.dispose();
      kit.warm.dispose();
      kit.glints.dispose();
      kit.glintGeo.dispose();
      kit.glintMat.dispose();
      kit.spot?.dispose();
      kit.mat.dispose();
    };
  }, [kit]);
  useWarmProgram(kit.warm);
  useWarmProgram(kit.glints);

  const st = useRef({
    builtFor: null as DiveRuntime | null,
    markers: [] as Marker[],
    /** Ids found before this dive began (no pulse for them). */
    before: new Set<string>(),
    /** When each find of this dive was found (the runner's clock here). */
    foundAt: new Map<string, number>(),
    t: 0,
  });

  useFrame((state, rawDt) => {
    const dive = runtime.dive;
    const s = st.current;
    if (dive !== s.builtFor) {
      s.builtFor = dive;
      s.markers = dive ? place(dive, spec, kit, meshes.current) : [];
      s.before = new Set(dive ? dive.found : []);
      s.foundAt.clear();
      s.t = 0;
    }
    kit.group.visible = dive !== null;
    if (!dive) return;
    s.t += Number.isFinite(rawDt) ? Math.min(0.1, Math.max(0, rawDt)) : 0;
    glow(dive, s, kit.glints, state.camera, reducedMotion);
  }, -0.6);

  return <primitive object={kit.group} />;
}

const m4 = new Matrix4();
const pos = new Vector3();
const upV = new Vector3();
const scl = new Vector3();
const Y = new Vector3(0, 1, 0);
const tilt = new Quaternion();
const spin = new Quaternion();
const col = new Color();
const silt = new Color();
const glowCol = new Color(GLOW_COLOR);
const eye: V3 = [0, 0, 0];
const camPos = new Vector3();

/** Earth (x, y port, z up) to three.js (x, y up, z starboard). */
function toThree(p: readonly number[], out: Vector3): Vector3 {
  return out.set(p[0], p[2], -p[1]);
}

/** A small fixed turn per find id (so two of a look never match). */
function idTurn(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) | 0;
  return ((h >>> 0) % 628) / 100;
}

/**
 * Lays out this dive's finds: each one not drawn by her model gets an
 * instance of its look's mesh (made the first time a look is needed),
 * standing on what it rests on (`findUp`), silted by her age.
 */
function place(
  dive: DiveRuntime,
  spec: ShipSpec,
  kit: { mat: MeshStandardMaterial; group: Group; anchors: Group },
  meshes: Map<FindLook, InstancedMesh>
): Marker[] {
  const byId = new Map<string, DiveFind>();
  for (const f of findsFor(spec.id)) byId.set(f.id, f);
  for (const m of meshes.values()) {
    m.count = 0;
    m.visible = false;
  }
  kit.anchors.clear();
  silt.setHex(dive.site.sediment);
  const siltK = Math.min(0.5, Math.max(0, dive.site.age) * 0.35);
  const out: Marker[] = [];
  for (const t of dive.targets.slice(0, FIND_MAX)) {
    const find = byId.get(t.id);
    const marker: Marker = {
      id: t.id,
      look: t.look,
      pos: t.pos,
      mesh: null,
      index: 0,
      glint: GLINT_BIG[t.look] ?? 1.4,
      anchor: new Object3D(),
    };
    marker.anchor.name = `dive-find-${t.id}`;
    toThree(t.pos, marker.anchor.position);
    marker.anchor.userData = { glow: 0, spark: 0 };
    kit.anchors.add(marker.anchor);
    if (find && !find.inModel) {
      let mesh = meshes.get(t.look);
      if (!mesh) {
        mesh = lookMesh(t.look, kit.mat);
        meshes.set(t.look, mesh);
        kit.group.add(mesh);
      }
      const i = mesh.count;
      const up = findUp(find, dive.lie, spec);
      toThree(up, upV).normalize();
      tilt.setFromUnitVectors(Y, upV);
      spin.setFromAxisAngle(Y, idTurn(t.id));
      tilt.multiply(spin);
      toThree(t.pos, pos);
      mesh.setMatrixAt(i, m4.compose(pos, tilt, scl.set(1, 1, 1)));
      col.setHex(FIND_COLOR[t.look]).lerp(silt, siltK);
      mesh.setColorAt(i, col);
      mesh.count = i + 1;
      mesh.visible = true;
      marker.mesh = mesh;
      marker.index = i;
    }
    out.push(marker);
  }
  for (const m of meshes.values()) {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  return out;
}

/** `glow`'s scratch for `findGlow` (the frame loop allocates nothing). */
const glowIn: FindGlowIn = {
  found: false,
  sinceFoundS: null,
  lamp: 0,
  held: false,
  tS: 0,
  reducedMotion: false,
};
const glowOut: FindGlowOut = { glow: 0, spark: 0 };

/** Each frame: every find's glow and glint (R21, R29). */
function glow(
  dive: DiveRuntime,
  s: {
    markers: Marker[];
    before: Set<string>;
    foundAt: Map<string, number>;
    t: number;
  },
  glints: InstancedMesh,
  camera: Camera,
  reducedMotion: boolean
): void {
  const sub = dive.sub;
  eye[0] = sub.x;
  eye[1] = sub.y;
  eye[2] = sub.z;
  camPos.copy(camera.position);
  const vis = dive.water.visibilityM;
  const density = dive.water.density;
  let g = 0;
  const markers = s.markers;
  glowIn.tS = s.t;
  glowIn.reducedMotion = reducedMotion;
  for (let i = 0; i < markers.length; i += 1) {
    const mk = markers[i];
    const found = dive.found.has(mk.id);
    if (found && !s.before.has(mk.id) && !s.foundAt.has(mk.id))
      s.foundAt.set(mk.id, s.t);
    const at = s.foundAt.get(mk.id);
    glowIn.found = found;
    glowIn.sinceFoundS = at === undefined ? null : s.t - at;
    glowIn.lamp = found ? 0 : lampOn(eye, sub.yaw, sub.pitch, mk.pos, vis);
    glowIn.held = dive.lit === mk.id;
    const { glow: amount, spark } = findGlow(glowIn, glowOut);
    mk.anchor.userData.glow = amount;
    mk.anchor.userData.spark = spark;
    if (mk.mesh) {
      const attr = mk.mesh.geometry.getAttribute(
        "aGlow"
      ) as InstancedBufferAttribute;
      attr.setX(mk.index, amount);
      attr.needsUpdate = true;
    }
    if (spark <= 0 || g >= FIND_MAX) continue;
    // The glint, a little toward the eye, faded by the water as the fog
    // would (it is drawn without fog: additive fog would light the dark).
    toThree(mk.pos, pos);
    const d = pos.distanceTo(camPos);
    if (d > 1e-3)
      pos.addScaledVector(
        upV.copy(camPos).sub(pos),
        Math.min(GLINT_TOWARD_M, d * 0.5) / d
      );
    const fade = Math.exp(-(density * d) * (density * d));
    m4.compose(pos, tilt.identity(), scl.setScalar(mk.glint));
    glints.setMatrixAt(g, m4);
    col.copy(glowCol).multiplyScalar(spark * fade);
    glints.setColorAt(g, col);
    g += 1;
  }
  glints.count = g;
  glints.visible = g > 0;
  glints.instanceMatrix.needsUpdate = true;
  if (glints.instanceColor) glints.instanceColor.needsUpdate = true;
}
