"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import {
  Box3,
  Matrix4,
  MOUSE,
  Ray,
  PerspectiveCamera,
  Raycaster,
  TOUCH,
  Vector2,
  Vector3,
  type Group,
} from "three";
import { OrbitControls } from "three-stdlib";
import { placeFor } from "@/lib/shipwreck/places";
import { rescueShotAt, type Rescue } from "@/lib/shipwreck/people/rescue";
import { krakenShipOf } from "@/lib/shipwreck/kraken/ships";
import { splashShotAt } from "@/lib/shipwreck/people/splash";
import { stageSpec, type PlaybackStore } from "@/lib/shipwreck/playback";
import { storyIdOf, type ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  createFrame,
  sampleTrackInto,
  type BodyPose,
} from "@/lib/shipwreck/sim/track";
import { isTap, TAP_MOVE_PX } from "@/lib/shipwreck/toys/taps";
import { partAt } from "@/lib/shipwreck/xray";
import {
  FITZGERALD_WIDE_SHOTS,
  aboveWaves,
  cinematicHit,
  cinematicShot,
  fitAcross,
  clampAboveFloor,
  clampAboveGround,
  carryAlong,
  dampSpring,
  groundFor,
  hullBoxesFor,
  cruiseBridgeView,
  cruiseSternView,
  hasCruiseDeckViews,
  keepClear,
  lifeboatView,
  nearFor,
  SCENE_LENS,
  shipToThree as shipThree,
  shipToThreeInto,
  portraitPullBack,
  FOG_CLEAR_SHARE,
  createFrameCache,
  framePoints,
  framesBySize,
  shotView,
  torpedoInView,
  underwaterView,
  type ShotContext,
  type ShotId,
  type ShotLens,
  type V3,
  type View,
} from "./cameraMath";
import {
  orbitOnceCapsized,
  poseidonBridgeView,
  poseidonSternView,
} from "./poseidonShots";
import { normandieBridgeView, normandieSternView } from "./normandieShots";
import { elizabethBridgeView, elizabethSternView } from "./harbourShots";
import { maryBridgeView, marySternView } from "./galeShots";
import { tokioBridgeView, tokioSternView } from "./toyShots";
import { vasaBridgeView, vasaSternView } from "./vasaShots";
import { revengeBridgeView, revengeSternView } from "./revengeShots";
import { arabiaBridgeView, arabiaSternView } from "./arabiaShots";
import { icecreamBridgeView, icecreamSternView } from "./icecreamShots";
import { lexingtonBridgeView, lexingtonSternView } from "./coralShots";
import {
  asphaltBridgeView,
  asphaltSternView,
  heritageBridgeView,
  heritageSternView,
} from "./heritageShots";
import type { SceneRuntime } from "./runtime";
import { torpedoHole, trackSideY } from "./Torpedo";
import { DIVE_FOV, DIVE_NEAR_M, diveFar } from "./diveCamera";
import { insideFov, viewDirection, WALK_OUTSIDE_FOV } from "./walkCamera";
import { shipOutline, titleFit } from "./titleCamera";
import { sceneSettingsFor } from "./settings";
import {
  createCut,
  decayShake,
  insideBoxes,
  moveReach,
  portraitFit,
  resetCut,
  standShot,
  sameSideOfSea,
  settleMove,
  shakeOffset,
  shotKind,
  shotMove,
  stepCut,
  type ShotKind,
} from "./movieCamera";

/**
 * Every camera. `orbit` is the free camera: one finger orbits, pinch or the
 * wheel zooms (3 m to 3 km), two fingers (or right/shift drag) pan,
 * double-tap a spot on the ship to fly there. It rides with the part of the
 * ship it looks at, never goes under the sea floor or into the hull (X-ray
 * excepted). The presets ease (critically damped) toward their shot; touching
 * the scene on a preset hands the current view to the free camera.
 */

type PartName = "whole" | "bow" | "stern";

interface Fly {
  part: PartName | null;
  target: Vector3;
  cam: Vector3;
}

const FLY_DISTANCE = 26;
const PARTS: readonly PartName[] = ["whole", "bow", "stern"];
const ORIGIN: readonly number[] = [0, 0, 0];
const UNIT_X: readonly number[] = [1, 0, 0];
/** A cinematic move cut short (into her) grows back this fast (share/s). */
const MOVE_REGROW = 0.25;
/** The cinematic camera's portrait fit is worked out again this often (s). */
const FIT_EVERY_S = 0.25;
const DOUBLE_TAP_MS = 320;
const DOUBLE_TAP_PX = 28;

interface CameraRigProps {
  store: PlaybackStore;
  runtime: SceneRuntime;
  /** The ship on the stage (her sea floor and places). */
  spec: ShipSpec;
  /** The start screen: she fills her stage (`titleFit`). */
  isShowcase?: boolean;
}

/** A place's camera stays at least this far above the sea (m). */
const PIN_SEA_CLEARANCE_M = 2.5;

interface Carry {
  pos: number[];
  tgt: number[];
  at: number[][];
  moves: number[][];
  wall: number;
}

/** Keep this frame's goals and where her parts are, for the next one. */
function rememberGoals(
  c: Carry,
  view: View,
  bodies: readonly BodyPose[],
  wall: number
): void {
  for (let i = 0; i < 3; i += 1) {
    c.pos[i] = view.pos[i];
    c.tgt[i] = view.target[i];
  }
  while (c.at.length < bodies.length) {
    c.at.push([0, 0, 0]);
    c.moves.push([0, 0, 0]);
  }
  c.at.length = bodies.length;
  c.moves.length = bodies.length;
  for (let i = 0; i < bodies.length; i += 1) {
    c.at[i][0] = bodies[i].x;
    c.at[i][1] = bodies[i].z;
    c.at[i][2] = -bodies[i].y;
  }
  c.wall = wall;
}

export default function CameraRig({
  store,
  runtime,
  spec,
  isShowcase = false,
}: CameraRigProps) {
  const { camera, gl } = useThree();
  const SEA_DEPTH = spec.seaDepthM;
  const boxes = hullBoxesFor(spec.id);
  // Her wreck's story (her own, or another ship's: a crossover).
  const story = storyIdOf(spec);
  // The Concordia's island and sloping floor (else her flat floor).
  const ground = groundFor(story, spec);
  const controls = useMemo(() => {
    const c = new OrbitControls(camera, gl.domElement);
    c.enableDamping = true;
    c.dampingFactor = 0.09;
    c.minDistance = 3;
    c.maxDistance = 3000;
    c.screenSpacePanning = true;
    c.zoomSpeed = 1.2;
    c.rotateSpeed = 0.6;
    c.panSpeed = 1;
    c.touches = { ONE: TOUCH.ROTATE, TWO: TOUCH.DOLLY_PAN };
    c.mouseButtons = {
      LEFT: MOUSE.ROTATE,
      MIDDLE: MOUSE.DOLLY,
      RIGHT: MOUSE.PAN,
    };
    c.target.set(0, 12, 0);
    return c;
  }, [camera, gl]);
  useEffect(() => () => controls.dispose(), [controls]);

  const st = useRef({
    anchor: "whole" as PartName | null,
    local: new Vector3(0, 12, 0),
    fly: null as Fly | null,
    flySnap: false,
    pos: [0, 0, 0] as number[],
    posV: [0, 0, 0] as number[],
    /** The last frame's goals and where her parts were (`carryAlong`). */
    carry: {
      pos: [0, 0, 0],
      tgt: [0, 0, 0],
      at: [],
      moves: [],
      wall: -1,
    } as Carry,
    tgt: [0, 0, 0] as number[],
    tgtV: [0, 0, 0] as number[],
    snapId: -1,
    flyId: 0,
    lastTap: { at: -1e9, x: 0, y: 0 },
    shot: "" as string,
    /** The portrait pull-back now (eased, see below). */
    back: 1,
    /** The aim's turn across now (rad, eased): a portrait fit's. */
    pan: 0,
    /** The cinematic camera's portrait fit (`portraitFit`): the pull-back
     *  and turn it eases to, when it was worked out (wall s) and for which
     *  screen shape. */
    fit: { back: 1, pan: 0, wide: false, at: -1e9, aspect: 0 },
    /** The start screen's framing (`titleFit`). */
    title: {
      pos: [0, 0, 0] as V3,
      target: [0, 0, 0] as V3,
      goal: { pos: [0, 0, 0] as V3, target: [0, 0, 0] as V3 },
      ok: false,
      at: -1e9,
      aspect: 0,
      model: null as typeof runtime.whole,
    },
    /** The second ship's points for the portrait fit (reused). */
    others: [] as V3[],
    /** Wall time the movie spent paused (its shots' own drifts stop). */
    pausedWall: 0,
    down: { x: 0, y: 0, at: 0 },
    /** Whether the last part of the run, the rescue, was on last frame. */
    inRescue: false,
    walked: false,
    dir: [0, 0, 0] as V3,
    /** Whether the dive's lens is on (the scene's goes back when it ends). */
    diveLens: false,
    /** The cinematic cut (dip to black) running now (`movieCamera.ts`). */
    cut: createCut(),
    /** The shot's move: its kind, when it began (wall s), its share now. */
    kind: "default" as ShotKind,
    moveAt: 0,
    moveScale: 1,
  });
  const reducedMotion = useMemo(
    () =>
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    []
  );
  const hitScratch = useMemo(
    () => ({
      p: [0, -13.4, 9] as [number, number, number],
      out: [0, 0, 0] as V3,
      own: [0, 0, 9] as [number, number, number],
      frame: createFrame(),
      rammer: [0, 0, 0] as V3,
      rammerBow: [0, 0, 0] as V3,
      rammerStern: [0, 0, 0] as V3,
    }),
    []
  );
  // A giant's framings, kept between frames; the screen's lens, rewritten
  // in place (the fog read again only when the story or its time changes).
  const framing = useMemo(createFrameCache, []);
  const lensScratch = useMemo(
    () => ({
      lens: { aspect: 1, fovDeg: 42 } as ShotLens,
      story: null as string | null,
      time: undefined as string | null | undefined,
      clearM: undefined as number | undefined,
      iceberg: false,
    }),
    []
  );
  const tmp = useMemo(
    () => ({
      a: new Vector3(),
      b: new Vector3(),
      ray: new Raycaster(),
      ndc: new Vector2(),
      inv: new Matrix4(),
      localRay: new Ray(),
      box: new Box3(),
    }),
    []
  );
  // The cinematic camera's moves and shake (no allocation per frame).
  const movie = useMemo(
    () => ({
      unmoved: { pos: [0, 0, 0], target: [0, 0, 0] } as View,
      moved: { pos: [0, 0, 0], target: [0, 0, 0] } as View,
      settled: { pos: [0, 0, 0], target: [0, 0, 0] } as View,
      along: [0, 0, 0] as V3,
      a: [0, 0, 0] as V3,
      b: [0, 0, 0] as V3,
      ship: [0, 0, 0] as V3,
      shakePos: [0, 0, 0],
      shaken: [0, 0, 0] as V3,
      opts: { framed: false, along: null as V3 | null },
      /** The shot as the springs hold it (scratch). */
      held: { pos: [0, 0, 0], target: [0, 0, 0] } as View,
      shakeAim: [0, 0, 0],
      /** The unmoved camera is inside her already (on her deck). */
      unmovedInside: false,
    }),
    []
  );

  // Touching the scene on a preset hands the view to the free camera.
  useEffect(() => {
    let waiting = false;
    const take = () => {
      const s = st.current;
      waiting = false;
      s.fly = null;
      if (store.getState().camera !== "orbit") {
        store.getState().takeControl();
        reanchor();
      }
    };
    const onStart = () => {
      // A press on a floating toy may be a tap: only a drag is the camera's.
      if (runtime.toyTouch.held) waiting = true;
      else take();
    };
    const el = gl.domElement;
    const onMove = (e: PointerEvent) => {
      const { x, y } = st.current.down;
      if (waiting && Math.hypot(e.clientX - x, e.clientY - y) > TAP_MOVE_PX)
        take();
    };
    const onEnd = () => {
      waiting = false;
    };
    controls.addEventListener("start", onStart);
    controls.addEventListener("end", onEnd);
    el.addEventListener("pointermove", onMove);
    return () => {
      controls.removeEventListener("start", onStart);
      controls.removeEventListener("end", onEnd);
      el.removeEventListener("pointermove", onMove);
    };
    // reanchor reads refs only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controls, store, gl, runtime]);

  function partGroup(name: PartName | null): Group | null {
    return name ? runtime.part(name) : null;
  }

  /** Re-anchors the target to the part nearest it (or the world). */
  function reanchor() {
    const s = st.current;
    const names: PartName[] = runtime.broken ? ["bow", "stern"] : ["whole"];
    let best: PartName | null = null;
    let bestD = 400;
    for (const n of names) {
      const g = partGroup(n);
      if (!g) continue;
      g.updateMatrixWorld();
      const local = g.worldToLocal(tmp.a.copy(controls.target));
      const dx = Math.max(
        0,
        Math.abs(local.x - (n === "bow" ? 60 : n === "stern" ? -80 : 0)) - 140
      );
      const d = Math.hypot(dx, local.z, Math.max(0, local.y - 40));
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    s.anchor = best;
    const g = partGroup(best);
    if (g) s.local.copy(g.worldToLocal(tmp.a.copy(controls.target)));
  }

  // Double-tap (or double-click) on the ship flies the camera there.
  useEffect(() => {
    const el = gl.domElement;
    const onDown = (e: PointerEvent) => {
      st.current.down = { x: e.clientX, y: e.clientY, at: e.timeStamp };
    };
    const onUp = (e: PointerEvent) => {
      const s = st.current;
      const moved = Math.hypot(e.clientX - s.down.x, e.clientY - s.down.y);
      if (!isTap(moved, e.timeStamp - s.down.at)) return;
      // A toy took it.
      if (runtime.toyTouch.tookAt === e.timeStamp) {
        s.lastTap = { at: -1e9, x: 0, y: 0 };
        return;
      }
      const last = s.lastTap;
      const isDouble =
        e.timeStamp - last.at < DOUBLE_TAP_MS &&
        Math.hypot(e.clientX - last.x, e.clientY - last.y) < DOUBLE_TAP_PX;
      s.lastTap = {
        at: isDouble ? -1e9 : e.timeStamp,
        x: e.clientX,
        y: e.clientY,
      };
      // Walking or diving: a double tap is a look drag's, not a fly-to.
      const c = store.getState().camera;
      if (isDouble && c !== "walk" && c !== "dive" && c !== "float")
        flyToPoint(e.clientX, e.clientY);
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointerup", onUp);
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointerup", onUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gl]);

  function flyToPoint(clientX: number, clientY: number) {
    const rect = gl.domElement.getBoundingClientRect();
    tmp.ndc.set(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1
    );
    tmp.ray.setFromCamera(tmp.ndc, camera);
    // Cheap proxies, not the ship's meshes (150k triangles and thousands of
    // instances): the hull boxes in each part's own frame, clipped to it.
    const breakX = runtime.split?.breakX ?? null;
    let part: PartName | null = null;
    let bestD = Infinity;
    const point = new Vector3();
    for (const n of ["whole", "bow", "stern"] as PartName[]) {
      const g = runtime.part(n);
      if (!g) continue;
      g.updateMatrixWorld();
      tmp.inv.copy(g.matrixWorld).invert();
      tmp.localRay.copy(tmp.ray.ray).applyMatrix4(tmp.inv);
      for (const b of boxes) {
        let x0 = b.x[0];
        let x1 = b.x[1];
        if (n === "bow" && breakX !== null) x0 = Math.max(x0, breakX);
        if (n === "stern" && breakX !== null) x1 = Math.min(x1, breakX);
        if (x1 <= x0) continue;
        // Ship frame (x fwd, y port, z up) to the part's three.js axes.
        tmp.box.min.set(x0, b.z[0], -b.y[1]);
        tmp.box.max.set(x1, b.z[1], -b.y[0]);
        if (!tmp.localRay.intersectBox(tmp.box, tmp.a)) continue;
        tmp.a.applyMatrix4(g.matrixWorld);
        const d = tmp.a.distanceTo(tmp.ray.ray.origin);
        if (d < bestD) {
          bestD = d;
          part = n;
          point.copy(tmp.a);
        }
      }
    }
    if (!part) return;
    const hit = { point };
    const g = partGroup(part);
    if (!g) return;
    const dir = tmp.b.copy(camera.position).sub(hit.point).normalize();
    const camW = hit.point.clone().addScaledVector(dir, FLY_DISTANCE);
    store.getState().takeControl();
    st.current.fly = {
      part,
      target: g.worldToLocal(hit.point.clone()),
      cam: g.worldToLocal(camW),
    };
  }

  function flyToPlace() {
    const s = store.getState();
    const id = s.place;
    if (!id && s.flyView) {
      const v = s.flyView;
      const part = partAt(
        runtime.split?.breakX ?? null,
        runtime.broken,
        v.target[0]
      );
      st.current.fly = {
        part,
        target: new Vector3(v.target[0], v.target[2], -v.target[1]),
        cam: new Vector3(v.cam[0], v.cam[2], -v.cam[1]),
      };
      st.current.flySnap = v.snap === true;
      return;
    }
    const place = placeFor(spec.id, id);
    if (!place) return;
    const part = partAt(
      runtime.split?.breakX ?? null,
      runtime.broken,
      place.at[0]
    );
    const [x, y, z] = place.at;
    const [dx, dy, dz] = place.view;
    // Keep the camera above the sea (and so above the water inside): from
    // inside the flooded volume the whole view is a flat blue wash.
    let camZ = z + dz;
    const pose =
      runtime.frame?.bodies.find((b) => b.part === part) ??
      runtime.frame?.bodies[0];
    if (pose) {
      const seaZ = shipThree(pose, [x + dx, y + dy, camZ])[1];
      if (seaZ < PIN_SEA_CLEARANCE_M) {
        const up = Math.max(0.3, Math.cos(pose.pitch) * Math.cos(pose.roll));
        camZ += (PIN_SEA_CLEARANCE_M - seaZ) / up;
      }
    }
    st.current.fly = {
      part,
      target: new Vector3(x, z, -y),
      cam: new Vector3(x + dx, camZ, -(y + dy)),
    };
  }

  useFrame((state, dt) => {
    const s = st.current;
    const p = store.getState();
    const cam = camera as PerspectiveCamera;
    const frame = runtime.frame;
    const snap = p.snapId !== s.snapId;
    s.snapId = p.snapId;
    if (p.flyId !== s.flyId) {
      s.flyId = p.flyId;
      flyToPlace();
    }
    const d = Math.min(0.1, dt);
    // The movie dip and the shake: only the cinematic camera writes a dip;
    // a shake dies away in 0.5 s (none with reduced motion).
    runtime.movieDip = 0;
    runtime.shakeLevel = reducedMotion ? 0 : decayShake(runtime.shakeLevel, dt);
    if (p.camera !== "cinematic") resetCut(s.cut);
    // A paused movie holds its shot: the shots' own slow drifts (by wall
    // time) stop with it; only the bounded move inside the shot lives on.
    if (p.movie && !p.playing && p.camera === "cinematic") s.pausedWall += dt;
    const shotWall = state.clock.elapsedTime - s.pausedWall;

    if (s.diveLens && p.camera !== "dive") {
      // The dive ended: the scene's own lens (the Canvas's), not whatever
      // the camera had when the dive began (a walk's wide view, say).
      cam.near = SCENE_LENS.near;
      cam.far = SCENE_LENS.far;
      cam.fov = SCENE_LENS.fov;
      cam.updateProjectionMatrix();
      s.diveLens = false;
    }
    const diver = p.camera === "dive" ? runtime.walker : null;
    if (diver) {
      // The sub's eyes (spec R9): as walking, plus its own lens, and the
      // far plane from the water (R20: the fog hides the cut).
      controls.enabled = false;
      s.fly = null;
      s.walked = true;
      s.diveLens = true;
      const dir = viewDirection(diver, s.dir);
      camera.position.set(diver.pos[0], diver.pos[1], diver.pos[2]);
      controls.target.set(
        diver.pos[0] + dir[0] * 10,
        diver.pos[1] + dir[1] * 10,
        diver.pos[2] + dir[2] * 10
      );
      camera.up.set(0, 1, 0);
      camera.lookAt(controls.target);
      const far = diveFar(runtime.dive?.water.visibilityM ?? Number.NaN);
      if (cam.near !== DIVE_NEAR_M || cam.far !== far || cam.fov !== DIVE_FOV) {
        cam.near = DIVE_NEAR_M;
        cam.far = far;
        cam.fov = DIVE_FOV;
        cam.updateProjectionMatrix();
      }
      runtime.underwater = camera.position.y < 0;
      return;
    }

    // The big ship coming for everybody (1.84). After the run her wreck may be
    // miles down: every camera comes up to watch, the free one to look round
    // from there.
    const rescue = runtime.rescue;
    const isLast = rescue !== null && p.rescue?.clockS != null;
    const surfaces = isLast && !s.inRescue;
    s.inRescue = isLast;

    const walker =
      p.camera === "walk" || p.camera === "float" ? runtime.walker : null;
    if (walker) {
      // First person: the walker's eyes, level with the horizon. The free
      // camera's controls, its bounds and its anchor stay out of it.
      controls.enabled = false;
      s.fly = null;
      s.walked = true;
      const dir = viewDirection(walker, s.dir);
      camera.position.set(walker.pos[0], walker.pos[1], walker.pos[2]);
      controls.target.set(
        walker.pos[0] + dir[0] * 10,
        walker.pos[1] + dir[1] * 10,
        walker.pos[2] + dir[2] * 10
      );
      camera.up.set(0, 1, 0);
      camera.lookAt(controls.target);
      const near = nearFor(0.5);
      // Inside her the view widens (and narrows again on the way out).
      const fov = insideFov(cam.fov, runtime.walkInside, d, WALK_OUTSIDE_FOV);
      if (Math.abs(cam.near - near) > near * 0.1 || fov !== cam.fov) {
        cam.near = near;
        cam.fov = fov;
        cam.updateProjectionMatrix();
      }
      runtime.underwater = camera.position.y < 0;
      return;
    }
    if (cam.fov !== WALK_OUTSIDE_FOV) {
      // Walk ended: the scene's own view at once.
      cam.fov = WALK_OUTSIDE_FOV;
      cam.updateProjectionMatrix();
    }
    if (s.walked) {
      // Back from walking: the free camera carries on from the eyes.
      s.walked = false;
      controls.enabled = true;
      reanchor();
    }

    if (
      p.camera === "orbit" ||
      p.camera === "walk" ||
      // The dive's first frame before its eyes exist: hold still.
      p.camera === "dive" ||
      p.camera === "float" ||
      !frame
    ) {
      if (surfaces && p.camera === "orbit" && rescue) {
        const v = rescueView(rescue, p.t, cam.aspect);
        camera.position.set(v.pos[0], v.pos[1], v.pos[2]);
        controls.target.set(v.target[0], v.target[1], v.target[2]);
        s.fly = null;
        s.anchor = null;
      }
      // Ride with the anchored part.
      if (s.anchor && !runtime.part(s.anchor)) {
        // The break: hand the anchor to the half under the target.
        const half = partAt(
          runtime.split?.breakX ?? null,
          runtime.broken,
          s.local.x
        );
        s.anchor = runtime.part(half) ? half : null;
      }
      const g = partGroup(s.anchor);
      if (g) {
        g.updateMatrixWorld();
        const w = g.localToWorld(tmp.a.copy(s.local));
        const delta = tmp.b.copy(w).sub(controls.target);
        camera.position.add(delta);
        controls.target.copy(w);
      }
      if (s.fly) {
        const fg = partGroup(s.fly.part);
        if (fg) fg.updateMatrixWorld();
        const tw = fg
          ? fg.localToWorld(tmp.a.copy(s.fly.target))
          : tmp.a.copy(s.fly.target);
        const cw = fg
          ? fg.localToWorld(tmp.b.copy(s.fly.cam))
          : tmp.b.copy(s.fly.cam);
        const k = s.flySnap || reducedMotion ? 1 : 1 - Math.exp(-d * 3.2);
        s.flySnap = false;
        controls.target.lerp(tw, k);
        camera.position.lerp(cw, k);
        if (
          controls.target.distanceTo(tw) < 0.05 &&
          camera.position.distanceTo(cw) < 0.05
        ) {
          s.fly = null;
        }
        if (s.fly && fg) s.anchor = s.fly.part;
      }
      controls.enabled = true;
      controls.update();
    } else {
      const hole = torpedoHole(p.openings);
      const ram = runtime.rammer;
      // A ship with her own hits (the Carpathia): the torpedo in view now,
      // where her side was as it struck (port, and her 10:50 AM one).
      const own =
        p.hitTimesS && p.torpedoes.length > 0 && p.track
          ? p.torpedoes[torpedoInView(p.torpedoes, p.t)]
          : null;
      if (own && p.track && p.track.frames.length > 0) {
        hitScratch.own[0] = own.x;
        hitScratch.own[1] = trackSideY(spec, own.side);
        shipToThreeInto(
          sampleTrackInto(p.track, own.t, hitScratch.frame).bodies[0],
          hitScratch.own,
          hitScratch.out
        );
      }
      // The screen (and the fog): a giant's shots fit her to it
      // (`framesBySize`).
      if (lensScratch.story !== story || lensScratch.time !== p.time) {
        const mist = sceneSettingsFor(story, p.time).mist;
        lensScratch.story = story;
        lensScratch.time = p.time;
        lensScratch.clearM = mist
          ? mist.visibilityM * FOG_CLEAR_SHARE
          : undefined;
        lensScratch.iceberg = sceneSettingsFor(story, p.time).iceberg;
      }
      // The iceberg as `Iceberg.tsx` draws it (after the hit, for an hour).
      const iceberg =
        lensScratch.iceberg && p.openings.length > 0 && p.t < 3600;
      const lens = lensScratch.lens;
      lens.aspect = cam.aspect;
      lens.fovDeg = cam.fov;
      lens.clearM = lensScratch.clearM;
      const ctx: ShotContext = own
        ? {
            t: p.t,
            wall: shotWall,
            bodies: frame.bodies,
            breakX: p.track?.breakX ?? null,
            seaDepthM: SEA_DEPTH,
            ship: story,
            hull: spec.id,
            hitX: own.x,
            hitT: own.t,
            hitAt: p.track!.frames.length > 0 ? hitScratch.out : undefined,
            lens,
            framing,
            iceberg,
          }
        : {
            t: p.t,
            wall: shotWall,
            bodies: frame.bodies,
            breakX: p.track?.breakX ?? null,
            seaDepthM: SEA_DEPTH,
            ship: story,
            hull: spec.id,
            // What struck her (the Hawke): where it strikes, and where it is.
            hitX: ram.shown ? ram.hitX : hole?.x,
            rammerAt: ram.shown ? setRammer(hitScratch.rammer, ram) : undefined,
            rammerBowAt: ram.shown
              ? setRammerBow(hitScratch.rammerBow, ram)
              : undefined,
            rammerSternAt: ram.shown
              ? setRammerStern(hitScratch.rammerStern, ram)
              : undefined,
            // Its side and run-in (ram mode's shots mirror and widen).
            hitSide: spec.rammer?.side,
            straightRunIn: spec.rammer?.path === "straight",
            aimed: spec.rammer?.ram === true,
            // Where it struck: her first frame, into scratch arrays.
            hitAt:
              hole && p.track && p.track.frames.length > 0
                ? shipToThreeInto(
                    p.track.frames[0].bodies[0],
                    setHole(hitScratch.p, hole.x),
                    hitScratch.out
                  )
                : undefined,
            lens,
            framing,
            iceberg,
          };
      let view: View;
      let cut = false;
      if (isLast && rescue && p.camera !== "cinematic") {
        view = rescueView(rescue, p.t, cam.aspect);
        cut = surfaces;
      } else if (p.camera === "lifeboat") view = lifeboatView(ctx);
      else if (p.camera === "underwater") view = underwaterView(ctx);
      else if (p.camera === "bridge") view = bridgeView(ctx);
      else if (p.camera === "stern") view = sternView(ctx);
      else {
        const shot = p.track
          ? cinematicShot(
              p.track,
              p.t,
              story,
              cinematicHit(
                p.openings.length,
                spec.cause,
                p.preview,
                spec.wave?.blow !== undefined
              ),
              p.fireNeverStarts || p.iceLetsGo || p.leaksPlugged,
              stageSpec(p)
            )
          : story === "lusitania" || story === "carpathia"
            ? "afternoon"
            : story === "britannic"
              ? "morning"
              : story === "fitzgerald"
                ? "storm"
                : story === "concordia"
                  ? "giglio"
                  : story === "poseidon"
                    ? "poseidon-party"
                    : story === "normandie"
                      ? "pier-fire"
                      : story === "empress"
                        ? "fog-night"
                        : story === "heritage"
                          ? "river-midday"
                          : story === "triumph"
                            ? "gulf-calm"
                            : story === "endurance"
                              ? "ice-calm"
                              : story === "doria"
                                ? "doria-night"
                                : story === "mary"
                                  ? "gale"
                                  : story === "tokio"
                                    ? "toy-storm"
                                    : story === "vasa"
                                      ? "vasa-sail"
                                      : story === "arabia"
                                        ? "snag-steam"
                                        : story === "icecream"
                                          ? "melt-sail"
                                          : story === "revenge"
                                            ? "bar-sail"
                                            : story === "arizona"
                                              ? "pearl-morning"
                                              : story === "lexington"
                                                ? "coral-fleet"
                                                : story === "felicity"
                                                  ? "cars-calm"
                                                  : story === "winterhaven"
                                                    ? "quarry-float"
                                                    : "establishing";
        // A new shot dips to black and back (the old one holds until the
        // darkest moment); reduced motion or a seek: a plain cut.
        // People splashing in: beside them for that minute (1.78).
        // (Not on a liner the kraken has: that close, its arms are walls.)
        const splashing =
          !(spec.kraken && krakenShipOf(spec.id)?.camera) &&
          splashShotAt(runtime.splash.plan, p.t, splashScratch);
        const wanted = rescue ? RESCUE_SHOT : splashing ? PEOPLE_SHOT : shot;
        stepCut(s.cut, wanted, state.clock.elapsedTime, reducedMotion || snap);
        if (s.cut.cutNow) cut = true;
        runtime.movieDip = s.cut.dip;
        s.shot = s.cut.shown;
        view =
          s.shot === RESCUE_SHOT && rescue
            ? rescueView(rescue, p.t, cam.aspect)
            : s.shot === PEOPLE_SHOT || s.shot === RESCUE_SHOT
              ? splashView(cam.aspect)
              : shotView(s.shot as ShotId, ctx);
        if (s.cut.cutNow) {
          s.kind = shotKind(s.shot, view);
          s.moveAt = state.clock.elapsedTime;
          s.moveScale = 1;
        }
      }
      // Keel up, the cameras that stand on her or by her hand over to the
      // free camera (the Poseidon), from her keel-up shot: never upside
      // down in her flooded bridge or under her.
      const handOver =
        p.track !== null && orbitOnceCapsized(p.camera, p.track.events, p.t);
      if (handOver) {
        view = shotView("poseidon-keel", ctx);
        cut = true;
        runtime.movieDip = 0;
        resetCut(s.cut);
      }
      if (snap || cut) {
        s.pos = [...view.pos];
        s.tgt = [...view.target];
        s.posV = [0, 0, 0];
        s.tgtV = [0, 0, 0];
      } else {
        const c = s.carry;
        // Only from the frame just before, of the same parts.
        if (
          c.at.length === frame.bodies.length &&
          state.clock.elapsedTime - c.wall < 0.5
        ) {
          frame.bodies.forEach((b, i) => {
            c.moves[i][0] = b.x - c.at[i][0];
            c.moves[i][1] = b.z - c.at[i][1];
            c.moves[i][2] = -b.y - c.at[i][2];
          });
          carryAlong(s.tgt, c.tgt, view.target, c.moves);
          carryAlong(s.pos, c.pos, view.pos, c.moves);
        }
        dampSpring(s.tgt, s.tgtV, view.target, 3.5, d);
        dampSpring(s.pos, s.posV, view.pos, 1.6, d);
      }
      rememberGoals(s.carry, view, frame.bodies, state.clock.elapsedTime);
      const giant = framesBySize(spec.id);
      // The shot as the springs hold it now (scratch).
      const held = movie.held;
      for (let i = 0; i < 3; i += 1) {
        held.pos[i] = s.pos[i];
        held.target[i] = s.tgt[i];
      }
      // Portrait screens are narrow: stand further back across (the height
      // is the shot's, so a camera on the water stays on the water).
      // Presets: `portraitPullBack`. Under the sea (not the Titanic's): at
      // most 1.2 (lost in the dark water).
      const pull = portraitPullBack(cam.aspect);
      const under = s.pos[1] < 0;
      let want = story !== "titanic" && under ? Math.min(1.2, pull) : pull;
      let wantPan = 0;
      if (view.framed) {
        // A giant's framed shot is fitted to this screen already: no
        // pull-back on top.
        want = 1;
      } else if (
        p.camera === "cinematic" &&
        !under &&
        cam.aspect < 1 &&
        s.kind !== "aboard"
      ) {
        // The cinematic camera on a portrait screen: a wide shot stands
        // back just until her length fills the width, leaving room for the
        // shot's move (`portraitFit`); worked out a few times a second.
        const wall = state.clock.elapsedTime;
        if (
          snap ||
          cut ||
          s.fit.aspect !== cam.aspect ||
          wall - s.fit.at >= FIT_EVERY_S ||
          wall < s.fit.at
        ) {
          const pts = framePoints(
            frame.bodies,
            spec.id,
            p.track?.breakX ?? null
          );
          // What struck her, while drawn, stays whole in her wide shots
          // too: its stem, middle and stern (`portraitFit`'s others).
          const others = s.others;
          others.length = 0;
          if (ctx.rammerBowAt) others.push(ctx.rammerBowAt);
          if (ctx.rammerAt) others.push(ctx.rammerAt);
          if (ctx.rammerSternAt) others.push(ctx.rammerSternAt);
          portraitFit(
            held,
            pts,
            cam.aspect,
            cam.fov,
            reducedMotion ? 0 : moveReach(s.kind, giant),
            s.fit,
            others
          );
          s.fit.at = wall;
          s.fit.aspect = cam.aspect;
        }
        want = s.fit.back;
        wantPan = s.fit.pan;
        // In fog no further than the old pull-back or what the fog lets
        // be seen (`lens.clearM`).
        if (lens.clearM !== undefined && want > pull) {
          const far = Math.hypot(s.pos[0] - s.tgt[0], s.pos[2] - s.tgt[2]);
          if (far > 0) want = Math.min(want, Math.max(pull, lens.clearM / far));
        }
        // Her storm's wide shots too close to hold all of her even on a
        // landscape iPad: as before, her length across (`fitzgeraldBack`).
        if (!s.fit.wide) want = Math.max(want, fitzgeraldBack(pull));
      } else if (p.camera === "cinematic" && !under && cam.aspect < 1.2) {
        // Nearly square (1–1.2), or on her deck: as before.
        want = Math.max(want, fitzgeraldBack(pull));
      }
      // Eased, so a fit worked out again or going under (a giant's story
      // shot again) never jumps; a cut or a seek jumps with the shot.
      const ease = snap || cut ? 0 : Math.exp(-2.5 * d);
      s.back = want + (s.back - want) * ease;
      s.pan = wantPan + (s.pan - wantPan) * ease;
      const u = movie.unmoved;
      standShot(held, s.back, s.pan, 0, u.pos, u.target);
      u.framed = view.framed;
      // The start screen: she is the hero, filling her stage.
      const hero =
        isShowcase &&
        p.preview &&
        p.camera === "cinematic" &&
        !under &&
        !handOver;
      if (!hero) s.title.model = null;
      if (hero) {
        const wall = state.clock.elapsedTime;
        const fit = s.title;
        const model = runtime.whole;
        const atX = model ? model.whole.position.x : 0;
        const atZ = model ? model.whole.position.z : 0;
        const fresh =
          snap || cut || fit.aspect !== cam.aspect || fit.model !== model;
        if (fresh || wall - fit.at >= FIT_EVERY_S || wall < fit.at) {
          fit.ok = titleFit(
            held,
            model
              ? shipOutline(model.whole)
              : framePoints(frame.bodies, spec.id, null),
            cam.aspect,
            cam.fov,
            fit.goal
          );
          // Kept from where she is: she sails on under way.
          fit.goal.pos[0] -= atX;
          fit.goal.pos[2] -= atZ;
          fit.goal.target[0] -= atX;
          fit.goal.target[2] -= atZ;
          fit.at = wall;
          fit.aspect = cam.aspect;
          fit.model = model;
        }
        // Eased between fits: she rides the waves, the camera does not jump.
        const k = fresh ? 1 : 1 - Math.exp(-1.5 * d);
        if (fit.ok)
          for (let i = 0; i < 3; i += 1) {
            fit.pos[i] += (fit.goal.pos[i] - fit.pos[i]) * k;
            fit.target[i] += (fit.goal.target[i] - fit.target[i]) * k;
            const at = i === 0 ? atX : i === 2 ? atZ : 0;
            u.pos[i] = fit.pos[i] + at;
            u.target[i] = fit.target[i] + at;
          }
      }
      let shown: View = u;
      if (p.camera === "cinematic" && !handOver && !reducedMotion) {
        // The life inside the shot (slow, bounded), never into her,
        // through the floor or across the sea's surface.
        const wall = state.clock.elapsedTime;
        const along = s.kind === "along" ? headingOf(frame.bodies[0]) : null;
        shotMove(
          u,
          // The start screen's stays on her: a slow swing round her.
          hero ? "wreck" : s.kind,
          wall - s.moveAt,
          wall,
          setMoveOpts(movie.opts, hero || view.framed === true || giant, along),
          movie.moved
        );
        movie.unmovedInside = insideHer(u.pos);
        s.moveScale = settleMove(
          u,
          movie.moved,
          Math.min(1, s.moveScale + MOVE_REGROW * d),
          moveOk,
          movie.settled
        );
        shown = movie.settled;
        // An impact's kick (`runtime.shake`).
        if (runtime.shakeLevel > 0) {
          shakeOffset(
            runtime.shakeLevel,
            wall,
            Math.hypot(
              shown.pos[0] - shown.target[0],
              shown.pos[1] - shown.target[1],
              shown.pos[2] - shown.target[2]
            ),
            movie.shakePos,
            movie.shakeAim
          );
          // The kick only where a move may go (never into her, through
          // the floor or the sea); the aim's jitter always.
          const k = movie.shaken;
          for (let i = 0; i < 3; i += 1)
            k[i] = shown.pos[i] + movie.shakePos[i];
          const kickOk = moveOk(k, shown.pos as V3);
          for (let i = 0; i < 3; i += 1) {
            if (kickOk) shown.pos[i] = k[i];
            shown.target[i] += movie.shakeAim[i];
          }
        }
      }
      camera.position.set(shown.pos[0], shown.pos[1], shown.pos[2]);
      controls.target.set(shown.target[0], shown.target[1], shown.target[2]);
      camera.lookAt(controls.target);
      reanchor();
      if (handOver) p.takeControl();
    }

    // Never under the floor (or in the island's land); never inside the
    // hull (except in X-ray).
    const cp: V3 = [camera.position.x, camera.position.y, camera.position.z];
    const c = ground
      ? clampAboveGround(cp, ground, 3)
      : clampAboveFloor(cp, SEA_DEPTH, 3);
    camera.position.set(c[0], c[1], c[2]);
    const tp: V3 = [controls.target.x, controls.target.y, controls.target.z];
    const t2 = ground
      ? clampAboveGround(tp, ground, 1)
      : clampAboveFloor(tp, SEA_DEPTH, 1);
    controls.target.set(t2[0], t2[1], t2[2]);
    if (!p.xray && frame && p.camera === "orbit") {
      for (const n of PARTS) {
        const g = runtime.part(n);
        if (!g) continue;
        const pose = frame.bodies.find((b) => b.part === n) ?? frame.bodies[0];
        const l = g.worldToLocal(tmp.a.copy(camera.position));
        // Local three axes to ship frame and back.
        const ship: V3 = [l.x, -l.z, l.y];
        // Out of her and never through the sea floor (a wreck on her side
        // has a face on the floor).
        const out = keepClear(ship, pose, SEA_DEPTH, boxes, 0.6, 3, ground);
        if (out[0] !== ship[0] || out[1] !== ship[1] || out[2] !== ship[2]) {
          g.localToWorld(tmp.a.set(out[0], out[2], -out[1]));
          camera.position.copy(tmp.a);
        }
      }
    }
    if (s.anchor) {
      const g = partGroup(s.anchor);
      if (g) s.local.copy(g.worldToLocal(tmp.a.copy(controls.target)));
    }
    // A storm: clear of the waves under (or over) the camera, and the
    // target never inside a crest (trap 4: the local surface, not z = 0).
    const sea = runtime.sea;
    if (sea.storm) {
      const surf = runtime.seaY(camera.position.x, camera.position.z);
      camera.position.y = aboveWaves(camera.position.y, surf, 1.5);
      sea.atCamera = surf;
    } else sea.atCamera = 0;
    camera.lookAt(controls.target);
    const near = nearFor(camera.position.distanceTo(controls.target));
    if (Math.abs(cam.near - near) > near * 0.1) {
      cam.near = near;
      cam.updateProjectionMatrix();
    }
    runtime.underwater = camera.position.y < sea.atCamera;
  }, -1);

  /**
   * The Fitzgerald's wide shots above the sea on a narrow screen (before
   * the portrait fit, and still where that one does not fit her): back
   * until 1.15 × her length fits across, at least `pull`, at most 2.8.
   * Any other shot or ship: `pull`.
   */
  function fitzgeraldBack(pull: number): number {
    const s = st.current;
    const cam = camera as PerspectiveCamera;
    if (
      story !== "fitzgerald" ||
      !FITZGERALD_WIDE_SHOTS.includes(s.shot as ShotId)
    )
      return pull;
    return Math.min(
      2.8,
      Math.max(
        pull,
        fitAcross(
          cam.aspect,
          cam.fov,
          Math.hypot(s.pos[0] - s.tgt[0], s.pos[2] - s.tgt[2]),
          1.15 * spec.loa
        )
      )
    );
  }

  /** The move's options, rewritten in place (no allocation per frame). */
  function setMoveOpts(
    o: { framed: boolean; along: V3 | null },
    framed: boolean,
    along: V3 | null
  ) {
    o.framed = framed;
    o.along = along;
    return o;
  }

  /** Her heading on the sea (three.js, horizontal), into scratch. */
  function headingOf(pose: BodyPose | undefined): V3 | null {
    if (!pose) return null;
    shipToThreeInto(pose, ORIGIN, movie.a);
    shipToThreeInto(pose, UNIT_X, movie.b);
    movie.along[0] = movie.b[0] - movie.a[0];
    movie.along[1] = 0;
    movie.along[2] = movie.b[2] - movie.a[2];
    return movie.along;
  }

  /** Whether a three.js point is inside her hull boxes (any part). */
  function insideHer(pt: readonly number[]): boolean {
    for (const n of PARTS) {
      const g = runtime.part(n);
      if (!g) continue;
      const l = g.worldToLocal(tmp.a.set(pt[0], pt[1], pt[2]));
      // Local three axes to ship frame.
      movie.ship[0] = l.x;
      movie.ship[1] = -l.z;
      movie.ship[2] = l.y;
      if (insideBoxes(movie.ship, boxes, 1)) return true;
    }
    return false;
  }

  /** A moved cinematic camera: over the floor, its own side of the sea,
   *  and not into her (unless the shot itself stands in her, on deck). */
  function moveOk(pt: V3, unmovedPos: V3): boolean {
    const floor = ground ? ground(pt[0], pt[2]) : -SEA_DEPTH;
    if (pt[1] < floor + 3) return false;
    // The sea's own surface here (a storm's waves, not y = 0).
    const storm = runtime.sea.storm !== null;
    const seaHere = storm ? runtime.seaY(pt[0], pt[2]) : 0;
    const seaThere = storm ? runtime.seaY(unmovedPos[0], unmovedPos[2]) : 0;
    if (!sameSideOfSea(pt[1] - seaHere, unmovedPos[1] - seaThere)) return false;
    return movie.unmovedInside || !insideHer(pt);
  }

  return null;
}

/** The movie camera's shot of the people splashing in (`splashShotAt`; its
 *  last place while it dips to black at the end). */
const PEOPLE_SHOT = "people-splash";
/** ... and of the big ship coming for them (`rescueShotAt`). */
const RESCUE_SHOT = "people-rescue";
function rescueView(r: Rescue, t: number, aspect: number): View {
  const { at, look } = splashScratch;
  rescueShotAt(r, t, aspect, splashScratch);
  return {
    pos: [at[0], at[2], -at[1]],
    target: [look[0], look[2], -look[1]],
    framed: true,
  };
}
const splashScratch = {
  at: [0, 0, 0] as V3,
  look: [0, 0, 0] as V3,
};

function splashView(aspect: number): View {
  const { at, look } = splashScratch;
  // A narrow screen stands back a little, more when they are spread out.
  const m = Math.hypot(at[0] - look[0], at[1] - look[1]);
  const k = aspect < 1 ? (m > 75 ? 1.65 : 1.3) : 1;
  return {
    pos: [
      look[0] + (at[0] - look[0]) * k,
      at[2] * k,
      -(look[1] + (at[1] - look[1]) * k),
    ],
    target: [look[0], look[2], -look[1]],
    framed: true,
  };
}

function bridgeView(ctx: ShotContext): View {
  if ((ctx.hull ?? ctx.ship) === "poseidon") return poseidonBridgeView(ctx);
  if (hasCruiseDeckViews(ctx.hull ?? ctx.ship)) return cruiseBridgeView(ctx);
  if ((ctx.hull ?? ctx.ship) === "normandie") return normandieBridgeView(ctx);
  if ((ctx.hull ?? ctx.ship) === "elizabeth") return elizabethBridgeView(ctx);
  if ((ctx.hull ?? ctx.ship) === "mary") return maryBridgeView(ctx);
  if ((ctx.hull ?? ctx.ship) === "tokio") return tokioBridgeView(ctx);
  if ((ctx.hull ?? ctx.ship) === "vasa") return vasaBridgeView(ctx);
  if ((ctx.hull ?? ctx.ship) === "revenge") return revengeBridgeView(ctx);
  if ((ctx.hull ?? ctx.ship) === "arabia") return arabiaBridgeView(ctx);
  if ((ctx.hull ?? ctx.ship) === "icecream") return icecreamBridgeView(ctx);
  if ((ctx.hull ?? ctx.ship) === "lexington") return lexingtonBridgeView(ctx);
  if ((ctx.hull ?? ctx.ship) === "heritage") return heritageBridgeView(ctx);
  if ((ctx.hull ?? ctx.ship) === "asphalt") return asphaltBridgeView(ctx);
  const b = ctx.bodies.find((x) => x.part === "bow") ?? ctx.bodies[0];
  if ((ctx.hull ?? ctx.ship) === "endurance")
    // Her bridge over the after house (the chart room under it), on its
    // starboard end, looking forward along her deck to the bows.
    return {
      pos: shipThree(b, [-13.5, -2.2, 10.4]),
      target: shipThree(b, [24, 0, 6.5]),
    };
  if ((ctx.hull ?? ctx.ship) === "fitzgerald")
    // Her pilothouse's starboard wing, forward, looking aft down her deck
    // (the hatches, the seas coming up from astern).
    return {
      pos: shipThree(b, [101, -8.5, 22.5]),
      target: shipThree(b, [-60, -2, 13]),
    };
  if ((ctx.hull ?? ctx.ship) === "concordia")
    // Her starboard bridge wing on deck 8, out over her side, looking aft
    // along her balconies and boats.
    return {
      pos: shipThree(b, [127, -18.6, 36]),
      target: shipThree(b, [-60, -15, 30]),
    };
  if ((ctx.hull ?? ctx.ship) === "winterhaven")
    // Standing at the wheel on her flybridge, looking forward over her bow.
    return {
      pos: shipThree(b, [-0.6, 0.4, 6]),
      target: shipThree(b, [9, 0, 3.4]),
    };
  if ((ctx.hull ?? ctx.ship) === "felicity")
    // On her bridge's roof, over all her cars, looking aft along her top.
    return {
      pos: shipThree(b, [74, -10, 46]),
      target: shipThree(b, [-60, 2, 34]),
    };
  if ((ctx.hull ?? ctx.ship) === "triumph")
    // Her starboard bridge wing on deck 8 (the bridge's front at 100 m),
    // out over her side, looking aft along her boats.
    return {
      pos: shipThree(b, [98, -18.8, 33.5]),
      target: shipThree(b, [-60, -15, 30]),
    };
  if ((ctx.hull ?? ctx.ship) === "carpathia")
    // Her port bridge wing (the side the torpedo's track was seen on),
    // over the bridge house's front, looking aft along her port boats.
    return {
      pos: shipThree(b, [16, 9.6, 24.5]),
      target: shipThree(b, [-40, 7, 21]),
    };
  if ((ctx.hull ?? ctx.ship) === "lusitania")
    // Her starboard bridge wing (the bridge at 68 m, over the boat deck),
    // looking aft along the boats.
    return {
      pos: shipThree(b, [69, -14.6, 28.4]),
      target: shipThree(b, [-30, -10, 25]),
    };
  return {
    pos: shipThree(b, [74, -15.5, 31.5]),
    target: shipThree(b, [-30, -10, 29]),
  };
}

function sternView(ctx: ShotContext): View {
  if ((ctx.hull ?? ctx.ship) === "poseidon") return poseidonSternView(ctx);
  if (hasCruiseDeckViews(ctx.hull ?? ctx.ship)) return cruiseSternView(ctx);
  if ((ctx.hull ?? ctx.ship) === "normandie") return normandieSternView(ctx);
  if ((ctx.hull ?? ctx.ship) === "elizabeth") return elizabethSternView(ctx);
  if ((ctx.hull ?? ctx.ship) === "mary") return marySternView(ctx);
  if ((ctx.hull ?? ctx.ship) === "tokio") return tokioSternView(ctx);
  if ((ctx.hull ?? ctx.ship) === "vasa") return vasaSternView(ctx);
  if ((ctx.hull ?? ctx.ship) === "revenge") return revengeSternView(ctx);
  if ((ctx.hull ?? ctx.ship) === "arabia") return arabiaSternView(ctx);
  if ((ctx.hull ?? ctx.ship) === "icecream") return icecreamSternView(ctx);
  if ((ctx.hull ?? ctx.ship) === "lexington") return lexingtonSternView(ctx);
  if ((ctx.hull ?? ctx.ship) === "heritage") return heritageSternView(ctx);
  if ((ctx.hull ?? ctx.ship) === "asphalt") return asphaltSternView(ctx);
  const b = ctx.bodies.find((x) => x.part === "stern") ?? ctx.bodies[0];
  if ((ctx.hull ?? ctx.ship) === "endurance")
    // On her poop behind the wheel (her stern light just aft), looking
    // forward over the after house to the masts.
    return {
      pos: shipThree(b, [-21.4, 0.9, 8.4]),
      target: shipThree(b, [12, 0, 9]),
    };
  if ((ctx.hull ?? ctx.ship) === "fitzgerald")
    // On her after house by the funnel, looking forward along her deck.
    return {
      pos: shipThree(b, [-84, 0, 20.5]),
      target: shipThree(b, [60, 0, 13]),
    };
  if ((ctx.hull ?? ctx.ship) === "concordia")
    // Her stepped terraces aft (deck 9's open deck), looking forward to
    // the funnel and the top tier.
    return {
      pos: shipThree(b, [-124, 0, 39]),
      target: shipThree(b, [10, 0, 42]),
    };
  if ((ctx.hull ?? ctx.ship) === "winterhaven")
    // On her platform at the stern, looking forward along her flat deck.
    return {
      pos: shipThree(b, [-8.6, 0.7, 4.3]),
      target: shipThree(b, [3, 0, 3.4]),
    };
  if ((ctx.hull ?? ctx.ship) === "felicity")
    // Over her stern ramp on her top deck, looking forward to her bridge.
    return {
      pos: shipThree(b, [-95, 0, 41]),
      target: shipThree(b, [30, 0, 37]),
    };
  if ((ctx.hull ?? ctx.ship) === "triumph")
    // Her stern terraces on deck 9 (the Poop Deck), looking forward to
    // the whale-tail funnel.
    return {
      pos: shipThree(b, [-120, 0, 36.5]),
      target: shipThree(b, [10, 0, 42]),
    };
  if ((ctx.hull ?? ctx.ship) === "carpathia")
    // Over her stern deckhouse on the open after deck (R21), looking
    // forward past the jigger and the boat platform.
    return {
      pos: shipThree(b, [-84, 0, 19.6]),
      target: shipThree(b, [10, 0, 21]),
    };
  if ((ctx.hull ?? ctx.ship) === "lusitania")
    // Her open Shelter deck aft (no raised poop), looking forward.
    return {
      pos: shipThree(b, [-116, 0, 22.5]),
      target: shipThree(b, [10, 0, 24]),
    };
  return {
    pos: shipThree(b, [-130, 0, 26]),
    target: shipThree(b, [10, 0, 26]),
  };
}

/** What struck her, on the sea (three.js), a few metres up her side. */
function setRammerBow(out: V3, r: { bowX: number; bowZ: number }): V3 {
  out[0] = r.bowX;
  out[1] = 0;
  out[2] = r.bowZ;
  return out;
}

/** Its stern, on the sea (three.js): `sternM` aft of her origin along
 *  her heading. */
function setRammerStern(
  out: V3,
  r: { x: number; z: number; heading: number; sternM: number }
): V3 {
  out[0] = r.x - r.sternM * Math.cos(r.heading);
  out[1] = 0;
  out[2] = r.z + r.sternM * Math.sin(r.heading);
  return out;
}

function setRammer(out: V3, r: { x: number; z: number }): V3 {
  out[0] = r.x;
  out[1] = 5;
  out[2] = r.z;
  return out;
}

/** A hole's ship-frame point (its x at her side, under the waterline). */
function setHole(
  p: [number, number, number],
  x: number
): [number, number, number] {
  p[0] = x;
  return p;
}
