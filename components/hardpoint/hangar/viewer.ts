import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import { wearGear } from "./models/gear.js";
import { buildFigure } from "./models/people.js";
import { buildYours } from "./models/rivals.js";

/**
 * The Hangar's live 3D (0.42.0): your Walker and you, built from the same
 * models as every rendered picture, on turntables. Its own chunk: three.js
 * loads only when the Hangar opens.
 */

export type HangarSubject = "walker" | "you";

/** The part of the screen no panel covers, in CSS pixels from each edge. */
export interface HangarInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface HangarOptions {
  host: HTMLElement;
  faction: FactionId;
  stage: WalkerStageId;
  /** The commander whose part it wears (0.43.0). */
  trophy: CommanderId | null;
  subject: HangarSubject;
  insets: HangarInsets;
  /** Reduced motion: no slow turn, and the camera cuts. */
  isStill: boolean;
  /** The first frame is on screen. */
  onReady: () => void;
  /** The 3D went away (the browser took the context): show a picture. */
  onLost: () => void;
}

export interface HangarViewer {
  setSubject: (subject: HangarSubject) => void;
  setInsets: (insets: HangarInsets) => void;
  setTrophy: (trophy: CommanderId | null) => void;
  /** Turns whoever is shown by `radians` (the arrow keys). */
  turn: (radians: number) => void;
  dispose: () => void;
}

/** Neon and the rim light that goes with it, as in scripts/hardpoint-art. */
const LIGHT: Readonly<Record<FactionId, readonly [string, string]>> = {
  brass: ["#ffd400", "#ffb800"],
  rattlers: ["#ff4a0a", "#ff2a00"],
  quiet: ["#1dffb0", "#00e89a"],
  overwatch: ["#2f7bff", "#1257ff"],
};

const FOV = 26;
/** How many pixels a frame may have: an old iPad fills no more than this. */
const MAX_PIXELS = 2_600_000;
const MAX_ZOOM = 2.6;
/** Radians a second while nobody has touched it. */
const IDLE_TURN = 0.14;
/** Radians per CSS pixel of drag. */
const DRAG_TURN = 0.011;
/** How long the camera takes between your Walker and you. */
const FLY_MS = 900;
/** A frame slower than this, on average, drops the resolution. */
const SLOW_FRAME_MS = 36;

/** Colour, gain, width, height and place of one light in the studio. */
type EnvCard = readonly [
  string,
  number,
  number,
  number,
  number,
  number,
  number,
];

/** Car-studio light: a white blade overhead, neon down each side. */
function studioCards(
  rim: string,
  gain: { front: number; side: number; rim: number }
): EnvCard[] {
  return [
    ["#ffffff", 3, 16, 1.4, 0, 14, 7],
    ["#e8eeff", gain.front, 10, 12, -9, 9, 17],
    ["#ffffff", gain.side, 0.8, 16, -15, 5, 8],
    ["#ffffff", gain.side, 0.8, 16, 15, 5, 8],
    [rim, gain.rim, 2.2, 22, -13, 5, -9],
    [rim, gain.rim, 2.2, 22, 13, 5, -9],
    [rim, 0.8, 24, 1.2, 0, -9, 10],
  ];
}

/** Everything with a `dispose` made along the way. */
type Bin = { dispose: () => void }[];

/**
 * One mesh per material from a built model, so a few hundred parts draw in
 * a handful of calls. Parts inside a hidden group are left out.
 */
function bake(model: THREE.Object3D, bin: Bin): THREE.Group {
  model.updateMatrixWorld(true);
  const byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();
  const visit = (node: THREE.Object3D) => {
    if (!node.visible) return;
    // The models place a few parts at a rotation that isn't a number. The
    // rendered pictures never showed them; here they'd spoil a merged mesh.
    const isPlaced = !node.matrixWorld.elements.some(Number.isNaN);
    if (node instanceof THREE.Mesh && isPlaced) {
      const source = node.geometry as THREE.BufferGeometry;
      const part = source.index ? source.toNonIndexed() : source.clone();
      for (const name of Object.keys(part.attributes)) {
        if (name !== "position" && name !== "normal" && name !== "uv") {
          part.deleteAttribute(name);
        }
      }
      part.clearGroups();
      part.applyMatrix4(node.matrixWorld);
      const material = node.material as THREE.Material;
      const parts = byMaterial.get(material) ?? [];
      parts.push(part);
      byMaterial.set(material, parts);
      source.dispose();
    }
    node.children.forEach(visit);
  };
  visit(model);
  const baked = new THREE.Group();
  byMaterial.forEach((parts, material) => {
    // Turning, a flat plate catches the key light square on: a softer coat
    // keeps that a sheen, not a white flare.
    if (material instanceof THREE.MeshPhysicalMaterial) {
      material.clearcoatRoughness = Math.max(0.42, material.clearcoatRoughness);
    }
    const geometry = mergeGeometries(parts);
    parts.forEach((part) => part.dispose());
    if (!geometry) return;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    baked.add(mesh);
    bin.push(geometry, material);
  });
  return baked;
}

/** A soft round glow, for the haze behind them. */
function puffTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,.55)");
    g.addColorStop(0.5, "rgba(255,255,255,.16)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(canvas);
}

/** Scuffs for the wet floor's gloss. */
function floorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 512, 512);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) {
      const v = Math.round(90 + rnd() * 80);
      ctx.fillStyle = `rgba(${v},${v},${v},.35)`;
      ctx.beginPath();
      ctx.ellipse(
        rnd() * 512,
        rnd() * 512,
        2 + rnd() * 16,
        1 + rnd() * 5,
        0,
        0,
        7
      );
      ctx.fill();
    }
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(15, 15);
  return texture;
}

/** Someone on a turntable, and their reflection in the floor. */
interface Turntable {
  group: THREE.Group;
  mirror: THREE.Group;
  yaw: number;
  spin: number;
  /** Where the camera looks, and what must fit on screen around it. */
  at: THREE.Vector3;
  width: number;
  height: number;
  /** How far the camera sits below eye level, as a slope. */
  slope: number;
  dispose: () => void;
}

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Throws when the browser has no WebGL: the caller shows a picture. */
export function openHangar({
  host,
  faction,
  stage,
  trophy: firstTrophy,
  subject: firstSubject,
  insets: firstInsets,
  isStill,
  onReady,
  onLost,
}: HangarOptions): HangarViewer {
  const bin: Bin = [];
  const [neon, rim] = LIGHT[faction];
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
  });
  bin.push(renderer);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.35;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.display = "block";
  canvas.style.touchAction = "none";
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 400);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const makeEnv = (cards: readonly EnvCard[], base: number) => {
    const room = new THREE.Scene();
    room.background = new THREE.Color(base);
    const scrap: Bin = [];
    for (const [colour, gain, w, h, x, y, z] of cards) {
      const geometry = new THREE.PlaneGeometry(w, h);
      const material = new THREE.MeshBasicMaterial({
        color: new THREE.Color(colour).multiplyScalar(gain),
        side: THREE.DoubleSide,
      });
      scrap.push(geometry, material);
      const card = new THREE.Mesh(geometry, material);
      card.position.set(x, y, z);
      card.lookAt(0, 0, 0);
      room.add(card);
    }
    const target = pmrem.fromScene(room, 0.004);
    scrap.forEach((s) => s.dispose());
    bin.push(target);
    return target.texture;
  };

  const turntable = (
    model: THREE.Object3D,
    place: readonly [number, number, number],
    scale: number,
    yaw: number,
    slope: number
  ): Turntable => {
    const parts: Bin = [];
    const baked = bake(model, parts);
    const size = new THREE.Box3().setFromObject(baked);
    const group = new THREE.Group();
    group.add(baked);
    group.scale.setScalar(scale);
    group.position.set(...place);
    const mirrored = group.clone(true);
    mirrored.traverse((n) => {
      n.castShadow = false;
    });
    const mirror = new THREE.Group();
    mirror.scale.y = -1;
    mirror.add(mirrored);
    scene.add(group, mirror);
    const height = size.max.y * scale;
    return {
      group,
      mirror: mirrored,
      yaw,
      spin: 0,
      at: new THREE.Vector3(place[0], height / 2, place[2]),
      width: Math.max(size.max.x, -size.min.x) * 2 * scale,
      height,
      slope,
      dispose() {
        scene.remove(group, mirror);
        parts.forEach((part) => part.dispose());
      },
    };
  };

  const walkerEnv = makeEnv(
    [
      ...studioCards(rim, { front: 1.7, side: 1.8, rim: 12 }),
      ["#e8eeff", 2, 6, 10, -11, 8, 10],
    ],
    0x12151c
  );
  const buildWalker = (trophy: CommanderId | null) =>
    turntable(
      buildYours(neon, walkerEnv, stage, trophy),
      [0, 0, 0],
      1,
      0.3,
      -0.1
    );

  const subjects: Record<HangarSubject, Turntable> = {
    walker: buildWalker(firstTrophy),
    you: turntable(
      wearGear(
        buildFigure(
          "you",
          makeEnv(
            studioCards(rim, { front: 2.6, side: 3.4, rim: 16 }),
            0x1a1e28
          ),
          { neon, rim }
        )
      ),
      [3.4, 0, 6.6],
      0.44,
      -0.35,
      -0.06
    ),
  };

  const gloss = floorTexture();
  const floorGeometry = new THREE.PlaneGeometry(400, 400);
  const floorMaterial = new THREE.MeshPhysicalMaterial({
    color: 0x040508,
    metalness: 0.5,
    roughness: 0.24,
    roughnessMap: gloss,
    bumpMap: gloss,
    bumpScale: 1.2,
    transparent: true,
    opacity: 0.66,
  });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const puff = puffTexture();
  bin.push(gloss, floorGeometry, floorMaterial, puff);

  const haze = (
    opacity: number,
    at: readonly [number, number, number],
    w: number,
    h: number
  ) => {
    const material = new THREE.SpriteMaterial({
      map: puff,
      color: rim,
      opacity,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    bin.push(material);
    const sprite = new THREE.Sprite(material);
    sprite.position.set(...at);
    sprite.scale.set(w, h, 1);
    scene.add(sprite);
  };
  haze(0.12, [0, 8, -14], 34, 30);
  haze(0.12, [0, 0.4, -9], 36, 4);

  // The hangar itself: ribs of light running back into the dark.
  const ribMaterial = new THREE.MeshBasicMaterial({
    color: new THREE.Color(rim).multiplyScalar(0.5),
  });
  const postGeometry = new THREE.BoxGeometry(0.12, 22, 0.12);
  const beamGeometry = new THREE.BoxGeometry(30, 0.12, 0.12);
  bin.push(ribMaterial, postGeometry, beamGeometry);
  for (let i = 0; i < 4; i++) {
    const z = -16 - i * 16;
    for (const [geometry, x, y] of [
      [postGeometry, -15, 11],
      [postGeometry, 15, 11],
      [beamGeometry, 0, 22],
    ] as const) {
      for (const flip of [1, -1]) {
        const bar = new THREE.Mesh(geometry, ribMaterial);
        bar.position.set(x, y * flip, z);
        scene.add(bar);
      }
    }
  }

  const spot = (
    colour: string,
    power: number,
    from: readonly [number, number, number],
    to: readonly [number, number, number],
    angle: number,
    hasShadow: boolean
  ) => {
    const light = new THREE.SpotLight(colour, power, 0, angle, 0.7, 1.6);
    light.position.set(...from);
    light.target.position.set(...to);
    if (hasShadow) {
      light.castShadow = true;
      light.shadow.mapSize.set(1024, 1024);
      light.shadow.bias = -0.0004;
      light.shadow.normalBias = 0.03;
    }
    scene.add(light, light.target);
    bin.push(light);
  };
  spot("#f2f5ff", 420, [-12, 24, 26], [0, 7, 0], 0.5, true);
  spot(rim, 36, [12, 14, -16], [0, 8, 0], 0.6, false);

  const target = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType,
    samples: 4,
  });
  const composer = new EffectComposer(renderer, target);
  const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.26, 0.5, 1);
  const output = new OutputPass();
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(output);
  bin.push(target, composer, bloom, output);

  let insets = firstInsets;
  let width = 1;
  let height = 1;
  let quality = 1;
  let subject = firstSubject;
  let trophy = firstTrophy;
  /** 0: on your Walker, 1: on you. */
  let fly = subject === "you" ? 1 : 0;
  let zoom = 1;
  /** How far up the body a zoomed camera looks, -1 to 1. */
  let lift = 0.4;
  let isTouched = isStill;
  let isDisposed = false;
  let hasDrawn = false;
  let isDirty = true;
  let raf = 0;
  let last = 0;
  let slowness = 16;

  const resize = () => {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    const ratio =
      Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(MAX_PIXELS / (width * height))
      ) * quality;
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height);
    composer.setPixelRatio(ratio);
    composer.setSize(width, height);
    isDirty = true;
  };

  /** Where the camera stands to fit `who` in the free part of the screen. */
  const shotOf = (who: Turntable) => {
    const freeW = Math.max(80, width - insets.left - insets.right);
    const freeH = Math.max(80, height - insets.top - insets.bottom);
    const tan = Math.tan((FOV * Math.PI) / 360);
    const unit = (2 * tan) / height;
    return Math.max(
      (who.height * 1.06) / (freeH * unit),
      (who.width * 1.04) / (freeW * unit)
    );
  };

  const at = new THREE.Vector3();
  const place = () => {
    const { walker, you } = subjects;
    const t = smooth(fly);
    const lerp = (a: number, b: number) => a + (b - a) * t;
    const far = Math.exp(lerp(Math.log(shotOf(walker)), Math.log(shotOf(you))));
    at.lerpVectors(walker.at, you.at, t);
    at.y += (1 - 1 / zoom) * lift * lerp(walker.height, you.height) * 0.5;
    const distance = far / zoom;
    camera.aspect = width / height;
    camera.position.set(
      at.x,
      Math.max(0.35, at.y + lerp(walker.slope, you.slope) * distance),
      at.z + distance
    );
    camera.lookAt(at);
    camera.setViewOffset(
      width,
      height,
      (insets.right - insets.left) / 2,
      (insets.bottom - insets.top) / 2,
      width,
      height
    );
    for (const who of [walker, you]) {
      who.group.rotation.y = who.mirror.rotation.y = who.yaw;
    }
  };

  const frame = (now: number) => {
    raf = window.requestAnimationFrame(frame);
    const ms = last ? Math.min(100, now - last) : 16;
    last = now;
    const dt = ms / 1000;
    const goal = subject === "you" ? 1 : 0;
    if (fly !== goal) {
      const step = isStill ? 1 : ms / FLY_MS;
      fly = goal > fly ? Math.min(1, fly + step) : Math.max(0, fly - step);
      isDirty = true;
    }
    const who = subjects[subject];
    if (!isTouched) {
      who.yaw += IDLE_TURN * dt;
      isDirty = true;
    } else if (Math.abs(who.spin) > 0.01 && !pointers.size) {
      who.yaw += who.spin * dt;
      who.spin *= Math.exp(-3.2 * dt);
      isDirty = true;
    }
    if (!isDirty) {
      last = 0;
      return;
    }
    isDirty = false;
    place();
    composer.render(dt);
    if (!hasDrawn) {
      hasDrawn = true;
      onReady();
      return;
    }
    slowness += (ms - slowness) * 0.05;
    if (slowness > SLOW_FRAME_MS && quality > 0.5) {
      quality *= 0.75;
      slowness = 16;
      resize();
    }
  };

  const pointers = new Map<number, { x: number; y: number; t: number }>();
  let pinch = 0;
  const spread = () => {
    const [a, b] = Array.from(pointers.values());
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  const setZoom = (next: number) => {
    zoom = clamp(next, 1, MAX_ZOOM);
    isDirty = true;
  };
  const onDown = (event: PointerEvent) => {
    isTouched = true;
    canvas.setPointerCapture?.(event.pointerId);
    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
      t: event.timeStamp,
    });
    subjects[subject].spin = 0;
    pinch = spread();
  };
  const onMove = (event: PointerEvent) => {
    const from = pointers.get(event.pointerId);
    if (!from) return;
    const dx = event.clientX - from.x;
    const dy = event.clientY - from.y;
    const dt = Math.max(1, event.timeStamp - from.t) / 1000;
    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
      t: event.timeStamp,
    });
    if (pointers.size > 1) {
      const now = spread();
      if (pinch > 0 && now > 0) setZoom(zoom * (now / pinch));
      pinch = now;
      return;
    }
    const who = subjects[subject];
    who.yaw += dx * DRAG_TURN;
    who.spin = clamp(who.spin * 0.6 + ((dx * DRAG_TURN) / dt) * 0.4, -9, 9);
    lift = clamp(lift + (dy / height) * 3, -1, 1);
    isDirty = true;
  };
  const onUp = (event: PointerEvent) => {
    const from = pointers.get(event.pointerId);
    pointers.delete(event.pointerId);
    // Held still before letting go: it stays where it was put.
    if (from && event.timeStamp - from.t > 80) subjects[subject].spin = 0;
    if (isStill) subjects[subject].spin = 0;
    pinch = spread();
  };
  const onWheel = (event: WheelEvent) => {
    event.preventDefault();
    isTouched = true;
    setZoom(zoom * Math.exp(-event.deltaY * 0.0016));
  };
  const handleLost = (event: Event) => {
    event.preventDefault();
    if (!isDisposed) onLost();
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  canvas.addEventListener("webglcontextlost", handleLost);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  raf = window.requestAnimationFrame(frame);

  return {
    setSubject(next) {
      if (next === subject) return;
      subject = next;
      zoom = 1;
      isDirty = true;
    },
    setInsets(next) {
      insets = next;
      isDirty = true;
    },
    setTrophy(next) {
      if (next === trophy || isDisposed) return;
      trophy = next;
      const old = subjects.walker;
      subjects.walker = { ...buildWalker(next), yaw: old.yaw, spin: old.spin };
      old.dispose();
      isDirty = true;
    },
    turn(radians) {
      isTouched = true;
      subjects[subject].yaw += radians;
      isDirty = true;
    },
    dispose() {
      if (isDisposed) return;
      isDisposed = true;
      window.cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.remove();
      pmrem.dispose();
      subjects.walker.dispose();
      subjects.you.dispose();
      for (let i = bin.length - 1; i >= 0; i--) bin[i].dispose();
      renderer.forceContextLoss();
    },
  };
}
