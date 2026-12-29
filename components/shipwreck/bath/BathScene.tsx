"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are moved in the frame loop by design */

import { Canvas, useFrame, useThree, type RootState } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CircleGeometry,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  Raycaster,
  SphereGeometry,
  Vector2,
  Vector3,
  type DirectionalLight,
  type HemisphereLight,
  Box3,
  type Object3D,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { applyBodyPose } from "@/components/shipwreck/model/pose";
import type { TitanicModel } from "@/components/shipwreck/model/shipModel";
import { filamentOf } from "@/lib/shipwreck/bath/filaments";
import {
  COMING_S,
  DROP,
  type BathStore,
  type BathState,
} from "@/lib/shipwreck/bath/game";
import { keepInTub, onTheFloor } from "@/lib/shipwreck/bath/pace";
import { POKE_RADIUS_SHARE } from "@/lib/shipwreck/bath/run";
import { isInTub, printScale, TUB, tubHalf } from "@/lib/shipwreck/bath/tub";
import type { SurpriseId } from "@/lib/shipwreck/bath/surprises";
import { getShip } from "@/lib/shipwreck/ships";
import type { ShipSpec } from "@/lib/shipwreck/ships/types";
import {
  createFrame,
  sampleTrackInto,
  type BodyPose,
} from "@/lib/shipwreck/sim/track";
import type { ShipStyle } from "@/lib/shipwreck/style";
import { Bathroom, type BathroomLink, type BathroomNow } from "./bathroom";
import type { BathSound } from "./bathSounds";
import { buildPrinted } from "./printed";
import { createCaptainHat } from "./bathToys";
import {
  addWaterLook,
  createPrintUniforms,
  createWaterUniforms,
  setFilament,
  type PrintUniforms,
} from "./look";
import {
  createDuck,
  createIceCube,
  createPlug,
  createTaps,
  createTub,
  disposeProps,
  PLUG,
  type CutUniforms,
} from "./props";
import { FLOOR_Y } from "./room";
import { BathWater, createWaterGeometry, createWaterMaterial } from "./water";

export interface BathRenderInfo {
  calls: number;
  triangles: number;
  /** Her model is built and drawn. */
  isReady: boolean;
  /** Where she is on the screen (px from the canvas's corner). */
  shipAt: [number, number];
  /** Where a surprise is on the screen (px). */
  spotOf: (id: string) => [number, number] | null;
}

export interface BathSceneProps {
  game: BathStore;
  livery?: string;
  style?: ShipStyle;
  isReducedMotion: boolean;
  /** Height of the panel over the bottom of the screen (px), read live. */
  panelPx: { current: number };
  /** The whole bathroom in view, not just the ship. */
  isLooking: boolean;
  /** The duck has earned a captain's hat. */
  hasHat: boolean;
  /** A surprise was tapped (`lib/shipwreck/bath/surprises.ts`). */
  onSurprise: (id: SurpriseId) => void;
  onSound: (sound: BathSound, level?: number) => void;
  /** Her model has been drawn. */
  onReady: (ship: string) => void;
  infoRef?: { current: (() => BathRenderInfo) | null };
}

/** The most pixels per point this device has kept up with. Kept while the
 *  game is open: a slow iPad would be slow again next time. */
let easedDpr = 2;

export default function BathScene(props: BathSceneProps) {
  const { game } = props;
  // The browser took the 3D away (an iPad does, to a game left in the
  // background): a new bath, with a fresh toy in it.
  const [round, setRound] = useState(0);
  // Handed to the canvas, never set behind its back: every time it draws
  // again (each tap, each new caption) it goes back to the `dpr` it was
  // given, which on a slow iPad was a flash and a stutter every time.
  const [maxDpr, setMaxDpr] = useState(easedDpr);
  const easeOff = useCallback((dpr: number) => {
    easedDpr = Math.max(1, Math.min(easedDpr, dpr - 0.5));
    setMaxDpr(easedDpr);
  }, []);
  const startOver = useCallback(() => {
    game.getState().setShip(game.getState().ship);
    setRound((n) => n + 1);
  }, [game]);
  return (
    <Canvas
      key={round}
      shadows="percentage"
      dpr={[1, maxDpr]}
      camera={{ fov: 34, near: 2, far: 900, position: [20, 28, 60] }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: NeutralToneMapping,
      }}
      className="touch-none"
      data-testid="shipwreck-bath-canvas"
    >
      <Stage {...props} onLost={startOver} onSlow={easeOff} />
    </Canvas>
  );
}

const BUBBLES = 170;
const DROPS = 260;
const FOAM = 230;
/** A tap moves less than this (px) and lasts less than this (ms). */
const TAP_PX = 12;
const TAP_MS = 600;

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
/** Eases `from` toward `to` at `rate` a second, whatever the frame rate. */
const toward = (from: number, to: number, rate: number, dt: number) =>
  to + (from - to) * Math.exp(-rate * dt);

/** A small repeatable random (the foam is the same every time). */
function seeded(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

interface Speck {
  p: Vector3;
  v: Vector3;
  r: number;
  life: number;
}
const specks = (n: number): Speck[] =>
  Array.from({ length: n }, () => ({
    p: new Vector3(),
    v: new Vector3(),
    r: 0,
    life: 0,
  }));

/** Her built models and what the frame loop keeps about them. */
interface Toy {
  spec: ShipSpec;
  print: PrintUniforms;
  whole: TitanicModel;
  split: TitanicModel | null;
  k: number;
  /** Half her length and her height over her keel, spars and all (cm). */
  half: number;
  tall: number;
  /** Her resting pose before the sim has any (afloat, level). */
  rest: BodyPose;
  drawn: number;
}

function Stage({
  game,
  livery,
  style,
  isReducedMotion,
  panelPx,
  isLooking,
  hasHat,
  onSurprise,
  onSound,
  onReady,
  infoRef,
  onLost,
  onSlow,
}: BathSceneProps & {
  onLost: () => void;
  /** Frames come too slowly at `dpr` pixels per point. */
  onSlow: (dpr: number) => void;
}) {
  const get = useThree((s) => s.get);
  const soundRef = useRef(onSound);
  const surpriseRef = useRef(onSurprise);
  const readyRef = useRef(onReady);
  const calmRef = useRef(isReducedMotion);
  useEffect(() => {
    soundRef.current = onSound;
    surpriseRef.current = onSurprise;
    readyRef.current = onReady;
    calmRef.current = isReducedMotion;
  });

  const w = useMemo(() => createWorld(), []);
  useEffect(() => {
    w.view.isLooking = isLooking;
    w.view.isAuto = true;
    w.view.zoom = 1;
  }, [w, isLooking]);
  useEffect(() => {
    w.hat.visible = hasHat;
  }, [w, hasHat]);

  useEffect(() => {
    const el = get().gl.domElement;
    // Not while the game is hidden: a new one would be taken away too.
    const again = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", again);
      onLost();
    };
    const lost = () => {
      document.addEventListener("visibilitychange", again);
      again();
    };
    el.addEventListener("webglcontextlost", lost);
    return () => {
      el.removeEventListener("webglcontextlost", lost);
      document.removeEventListener("visibilitychange", again);
    };
  }, [get, onLost]);

  // Everything but the ship: built once.
  useEffect(() => {
    const { gl, scene } = get();
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    scene.environment = env;
    scene.background = new Color(0x9fd3d6);
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [get]);
  useEffect(() => () => disposeWorld(w), [w]);

  // Her model, printed: a new one for each ship.
  useEffect(() => {
    let isGone = false;
    let raf = 0;
    const clear = () => {
      if (!w.toy) return;
      w.ship.remove(w.toy.whole.handles.root);
      w.toy.whole.dispose();
      if (w.toy.split) {
        w.ship.remove(w.toy.split.handles.root);
        w.toy.split.dispose();
      }
      w.toy = null;
      clearPokes(w);
    };
    const build = () => {
      clear();
      const id = game.getState().ship;
      const spec = getShip(id);
      const top = Math.max(
        spec.depth,
        ...spec.superstructure.map((b) => b.topZ)
      );
      const print = createPrintUniforms(spec.loa, top * 1.25);
      setFilament(print, filamentOf(game.getState().filament));
      const whole = buildPrinted(spec, null, livery, style, print, w.uniforms);
      const box = new Box3().setFromObject(whole.handles.root);
      w.ship.add(whole.handles.root);
      const k = printScale(spec.loa);
      w.ship.scale.setScalar(k);
      w.toy = {
        spec,
        print,
        whole,
        split: null,
        k,
        half: Math.max(box.max.x, -box.min.x) * k,
        tall: (box.max.y - Math.max(box.min.y, 0)) * k,
        rest: {
          part: "whole",
          x: 0,
          y: 0,
          z: -spec.draught,
          pitch: 0,
          roll: 0,
          yaw: 0,
        },
        drawn: 0,
      };
    };
    // A frame late, so the "printing" words are on screen first.
    const buildSoon = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => {
          if (!isGone) build();
        });
      });
    };
    buildSoon();
    const off = game.subscribe((s, was) => {
      if (s.ship !== was.ship) {
        clear();
        buildSoon();
      }
      if (s.filament !== was.filament && w.toy)
        setFilament(w.toy.print, filamentOf(s.filament));
      if (s.pokes !== was.pokes) drawPokes(w, s);
      // Her two halves, as soon as it is known where she snaps.
      const at = s.track?.breakX ?? null;
      if (at !== null && w.toy && w.toy.split?.handles.breakX !== at) {
        if (w.toy.split) {
          w.ship.remove(w.toy.split.handles.root);
          w.toy.split.dispose();
        }
        const { spec, print } = w.toy;
        const split = buildPrinted(spec, at, livery, style, print, w.uniforms);
        w.toy.split = split;
        w.ship.add(split.handles.root);
        const { gl, scene, camera } = get();
        try {
          gl.compile(scene, camera);
        } catch {
          // Not fatal: the first frame compiles them instead.
        }
        split.handles.root.visible = false;
      }
    });
    return () => {
      isGone = true;
      cancelAnimationFrame(raf);
      off();
      clear();
    };
  }, [game, w, get, livery, style]);

  // Fingers: drag looks around, two pinch, a tap touches things.
  useEffect(() => {
    const el = get().gl.domElement;
    const downs = new Map<number, { x: number; y: number }>();
    let start = { x: 0, y: 0, at: 0, isTap: false };
    let spread = 0;
    const gap = () => {
      const [a, b] = [...downs.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const down = (e: PointerEvent) => {
      w.view.openS = 0;
      downs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // A pointer already gone.
      }
      if (downs.size === 1)
        start = {
          x: e.clientX,
          y: e.clientY,
          at: performance.now(),
          isTap: true,
        };
      else {
        start.isTap = false;
        if (downs.size === 2) spread = gap();
      }
    };
    const move = (e: PointerEvent) => {
      const was = downs.get(e.pointerId);
      if (!was) return;
      const dx = e.clientX - was.x;
      const dy = e.clientY - was.y;
      downs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (
        start.isTap &&
        Math.hypot(e.clientX - start.x, e.clientY - start.y) > TAP_PX
      )
        start.isTap = false;
      if (downs.size === 2) {
        const now = gap();
        if (spread > 0 && now > 0)
          w.view.zoom = clamp((w.view.zoom * spread) / now, 0.45, 1.9);
        spread = now;
      } else if (downs.size === 1 && !start.isTap) {
        w.view.isAuto = false;
        w.view.az -= dx * 0.0062;
        w.view.el = clamp(w.view.el + dy * 0.005, -0.22, 1.35);
      }
    };
    const up = (e: PointerEvent) => {
      if (!downs.delete(e.pointerId)) return;
      if (downs.size === 1) spread = 0;
      if (
        e.type === "pointerup" &&
        downs.size === 0 &&
        start.isTap &&
        performance.now() - start.at < TAP_MS
      )
        tap(w, game, get(), e, soundRef.current, surpriseRef.current);
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      w.view.zoom = clamp(w.view.zoom * Math.exp(e.deltaY * 0.0012), 0.45, 1.9);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("wheel", wheel, { passive: false });
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("wheel", wheel);
    };
  }, [game, get, w]);

  const pacer = useRef({ frame: 1 / 60, slowS: 0 });
  const sun = useRef<DirectionalLight>(null);
  const sky = useRef<HemisphereLight>(null);

  useFrame((state, frameDt) => {
    const dt = Math.min(frameDt, 0.05);
    // An older iPad that can't keep up draws fewer pixels.
    const p = pacer.current;
    if (w.toy && w.toy.drawn > 30) {
      p.frame += (dt - p.frame) * 0.05;
      p.slowS = p.frame > 1 / 40 ? p.slowS + dt : 0;
      if (p.slowS > 1.5 && state.viewport.dpr > 1) {
        p.slowS = 0;
        onSlow(state.viewport.dpr);
      }
    }
    const was = game.getState();
    // Nothing moves until she is in the bath.
    if (w.toy && w.toy.drawn > 1) was.step(dt);
    const s = game.getState();
    const play = s.isPaused ? 0 : dt;
    stepWorld(w, s, was, play, soundRef.current, calmRef.current);
    stepRoom(w, s, play, soundRef.current);
    lightUp(w, s, state, sun.current, sky.current, dt);
    if (calmRef.current && w.view.openS > 0) {
      // No sweeping in: straight to the ship.
      Object.assign(w.view, { openS: 0, look: 0, dist: 80 });
    }
    aim(w, s, state, dt, panelPx.current);
    if (w.toy) {
      w.toy.drawn += 1;
      if (w.toy.drawn === 2) readyRef.current(w.toy.spec.id);
    }
  });

  useEffect(() => {
    if (!infoRef) return;
    infoRef.current = () => {
      const { gl, camera, size } = get();
      const onScreen = (at: Vector3): [number, number] => {
        const p = at.clone().project(camera);
        return [((p.x + 1) / 2) * size.width, ((1 - p.y) / 2) * size.height];
      };
      return {
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        isReady: (w.toy?.drawn ?? 0) > 2,
        shipAt: onScreen(w.centre),
        spotOf: (id) => {
          const at = id === "duck" ? w.duck.position : w.room.where(id);
          return at && onScreen(at);
        },
      };
    };
    return () => {
      infoRef.current = null;
    };
  }, [infoRef, get, w]);

  return (
    <>
      <primitive object={w.root} dispose={null} />
      <hemisphereLight ref={sky} args={[0xffffff, 0x9fc9cc, 1.25]} />
      <directionalLight
        ref={sun}
        position={[34, 92, 58]}
        intensity={2.5}
        color={0xfff1dc}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-72}
        shadow-camera-right={72}
        shadow-camera-top={62}
        shadow-camera-bottom={-62}
        shadow-camera-near={20}
        shadow-camera-far={230}
        shadow-bias={-0.0006}
        shadow-normalBias={0.12}
      />
    </>
  );
}

function createWorld() {
  const uniforms = createWaterUniforms();
  const cut: CutUniforms = {
    uCutDir: { value: new Vector2(0, 1) },
    uCut: { value: 0 },
  };
  const root = new Group();
  root.name = "bath";
  const tub = createTub(uniforms, cut);
  const taps = createTaps(uniforms);
  const room = new Bathroom(uniforms);
  const { ring, plug } = createPlug(uniforms);
  const duck = createDuck(uniforms);
  const hat = createCaptainHat(uniforms);
  duck.add(hat);
  const ice = createIceCube(uniforms);
  const ship = new Group();
  ship.name = "bath-ship";
  const water = new BathWater();
  const waterMaterial = createWaterMaterial(water, uniforms);
  const surface = new Mesh(createWaterGeometry(), waterMaterial);
  surface.name = "bath-water";
  surface.renderOrder = 5;
  surface.frustumCulled = false;

  const ball = new SphereGeometry(1, 14, 10);
  const speck = (color: number, opacity: number) =>
    new MeshStandardMaterial({
      color,
      roughness: 0.08,
      metalness: 0,
      transparent: true,
      opacity,
      depthWrite: false,
    });
  const bubbles = new InstancedMesh(ball, speck(0xeaffff, 0.6), BUBBLES);
  const drops = new InstancedMesh(ball, speck(0xd8f7fb, 0.85), DROPS);
  const suds = new MeshStandardMaterial({ color: 0xffffff, roughness: 0.16 });
  addWaterLook(suds, uniforms);
  const foam = new InstancedMesh(new SphereGeometry(1, 18, 12), suds, FOAM);
  for (const m of [bubbles, drops, foam]) m.frustumCulled = false;
  foam.receiveShadow = true;
  bubbles.renderOrder = 4;
  drops.renderOrder = 6;

  root.add(tub, taps, room.root, ring, plug, duck, ice, ship, surface);
  root.add(bubbles, drops, foam);
  return {
    root,
    room,
    tub,
    hat,
    uniforms,
    cut,
    ship,
    duck,
    ice,
    plug,
    water,
    waterMaterial,
    surface,
    bubbles: { mesh: bubbles, list: specks(BUBBLES), next: 0, due: 0 },
    drops: { mesh: drops, list: specks(DROPS), next: 0 },
    foam: { mesh: foam, list: foamClumps() },
    pokes: [] as Mesh[],
    toy: null as Toy | null,
    frame: createFrame(),
    poses: [] as BodyPose[],
    /** Her middle on the stage (cm), eased for the camera. */
    centre: new Vector3(),
    follow: new Vector3(),
    /** How far apart her halves are, up and down (cm). */
    spread: 0,
    /** A spring for a poke or a bump: roll (rad) and heave (cm). */
    wobble: { roll: 0, rollV: 0, y: 0, yV: 0 },
    duckHop: 0,
    lastWater: 0,
    splashed: false,
    dropped: false,
    view: {
      az: 0.36,
      el: 0.3,
      zoom: 1,
      dist: 240,
      lift: 0,
      isAuto: true,
      isLooking: false,
      /** 0 at the ship to 1 the whole bathroom. */
      look: 1,
      /** A look at the whole bathroom first (s). */
      openS: 1.5,
    },
    day: 1,
  };
}
type World = ReturnType<typeof createWorld>;

function disposeWorld(w: World): void {
  clearPokes(w);
  w.room.dispose();
  disposeProps(w.root);
  for (const m of [w.bubbles.mesh, w.drops.mesh, w.foam.mesh]) m.dispose();
}

/** Bubble bath: heaps of suds along the back and in the far corners. */
function foamClumps(): { x: number; z: number; y: number; r: number }[] {
  const random = seeded(4711);
  const heaps = [
    [46, -20, 11],
    [33, -26, 8],
    [54, -4, 8],
    [-30, -26, 9],
    [-14, -28, 6],
    [-52, 15, 7],
    [52, 17, 6],
    [8, -29, 5],
  ];
  const out: { x: number; z: number; y: number; r: number }[] = [];
  while (out.length < FOAM) {
    const [hx, hz, hr] = heaps[Math.floor(random() * heaps.length)];
    const a = random() * Math.PI * 2;
    const d = Math.sqrt(random()) * hr;
    const x = hx + Math.cos(a) * d * 1.25;
    const z = hz + Math.sin(a) * d * 0.7;
    const r = 0.7 + random() * 1.9 * (1 - (d / hr) * 0.6);
    if (!isInTub(x, z, r)) continue;
    out.push({ x, z, r, y: (1 - d / hr) * hr * 0.32 * random() });
  }
  return out;
}

const HOLE = {
  geometry: new CircleGeometry(1, 22),
  rim: new CircleGeometry(1.28, 22),
};

function clearPokes(w: World): void {
  for (const m of w.pokes) {
    m.removeFromParent();
    m.traverse((o) => {
      const mat = (o as Mesh).material;
      if (mat && !Array.isArray(mat)) mat.dispose();
    });
  }
  w.pokes.length = 0;
}

/** Where the last tap landed on her and which way her side faces there. */
const poked = { at: new Vector3(), normal: new Vector3(0, 0, 1) };

function drawPokes(w: World, s: BathState): void {
  if (s.pokes.length === 0) {
    clearPokes(w);
    return;
  }
  if (!w.toy || s.pokes.length <= w.pokes.length) return;
  const r = w.toy.spec.loa * POKE_RADIUS_SHARE;
  const hole = new Mesh(
    HOLE.geometry,
    new MeshBasicMaterial({
      color: 0x0b1013,
      polygonOffset: true,
      polygonOffsetFactor: -8,
      polygonOffsetUnits: -8,
    })
  );
  const rim = new Mesh(
    HOLE.rim,
    new MeshBasicMaterial({
      color: 0xffffff,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    })
  );
  rim.position.z = -0.02;
  hole.add(rim);
  hole.scale.setScalar(r);
  hole.position.copy(poked.at).addScaledVector(poked.normal, r * 0.12);
  hole.lookAt(poked.at.clone().addScaledVector(poked.normal, 10));
  w.toy.whole.handles.whole.add(hole);
  // (`lookAt` aims in the world: put its turn back into her own frame.)
  hole.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), poked.normal);
  w.pokes.push(hole);
}

const ray = new Raycaster();
const ndc = new Vector2();
const hitAt = new Vector3();

function tap(
  w: World,
  game: BathStore,
  { camera, gl }: RootState,
  e: PointerEvent,
  sound: (s: BathSound, level?: number) => void,
  onSurprise: (id: SurpriseId) => void
): void {
  const box = gl.domElement.getBoundingClientRect();
  ndc.set(
    ((e.clientX - box.left) / box.width) * 2 - 1,
    1 - ((e.clientY - box.top) / box.height) * 2
  );
  ray.setFromCamera(ndc, camera);
  const s = game.getState();
  const link = linkOf(w, sound);
  const isPoking = s.phase === "poke";
  if (!isPoking && w.room.popSoap(ray.ray, Infinity, link)) return;
  const duckHit = ray.intersectObject(w.duck, true)[0];
  const root = w.toy?.split?.handles.root.visible
    ? w.toy.split.handles.root
    : w.toy?.whole.handles.root;
  const shipHit =
    root && w.ship.visible
      ? ray
          .intersectObject(root, true)
          .find(
            (h) =>
              h.face &&
              !(h.object as Mesh & { isLine?: boolean }).isLine &&
              isShown(h.object)
          )
      : undefined;
  const far = Math.min(
    duckHit?.distance ?? Infinity,
    shipHit?.distance ?? Infinity
  );
  if (!isPoking) {
    // Not through the tub: but its near side is cut away to see in.
    const { uCut, uCutDir } = w.cut;
    const tubHit = ray
      .intersectObject(w.tub, true)
      .find(
        ({ point: p }) =>
          uCut.value < 0.5 || p.x * uCutDir.value.x + p.z * uCutDir.value.y < 0
      );
    const id = w.room.under(ray, Math.min(far, tubHit?.distance ?? Infinity));
    if (id) {
      w.room.tap(id, roomNow(w, s), link);
      onSurprise(id);
      return;
    }
  }
  if (duckHit && (!shipHit || duckHit.distance < shipHit.distance)) {
    if (w.duckHop <= 0) w.duckHop = 0.7;
    sound("squeak");
    if (!isPoking) onSurprise("duck");
    return;
  }
  if (shipHit?.face && w.toy) {
    const side = shipHit.point.z >= w.centre.z ? 1 : -1;
    w.wobble.rollV += side * -0.9;
    w.wobble.yV -= 6;
    if (s.phase === "poke") {
      const whole = w.toy.whole.handles.whole;
      poked.at.copy(whole.worldToLocal(shipHit.point.clone()));
      // Her side's own way, straight out: a hole faces across her.
      poked.normal.copy(shipHit.face.normal);
      if (
        Math.abs(poked.normal.y) > 0.85 ||
        (shipHit.object as Mesh).type === "InstancedMesh"
      )
        poked.normal.set(0, 0, Math.sign(poked.at.z) || 1);
      s.poke({ x: poked.at.x, y: -poked.at.z, z: poked.at.y });
      if (game.getState().pokes.length > s.pokes.length) {
        sound("pop");
        for (let i = 0; i < 8; i += 1) bubble(w, shipHit.point, 1.4);
      }
    } else sound("tock");
    return;
  }
  // The water itself.
  const { origin, direction } = ray.ray;
  if (direction.y < 0 && s.phase !== "empty") {
    hitAt
      .copy(direction)
      .multiplyScalar((s.level - origin.y) / direction.y)
      .add(origin);
    if (isInTub(hitAt.x, hitAt.z, 1)) {
      w.water.ring(hitAt.x, hitAt.z, 1.5);
      splash(w, hitAt.x, s.level, hitAt.z, 10, 16);
      sound("plip");
    }
  }
}

/** What the bathroom can do to the bath. */
function linkOf(w: World, sound: BathroomLink["sound"]): BathroomLink {
  return {
    sound,
    splash: (x, y, z, n, speed) => splash(w, x, y, z, n, speed),
    bubble: (at, spread) => bubble(w, at, spread),
    ring: (x, z, height) => w.water.ring(x, z, height),
    drop: (at, v) => {
      const d = w.drops.list[w.drops.next];
      w.drops.next = (w.drops.next + 1) % DROPS;
      d.p.copy(at);
      d.v.copy(v);
      d.r = 0.4 + Math.random() * 0.35;
      d.life = 2;
    },
  };
}

function roomNow(w: World, s: BathState): BathroomNow {
  return {
    time: w.water.time,
    level: s.level,
    isFilling: s.phase === "filling",
    isBusy: s.phase === "coming" || s.phase === "sinking",
    filament: s.filament,
    ship: w.centre,
    duck: w.duck.position,
    day: w.day,
  };
}

function stepRoom(
  w: World,
  s: BathState,
  dt: number,
  sound: BathroomLink["sound"]
): void {
  w.room.step(dt, roomNow(w, s), linkOf(w, sound));
}

function isShown(o: Object3D): boolean {
  for (let p: Object3D | null = o; p; p = p.parent)
    if (!p.visible) return false;
  return true;
}

function splash(
  w: World,
  x: number,
  y: number,
  z: number,
  n: number,
  speed: number
): void {
  for (let i = 0; i < n; i += 1) {
    const d = w.drops.list[w.drops.next];
    w.drops.next = (w.drops.next + 1) % DROPS;
    const a = Math.random() * Math.PI * 2;
    const out = speed * (0.15 + Math.random() * 0.4);
    d.p.set(x + Math.cos(a) * 1.2, y + 0.4, z + Math.sin(a) * 1.2);
    d.v.set(
      Math.cos(a) * out,
      speed * (0.6 + Math.random() * 0.8),
      Math.sin(a) * out
    );
    d.r = 0.22 + Math.random() * 0.42;
    d.life = 2;
  }
}

function bubble(w: World, at: Vector3, spread: number): void {
  const b = w.bubbles.list[w.bubbles.next];
  w.bubbles.next = (w.bubbles.next + 1) % BUBBLES;
  const r = () => (Math.random() - 0.5) * 2 * spread;
  b.p.set(at.x + r(), at.y + r() * 0.5, at.z + r());
  b.v.set(r() * 0.6, 7 + Math.random() * 7, r() * 0.6);
  b.r = 0.16 + Math.random() * Math.random() * 0.75;
  b.life = 8;
}

const m4 = new Matrix4();
const local = new Vector3();

/** One frame of everything in the bath. */
function stepWorld(
  w: World,
  s: BathState,
  was: BathState,
  dt: number,
  sound: (s: BathSound, level?: number) => void,
  isCalm: boolean
): void {
  const { water, toy } = w;
  water.step(dt);
  w.uniforms.uTime.value = water.time;
  w.uniforms.uLevel.value = s.level;
  w.waterMaterial.uniforms.uTime.value = water.time;
  w.waterMaterial.uniforms.uSlosh.value = water.slosh;
  const half = tubHalf(s.level);
  w.surface.scale.set(half.l, 1, half.w);
  w.surface.position.y = s.level;
  w.surface.visible = s.level > -TUB.depth + 0.4;

  // The plug: out while the bath empties, back in to fill it.
  const isOut = s.phase === "draining" || s.phase === "empty";
  const plugY = -TUB.depth + 0.1 + (isOut ? 16 : 0);
  w.plug.position.y = toward(w.plug.position.y, plugY, 5, dt);
  w.plug.position.x = toward(
    w.plug.position.x,
    PLUG.x - (isOut ? 9 : 0),
    5,
    dt
  );
  if (s.phase !== was.phase) {
    if (s.phase === "draining") {
      sound("plug");
      sound("drain");
    } else if (s.phase === "filling") sound("fill");
    else if (s.phase === "coming") {
      w.splashed = false;
      w.lastWater = 0;
      w.view.isAuto = true;
      if (s.trouble === "duck" || s.trouble === "splash") sound("squeak");
    } else if (s.phase === "sinking")
      sound(
        s.trouble === "ice"
          ? "scrape"
          : s.trouble === "duck"
            ? "bonk"
            : s.trouble === "splash"
              ? "crash"
              : "hiss"
      );
    else if (s.phase === "float" && was.phase !== "poke") w.dropped = false;
  }
  for (let i = was.said; i < s.said; i += 1) {
    const kind = s.beats[i]?.sound;
    if (kind) sound(kind);
    if (kind === "snap") {
      splash(w, w.centre.x, 0, w.centre.z, 34, 34);
      water.ring(w.centre.x, w.centre.z, 2.4);
      w.room.startle();
    }
    if (kind === "clunk")
      for (let k = 0; k < 24; k += 1) bubble(w, w.centre, 7);
  }

  stepTrouble(w, s, dt, sound);
  if (s.phase === "sinking" && s.clock > 2 && Math.random() < dt * 0.7)
    sound("glug");

  // The ship.
  if (toy) {
    w.ship.visible = s.phase !== "filling";
    // She falls in from just over the water.
    const fall = s.sinceDrop < DROP.s ? 1 - (s.sinceDrop / DROP.s) ** 2 : 0;
    if (s.phase === "filling") w.dropped = false;
    if (
      !w.dropped &&
      s.sinceDrop >= DROP.s &&
      s.phase === "float" &&
      toy.drawn > 1
    ) {
      w.dropped = true;
      splash(w, 6, 0, 0, 24, 26);
      splash(w, -8, 0, 0, 20, 24);
      water.ring(8, 0, 1.7);
      water.ring(-8, 0, 1.7);
      w.wobble.yV = -20;
      w.wobble.rollV = 1.1;
      sound("plop");
    }
    const wob = w.wobble;
    wob.rollV += (-34 * wob.roll - 2.6 * wob.rollV) * dt;
    wob.roll += wob.rollV * dt;
    wob.yV += (-52 * wob.y - 4.2 * wob.yV) * dt;
    wob.y += wob.yV * dt;

    const { track, pace } = s;
    const isRun = track !== null && pace !== null && s.phase !== "coming";
    let bodies: readonly BodyPose[] = [toy.rest];
    let rate = 0;
    if (track && pace && track.frames.length > 0) {
      const t = isRun ? pace.simAt(s.clock) : track.frames[0].t;
      const f = sampleTrackInto(track, t, w.frame);
      bodies = keepInTub(f.bodies, toy.spec.loa, w.poses);
      onTheFloor(bodies, toy.spec, track.breakX ?? 0, -toy.spec.loa);
      const full = track.frames[track.frames.length - 1].waterAboardT;
      if (s.phase === "sinking" && dt > 0 && full > 0)
        rate = Math.max(0, f.waterAboardT - w.lastWater) / full / dt;
      w.lastWater = f.waterAboardT;
    }
    const mid = middle(bodies, toy, local);
    const depth = -toy.spec.draught + toy.spec.depth / 2;
    // How much she still rides the top of the water (1) or is in it (0).
    const afloat = 1 - smooth(1, 6, depth * toy.k - mid.y);
    const lift =
      water.heightAt(mid.x, mid.z) * 0.8 * afloat +
      wob.y * (0.3 + 0.7 * afloat);
    const lean =
      wob.roll +
      afloat *
        0.03 *
        (water.heightAt(mid.x, mid.z + 3) - water.heightAt(mid.x, mid.z - 3));
    const y =
      fall * DROP.from +
      lift +
      // As the bath empties she goes down with it, until she sits on it.
      Math.max(s.level, -TUB.depth - keelY(bodies, toy)) *
        (s.level < 0 ? 1 : 0);
    w.ship.position.y = y;
    w.ship.rotation.x = isCalm ? 0 : lean;
    const isTwo = bodies.length > 1 && toy.split !== null;
    toy.whole.handles.root.visible = !isTwo;
    if (toy.split) toy.split.handles.root.visible = isTwo;
    if (isTwo && toy.split) {
      for (const b of bodies)
        if (b.part !== "whole") applyBodyPose(toy.split.handles[b.part], b);
    } else applyBodyPose(toy.whole.handles.whole, bodies[0]);
    w.centre.set(mid.x, mid.y + y, mid.z);
    w.spread = isTwo ? Math.abs(bodies[0].z - bodies[1].z) * toy.k : 0;

    // Air coming out of her as the water goes in.
    if (s.phase === "sinking") {
      const under = afloat < 0.6;
      w.bubbles.due += dt * (6 + Math.min(150, rate * 900) + (under ? 26 : 0));
      while (w.bubbles.due > 1) {
        w.bubbles.due -= 1;
        const b = bodies[Math.floor(Math.random() * bodies.length)];
        const { stations, beam, depth: tall } = toy.spec;
        const lo = b.part === "bow" ? 0 : stations[0].x;
        const hi = b.part === "stern" ? 0 : stations[stations.length - 1].x;
        local.set(
          lo + (hi - lo) * Math.random(),
          tall * (0.2 + Math.random() * 0.8),
          (Math.random() - 0.5) * beam * 1.05
        );
        const g =
          b.part === "whole" || !toy.split
            ? toy.whole.handles.whole
            : toy.split.handles[b.part];
        g.updateWorldMatrix(true, false);
        g.localToWorld(local);
        if (local.y < s.level - 0.5) bubble(w, local, 0.5);
      }
    }
  }

  stepSpecks(w, s, dt);
}

/** Her middle on the stage (cm), before the water lifts her. */
function middle(bodies: readonly BodyPose[], toy: Toy, out: Vector3): Vector3 {
  let x = 0;
  let y = 0;
  let z = 0;
  const { loa, depth } = toy.spec;
  for (const b of bodies) {
    const at = b.part === "whole" ? 0 : b.part === "bow" ? 0.25 : -0.25;
    const f = at * loa * Math.cos(b.pitch);
    x += b.x + f * Math.cos(b.yaw);
    y += b.y + f * Math.sin(b.yaw);
    z +=
      b.z -
      at * loa * Math.sin(b.pitch) +
      (depth / 2) * Math.cos(b.roll) * Math.cos(b.pitch);
  }
  const s = toy.k / bodies.length;
  return out.set(x * s, z * s, -y * s);
}

/** Her keel's height in the full bath (cm), sat level. */
function keelY(bodies: readonly BodyPose[], toy: Toy): number {
  let low = 0;
  for (const b of bodies) low = Math.min(low, b.z);
  return Math.max(-TUB.depth, low * toy.k);
}

/** The ice cube, the duck and their waves. */
function stepTrouble(
  w: World,
  s: BathState,
  dt: number,
  sound: (s: BathSound, level?: number) => void
): void {
  const { duck, ice, water, toy } = w;
  const side = toy ? (toy.spec.beam / 2) * toy.k : 2;
  const t = s.clock;
  const isOn = (k: BathState["trouble"]) =>
    s.trouble === k &&
    (s.phase === "coming" || s.phase === "sinking" || s.phase === "done");

  // The ice cube slides down her starboard side (the near one) and off.
  ice.visible = isOn("ice") || (s.trouble === "ice" && ice.visible);
  if (isOn("ice")) {
    const from = -COMING_S.ice;
    const u = smooth(from, 0, t);
    const past = Math.max(0, t);
    const x = 58 - (58 - 10.5) * u - 21 * (1 - Math.exp(-past * 0.4));
    const out = side + 2.4;
    const z = out + (1 - u) * 14 + 13 * smooth(1.4, 7, past);
    const melt = 1 - 0.35 * smooth(4, 45, past);
    ice.scale.setScalar(melt);
    ice.position.set(x, s.level - 0.5 + water.heightAt(x, z), z);
    ice.rotation.set(
      0.12 * Math.sin(water.time * 1.7),
      water.time * 0.25,
      0.1 * Math.cos(water.time * 1.3)
    );
  } else if (ice.visible && s.level < 0) {
    ice.position.y = Math.max(-TUB.depth + 2, s.level - 0.5);
  }

  // The duck: watching from the end of the bath, or up to something.
  const home = { x: 17, z: -21, yaw: -Math.PI * 0.68 };
  let x = home.x + 1.6 * Math.sin(water.time * 0.31);
  let z = home.z + 1.2 * Math.cos(water.time * 0.23);
  let yaw = home.yaw + 0.16 * Math.sin(water.time * 0.4);
  let y = Math.max(s.level, -TUB.depth + 1.5) + water.heightAt(x, z) * 0.9;
  let pitch = 0.05 * Math.sin(water.time * 1.4);
  if (isOn("duck")) {
    const reach = side + 6.1;
    const u = clamp((t + COMING_S.duck) / COMING_S.duck, 0, 1);
    const turn = smooth(0, 0.42, u);
    // Back for a run-up, then straight at her middle.
    const run = u < 0.55 ? 0 : ((u - 0.55) / 0.45) ** 2.2;
    const back = Math.max(0, t);
    const gone = smooth(0.15, 5, back);
    const startZ = 24;
    x = home.x + (3.5 - home.x) * turn + (home.x - 3.5) * smooth(3.2, 9, back);
    z =
      home.z +
      (startZ - home.z) * turn -
      (startZ - reach) * run +
      (home.z + 2 - reach) * gone;
    yaw = home.yaw + (Math.PI / 2 - home.yaw) * turn;
    yaw += (home.yaw - Math.PI / 2) * smooth(3, 8, back);
    y = s.level + water.heightAt(x, z) * 0.9;
    pitch =
      -0.16 * run * (1 - gone) +
      0.35 * Math.exp(-back * 3) * Math.sin(back * 14) * (back > 0 ? 1 : 0);
    if (run > 0 && back === 0 && Math.random() < dt * 14)
      splash(w, x, s.level, z + 4.5, 2, 9);
  }
  if (isOn("splash")) {
    // Up on the back rim, a wiggle, then the cannonball.
    const rim = { x: 2, y: TUB.rim + 2.2, z: -TUB.halfW - 2.5 };
    const land = { x: 2, z: -21 };
    const u = clamp((t + COMING_S.splash) / COMING_S.splash, 0, 1);
    const leapS = 0.95;
    const hit = -0.42;
    const v = clamp((t - (hit - leapS)) / leapS, 0, 1);
    if (t < hit - leapS || u <= 0) {
      const hop = smooth(0, 0.3, u);
      x = home.x + (rim.x - home.x) * hop;
      z = home.z + (rim.z - home.z) * hop;
      y = s.level + (rim.y - s.level) * hop + 17 * Math.sin(hop * Math.PI);
      yaw = home.yaw + (-Math.PI / 2 - home.yaw) * hop;
      pitch = hop >= 1 ? 0.14 * Math.sin(water.time * 17) : 0;
    } else if (v < 1) {
      x = rim.x;
      z = rim.z + (land.z - rim.z) * v;
      y = rim.y * (1 - v) + 24 * v * (1 - v) + s.level * v;
      yaw = -Math.PI / 2;
      pitch = -v * Math.PI * 2;
    } else {
      const after = t - hit;
      x = land.x + (home.x - land.x) * smooth(2.5, 11, after);
      z = land.z + (home.z - land.z) * smooth(5, 12, after);
      yaw = -Math.PI / 2 + (home.yaw + Math.PI / 2) * smooth(2, 7, after);
      y =
        s.level +
        water.heightAt(x, z) * 0.8 -
        7 * Math.exp(-after * 1.8) * Math.abs(Math.cos(after * 3));
      if (!w.splashed) {
        w.splashed = true;
        splash(w, land.x, 0, land.z, 90, 46);
        water.ring(land.x, land.z, 4);
        water.startSlosh(3.4);
        sound("dive");
        w.room.startle();
      }
    }
    // Its wave: up from where it landed, under her at 0 s, on to the wall.
    const from = t - hit;
    water.wave.x = land.z + 4 + from * 40;
    water.wave.y =
      from > 0 ? 10.5 * smooth(0, 0.3, from) * (1 - smooth(0.7, 1.7, from)) : 0;
  } else water.wave.y = 0;
  if (w.duckHop > 0) {
    w.duckHop = Math.max(0, w.duckHop - dt);
    const u = 1 - w.duckHop / 0.7;
    y += 6 * Math.sin(u * Math.PI);
    pitch += 0.5 * Math.sin(u * Math.PI * 2);
    if (w.duckHop === 0) {
      water.ring(x, z, 1.4);
      splash(w, x, s.level, z, 8, 13);
    }
  }
  duck.position.set(x, y, z);
  duck.rotation.set(0, yaw, pitch, "YZX");
}

function stepSpecks(w: World, s: BathState, dt: number): void {
  const { water } = w;
  const b = w.bubbles;
  b.list.forEach((p, i) => {
    if (p.life > 0) {
      p.life -= dt;
      p.p.x += (p.v.x + Math.sin(water.time * 5 + i) * 1.3) * dt;
      p.p.z += p.v.z * dt;
      p.p.y += p.v.y * dt;
      const top = s.level + water.heightAt(p.p.x, p.p.z);
      if (p.p.y > top) {
        p.life = 0;
        if (p.r > 0.62) water.ring(p.p.x, p.p.z, 0.5);
      }
    }
    m4.makeScale(p.r, p.r, p.r);
    if (p.life > 0) m4.setPosition(p.p);
    else m4.makeScale(0, 0, 0);
    b.mesh.setMatrixAt(i, m4);
  });
  b.mesh.instanceMatrix.needsUpdate = true;
  const d = w.drops;
  d.list.forEach((p, i) => {
    if (p.life > 0) {
      p.life -= dt;
      p.v.y -= 95 * dt;
      p.p.addScaledVector(p.v, dt);
      const floor = Math.abs(p.p.x) < 68 ? s.level : FLOOR_Y;
      if (p.v.y < 0 && p.p.y < floor) p.life = 0;
    }
    // Longer the faster it falls.
    const tall = p.r * (1 + Math.min(1.8, Math.max(0, -p.v.y) / 40));
    if (p.life > 0) m4.makeScale(p.r, tall, p.r).setPosition(p.p);
    else m4.makeScale(0, 0, 0);
    d.mesh.setMatrixAt(i, m4);
  });
  d.mesh.instanceMatrix.needsUpdate = true;
  const half = tubHalf(s.level);
  const low = -TUB.depth;
  w.foam.list.forEach((p, i) => {
    const x = (p.x * half.l) / TUB.halfL;
    const z = (p.z * half.w) / TUB.halfW;
    m4.makeScale(p.r, p.r, p.r);
    m4.setPosition(
      x,
      Math.max(low + p.r * 0.5, s.level + water.heightAt(x, z)) + p.y,
      z
    );
    w.foam.mesh.setMatrixAt(i, m4);
  });
  w.foam.mesh.instanceMatrix.needsUpdate = true;
}

const LAMP = new Color(0xffffff);
const MOON = new Color(0x5878e0);

/** The lamps: on, or low for glow in the dark. */
function lightUp(
  w: World,
  s: BathState,
  { scene }: RootState,
  sun: DirectionalLight | null,
  sky: HemisphereLight | null,
  dt: number
): void {
  const { lamp } = w.room;
  const isDark = lamp ? lamp === "off" : filamentOf(s.filament).look === "glow";
  w.day = toward(w.day, isDark ? 0 : 1, 3, dt);
  w.uniforms.uDay.value = w.day;
  if (sun) sun.intensity = 0.08 + 1.9 * w.day;
  if (sky) {
    sky.intensity = 0.42 + 0.29 * w.day;
    // Moonlight, with the lamp off.
    sky.color.copy(MOON).lerp(LAMP, w.day);
  }
  scene.environmentIntensity = 0.06 + 0.42 * w.day;
}

const target = new Vector3();
/** The middle of the bathroom, looked at from far enough to see it all. */
const WHOLE = new Vector3(26, 22, -6);

/** The camera: around her, over the water while she floats and under it as
 *  she goes down, wherever a finger has not taken it. */
function aim(
  w: World,
  s: BathState,
  { camera, size }: RootState,
  dt: number,
  panelPx: number
): void {
  if (!(camera instanceof PerspectiveCamera)) return;
  const { view } = w;
  const deep = smooth(-4, -15, w.centre.y);
  if ((w.toy?.drawn ?? 0) > 2) view.openS = Math.max(0, view.openS - dt);
  const isWhole = view.isLooking || view.openS > 0;
  if (view.isAuto) {
    const isDown =
      s.phase === "sinking" || s.phase === "done" || s.phase === "draining";
    const el = isDown ? 0.32 - 0.06 * deep : s.phase === "empty" ? 0.5 : 0.3;
    // The duck comes from this side: looked at from her quarter, so the
    // bump shows.
    const isDuck =
      s.trouble === "duck" &&
      (s.phase === "coming" || (s.phase === "sinking" && s.clock < 3));
    const az = isDuck ? 1.02 : isDown ? 0.3 + 0.25 * deep : 0.36;
    view.el = toward(view.el, isWhole ? 0.2 : el, 1.1, dt);
    view.az = toward(view.az, isWhole ? 0.3 : az, 0.9, dt);
  }
  view.look = toward(view.look, isWhole ? 1 : 0, 2, dt);
  // As close as shows the whole of her, however the screen is held.
  // Room for the duck's leap and its wave.
  const isWide =
    s.trouble === "splash" &&
    (s.phase === "coming" || (s.phase === "sinking" && s.clock < 2));
  // A sailing ship's masts and bowsprit need more room than a liner.
  const masts = Math.max(0, (w.toy?.tall ?? 0) - 11);
  view.lift = toward(
    view.lift,
    (isWide ? 7 : 0) + masts * 0.4 + w.spread * 0.2,
    1.8,
    dt
  );
  const tanY = Math.tan((camera.fov * Math.PI) / 360);
  const free = Math.max(0.4, 1 - panelPx / size.height);
  const half = Math.max(
    // A wide screen has room for a little more of the bathroom.
    camera.aspect > 1 ? 21 : 17.5,
    Math.min(26, w.toy?.half ?? 0) + 1.5
  );
  const dist = Math.max(
    half / (tanY * camera.aspect),
    (15 + masts * 0.45) / (tanY * free)
  );
  // The whole bathroom: from the porthole to the toilet, as far as a tall
  // screen allows.
  const whole = Math.min(
    640,
    Math.max(112 / (tanY * camera.aspect), 72 / (tanY * free))
  );
  const near = Math.min(230, dist) * (1 + w.spread / 24) * (isWide ? 1.35 : 1);
  view.dist = toward(
    view.dist,
    (near + (whole - near) * view.look) * view.zoom,
    2.4,
    dt
  );
  w.follow.lerp(w.centre, 1 - Math.exp(-3.2 * dt));
  target.set(
    w.follow.x,
    Math.min(3, w.follow.y + 1) + view.lift,
    w.follow.z * 0.6
  );
  target.lerp(WHOLE, view.look);
  const c = Math.cos(view.el);
  camera.position.set(
    target.x + Math.sin(view.az) * c * view.dist,
    target.y + Math.sin(view.el) * view.dist,
    target.z + Math.cos(view.az) * c * view.dist
  );
  // Never under the bathroom floor.
  camera.position.y = Math.max(-42, camera.position.y);
  camera.lookAt(target);
  w.room.back.visible = camera.position.z > -38;
  w.room.right.visible = camera.position.x < 195;
  // Her place is the free part of the screen, over the buttons.
  camera.setViewOffset(
    size.width,
    size.height,
    0,
    Math.round(panelPx / 2),
    size.width,
    size.height
  );
  w.cut.uCutDir.value.set(Math.sin(view.az), Math.cos(view.az));
  w.cut.uCut.value = 1 - smooth(0.5, 0.7, view.el);
}
