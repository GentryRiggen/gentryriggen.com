"use client";
/* eslint-disable react-hooks/immutability -- three.js objects are set in the frame loop by design */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  OrthographicCamera,
  type WebGLRenderer,
  BufferAttribute,
  BufferGeometry,
  DirectionalLight,
  DoubleSide,
  FrontSide,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  NoToneMapping,
  PerspectiveCamera,
  Raycaster,
  Vector2,
  Vector3,
  Euler,
  CircleGeometry,
  MeshLambertMaterial,
  Scene,
  WebGLRenderTarget,
  AdditiveBlending,
  CanvasTexture,
  Sprite,
  SpriteMaterial,
} from "three";
import {
  BEACH_HALF_M,
  STROKES,
  type BeachThing,
} from "@/lib/shipwreck/toys/beach";
import {
  beachGeometry,
  duckGeometry,
  toyGeometry,
  type BeachShape,
} from "../scene/toys/toyGeometry";
import type { ToyKind } from "../scene/toys/avalanche";
import { createBeachWorld, hideGeometry, seaEdge } from "./world";

/** Each thing's shape, colour (sRGB) and size (m to its geometry's 1). */
const LOOKS: Record<
  string,
  { shape: ToyKind | BeachShape | "duck"; color: number; size: number }
> = {
  octopus: { shape: "octopus", color: 0xe0338f, size: 0.085 },
  // (Black or green in the real box: the green one is the rare find.)
  dragon: { shape: "dragon", color: 0x34383f, size: 0.082 },
  "green-dragon": { shape: "dragon", color: 0x27b34f, size: 0.082 },
  daisy: { shape: "flower", color: 0xffffff, size: 0.11 },
  "rigging-net": { shape: "net", color: 0x7a4c26, size: 0.1 },
  cutlass: { shape: "cutlass", color: 0xc9d2da, size: 0.09 },
  duck: { shape: "duck", color: 0xffd60a, size: 0.09 },
  flippers: { shape: "flipper", color: 0x1b8df0, size: 0.09 },
  "scuba-tank": { shape: "tank", color: 0xffce12, size: 0.12 },
  "spear-gun": { shape: "speargun", color: 0xe3231b, size: 0.1 },
  "life-preserver": { shape: "vest", color: 0xff6a13, size: 0.13 },
  "sea-grass": { shape: "grass", color: 0x1ea04a, size: 0.13 },
  shark: { shape: "shark", color: 0x7f8b98, size: 0.1 },
  bottle: { shape: "bottle", color: 0xbfe3ea, size: 0.11 },
  cup: { shape: "cup", color: 0xf4f1ea, size: 0.13 },
  rope: { shape: "rope", color: 0x2f8fa8, size: 0.14 },
  top: { shape: "top", color: 0xd8232a, size: 0.12 },
  can: { shape: "can", color: 0xc23b30, size: 0.11 },
};
const TOYS: readonly string[] = [
  "brick",
  "square",
  "octopus",
  "dragon",
  "flower",
  "flipper",
  "raft",
];

export interface BeachView {
  /** Where we stand along the beach (m), and where we are walking to. */
  x: number;
  to: number;
}
export interface BeachInfo {
  ready: boolean;
  calls: number;
  triangles: number;
  /** Where a thing is on the screen (px), or null once it is picked up. */
  spotOf(id: string): [number, number] | null;
}
/** A picture of a toy (a data URL), for the bucket. */
export type ToyPicture = (id: string) => string | null;

interface BeachSceneProps {
  things: readonly BeachThing[];
  /** Strokes each hidden thing has had: sand brushed, seaweed lifted. */
  brushed: Readonly<Record<string, number>>;
  /** What has been picked up on this tide. */
  taken: readonly string[];
  /** The one in our hand, turning, or null. */
  held: string | null;
  view: { current: BeachView };
  isReducedMotion: boolean;
  /** Set to ask what is under a point of the screen (0..1, 0..1). */
  pickRef: { current: ((u: number, v: number) => string | null) | null };
  infoRef: { current: (() => BeachInfo) | null };
  pictureRef: { current: ToyPicture | null };
  onReady: () => void;
}

export default function BeachScene(props: BeachSceneProps) {
  const [round, setRound] = useState(0);
  return (
    <Canvas
      key={round}
      shadows="percentage"
      dpr={[1, 2]}
      camera={{ fov: 46, near: 0.05, far: 900, position: [0, 1.9, 5.2] }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: NoToneMapping,
      }}
      className="touch-none"
      data-testid="shipwreck-beach-canvas"
    >
      <Stage {...props} onLost={() => setRound((n) => n + 1)} />
    </Canvas>
  );
}

function glintTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, "rgba(255,255,255,1)");
  r.addColorStop(0.16, "rgba(255,246,214,0.8)");
  r.addColorStop(0.5, "rgba(255,226,150,0.12)");
  r.addColorStop(1, "rgba(255,220,140,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  g.fillStyle = "rgba(255,255,255,0.9)";
  g.fillRect(31, 4, 2, 56);
  g.fillRect(4, 31, 56, 2);
  return new CanvasTexture(c);
}

/** Three gulls: two flapping strokes each, one little mesh a bird. */
function gullGeometry(): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new BufferAttribute(
      new Float32Array([
        0, 0, 0.16, 0, 0, -0.2, 0.75, 0.12, 0.02, 0.75, 0.12, 0.02, 0, 0, -0.2,
        1.4, 0, -0.16, 0, 0, -0.2, 0, 0, 0.16, -0.75, 0.12, 0.02, 0, 0, -0.2,
        -0.75, 0.12, 0.02, -1.4, 0, -0.16,
      ]),
      3
    )
  );
  g.computeVertexNormals();
  return g;
}

/** Nobody can see the toy itself until this has gone. */
export const isCovered = (thing: BeachThing, strokes: number) =>
  (thing.hide === "sand" && strokes < STROKES) ||
  (thing.hide === "weed" && strokes < 1);

const PICTURE_PX = 224;

/** Draws one toy alone, on nothing, and reads it back as a picture. */
function pictureOf(gl: WebGLRenderer, mesh: Mesh): string | null {
  const g = mesh.geometry;
  if (!g.boundingSphere) g.computeBoundingSphere();
  const ball = g.boundingSphere!;
  const one = new Mesh(g, mesh.material);
  const turn = new Group();
  one.position.copy(ball.center).negate();
  turn.add(one);
  turn.rotation.set(0.5, 0.65, 0);
  const alone = new Scene();
  const key = new DirectionalLight(0xffffff, 1.7);
  key.position.set(2, 4, 5);
  alone.add(turn, key, new HemisphereLight(0xffffff, 0xc9b89a, 1.3));
  const r = ball.radius * 1.04;
  const cam = new OrthographicCamera(-r, r, r, -r, 0.1, r * 8);
  cam.position.set(0, 0, r * 4);
  const target = new WebGLRenderTarget(PICTURE_PX, PICTURE_PX, { samples: 4 });
  const before = gl.getRenderTarget();
  const alpha = gl.getClearAlpha();
  const px = new Uint8Array(PICTURE_PX * PICTURE_PX * 4);
  gl.setClearAlpha(0);
  gl.setRenderTarget(target);
  gl.clear();
  gl.render(alone, cam);
  gl.readRenderTargetPixels(target, 0, 0, PICTURE_PX, PICTURE_PX, px);
  gl.setRenderTarget(before);
  gl.setClearAlpha(alpha);
  target.dispose();
  const c = document.createElement("canvas");
  c.width = c.height = PICTURE_PX;
  const g2 = c.getContext("2d");
  if (!g2) return null;
  const image = g2.createImageData(PICTURE_PX, PICTURE_PX);
  // (Linear light in a render target, bottom row first.)
  for (let y = 0; y < PICTURE_PX; y += 1)
    for (let x = 0; x < PICTURE_PX; x += 1) {
      const from = ((PICTURE_PX - 1 - y) * PICTURE_PX + x) * 4;
      const to = (y * PICTURE_PX + x) * 4;
      for (let k = 0; k < 3; k += 1) {
        const v = px[from + k] / 255;
        image.data[to + k] =
          255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
      }
      image.data[to + 3] = px[from + 3];
    }
  g2.putImageData(image, 0, 0);
  return c.toDataURL();
}

function Stage({
  things: layout,
  brushed,
  taken,
  held,
  view,
  isReducedMotion,
  pickRef,
  infoRef,
  pictureRef,
  onReady,
  onLost,
}: BeachSceneProps & { onLost: () => void }) {
  const { scene, camera, gl, size } = useThree();
  const world = useMemo(() => createBeachWorld(), []);
  const parts = useMemo(() => {
    const things = new Group();
    const meshes = new Map<string, Mesh>();
    for (const [id, look] of Object.entries(LOOKS)) {
      const g =
        look.shape === "duck"
          ? duckGeometry("fine")
          : TOYS.includes(look.shape)
            ? toyGeometry(look.shape as ToyKind, "fine")
            : beachGeometry(look.shape as BeachShape);
      const m = new MeshStandardMaterial({
        vertexColors: true,
        color: look.color,
        roughness: 0.36,
        side: look.shape === "cup" ? DoubleSide : FrontSide,
      });
      const mesh = new Mesh(g, m);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.name = id;
      meshes.set(id, mesh);
      things.add(mesh);
    }
    // What they hide in, one for each hidden thing on the beach.
    const hideG = {
      sand: hideGeometry("sand"),
      weed: hideGeometry("weed"),
      pool: hideGeometry("pool"),
      water: new CircleGeometry(0.74, 30).rotateX(-Math.PI / 2),
    };
    const hideM = new MeshLambertMaterial({ vertexColors: true });
    const waterM = new MeshStandardMaterial({
      color: 0x2f7f86,
      roughness: 0.12,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
    });
    const hides = new Group();
    const sun = new DirectionalLight(0xffd9a0, 2.9);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const box = sun.shadow.camera;
    box.left = -9;
    box.right = 9;
    box.top = 8;
    box.bottom = -8;
    box.near = 1;
    box.far = 50;
    sun.shadow.bias = -0.0008;
    sun.shadow.normalBias = 0.01;
    const sky = new HemisphereLight(0xd9d3e8, 0xc08a55, 1.75);
    // From behind us, so what is in our hand is never a dark shape.
    const fill = new DirectionalLight(0xffe9d0, 1.15);
    const glint = glintTexture();
    const star = new Sprite(
      new SpriteMaterial({
        map: glint,
        blending: AdditiveBlending,
        depthWrite: false,
        depthTest: false,
        transparent: true,
      })
    );
    const gullG = gullGeometry();
    const gullM = new MeshStandardMaterial({
      color: 0xf4efe8,
      side: DoubleSide,
      emissive: 0x6b5a4c,
    });
    const gulls = [0, 1, 2].map(() => new Mesh(gullG, gullM));
    return {
      things,
      meshes,
      hides,
      hideG,
      hideM,
      waterM,
      covers: new Map<string, Mesh>(),
      sun,
      sky,
      fill,
      star,
      glint,
      gulls,
      gullG,
      gullM,
    };
  }, []);
  // This visit's mounds, seaweed and rock pool.
  useEffect(() => {
    const p = parts;
    for (const thing of layout) {
      if (thing.hide === "open" || thing.hide === "wave") continue;
      const mesh = new Mesh(p.hideG[thing.hide], p.hideM);
      mesh.name = thing.id;
      mesh.position.set(thing.x, 0, thing.z);
      mesh.rotation.y = thing.hide === "pool" ? 0 : thing.yaw * 2;
      mesh.castShadow = thing.hide !== "sand";
      mesh.receiveShadow = true;
      p.hides.add(mesh);
      if (thing.hide === "pool") {
        const water = new Mesh(p.hideG.water, p.waterM);
        water.scale.set(1, 1, 0.72);
        water.position.y = 0.1;
        water.renderOrder = 2;
        mesh.add(water);
      } else p.covers.set(thing.id, mesh);
    }
    return () => {
      p.hides.clear();
      p.covers.clear();
    };
  }, [layout, parts]);
  const state = useRef({
    t: 0,
    sinceFind: 0,
    pop: new Map<string, number>(),
    ready: false,
    /** How far each cover has gone (0 to 1), eased toward its strokes. */
    gone: new Map<string, number>(),
    held: null as string | null,
    heldAt: 0,
  });
  const live = useRef({ layout, taken, held, brushed });
  useEffect(() => {
    live.current = { layout, taken, held, brushed };
    state.current.sinceFind = 0;
  }, [layout, taken, held, brushed]);
  useEffect(() => {
    state.current.gone.clear();
  }, [layout]);

  useEffect(() => {
    const p = parts;
    const added = [
      world.group,
      p.things,
      p.hides,
      p.sun,
      p.sun.target,
      p.sky,
      p.fill,
      p.fill.target,
      p.star,
      ...p.gulls,
    ];
    scene.add(...added);
    return () => {
      scene.remove(...added);
      world.dispose();
      for (const m of p.meshes.values()) {
        m.geometry.dispose();
        (m.material as MeshStandardMaterial).dispose();
      }
      for (const g of Object.values(p.hideG)) g.dispose();
      p.hideM.dispose();
      p.waterM.dispose();
      p.star.material.dispose();
      p.glint.dispose();
      p.gullG.dispose();
      p.gullM.dispose();
      p.sun.dispose();
    };
  }, [parts, scene, world]);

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
    /** What a finger can touch of a thing now: its cover, or itself. */
    const touchable = (id: string): Mesh | null => {
      const l = live.current;
      if (l.taken.includes(id)) return null;
      const thing = l.layout.find((t) => t.id === id);
      if (!thing) return null;
      if (isCovered(thing, l.brushed[id] ?? 0))
        return parts.covers.get(id) ?? null;
      const m = parts.meshes.get(id);
      return m?.visible ? m : null;
    };
    const toScreen = (id: string): [number, number] | null => {
      const m = touchable(id);
      if (!m) return null;
      m.getWorldPosition(v);
      v.y += 0.1;
      v.project(camera);
      return [((v.x + 1) / 2) * size.width, ((1 - v.y) / 2) * size.height];
    };
    pickRef.current = (u, w) => {
      at.set(u * 2 - 1, 1 - w * 2);
      ray.setFromCamera(at, camera);
      const open = live.current.layout
        .map((t) => touchable(t.id))
        .filter((m) => m !== null);
      const hit = ray.intersectObjects(open, false)[0];
      if (hit) return hit.object.name;
      // A small finger's near miss counts.
      let best: string | null = null;
      let least = 52;
      for (const m of open) {
        const p = toScreen(m.name);
        if (!p) continue;
        const d = Math.hypot(p[0] - u * size.width, p[1] - w * size.height);
        if (d < least) {
          least = d;
          best = m.name;
        }
      }
      return best;
    };
    infoRef.current = () => ({
      ready: state.current.ready,
      calls: gl.info.render.calls,
      triangles: gl.info.render.triangles,
      spotOf: toScreen,
    });
    pictureRef.current = (id) => {
      const m = parts.meshes.get(id);
      return m ? pictureOf(gl, m) : null;
    };
    return () => {
      pickRef.current = null;
      infoRef.current = null;
      pictureRef.current = null;
    };
  }, [parts, camera, size, gl, pickRef, infoRef, pictureRef]);

  useFrame((_, delta) => {
    const dt = Math.min(0.05, delta);
    const s = state.current;
    s.t += dt;
    s.sinceFind += dt;
    const { layout: lay, taken: got, held: now, brushed: done } = live.current;
    // (Reduced motion: a much slower sea, no swaying.)
    world.update(isReducedMotion ? s.t * 0.35 : s.t);
    const cam = camera as PerspectiveCamera;
    const w = view.current;
    w.to = Math.max(-BEACH_HALF_M, Math.min(BEACH_HALF_M, w.to));
    w.x += (w.to - w.x) * (1 - Math.exp(-dt * 7));
    // An upright phone stands back a little.
    const back = Math.max(0, 1.35 - cam.aspect) * 2.6;
    const step = isReducedMotion ? 0 : 0.018 * Math.sin(w.x * 5);
    cam.position.set(w.x, 2.15 + back * 0.25 + step, 4.9 + back);
    cam.lookAt(w.x, 0.12 + back * 0.05, -3.1);
    parts.sun.position.set(w.x + 9, 7.4, -24);
    parts.sun.target.position.set(w.x, 0, 0);
    parts.fill.position.set(w.x - 3, 6, 9);
    parts.fill.target.position.set(w.x, 0, -1);

    if (now !== s.held) {
      s.held = now;
      s.heldAt = s.t;
    }
    for (const mesh of parts.meshes.values()) mesh.visible = false;
    for (const thing of lay) place(thing, got, now);
    // The sand brushed flat a stroke at a time, the seaweed thrown aside.
    for (const thing of lay) {
      const cover = parts.covers.get(thing.id);
      if (!cover) continue;
      const strokes = done[thing.id] ?? 0;
      const to = Math.min(1, strokes / (thing.hide === "sand" ? STROKES : 1));
      const was = s.gone.get(thing.id) ?? 0;
      const u = was + (to - was) * (1 - Math.exp(-dt * 9));
      s.gone.set(thing.id, u);
      if (thing.hide === "sand") {
        cover.scale.set(1 + 0.5 * u, Math.max(0.02, 1 - u), 1 + 0.5 * u);
        cover.position.y = -0.02 * u;
        cover.visible = u < 0.97;
      } else {
        cover.position.set(
          thing.x + 0.8 * u,
          0.5 * Math.sin(Math.PI * u),
          thing.z + 0.25 * u
        );
        cover.rotation.z = -0.5 * Math.sin(Math.PI * u);
      }
    }

    function place(
      thing: BeachThing,
      all: readonly string[],
      holding: unknown
    ) {
      const mesh = parts.meshes.get(thing.id);
      if (!mesh) return;
      const { size: k } = LOOKS[thing.id];
      const under = isCovered(thing, done[thing.id] ?? 0);
      const isHeld = thing.id === holding;
      const isTaken = all.includes(thing.id);
      if (isHeld) {
        // Up into our hand, washed clean and turning.
        const u = 1 - Math.exp(-(s.t - s.heldAt) * 6);
        AIM.set(0, cam.aspect < 1 ? 0.24 : 0.17, -1.75).applyMatrix4(
          cam.matrixWorld
        );
        if (s.heldAt === s.t) FROM.copy(mesh.position);
        // Every toy as big in the hand as the next, about its own middle.
        if (!mesh.geometry.boundingSphere)
          mesh.geometry.computeBoundingSphere();
        const ball = mesh.geometry.boundingSphere!;
        const wide = Math.min(1, cam.aspect * 1.25);
        const inHand = (HELD_M * wide) / ball.radius;
        TURN.set(0.35, isReducedMotion ? 0.7 : 0.7 + (s.t - s.heldAt) * 1.1, 0);
        mesh.quaternion.setFromEuler(TURN);
        mesh.scale.setScalar(k + (inHand - k) * u);
        AIM.sub(
          MIDDLE.copy(ball.center)
            .multiplyScalar(inHand)
            .applyQuaternion(mesh.quaternion)
        );
        mesh.position.lerpVectors(FROM, AIM, u);
        mesh.visible = true;
        mesh.castShadow = false;
        return;
      }
      mesh.castShadow = true;
      mesh.visible = !isTaken && !(under && thing.hide === "weed");
      TURN.set(thing.tip, thing.yaw, thing.tip);
      if (thing.hide === "wave") {
        // In and out with the sea's edge, rolling as it goes.
        const edge = seaEdge(thing.x, isReducedMotion ? s.t * 0.35 : s.t);
        mesh.position.set(thing.x, 0.02, edge - 0.12);
        if (!isReducedMotion) TURN.x += (edge + 4.5) * 2.2;
      } else if (thing.hide === "sand") {
        // Deep at first: a bright corner is all there is to see.
        const u = s.gone.get(thing.id) ?? 0;
        mesh.position.set(thing.x, -0.03 - 0.16 * (1 - u), thing.z);
        TURN.z += 0.7 * (1 - u);
      } else
        mesh.position.set(
          thing.x,
          thing.hide === "pool" ? -0.06 : -0.03,
          thing.z
        );
      mesh.quaternion.setFromEuler(TURN);
      mesh.scale.setScalar(k);
    }

    // After a while with no find, one near us catches the sun.
    const next = lay
      .filter((l) => l.hide === "open" && !got.includes(l.id))
      .sort((a, b) => Math.abs(a.x - w.x) - Math.abs(b.x - w.x))[0];
    const wink = next && !now ? Math.max(0, Math.sin(s.sinceFind * 1.5)) : 0;
    parts.star.visible = wink > 0 && s.sinceFind > 5;
    if (next) {
      parts.star.position.set(next.x, 0.42, next.z);
      parts.star.scale.setScalar(0.9 * wink ** 3);
    }
    parts.gulls.forEach((g, i) => {
      const a = s.t * 0.09 * (i % 2 ? -1 : 1) + i * 2.1;
      g.position.set(
        w.x * 0.4 + Math.cos(a) * (17 + i * 7),
        7.5 + i * 1.7 + 0.5 * Math.sin(s.t + i),
        -30 + Math.sin(a) * 9
      );
      g.rotation.set(0, -a + (i % 2 ? Math.PI : 0), 0.22);
      g.scale.set(0.9, 0.9 * (1 + 2.6 * Math.sin(s.t * 4.2 + i * 2)), 0.9);
    });
    if (!s.ready && s.t > 0.1) {
      s.ready = true;
      onReady();
    }
  });
  return null;
}

/** How big a toy is held up, its radius in metres. */
const HELD_M = 0.46;
const AIM = new Vector3();
const MIDDLE = new Vector3();
const FROM = new Vector3();
const TURN = new Euler();
