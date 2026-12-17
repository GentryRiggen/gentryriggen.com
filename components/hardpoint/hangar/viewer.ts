import * as THREE from "three";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import {
  addLamp,
  buildHall,
  makePainter,
  type Paint,
  paintModel,
  type PaintStyle,
} from "./models/paint.js";
import { buildFigure } from "./models/people.js";
import { figureOfYou } from "../pilot";
import { bakeJoints, EASY, rigWalker, strike } from "./models/rig.js";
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
  /** How the paint goes on. */
  style?: PaintStyle;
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

const NEON: Readonly<Record<FactionId, string>> = {
  brass: "#e4ff1a",
  rattlers: "#ff2e9f",
  quiet: "#9b5cff",
  overwatch: "#12e2ff",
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

/** Everything with a `dispose` made along the way. */
type Bin = { dispose: () => void }[];

/** Someone on a turntable. */
interface Turntable {
  group: THREE.Group;
  /** Moves whatever never rests: wings, rotors, cloth. */
  live: (seconds: number) => void;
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
  style = "splat",
  trophy: firstTrophy,
  subject: firstSubject,
  insets: firstInsets,
  isStill,
  onReady,
  onLost,
}: HangarOptions): HangarViewer {
  const bin: Bin = [];
  const neon = NEON[faction];
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
  });
  bin.push(renderer);
  const canvas = renderer.domElement;
  canvas.setAttribute("aria-hidden", "true");
  canvas.style.display = "block";
  canvas.style.touchAction = "none";
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 400);

  const turntable = (
    model: THREE.Group,
    kind: "walker" | "figure",
    place: readonly [number, number, number],
    scale: number,
    yaw: number,
    slope: number
  ): Turntable => {
    const rig = kind === "walker" ? rigWalker(model) : null;
    const paint: Paint = paintModel(model, { faction, neon, style, kind });
    const baked = bakeJoints(model);
    const size = new THREE.Box3().setFromObject(model);
    const group = new THREE.Group();
    group.add(model);
    group.scale.setScalar(scale);
    group.position.set(...place);
    scene.add(group);
    const height = size.max.y * scale;
    return {
      group,
      live(seconds) {
        if (rig) strike(rig, EASY, seconds);
        else model.userData.idle?.(seconds);
        paint.wind.value.set(seconds, 1);
      },
      yaw,
      spin: 0,
      at: new THREE.Vector3(place[0], height / 2, place[2]),
      // Turned side on, a gun or a cape is as wide as it is deep.
      width:
        Math.max(
          size.max.x,
          -size.min.x,
          size.max.z * 0.86,
          -size.min.z * 0.86
        ) *
        2 *
        scale,
      height,
      slope,
      dispose() {
        scene.remove(group);
        baked.dispose();
        model.traverse((part) => {
          if (part instanceof THREE.SkinnedMesh) part.skeleton.dispose();
        });
        paint.materials.forEach((material) => material.dispose());
      },
    };
  };

  const buildWalker = (trophy: CommanderId | null) =>
    turntable(
      buildYours(neon, null, stage, trophy),
      "walker",
      [0, 0, 0],
      1,
      0.3,
      -0.1
    );

  const subjects: Record<HangarSubject, Turntable> = {
    walker: buildWalker(firstTrophy),
    you: turntable(
      buildFigure(figureOfYou(), null, { neon, rim: neon }, 1.15),
      "figure",
      [3.4, 0, 6.6],
      0.44,
      -0.35,
      -0.06
    ),
  };
  for (const wall of buildHall(scene, { style, faction, neon })) {
    bin.push(wall.geometry, wall.material);
  }
  addLamp(scene, new THREE.Vector3(0, 7, 0), 20, new THREE.Vector3(0, 0, 1), {
    up: 0.75,
    front: 1,
    mapSize: 1024,
  });
  const painter = makePainter(renderer);
  bin.push(painter);

  let insets = firstInsets;
  let width = 1;
  let height = 1;
  let pixels = 1;
  let seconds = 0;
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
    painter.setSize(width * ratio, height * ratio);
    pixels = ratio;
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
      who.group.rotation.y = who.yaw;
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
    // Its trophy never quite rests.
    if (!isStill) isDirty = true;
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
    seconds += dt;
    if (!isStill) {
      subjects.walker.live(seconds);
      subjects.you.live(seconds);
    }
    painter.render(scene, camera, {
      neon,
      unit: (Math.min(width, height) * pixels) / 560,
      depth: 1.1,
    });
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
      subjects.walker.dispose();
      subjects.you.dispose();
      for (let i = bin.length - 1; i >= 0; i--) bin[i].dispose();
      renderer.forceContextLoss();
    },
  };
}
