"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Box3,
  CylinderGeometry,
  DirectionalLight,
  FogExp2,
  Group,
  HemisphereLight,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshLambertMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Quaternion,
  Raycaster,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  CanvasTexture,
  AdditiveBlending,
  TorusGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Object3D,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import {
  createTitanicModel,
  type TitanicModel,
} from "@/components/shipwreck/model/shipModel";
import { getShip } from "@/lib/shipwreck/ships";
import type { ShipId } from "@/lib/shipwreck/ships/types";
import { bigNameOf, type ShipStyle } from "@/lib/shipwreck/style";
import {
  DIVE_AT_S,
  DRAIN_S,
  FLOOR_Y,
  HOLE_R,
  SHIP_FALL_S,
  SHIP_OUT_AT_S,
  step,
  type UnplugEvent,
  type UnplugRun,
} from "@/lib/shipwreck/unplug/run";
import {
  stepStay,
  type Stay,
  type StayEvent,
} from "@/lib/shipwreck/unplug/ends";
import { isHeap, type SeabedVisit } from "@/lib/shipwreck/unplug/finds";
import {
  CRUISE,
  PIPE_R,
  stepRide,
  type Ride,
  type RideEvent,
} from "@/lib/shipwreck/unplug/ride";
import {
  newDrive,
  rampAt,
  stepDrive,
  driveMap,
  type Drive,
  type DriveEvent,
  type Solid,
} from "@/lib/shipwreck/unplug/drive";
import {
  isBurped,
  THROWN_KINDS,
  type ThrownKind,
} from "@/lib/shipwreck/unplug/throwing";
import { hideGeometry } from "../beach/world";
import { duckGeometry } from "../scene/toys/toyGeometry";
import { weedHeap, Zoo, type Creature } from "./creatures";
import { BuggyView } from "./BuggyView";
import { DrainView, newPose } from "./DrainView";
import { EndView } from "./ends/EndView";
import { pictureOf, thrownGeometry } from "./throwables";
import { createWorld, groundAt, smooth, SUN } from "./world";

export const MAX_DUCKS = 60;
/** And of each other thing. */
const MAX_ODD = 24;

/** What the screen and the scene share, outside React. */
export interface UnplugStage {
  run: UnplugRun;
  /** Where we look on the sea bed (radians), and where we are turning to. */
  yaw: number;
  yawTo: number;
  pitch: number;
  pitchTo: number;
  /** Things waiting to be thrown: a place on the screen (0 to 1). */
  throws: [number, number, ThrownKind][];
  /** Everything thrown in this time: the tap gives it all back. */
  kinds: ThrownKind[];
  /** Things thrown in, and gone down the hole. */
  thrown: number;
  gone: number;
  /** The ride down the drain, and how far she is steered (-1 to 1). */
  ride: Ride | null;
  steer: number;
  /** Where the pipe came out, till the flush home. */
  stay: Stay | null;
  /** The buggy on the sea bed (null: we stand and look), where the thumb
   *  pushes (screen ways, -1 to 1), and its turbo. */
  drive: Drive | null;
  wantsDrive: boolean;
  stick: { x: number; y: number };
  isTurbo: boolean;
}

export interface UnplugInfo {
  ready: boolean;
  calls: number;
  triangles: number;
  /** Where a thing on the sea bed is on the screen (px), or null. */
  spotOf(id: string): [number, number] | null;
  /** The same for a thing at the end of the drain. */
  endSpotOf(id: string): [number, number] | null;
}

interface UnplugSceneProps {
  stage: { current: UnplugStage };
  star: ShipId;
  fleet: readonly ShipId[];
  liveries?: Partial<Record<ShipId, string>>;
  styles?: Partial<Record<ShipId, ShipStyle>>;
  visit: SeabedVisit;
  /** Uncovered this visit, and found. */
  opened: readonly string[];
  taken: readonly string[];
  held: string | null;
  /** How often the octopus has run off. */
  escaped: number;
  isReducedMotion: boolean;
  onEvents: (events: UnplugEvent[]) => void;
  onRide: (events: RideEvent[]) => void;
  onStay: (events: StayEvent[]) => void;
  onDrive: (events: DriveEvent[]) => void;
  /** The buggy is right up against a thing. */
  onReach: (id: string) => void;
  onDuckGone: () => void;
  /** The hole did not like that one. */
  onBurp: (kind: ThrownKind) => void;
  /** Pictures of what can be thrown, for the buttons. */
  onPictures: (pictures: Record<ThrownKind, string>) => void;
  onSplash: () => void;
  pickRef: { current: ((u: number, v: number) => string | null) | null };
  infoRef: { current: (() => UnplugInfo) | null };
  onReady: () => void;
}

export default function UnplugScene(props: UnplugSceneProps) {
  const [round, setRound] = useState(0);
  return (
    <Canvas
      key={round}
      shadows="percentage"
      dpr={[1, 1.75]}
      camera={{ fov: 50, near: 0.5, far: 5000, position: [40, 34, 190] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      className="touch-none"
      data-testid="shipwreck-unplug-canvas"
    >
      <Stage {...props} onLost={() => setRound((n) => n + 1)} />
    </Canvas>
  );
}

/** Every ship is drawn about this long, so any of them fits the hole. */
const STAR_L = 100;
const FLEET_L = 74;

interface Afloat {
  root: Group;
  model: TitanicModel;
  draught: number;
  angle: number;
  r: number;
  lean: number;
  /** 0 afloat, 1 sitting on the bottom. */
  aground: number;
  /** How high she stands over the water, drawn `length` long. */
  tall: number;
}

function buildShip(
  id: ShipId,
  length: number,
  quality: "low" | "medium",
  livery?: string,
  style?: ShipStyle
): Omit<Afloat, "angle" | "r" | "lean" | "aground"> {
  const spec = getShip(id);
  const model = createTitanicModel(spec, {
    quality,
    breakX: null,
    livery,
    bigName: bigNameOf(style),
  });
  if (style) model.handles.setStyle(style);
  model.handles.setPower(1);
  const from = spec.stations[0].x;
  const to = spec.stations[spec.stations.length - 1].x;
  const k = length / Math.abs(to - from);
  const inner = new Group();
  inner.scale.setScalar(k);
  inner.position.set((-(from + to) / 2) * k, -spec.draught * k, 0);
  inner.add(model.handles.root);
  const root = new Group();
  root.add(inner);
  root.traverse((o) => {
    if (o instanceof Mesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  root.updateMatrixWorld(true);
  const tall = new Box3().setFromObject(root).max.y;
  return { root, model, draught: spec.draught * k, tall };
}

const DUCK_L = 1.5;
const ODD_L = 1.9;
/** Where the big things float at the end, clear of her and each other. */
const PLACES: readonly (readonly [number, number])[] = [
  [-48, 26],
  [46, 30],
  [-66, 0],
  [68, 6],
  [-26, 44],
  [22, 48],
  [-44, -38],
  [48, -34],
  [-86, 24],
  [88, 30],
  [-14, -46],
  [18, -44],
  [-84, -36],
  [84, -30],
];
interface Duck {
  isOn: boolean;
  x: number;
  y: number;
  z: number;
  vy: number;
  isDown: boolean;
  spin: number;
  kind: ThrownKind;
  /** Come back up once already: once is enough. */
  isBurped: boolean;
  /** Burped up, and which way it flies. */
  vx: number;
  vz: number;
}

/** Balls of a bath chain, `n` of them going up from 0. */
const CHAIN_N = 26;
const CHAIN_GAP = 5.8;

/** The plug: rubber, with a steel ring on top and its chain. */
function buildPlug(bin: { dispose(): void }[]) {
  const rubber = new MeshStandardMaterial({ color: 0xf4f2ec, roughness: 0.5 });
  const steel = new MeshStandardMaterial({
    color: 0xdfe5ea,
    metalness: 0.95,
    roughness: 0.2,
  });
  const orange = new MeshStandardMaterial({ color: 0xf0561c, roughness: 0.4 });
  const group = new Group();
  const add = (g: BufferGeometry, m: MeshStandardMaterial, y: number) => {
    bin.push(g);
    const mesh = new Mesh(g, m);
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  add(
    new LatheGeometry(
      [
        [0, -7],
        [HOLE_R - 3, -7],
        [HOLE_R - 0.6, 0],
        [HOLE_R + 2.4, 0.2],
        [HOLE_R + 2.8, 1.2],
        [HOLE_R + 2.2, 2.2],
        [6, 3.1],
        [0, 3.4],
      ].map(([x, y]) => new Vector2(x, y)),
      56
    ),
    rubber,
    0
  );
  add(new TorusGeometry(2.6, 0.6, 10, 28), steel, 5);
  bin.push(rubber, steel, orange);
  const ballG = new SphereGeometry(1.75, 16, 12);
  const rodG = new CylinderGeometry(0.5, 0.5, CHAIN_GAP, 8);
  bin.push(ballG, rodG);
  const balls = new InstancedMesh(ballG, steel, CHAIN_N);
  const rods = new InstancedMesh(rodG, steel, CHAIN_N);
  balls.frustumCulled = false;
  rods.frustumCulled = false;
  balls.castShadow = true;
  bin.push(balls, rods);
  group.add(balls, rods);
  const top = new Group();
  const ring = new Mesh(new TorusGeometry(6.5, 1.15, 14, 40), steel);
  ring.position.y = 9.5;
  ring.castShadow = true;
  // A buoy keeps the ring up where it can be reached.
  const buoy = new Mesh(new SphereGeometry(5, 28, 18), orange);
  buoy.scale.y = 0.72;
  buoy.castShadow = true;
  bin.push(ring.geometry, buoy.geometry);
  top.add(ring, buoy);
  group.add(top);
  const m = new Matrix4();
  return {
    group,
    top,
    /** The chain from the plug up to `h` over it, swaying a little. */
    hang(h: number, t: number, sway: number) {
      const gap = h / CHAIN_N;
      for (let i = 0; i < CHAIN_N; i += 1) {
        const u = i / CHAIN_N;
        const x = Math.sin(u * 5 + t) * sway * Math.sin(u * Math.PI);
        m.makeTranslation(x, 6 + i * gap, 0);
        balls.setMatrixAt(i, m);
        m.makeScale(1, gap / CHAIN_GAP, 1);
        m.setPosition(x, 6 + (i + 0.5) * gap, 0);
        rods.setMatrixAt(i, m);
      }
      balls.instanceMatrix.needsUpdate = true;
      rods.instanceMatrix.needsUpdate = true;
      top.position.set(0, 6 + h, 0);
    },
  };
}

/** The tap that fills the sea: chrome, with a hot and a cold handle. */
function buildTap(bin: { dispose(): void }[]) {
  const steel = new MeshStandardMaterial({
    color: 0xe6ebef,
    metalness: 0.95,
    roughness: 0.13,
  });
  const red = new MeshStandardMaterial({ color: 0xd63a30, roughness: 0.35 });
  const blue = new MeshStandardMaterial({ color: 0x2f74d8, roughness: 0.35 });
  bin.push(steel, red, blue);
  const root = new Group();
  const add = (
    g: BufferGeometry,
    m: MeshStandardMaterial,
    at: [number, number, number],
    rot: [number, number, number] = [0, 0, 0]
  ) => {
    bin.push(g);
    const mesh = new Mesh(g, m);
    mesh.position.set(...at);
    mesh.rotation.set(...rot);
    root.add(mesh);
    return mesh;
  };
  // The spout's mouth is at the origin, looking down.
  const R = 13;
  add(new CylinderGeometry(R, R, 26, 40, 1, true), steel, [0, 13, 0]);
  add(
    new TorusGeometry(R, 1.9, 14, 44),
    steel,
    [0, 0.4, 0],
    [Math.PI / 2, 0, 0]
  );
  add(
    new TorusGeometry(36, R, 24, 40, Math.PI / 2),
    steel,
    [0, 26, -36],
    [0, -Math.PI / 2, 0]
  );
  add(
    new CylinderGeometry(R, R, 260, 40),
    steel,
    [0, 62, -166],
    [Math.PI / 2, 0, 0]
  );
  const handles = [red, blue].map((m, i) => {
    const x = i ? 34 : -34;
    add(
      new CylinderGeometry(4.5, 4.5, 24, 20),
      steel,
      [x / 1.6, 62, -62],
      [0, 0, Math.PI / 2]
    );
    add(new CylinderGeometry(6.5, 8, 17, 26), steel, [x, 68, -62]);
    const top = new Group();
    top.position.set(x, 80, -62);
    for (let k = 0; k < 2; k += 1) {
      const bar = add(
        new CylinderGeometry(2.6, 2.6, 30, 16),
        steel,
        [0, 0, 0],
        [Math.PI / 2, 0, (k * Math.PI) / 2]
      );
      top.add(bar);
    }
    const cap = add(new SphereGeometry(6, 24, 14), m, [0, 2, 0]);
    top.add(cap);
    root.add(top);
    return top;
  });
  root.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = true;
  });
  const waterG = new CylinderGeometry(10.5, 9, 1, 28, 1, true).translate(
    0,
    -0.5,
    0
  );
  const waterM = new MeshStandardMaterial({
    color: 0x9fe0ea,
    roughness: 0.08,
    transparent: true,
    opacity: 0.72,
    emissive: 0x2a6f80,
    emissiveIntensity: 0.5,
  });
  const uTime = { value: 0 };
  waterM.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vFall;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvFall = vec3(atan(position.z, position.x), (modelMatrix * vec4(position, 1.0)).y, 0.0);"
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nuniform float uTime;\nvarying vec3 vFall;"
      )
      .replace(
        "#include <color_fragment>",
        `{
  float run = vFall.y * 0.05 + uTime * 5.0;
  float s = sin(vFall.x * 9.0 + 1.2 * sin(run)) * 0.5 + 0.5;
  s = mix(s, sin(vFall.x * 23.0 + 2.0 * sin(run * 1.7)) * 0.5 + 0.5, 0.45);
  diffuseColor.rgb = mix(vec3(0.05, 0.42, 0.55), vec3(0.92, 1.0, 1.0), s * s);
  diffuseColor.a = 0.62 + 0.36 * s;
}`
      );
  };
  bin.push(waterG, waterM);
  const stream = new Mesh(waterG, waterM);
  stream.renderOrder = 2;
  root.add(stream);
  return { root, handles, stream, uTime };
}

function sparkTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.2, "rgba(255,250,220,0.75)");
  r.addColorStop(1, "rgba(255,240,190,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = "rgba(255,255,255,0.95)";
  g.fillRect(31, 2, 2, 60);
  g.fillRect(2, 31, 60, 2);
  return new CanvasTexture(c);
}

const SUN_COLOR = 0xfff0d6;
const SKY_COLOR = 0xc3dcf2;
const GROUND_COLOR = 0x6b573f;
const BUBBLES = 260;
const TAP_Y = 92;
/** Where she lies by the chain, and where she comes back to. */
const START = -1.1;
const START_R = 50;
/** Where we stand on the sea bed: over the hole. */
const EYE_Y = FLOOR_Y + 23;

function Stage({
  stage,
  star,
  fleet,
  liveries,
  styles,
  visit,
  opened,
  taken,
  held,
  escaped,
  isReducedMotion,
  onEvents,
  onRide,
  onStay,
  onDrive,
  onReach,
  onDuckGone,
  onBurp,
  onPictures,
  onSplash,
  pickRef,
  infoRef,
  onReady,
  onLost,
}: UnplugSceneProps & { onLost: () => void }) {
  const { scene, camera, gl, size } = useThree();
  const world = useMemo(() => createWorld(), []);
  const parts = useMemo(() => {
    const bin: { dispose(): void }[] = [];
    const plug = buildPlug(bin);
    const tap = buildTap(bin);
    const duckG = duckGeometry("near");
    const duckM = new MeshStandardMaterial({
      vertexColors: true,
      color: 0xffd21c,
      roughness: 0.34,
    });
    const ducks = new InstancedMesh(duckG, duckM, MAX_DUCKS);
    ducks.frustumCulled = false;
    ducks.castShadow = true;
    const oddM = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.32,
    });
    const things = {} as Record<ThrownKind, InstancedMesh>;
    for (const kind of THROWN_KINDS) {
      if (kind === "duck") {
        things.duck = ducks;
        continue;
      }
      const g = thrownGeometry[kind]();
      const mesh = new InstancedMesh(g, oddM, MAX_ODD);
      mesh.frustumCulled = false;
      mesh.castShadow = true;
      mesh.count = 0;
      things[kind] = mesh;
      bin.push(g, mesh);
    }
    bin.push(oddM);
    const bubbleG = new SphereGeometry(1, 10, 7);
    const bubbleM = new MeshStandardMaterial({
      color: 0xe4fbff,
      transparent: true,
      opacity: 0.85,
      roughness: 0.05,
      depthWrite: false,
    });
    // Clear in the middle, bright round the edge.
    bubbleM.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <normal_fragment_maps>",
        "#include <normal_fragment_maps>\ndiffuseColor.a *= 0.16 + 0.84 * pow(clamp(1.0 - abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 1.4);"
      );
    };
    const bubbles = new InstancedMesh(bubbleG, bubbleM, BUBBLES);
    bubbles.frustumCulled = false;
    bubbles.renderOrder = 4;
    const sun = new DirectionalLight(SUN_COLOR, 3.1);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.bias = -0.0006;
    sun.shadow.normalBias = 0.5;
    const box = sun.shadow.camera;
    box.left = box.bottom = -190;
    box.right = box.top = 190;
    box.near = 20;
    box.far = 900;
    const sky = new HemisphereLight(SKY_COLOR, GROUND_COLOR, 1.15);
    const glint = sparkTexture();
    const spark = new Sprite(
      new SpriteMaterial({
        map: glint,
        blending: AdditiveBlending,
        depthTest: false,
        depthWrite: false,
        transparent: true,
      })
    );
    spark.renderOrder = 6;
    bin.push(
      duckG,
      duckM,
      ducks,
      bubbleG,
      bubbleM,
      bubbles,
      glint,
      spark.material,
      sun
    );
    return { bin, plug, tap, duckG, duckM, things, bubbles, sun, sky, spark };
  }, []);

  /** The ships: built here, a frame apart, and posed in the frame loop. */
  const ships = useRef<{ star: Afloat | null; fleet: Afloat[] }>({
    star: null,
    fleet: [],
  });
  const s = useRef({
    t: 0,
    ready: false,
    isUnder: false,
    kick: 0,
    lift: 0,
    heaves: 0,
    shoves: 0,
    into: 0,
    wobble: 0,
    wobbleT: 0,
    starSpin: 0,
    phase: "ready" as UnplugRun["phase"],
    look: new Vector3(0, 6, 0),
    cut: true,
    ducks: [] as Duck[],
    rained: 0,
    burpedAt: 0,
    sparkT: 0,
    foundAt: new Map<string, number>(),
    openAt: new Map<string, number>(),
    octopus: { from: null as Vector3 | null, at: 0, n: 0 },
    splashed: false,
    drain: null as DrainView | null,
    roll: 0,
    end: null as EndView | null,
    buggy: null as BuggyView | null,
    solids: [] as Solid[],
    shake: 0,
    reached: new Map<string, number>(),
    park: { on: false, x: 0, z: 0, yaw: 0 },
  });
  const live = useRef({ visit, opened, taken, held, escaped });
  useEffect(() => {
    live.current = { visit, opened, taken, held, escaped };
    s.current.sparkT = 0;
  }, [visit, opened, taken, held, escaped]);
  const calls = useRef({
    onEvents,
    onRide,
    onStay,
    onDrive,
    onReach,
    onDuckGone,
    onBurp,
    onPictures,
    onSplash,
    onReady,
  });
  useEffect(() => {
    calls.current = {
      onEvents,
      onRide,
      onStay,
      onDrive,
      onReach,
      onDuckGone,
      onBurp,
      onPictures,
      onSplash,
      onReady,
    };
  });

  useEffect(() => {
    const p = parts;
    const drained = s.current;
    const added = [
      world.group,
      p.plug.group,
      p.tap.root,
      ...Object.values(p.things),
      p.bubbles,
      p.sun,
      p.sun.target,
      p.sky,
      p.spark,
    ];
    scene.add(...added);
    scene.fog = new FogExp2(0x9cc6e2, 0.0009);
    const pmrem = new PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    room.dispose();
    scene.environment = env;
    scene.environmentIntensity = 0.45;
    return () => {
      scene.remove(...added);
      scene.fog = null;
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
      world.dispose();
      drained.drain?.dispose();
      drained.end?.dispose();
      drained.buggy?.dispose();
      for (const x of p.bin) x.dispose();
    };
  }, [parts, scene, world, gl]);

  // Paint is chosen before this screen opens and never changes on it.
  const looks = useRef({ liveries, styles });
  useEffect(() => {
    let raf = 0;
    const list = [star, ...fleet];
    const built = ships.current;
    const next = (i: number) => {
      const id = list[i];
      const ship: Afloat = {
        ...buildShip(
          id,
          i ? FLEET_L : STAR_L,
          i ? "low" : "medium",
          looks.current.liveries?.[id],
          looks.current.styles?.[id]
        ),
        angle: i ? 0.5 + i * 2.1 : START,
        r: i ? 142 + i * 13 : START_R,
        lean: i % 2 ? 0.2 : -0.24,
        aground: 0,
      };
      if (i) built.fleet.push(ship);
      else built.star = ship;
      scene.add(ship.root);
      if (i + 1 < list.length) raf = requestAnimationFrame(() => next(i + 1));
    };
    raf = requestAnimationFrame(() => next(0));
    return () => {
      cancelAnimationFrame(raf);
      for (const x of [built.star, ...built.fleet]) {
        if (!x) continue;
        scene.remove(x.root);
        x.model.dispose();
      }
      built.star = null;
      built.fleet = [];
    };
  }, [star, fleet, scene]);

  // This visit's things on the sea bed.
  const bed = useRef(new Map<string, BedThing>());
  useEffect(() => {
    world.lay(visit);
    const zoo = new Zoo();
    const group = new Group();
    const weedG = weedHeap();
    const mudG = hideGeometry("sand");
    const weedM = new MeshLambertMaterial({ vertexColors: true });
    const mudM = new MeshStandardMaterial({
      vertexColors: true,
      color: 0x5f4f3c,
      roughness: 0.5,
    });
    const things = bed.current;
    for (const t of visit.things) {
      const x = Math.cos(t.angle) * t.r;
      const z = Math.sin(t.angle) * t.r;
      const at = new Vector3(x, groundAt(x, z), z);
      const holder = new Group();
      holder.name = t.id;
      holder.position.copy(at);
      holder.rotation.y = Math.atan2(-x, -z) + t.yaw * 0.5;
      const creature = isHeap(t.id) ? null : zoo.make(t.id);
      if (creature) holder.add(creature.root);
      const isWet = WET[t.id];
      if (isWet) {
        const puddle = zoo.puddle(isWet);
        puddle.position.y = 0.55;
        holder.add(puddle);
      }
      let cover: Mesh | null = null;
      if (t.cover === "weed" || t.cover === "mud") {
        const isWeed = t.cover === "weed";
        cover = new Mesh(isWeed ? weedG : mudG, isWeed ? weedM : mudM);
        if (!isWeed) cover.scale.set(20, 32, 20);
        cover.castShadow = true;
        cover.receiveShadow = true;
        cover.position.y = -0.4;
        holder.add(cover);
      }
      group.add(holder);
      things.set(t.id, { holder, creature, cover, at, isBig: t.r > 80 });
    }
    scene.add(group);
    s.current.foundAt.clear();
    s.current.openAt.clear();
    s.current.octopus = { from: null, at: 0, n: 0 };
    return () => {
      scene.remove(group);
      things.clear();
      zoo.dispose();
      weedG.dispose();
      mudG.dispose();
      weedM.dispose();
      mudM.dispose();
    };
  }, [visit, world, scene]);

  useEffect(() => {
    const el = gl.domElement;
    const lost = (e: Event) => {
      e.preventDefault();
      onLost();
    };
    el.addEventListener("webglcontextlost", lost);
    return () => el.removeEventListener("webglcontextlost", lost);
  }, [gl, onLost]);

  useEffect(() => {
    const ray = new Raycaster();
    const at = new Vector2();
    const v = new Vector3();
    const toScreen = (id: string): [number, number] | null => {
      const t = bed.current.get(id);
      if (!t || live.current.taken.includes(id)) return null;
      v.copy(t.holder.position);
      v.y += t.isBig ? 7 : 3.5;
      v.project(camera);
      if (v.z > 1) return null;
      return [((v.x + 1) / 2) * size.width, ((1 - v.y) / 2) * size.height];
    };
    pickRef.current = (u, w) => {
      const { end } = s.current;
      if (end) return end.pick(u, w, camera as PerspectiveCamera);
      at.set(u * 2 - 1, 1 - w * 2);
      ray.setFromCamera(at, camera);
      const open = [...bed.current.values()].filter(
        (t) => t.holder.visible && !live.current.taken.includes(t.holder.name)
      );
      const hit = ray.intersectObjects(
        open.map((t) => t.holder),
        true
      )[0];
      let up: Object3D | null = hit?.object ?? null;
      while (up && !bed.current.has(up.name)) up = up.parent;
      if (up) return up.name;
      // A small finger's near miss counts.
      let best: string | null = null;
      let least = 46;
      for (const t of open) {
        const p = toScreen(t.holder.name);
        if (!p) continue;
        const d = Math.hypot(p[0] - u * size.width, p[1] - w * size.height);
        if (d < least) {
          least = d;
          best = t.holder.name;
        }
      }
      return best;
    };
    infoRef.current = () => ({
      ready: s.current.ready,
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      spotOf: toScreen,
      endSpotOf: (id) => {
        const at = s.current.end?.spotOf(id, camera as PerspectiveCamera);
        return at ? [at[0] * size.width, at[1] * size.height] : null;
      },
    });
    return () => {
      pickRef.current = null;
      infoRef.current = null;
    };
  }, [camera, size, gl, pickRef, infoRef]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const st = stage.current;
    const run = st.run;
    const me = s.current;
    const now = live.current;
    const cam = camera as PerspectiveCamera;
    const built = ships.current;
    const isBuilt = built.star !== null && built.fleet.length === fleet.length;
    if (isBuilt) {
      me.t += dt;
      const events = step(run, dt);
      if (events.length > 0) calls.current.onEvents(events);
    }
    if (run.phase !== me.phase) {
      if (
        run.phase !== "drain" &&
        run.phase !== "stuck" &&
        run.phase !== "gulp" &&
        run.phase !== "dry"
      )
        me.cut = true;
      if (run.phase === "drain" && me.phase === "pop") me.cut = true;
      if (run.phase === "ready") {
        me.heaves = 0;
        me.shoves = 0;
        me.burpedAt = 0;
        me.into = 0;
      }
      if (run.phase === "fill") {
        me.rained = 0;
        me.splashed = false;
      }
      me.phase = run.phase;
    }
    const t = me.t;
    const calm = isReducedMotion ? 0.35 : 1;

    const isRiding = run.phase === "ride" && st.ride !== null;
    if (isRiding !== (me.drain !== null || me.end !== null)) {
      world.group.visible = !isRiding;
      if (!isRiding) {
        leaveDrain();
        leaveEnd();
        cam.up.set(0, 1, 0);
        me.cut = true;
        built.star?.root.scale.setScalar(1);
        built.star?.root.rotation.set(0, 0, 0);
      }
    }
    if (isRiding && st.ride && built.star) {
      if (st.stay) visitEnd(st.stay, built.star);
      else goDown(st.ride, built.star);
      return;
    }

    if (run.heaves > me.heaves) me.kick = 1;
    me.heaves = run.heaves;
    if (run.shoves > me.shoves) {
      me.wobble = 1;
      me.wobbleT = 0;
    }
    me.shoves = run.shoves;
    me.kick *= Math.exp(-dt * 3.2);
    me.wobble *= Math.exp(-dt * 2.2);
    me.wobbleT += dt;

    world.update(run, dt, me.isUnder, t);
    movePlug();
    for (const ship of built.fleet) {
      ride(ship, false);
      // Drifting right past us she would only be a wall of paint.
      ship.root.visible = ship.root.position.distanceTo(cam.position) > 88;
    }
    if (built.star) moveStar(built.star);
    moveDucks();
    moveBubbles();
    moveTap();
    moveBed();
    moveBuggy();
    moveCamera();
    parts.sun.target.position.set(0, FLOOR_Y + 10, 0);
    if (run.phase !== "dry") parts.sun.target.position.y = run.level;
    parts.sun.position
      .copy(SUN)
      .multiplyScalar(430)
      .add(parts.sun.target.position);
    if (!me.ready && isBuilt && t > 0.15) {
      me.ready = true;
      calls.current.onReady();
      const pictures = {} as Record<ThrownKind, string>;
      for (const kind of THROWN_KINDS)
        pictures[kind] = pictureOf(
          gl,
          parts.things[kind].geometry,
          parts.things[kind].material as MeshStandardMaterial
        );
      calls.current.onPictures(pictures);
    }

    function leaveDrain() {
      if (!me.drain) return;
      scene.remove(me.drain.group);
      me.drain.dispose();
      me.drain = null;
    }
    function leaveEnd() {
      if (!me.end) return;
      scene.remove(me.end.place.group);
      me.end.dispose();
      me.end = null;
      scene.background = null;
      parts.sun.color.setHex(SUN_COLOR);
      parts.sun.intensity = 3.1;
      parts.sky.color.setHex(SKY_COLOR);
      parts.sky.groundColor.setHex(GROUND_COLOR);
    }
    function hideTheSea() {
      for (const o of [parts.plug.group, parts.tap.root, parts.spark])
        o.visible = false;
      for (const m of Object.values(parts.things)) m.count = 0;
      for (const f of built.fleet) f.root.visible = false;
    }

    /** Out of the end of the pipe. */
    function visitEnd(stay: Stay, ship: Afloat) {
      if (me.end?.id !== stay.id || stay.t === 0) {
        leaveDrain();
        leaveEnd();
        me.end = new EndView(
          stay.id,
          { duckG: parts.duckG, duckM: parts.duckM },
          splash
        );
        scene.add(me.end.place.group);
        me.end.light(scene, parts.sun, parts.sky);
        for (const b of DROPS) b.life = 0;
      }
      const events = stepStay(stay, dt);
      hideTheSea();
      me.end.update(stay, dt, ship.root, cam, isReducedMotion);
      drawDrops();
      if (events.length > 0) calls.current.onStay(events);
    }

    /** Down the drain, right behind her. */
    function goDown(ride: Ride, ship: Afloat) {
      if (me.drain?.course !== ride.course) {
        leaveDrain();
        leaveEnd();
        me.drain = new DrainView(ride.course, parts.duckG, parts.duckM);
        scene.add(me.drain.group);
        me.cut = true;
        me.roll = 0;
        parts.sun.intensity = 2.2;
      }
      const drain = me.drain;
      const events = stepRide(ride, dt * (isReducedMotion ? 0.6 : 1), st.steer);
      if (events.length > 0) calls.current.onRide(events);
      hideTheSea();
      drain.update(ride, t, dt);

      // Riding the wall: nose to where she is steered, a shiver when hit.
      const root = ship.root;
      const size = Math.min(0.25, 13 / Math.max(1, ship.tall));
      const hit = Math.exp(-ride.sinceSplat * 3.5);
      const { s } = ride;
      drain.wallAt(
        s,
        ride.a,
        1 + 0.4 * Math.sin(t * 9) + 2.4 * hit * Math.abs(Math.sin(t * 22)),
        V,
        Q
      );
      root.visible = true;
      root.position.copy(V);
      Q2.setFromAxisAngle(Y, -0.17 * ride.w);
      root.quaternion.copy(Q).multiply(Q2);
      Q2.setFromAxisAngle(X, 0.13 * ride.w + 0.5 * hit * Math.sin(t * 25));
      root.quaternion.multiply(Q2);
      root.scale.setScalar(size);

      // Spray behind her and off her bow.
      const n = ride.zoom > 0 ? 5 : 3;
      for (let i = 0; i < n; i += 1) {
        const b = DROPS[(dropAt = (dropAt + 1) % BUBBLES)];
        const off = (Math.random() - 0.5) * 100 * size;
        drain.wallAt(
          s + off,
          ride.a + (Math.random() - 0.5) * 0.5,
          0.6,
          b.p,
          Q2
        );
        b.v
          .set(
            ride.v * (0.55 + 0.4 * Math.random()),
            5 + 13 * Math.random(),
            (Math.random() - 0.5) * 22
          )
          .applyQuaternion(Q2);
        b.up = 0;
        b.life = 0.7;
        b.size = 0.16 + 0.42 * Math.random();
      }
      drawDrops();

      // The camera leans with her, less at the bottom than up the wall.
      const lean = ride.a - (isReducedMotion ? 0.9 : 0.5) * Math.sin(ride.a);
      me.roll = me.cut
        ? lean
        : me.roll + (lean - me.roll) * (1 - Math.exp(-dt * 5));
      const tallView = Math.max(0, 1.2 - cam.aspect);
      const back = 45 + tallView * 14 - 5 * Math.min(1, ride.zoom);
      const eye = drain.poseAt(Math.max(1, ride.s - back), POSE);
      SIDE.crossVectors(eye.ahead, eye.up);
      UPWARD.copy(eye.up)
        .multiplyScalar(Math.cos(me.roll))
        .addScaledVector(SIDE, -Math.sin(me.roll));
      cam.position.copy(eye.at).addScaledVector(UPWARD, PIPE_R * 0.42);
      if (!isReducedMotion)
        cam.position.addScaledVector(SIDE, hit * 1.6 * Math.sin(t * 45));
      const to = drain.poseAt(ride.s + 34, POSE);
      SIDE.crossVectors(to.ahead, to.up);
      UPWARD.copy(to.up)
        .multiplyScalar(Math.cos(me.roll))
        .addScaledVector(SIDE, -Math.sin(me.roll));
      cam.up.copy(UPWARD);
      // She rides over the buttons.
      const low = 6 + tallView * 2;
      cam.lookAt(V.copy(to.at).addScaledVector(UPWARD, -low));
      const fov =
        66 +
        tallView * 14 +
        (isReducedMotion ? 0 : (22 * (ride.v - CRUISE)) / 70);
      cam.fov = me.cut
        ? fov
        : cam.fov + (fov - cam.fov) * (1 - Math.exp(-dt * 4));
      cam.updateProjectionMatrix();
      me.cut = false;

      const fog = scene.fog as FogExp2;
      fog.color.setHex(0x0a1c20);
      fog.density = 0.0024;
      parts.sun.target.position.copy(root.position);
      parts.sun.position
        .copy(root.position)
        .addScaledVector(UPWARD, 150)
        .addScaledVector(to.ahead, -110);
    }

    function road(x: number, z: number) {
      const g = world.roadAt(x, z);
      return st.drive ? g + rampAt(st.drive.map.ramps, x, z) : g;
    }
    function moveBuggy() {
      if (run.phase !== "dry") {
        if (me.buggy) {
          scene.remove(me.buggy.group);
          me.buggy.dispose();
          me.buggy = null;
          st.drive = null;
        }
        return;
      }
      if (st.wantsDrive && !st.drive) {
        st.wantsDrive = false;
        const map = driveMap(
          now.visit,
          world.rocks.filter((r) => r.r > 3.6)
        );
        st.drive = newDrive(map, st.yaw);
        me.buggy = new BuggyView(map, world.roadAt, parts.duckG, parts.duckM);
        scene.add(me.buggy.group);
        // Rocks, ships and the big things stop her.
        me.solids = world.rocks.filter((r) => r.r > 3.6);
        for (const b of bed.current.values())
          if (b.isBig)
            me.solids.push({
              x: b.holder.position.x,
              z: b.holder.position.z,
              r: 12,
            });
        for (const f of built.fleet) {
          const p = f.root.position;
          V.set(1, 0, 0).applyQuaternion(f.root.quaternion);
          for (let i = -3; i <= 3; i += 1)
            me.solids.push({
              x: p.x + V.x * i * 10,
              z: p.z + V.z * i * 10,
              r: 6,
            });
        }
      }
      const d = st.drive;
      const view = me.buggy;
      if (!d || !view) return;
      const near = now.held ? bed.current.get(now.held) : null;
      if (near) {
        // Parked beside what she found, for the picture.
        if (!me.park.on) {
          me.park.on = true;
          const p = near.holder.position;
          const r = Math.max(1, Math.hypot(p.x, p.z));
          // Close in, on a screen that is tall and thin.
          const far = (near.isBig ? 25 : 14) * (cam.aspect < 1 ? 0.62 : 1);
          const side = (d.x - p.x) * -p.z + (d.z - p.z) * p.x > 0 ? 1 : -1;
          me.park.x = p.x + ((-p.z * side) / r) * far - (p.x / r) * 3;
          me.park.z = p.z + ((p.x * side) / r) * far - (p.z / r) * 3;
          me.park.yaw = Math.atan2(-p.z, -p.x) + side * 0.5;
        }
        const k = 1 - Math.exp(-dt * 6);
        d.x += (me.park.x - d.x) * k;
        d.z += (me.park.z - d.z) * k;
        d.y = road(d.x, d.z);
        d.yaw += turnTo(d.yaw, me.park.yaw) * k;
        d.vx = d.vy = d.vz = 0;
        d.isAir = false;
        d.flip = 0;
      } else {
        me.park.on = false;
        const gas = Math.min(1, Math.hypot(st.stick.x, st.stick.y));
        const yaw =
          gas > 0.05 ? st.yaw + Math.atan2(st.stick.x, -st.stick.y) : d.yaw;
        const events = stepDrive(
          d,
          dt,
          { yaw, gas, isTurbo: st.isTurbo, isCalm: isReducedMotion },
          world.roadAt,
          me.solids
        );
        for (const e of events) {
          if (e === "land") view.thump(d, 9);
          if (e === "big" || e === "bump") {
            view.thump(d);
            me.shake = 1;
          }
          if (e === "spat") {
            splash(0, FLOOR_Y + 3, 0, 40, 2.4);
            me.shake = 1;
          }
        }
        if (events.length > 0) calls.current.onDrive(events);
        // Through a puddle, or right up to something.
        for (const [id, b] of bed.current) {
          const p = b.holder.position;
          const far = Math.hypot(p.x - d.x, p.z - d.z);
          const wet = WET[id];
          if (wet && far < wet + 1 && !d.isAir && Math.hypot(d.vx, d.vz) > 12)
            splash(d.x, d.y + 0.4, d.z, 3, 0.9);
          if (now.taken.includes(id) || d.isAir) continue;
          if (far > (b.isBig ? 21 : 9.5)) continue;
          if (t - (me.reached.get(id) ?? -9) < 2.2) continue;
          me.reached.set(id, t);
          if (b.cover)
            for (let i = 0; i < 6; i += 1) view.puff(p.x, p.y + 3, p.z, 1.6);
          calls.current.onReach(id);
        }
      }
      view.gild(d.got.size >= d.map.pearls.length);
      view.update(d, dt, st.isTurbo, near !== null, road);
      me.shake *= Math.exp(-dt * 5);
      // The way she goes, not the way she points: slides look like slides.
      const speed = Math.hypot(d.vx, d.vz);
      const to = speed > 8 ? Math.atan2(d.vz, d.vx) : d.yaw;
      const back = speed > 8 ? 2.1 : gasOn() ? 1.6 : 0;
      st.yaw += turnTo(st.yaw, to) * (1 - Math.exp(-dt * back));
      st.yawTo = st.yaw;
    }
    function gasOn() {
      return Math.hypot(st.stick.x, st.stick.y) > 0.05;
    }

    function movePlug() {
      const { group } = parts.plug;
      const sway = isReducedMotion ? 0 : 1.6;
      group.visible = true;
      group.rotation.set(0, 0, 0);
      group.position.set(0, FLOOR_Y + 0.6, 0);
      const full = -FLOOR_Y + 1.5;
      if (run.phase === "ready") {
        // Each heave lifts it a little more, and it sucks back down.
        me.lift += (run.heaves * 0.5 - me.lift) * (1 - Math.exp(-dt * 5));
        group.position.y +=
          me.lift + me.kick * 1.6 * Math.abs(Math.sin(t * 26));
        parts.plug.hang(full + me.kick * 11, t * calm, sway * (1 - me.kick));
        parts.plug.top.position.y += world.heightAt(0, 0) + 1;
        parts.plug.top.rotation.y = 0.5 * Math.sin(t * 0.4);
        parts.plug.top.rotation.z = 0.07 * Math.sin(t * 1.2);
      } else if (run.phase === "pop") {
        const out = Math.max(0, run.t - 1.15);
        const shake = run.t < 1.15 ? 1 : 0;
        group.position.y += shake * (1.4 + 1.3 * Math.sin(run.t * 44));
        group.position.y += out * 34 + out * out * 46;
        group.rotation.z = 0.22 * Math.sin(out * 5) * Math.min(1, out * 2);
        parts.plug.hang(full, t, 0);
      } else if (run.phase === "fill") {
        // Down from the sky, and plonk.
        const u = Math.min(1, run.t / 1.25);
        group.position.y += 240 * (1 - u) * (1 - u * u);
        parts.plug.hang(full, t, sway * smooth(1.2, 3, run.t));
        parts.plug.top.position.y = Math.max(
          run.level + 1 - group.position.y,
          run.t < 2.5 ? full : 20
        );
        const h = parts.plug.top.position.y;
        parts.plug.hang(Math.max(14, h - 6), t, 0);
      } else if (run.phase === "full") {
        parts.plug.hang(full, t * calm, sway);
        parts.plug.top.position.y += world.heightAt(0, 0) + 1;
      } else group.visible = false;
    }

    /** Round with the water; down on to the sand when it has gone. */
    function ride(ship: Afloat, isStar: boolean) {
      const spin = run.whirl * (isStar ? 0.34 : 0.17);
      ship.angle -= dt * spin * (1 - ship.aground) * calm;
      const x = Math.cos(ship.angle) * ship.r;
      const z = Math.sin(ship.angle) * ship.r;
      const top = world.heightAt(x, z);
      const ground = groundAt(x, z) + ship.draught * 0.86;
      const onSand = ground > top ? Math.min(1, (ground - top) / 5) : 0;
      ship.aground += (onSand - ship.aground) * (1 - Math.exp(-dt * 2.4));
      const e = 26;
      const at = ship.aground > 0.5 ? groundAt : world.heightAt;
      // Bow the way the water goes.
      FORE.set(Math.sin(ship.angle), 0, -Math.cos(ship.angle));
      const fx = FORE.x;
      const fz = FORE.z;
      FORE.y =
        (at(x + fx * e, z + fz * e) - at(x - fx * e, z - fz * e)) / (2 * e);
      FORE.normalize();
      SIDE.set(-fz, 0, fx);
      const w = 9;
      SIDE.y =
        ((at(x + SIDE.x * w, z + SIDE.z * w) -
          at(x - SIDE.x * w, z - SIDE.z * w)) /
          (2 * w)) *
        0.8;
      UPWARD.crossVectors(SIDE, FORE).normalize();
      SIDE.crossVectors(FORE, UPWARD).normalize();
      M.makeBasis(FORE, UPWARD, SIDE);
      ship.root.quaternion.setFromRotationMatrix(M);
      Q.setFromAxisAngle(
        X,
        ship.lean * ship.aground + 0.03 * Math.sin(t * 0.8 + ship.r) * calm
      );
      ship.root.quaternion.multiply(Q);
      ship.root.position.set(x, Math.max(top, ground), z);
    }

    function moveStar(ship: Afloat) {
      const root = ship.root;
      root.visible = true;
      root.scale.setScalar(1);
      switch (run.phase) {
        case "drain": {
          const near = smooth(0, DIVE_AT_S, run.t);
          const dive = smooth(DIVE_AT_S, DRAIN_S - 1.2, run.t);
          ship.r = (START_R + 18 * Math.sin(near * Math.PI)) * (1 - dive);
          ship.angle -= dt * 0.8 * dive * (1 - dive) * calm;
          ride(ship, true);
          const down = smooth(0.35, 1, dive);
          if (down > 0) {
            Q.setFromAxisAngle(Z, -Math.PI / 2);
            Q2.setFromAxisAngle(Y, -ship.angle - Math.PI / 2);
            NOSE.copy(Q2).multiply(Q);
            root.quaternion.slerp(NOSE, down);
            root.position.lerp(V.set(0, stuckY(), 0), down * down);
          }
          me.starSpin = -ship.angle - Math.PI / 2;
          break;
        }
        case "stuck": {
          me.into += (run.shoves * 4.5 - me.into) * (1 - Math.exp(-dt * 7));
          noseDown(root, stuckY(), 1);
          break;
        }
        case "gulp": {
          // Squeezed thin, and through she goes.
          const u = Math.min(1, run.t / 1.5);
          root.visible = u < 1;
          noseDown(
            root,
            stuckY() +
              5 * Math.sin(Math.min(1, u * 3) * Math.PI) -
              125 * u ** 3,
            1 - 0.42 * smooth(0.05, 0.5, u)
          );
          break;
        }
        case "dry":
          root.visible = false;
          break;
        case "fill": {
          const u = run.t - SHIP_OUT_AT_S;
          root.visible = u > 0;
          ship.aground = 0;
          if (u <= 0) break;
          const y0 = TAP_Y - 20;
          if (u < SHIP_FALL_S) {
            const k = u / SHIP_FALL_S;
            const y = y0 + (run.level - 6 - y0) * k * k;
            root.scale.setScalar(0.5 + 0.5 * smooth(0, 0.55, k));
            Q.setFromAxisAngle(Z, -Math.PI / 2 + 0.55 * k);
            Q2.setFromAxisAngle(Y, -START - Math.PI / 2);
            root.quaternion.copy(Q2).multiply(Q);
            root.position.set(
              Math.cos(START) * 24 * k,
              y,
              Math.sin(START) * 24 * k
            );
          } else {
            if (!me.splashed) {
              me.splashed = true;
              calls.current.onSplash();
            }
            // Up she bobs, and off out of the way of the tap.
            const w = u - SHIP_FALL_S;
            ship.angle = START;
            ship.r = 24 + (START_R - 24) * smooth(0.2, 4, w);
            ride(ship, true);
            root.position.y -= 13 * Math.cos(w * 3.4) * Math.exp(-w * 1.1);
            Q.setFromAxisAngle(
              Z,
              -0.55 * Math.cos(w * 2.8) * Math.exp(-w * 1.2)
            );
            root.quaternion.multiply(Q);
          }
          break;
        }
        default:
          ship.r = START_R;
          ride(ship, true);
          Q.setFromAxisAngle(X, 0.1 * me.kick * Math.sin(t * 14));
          root.quaternion.multiply(Q);
      }
    }
    /** How high her middle is with her nose in the hole. */
    function stuckY() {
      return FLOOR_Y + 27 - me.into;
    }
    function noseDown(root: Group, y: number, thin: number) {
      const w = me.wobble * Math.sin(me.wobbleT * 13);
      Q.setFromAxisAngle(
        Z,
        -Math.PI / 2 + 0.13 * w + 0.025 * Math.sin(t * 1.7)
      );
      Q2.setFromAxisAngle(Y, me.starSpin + 0.2 * w);
      root.quaternion.copy(Q2).multiply(Q);
      root.position.set(0, y + 1.5 * Math.abs(w), 0);
      root.scale.set(2 - thin, thin, thin);
    }

    function moveDucks() {
      // Thrown at a place on the water, from about where we stand.
      for (const [u, v, kind] of st.throws.splice(0)) {
        RAY.setFromCamera(V2.set(u * 2 - 1, 1 - v * 2), cam);
        const o = RAY.ray.origin;
        const d = RAY.ray.direction;
        const far = d.y < -0.05 ? (run.level - o.y) / d.y : 160;
        V.copy(o).addScaledVector(d, Math.min(300, Math.max(20, far)));
        addDuck(V.x, run.level + 46, V.z, kind);
        st.thrown += 1;
        st.kinds.push(kind);
      }
      if (run.phase === "fill") {
        // They all come back, out of the tap.
        const want = Math.floor(
          smooth(3, 13, run.t) * Math.min(MAX_DUCKS, Math.max(12, st.thrown))
        );
        while (me.rained < want) {
          me.rained += 1;
          addDuck(
            Math.sin(me.rained * 2.4) * 7,
            TAP_Y - 4,
            Math.cos(me.rained * 2.4) * 7,
            st.kinds[me.rained - 1] ?? "duck"
          );
        }
      }
      for (const m of Object.values(parts.things)) m.count = 0;
      me.ducks.forEach((d, i) => {
        if (!d.isOn) return;
        const isDuck = d.kind === "duck";
        const r = Math.max(0.01, Math.hypot(d.x, d.z));
        const top = world.heightAt(d.x, d.z);
        const ground = r > HOLE_R ? groundAt(d.x, d.z) + 0.4 : -1e4;
        if (!d.isDown) {
          d.vy -= 60 * dt;
          d.y += d.vy * dt;
          d.x += d.vx * dt;
          d.z += d.vz * dt;
          if (d.vy < 0 && d.y <= Math.max(top, ground)) {
            d.isDown = true;
            d.vx = d.vz = 0;
            splash(
              d.x,
              Math.max(top, ground),
              d.z,
              isDuck ? 7 : 16,
              isDuck ? 1 : 1.7
            );
          }
        }
        if (d.isDown) {
          const isWet = top > ground;
          if (isWet && run.phase !== "fill" && run.phase !== "full") {
            const w = run.whirl;
            const a =
              Math.atan2(d.z, d.x) - dt * w * calm * (0.35 + 42 / (r + 22));
            // Round and in; she is in the way while she is stuck.
            const least = run.phase === "stuck" ? 20 : 0;
            const nr = Math.max(least, r - dt * w * (5 + 340 / (r + 14)));
            d.x = Math.cos(a) * nr;
            d.z = Math.sin(a) * nr;
            if (nr < 5 && w > 0.2) {
              d.isOn = false;
              st.gone += 1;
              if (
                !d.isBurped &&
                isBurped(st.gone, me.burpedAt, Math.random())
              ) {
                // Up it comes again.
                me.burpedAt = st.gone;
                const way = Math.random() * Math.PI * 2;
                Object.assign(d, {
                  isOn: true,
                  isDown: false,
                  isBurped: true,
                  y: world.heightAt(4, 0),
                  vy: 118,
                  vx: Math.cos(way) * 17,
                  vz: Math.sin(way) * 17,
                });
                splash(0, d.y + 6, 0, 60, 4);
                calls.current.onBurp(d.kind);
              } else calls.current.onDuckGone();
            }
          } else if (isWet) {
            // Spreading out over the new sea.
            // Ducks go anywhere; a big one has a place of its own round her.
            const a = i * 2.4;
            const far = 20 + (i % 9) * 8;
            const lap = Math.floor(i / PLACES.length);
            const [px, pz] = PLACES[i % PLACES.length];
            const x = isDuck ? Math.cos(a) * far : px + lap * 9;
            const z = isDuck ? Math.sin(a) * far : pz - lap * 60;
            const k = dt * (isDuck ? 0.35 : 0.6);
            d.x += (x - d.x) * k;
            d.z += (z - d.z) * k;
          }
          d.y =
            Math.max(world.heightAt(d.x, d.z), ground) -
            (isWet && isDuck ? 0.7 : 0);
        }
        d.spin += dt * (d.isDown ? 0.6 + run.whirl * 1.6 : 6);
        Q.setFromAxisAngle(Y, d.spin);
        Q2.setFromAxisAngle(
          X,
          d.isDown ? 0.16 * Math.sin(t * 2.4 + i) : d.spin * 0.7
        );
        M.compose(
          V.set(d.x, d.y, d.z),
          Q.multiply(Q2),
          ONE.setScalar(isDuck ? DUCK_L : ODD_L)
        );
        const mesh = parts.things[d.kind];
        if (mesh.count >= (isDuck ? MAX_DUCKS : MAX_ODD)) return;
        mesh.setMatrixAt(mesh.count, M);
        mesh.count += 1;
      });
      for (const m of Object.values(parts.things))
        m.instanceMatrix.needsUpdate = true;
    }
    function addDuck(x: number, y: number, z: number, kind: ThrownKind) {
      const d: Duck = {
        kind,
        isBurped: false,
        vx: 0,
        vz: 0,
        isOn: true,
        x,
        y,
        z,
        vy: -10,
        isDown: false,
        spin: x,
      };
      const free = me.ducks.findIndex((k) => !k.isOn);
      if (free >= 0) me.ducks[free] = d;
      else if (me.ducks.length < MAX_DUCKS) me.ducks.push(d);
      else me.ducks[Math.floor(Math.random() * MAX_DUCKS)] = d;
    }

    /** Bubbles, drops and spray: one mesh, born where the action is. */
    function splash(x: number, y: number, z: number, n: number, size = 1) {
      for (let i = 0; i < n; i += 1) {
        const b = DROPS[(dropAt = (dropAt + 1) % BUBBLES)];
        const a = Math.random() * Math.PI * 2;
        const v = 6 + 16 * Math.random();
        b.p.set(x, y, z);
        b.v
          .set(Math.cos(a) * v * 0.6, v * 1.5, Math.sin(a) * v * 0.6)
          .multiplyScalar(size);
        b.life = 1.1;
        b.size = (0.4 + 0.7 * Math.random()) * size;
        b.up = -46;
      }
    }
    function bubble(x: number, y: number, z: number, wide: number, up: number) {
      const b = DROPS[(dropAt = (dropAt + 1) % BUBBLES)];
      const a = Math.random() * Math.PI * 2;
      const r = wide * Math.sqrt(Math.random());
      b.p.set(x + Math.cos(a) * r, y, z + Math.sin(a) * r);
      b.v.set(
        Math.cos(a) * 4,
        up * (0.5 + 0.8 * Math.random()),
        Math.sin(a) * 4
      );
      b.life = 1.8;
      b.size = 0.3 + 1.5 * Math.random() ** 2;
      b.up = 6;
    }
    function moveBubbles() {
      if (run.phase === "ready" && me.kick > 0.15)
        for (let i = 0; i < 3; i += 1) bubble(0, 0.5, 0, 13, 8);
      if (run.phase === "pop")
        for (let i = 0; i < (run.t > 1.1 && run.t < 2.2 ? 9 : 2); i += 1)
          bubble(0, FLOOR_Y + 2, 0, HOLE_R + 2, run.t > 1.1 ? 60 : 24);
      if (run.phase === "stuck" && me.wobble > 0.3)
        for (let i = 0; i < 3; i += 1)
          bubble(0, world.heightAt(12, 0), 0, 17, 22);
      if (run.phase === "gulp" && run.t < 1.6)
        splash(
          Math.sin(t * 40) * 12,
          world.heightAt(16, 0),
          Math.cos(t * 40) * 12,
          4,
          1.5
        );
      if (run.phase === "fill" && run.t > 2)
        splash(
          Math.sin(t * 31) * 9,
          streamFoot(),
          Math.cos(t * 31) * 9,
          2,
          1.1
        );
      if (run.phase === "fill" && me.splashed && run.t - SHIP_OUT_AT_S < 2)
        splash(Math.sin(t * 50) * 26, run.level, Math.cos(t * 50) * 26, 7, 2.1);
      drawDrops();
    }
    function drawDrops() {
      DROPS.forEach((b, i) => {
        b.life -= dt;
        if (b.life > 0) {
          b.v.y += b.up * dt;
          b.p.addScaledVector(b.v, dt);
        }
        const k = b.life > 0 ? b.size * Math.min(1, b.life * 2.5) : 0;
        M.makeScale(k, k, k);
        M.setPosition(b.p);
        parts.bubbles.setMatrixAt(i, M);
      });
      parts.bubbles.instanceMatrix.needsUpdate = true;
    }
    function streamFoot() {
      return Math.max(run.level, FLOOR_Y + 4);
    }

    function moveTap() {
      const { root, handles, stream, uTime } = parts.tap;
      uTime.value = t;
      const isIn = run.phase === "fill" || (run.phase === "full" && run.t < 3);
      root.visible = isIn;
      if (!isIn) return;
      const u = run.phase === "fill" ? smooth(1, 2.1, run.t) : 1 - run.t / 3;
      const isStuck =
        run.t > 7.5 && run.t < SHIP_OUT_AT_S && run.phase === "fill";
      const shake = isStuck ? Math.sin(t * 47) * 1.3 : 0;
      root.rotation.y = Math.PI;
      root.position.set(shake, TAP_Y + 190 * (1 - u) + shake * 0.6, 0);
      root.scale.setScalar(isStuck ? 1 + 0.03 * Math.sin(t * 31) : 1);
      const turn = run.phase === "fill" ? smooth(1.8, 3, run.t) : 0;
      handles[0].rotation.y = turn * 5;
      handles[1].rotation.y = -turn * 5;
      const flow = run.phase === "fill" ? smooth(2.1, 2.7, run.t) : 0;
      // A dribble while she is stuck in there.
      const wide = isStuck ? 0.16 + 0.1 * Math.abs(Math.sin(t * 9)) : 1;
      const tall = (TAP_Y - streamFoot()) * flow;
      stream.visible = tall > 1;
      stream.scale.set(
        wide * (1 + 0.04 * Math.sin(t * 23)),
        Math.max(0.01, tall),
        wide * (1 + 0.04 * Math.cos(t * 19))
      );
    }

    function moveBed() {
      const isDry = run.level < FLOOR_Y + 30;
      const oct = me.octopus;
      if (now.escaped > oct.n) {
        const holder = bed.current.get("octopus")?.holder;
        oct.from = holder ? holder.position.clone() : null;
        oct.at = t;
        oct.n = now.escaped;
      }
      for (const [id, b] of bed.current) {
        b.holder.visible = isDry;
        if (!isDry) continue;
        const isTaken = now.taken.includes(id);
        if (isTaken && !me.foundAt.has(id)) me.foundAt.set(id, t);
        const awake = isTaken ? t - (me.foundAt.get(id) ?? t) : -1;
        b.creature?.move?.(t, awake);
        if (b.cover) {
          const isOpen = now.opened.includes(id);
          if (isOpen && !me.openAt.has(id)) me.openAt.set(id, t);
          const u = isOpen
            ? Math.min(1, (t - (me.openAt.get(id) ?? t)) * 2)
            : 0;
          b.cover.visible = u < 1;
          b.cover.position.set(
            16 * u,
            -0.4 + 20 * Math.sin(Math.PI * 0.8 * u),
            0
          );
          b.cover.rotation.z = -2.4 * u;
          if (b.creature) b.creature.root.visible = u > 0 || b.isBig;
        }
        if (id === "octopus") {
          const spot =
            now.escaped > 0 ? now.visit.escapes[now.escaped - 1] : null;
          if (spot) {
            const x = Math.cos(spot.angle) * spot.r;
            const z = Math.sin(spot.angle) * spot.r;
            const u = smooth(0, 1.5, t - oct.at);
            V.set(x, groundAt(x, z), z);
            if (oct.from && u < 1) {
              // Legging it, in plain sight: watch where it goes.
              b.creature?.move?.(t * 2.2, 0);
              b.holder.position.lerpVectors(oct.from, V, u);
              b.holder.position.y =
                groundAt(b.holder.position.x, b.holder.position.z) +
                3 * Math.abs(Math.sin(t * 15));
            } else b.holder.position.copy(V);
            b.holder.rotation.y = Math.atan2(
              -b.holder.position.x,
              -b.holder.position.z
            );
          }
        }
      }
      // After a while with no find, the nearest one to where we look winks.
      me.sparkT += dt;
      parts.spark.visible = false;
      if (run.phase !== "dry" || now.held || me.sparkT < 9) return;
      let best: BedThing | null = null;
      let least = 9;
      for (const id of now.visit.finds) {
        const b = bed.current.get(id);
        if (!b || now.taken.includes(id)) continue;
        const p = b.holder.position;
        // Nearest the way we look, or nearest the buggy.
        const off = st.drive
          ? Math.hypot(p.x - st.drive.x, p.z - st.drive.z) / 60
          : Math.abs(turnTo(st.yaw, Math.atan2(p.z, p.x)));
        if (off < least) {
          least = off;
          best = b;
        }
      }
      if (!best) return;
      const wink = Math.max(0, Math.sin(me.sparkT * 1.6)) ** 3;
      parts.spark.visible = wink > 0.01;
      parts.spark.position.copy(best.holder.position);
      parts.spark.position.y += best.isBig ? 13 : 7;
      parts.spark.scale.setScalar(13 * wink);
    }

    function moveCamera() {
      const tall = Math.max(0, 1.3 - cam.aspect);
      let fov = 48 + tall * 14;
      let ease = isReducedMotion ? 3 : 1.5;
      const drift = isReducedMotion ? 0 : Math.sin(t * 0.13);
      switch (run.phase) {
        case "pop":
          if (run.t < 3.1) {
            EYE.set(34, FLOOR_Y + 15, 52 + tall * 22);
            AT.set(0, FLOOR_Y + 9 + 26 * smooth(1.2, 2.6, run.t), 0);
          } else {
            if (me.isUnder) me.cut = true;
            EYE.set(30, 120, 205 + tall * 90);
            AT.set(0, -14, 0);
          }
          break;
        case "drain":
          EYE.set(
            36 * Math.cos(run.t * 0.07 * calm),
            run.level + 128,
            (178 - run.t * 1.2) * (1 + tall * 0.5)
          );
          AT.set(0, run.level - 26, 0);
          break;
        case "stuck":
          EYE.set(60 + 10 * drift, run.level + 40, 88 * (1 + tall * 0.6));
          AT.set(0, run.level + 9, 0);
          break;
        case "gulp":
          EYE.set(
            60 - 16 * smooth(2, 8, run.t),
            Math.max(run.level + 44, FLOOR_Y + 62),
            112 * (1 + tall * 0.55)
          );
          AT.set(0, Math.max(run.level, FLOOR_Y - 6) + 4, 0);
          break;
        case "dry": {
          st.yaw += (st.yawTo - st.yaw) * (1 - Math.exp(-dt * 6));
          st.pitch += (st.pitchTo - st.pitch) * (1 - Math.exp(-dt * 6));
          const come = smooth(0, 3.2, run.t);
          // First down the hole, then up to the horizon.
          const pitch = isReducedMotion
            ? st.pitch
            : st.pitch - 0.75 * (1 - come);
          const near = now.held ? bed.current.get(now.held) : null;
          EYE.set(0, EYE_Y, 0);
          AT.set(
            Math.cos(st.yaw) * Math.cos(pitch),
            Math.sin(pitch),
            Math.sin(st.yaw) * Math.cos(pitch)
          )
            .multiplyScalar(90)
            .add(EYE);
          fov = 54 + tall * 16;
          ease = run.t < 3.2 ? 2.2 : 14;
          const d = st.drive;
          if (d && !near) {
            // Behind the buggy, and over the sand.
            const far = (27 + tall * 13) * (1 + 0.16 * BuggyView.pace(d));
            const c = Math.cos(st.yaw);
            const s = Math.sin(st.yaw);
            // Down the hole she goes; we wait at the top.
            const y = d.downT >= 0 ? FLOOR_Y : d.y;
            EYE.set(d.x - c * far, y + 12.5 + tall * 5, d.z - s * far);
            EYE.y = Math.max(EYE.y, world.roadAt(EYE.x, EYE.z) + 5);
            AT.set(d.x + c * 11, y + 3.2, d.z + s * 11);
            if (!isReducedMotion) {
              AT.y += me.shake * Math.sin(t * 38) * 1.6;
              fov += 13 * Math.min(1.5, BuggyView.pace(d)) ** 2;
            }
            ease = 9;
          }
          if (near) {
            // Up close to what we found.
            const p = near.holder.position;
            // A phone on its side has little room over the words.
            const isShort = cam.aspect > 1.8;
            const far = (near.isBig ? 60 : 31) * (isShort ? 1.3 : 1);
            const r = Math.hypot(p.x, p.z);
            const k = Math.max(0, 1 - (far * (1 + tall * 0.5)) / r);
            EYE.set(p.x * k, p.y + (near.isBig ? 15 : 10), p.z * k);
            // Low in the picture there are words, so it sits high.
            AT.set(
              p.x,
              p.y + (near.isBig ? 1.5 : 1) - (isShort ? far * 0.14 : 0),
              p.z
            );
            fov = 46;
            ease = 4;
          }
          break;
        }
        case "fill":
          {
            // From the side she comes out on, and nearer for that.
            const near =
              smooth(5.8, 7.6, run.t) * (1 - smooth(12.5, 15, run.t));
            const k = (1 - 0.27 * near) * (1 + tall * 0.55);
            EYE.set(168 * k, 78 - 10 * near, -296 * k);
            AT.set(0, 38 + 12 * near, 0);
          }
          fov = 50 + tall * 8;
          break;
        default:
          EYE.set(
            -14 + 7 * drift,
            27 - 6 * me.kick,
            (84 + (run.phase === "full" ? 40 : 0)) * (1 + tall * 0.9)
          );
          AT.set(
            15 * Math.max(0, 1 - tall * 1.4),
            run.phase === "full" ? -8 : 2,
            0
          );
      }
      if (run.phase !== "dry" && me.kick > 0.05 && !isReducedMotion)
        EYE.y += Math.sin(t * 40) * me.kick * 0.8;
      const k = me.cut ? 1 : 1 - Math.exp(-dt * ease);
      me.cut = false;
      cam.position.lerp(EYE, k);
      me.look.lerp(AT, k);
      cam.lookAt(me.look);
      if (Math.abs(cam.fov - fov) > 0.05) {
        cam.fov += (fov - cam.fov) * Math.max(k, 0.06);
        cam.updateProjectionMatrix();
      }
      me.isUnder =
        cam.position.y < world.heightAt(cam.position.x, cam.position.z) - 1;
      const fog = scene.fog as FogExp2;
      fog.color.copy(me.isUnder ? world.deep : world.haze);
      fog.density = me.isUnder ? 0.0062 : 0.00085;
      parts.sky.intensity = me.isUnder ? 1.5 : 1.15;
    }
  });
  return null;
}

interface BedThing {
  holder: Group;
  creature: Creature | null;
  cover: Mesh | null;
  at: Vector3;
  isBig: boolean;
}
/** Whose puddle is how big. */
const WET: Readonly<Record<string, number>> = {
  octopus: 6.5,
  whale: 22,
  squid: 17,
  angler: 9,
  clam: 9,
};

/** The short way round from `a` to `b` (radians). */
export function turnTo(a: number, b: number): number {
  const d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) return d - Math.PI * 2;
  return d < -Math.PI ? d + Math.PI * 2 : d;
}

const DROPS = Array.from({ length: BUBBLES }, () => ({
  p: new Vector3(),
  v: new Vector3(),
  life: 0,
  size: 1,
  up: 0,
}));
let dropAt = 0;
const POSE = newPose();
const FORE = new Vector3();
const SIDE = new Vector3();
const UPWARD = new Vector3();
const EYE = new Vector3();
const AT = new Vector3();
const V = new Vector3();
const V2 = new Vector2();
const ONE = new Vector3(1, 1, 1);
const X = new Vector3(1, 0, 0);
const Y = new Vector3(0, 1, 0);
const Z = new Vector3(0, 0, 1);
const M = new Matrix4();
const Q = new Quaternion();
const Q2 = new Quaternion();
const NOSE = new Quaternion();
const RAY = new Raycaster();
