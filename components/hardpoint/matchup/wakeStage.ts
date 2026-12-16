import * as THREE from "three";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import type { WalkerWho } from "../art/art";
import { fadeEdges } from "../art/fadeEdges";
import {
  addLamp,
  bleedOf,
  buildHall,
  makePainter,
  paintModel,
} from "../hangar/models/paint.js";
import { bakeJoints, rigWalker, strike } from "../hangar/models/rig.js";
import { buildWho, STAGE_SHOT } from "../hangar/models/walkers.js";
import { makeWakeFx, type WakeFx } from "./wakeFx";
import {
  EYES_AT,
  glowAt,
  mixPose,
  MOVE_AT,
  type Pose,
  roomAt,
  wakePose,
  waveAt,
} from "./wakePoses";

/**
 * The matchup's two Walkers in live 3D (0.51.0), so they can wake up and
 * move. Framed and lit exactly as their pictures are, which stay underneath:
 * a side fades in over its picture when it is ready, and if that is after
 * its lights came on, it carries on from there. Its own chunk.
 *
 * One WebGL canvas, never on the page, draws each side in turn into that
 * side's own 2D canvas.
 */

export interface WakeSide {
  canvas: HTMLCanvasElement;
  who: WalkerWho;
  stage?: WalkerStageId;
  trophy?: CommanderId | null;
  /** When its pilot is aboard, in seconds on the boarding clock. */
  wakesAt: number;
  /** Its first frame is drawn. */
  onLive: () => void;
}

interface WakeOptions {
  /** Theirs, then yours. */
  sides: readonly WakeSide[];
  /** When boarding started, by `performance.now()`. */
  startedAt: number;
  /** Somebody's move landed. */
  onMove: (faction: FactionId) => void;
  /** The browser took the 3D back: show the pictures. */
  onLost: () => void;
}

/** No more pixels than this down a side: an old iPad's share. */
const MAX_TALL = 1000;
/** A frame slower than this, on average, drops the resolution. */
const SLOW_FRAME_MS = 40;
/** A side this much later than its pilot joins with its lights on. */
const LATE = 0.2;
/** Where a late side picks up: standing, eyes on, about to move. */
const JOIN_AT = EYES_AT + 0.14;

interface Live extends WakeSide {
  ctx: CanvasRenderingContext2D;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  faction: FactionId;
  neon: string;
  depth: number;
  fx: WakeFx;
  /** The boarding clock's time when it climbed aboard. */
  from: number;
  /** When it took over from its picture, on its own clock. */
  joined: number;
  hasMoved: boolean;
  pose: (t: number) => void;
  dispose: () => void;
}

/** Lets the pilots keep running between the heavy parts. */
const breathe = () => new Promise((resolve) => window.setTimeout(resolve, 30));

function build(side: WakeSide, isRight: boolean): Live {
  const ctx = side.canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("No canvas");
  const who = side.who.replace("them-", "you-");
  const { faction, neon, walker } = buildWho(
    who,
    side.stage,
    side.trophy ?? null
  );
  const id = faction as FactionId;
  const isYours = who.startsWith("you-");
  const yaw = isYours ? STAGE_SHOT.yaw : -STAGE_SHOT.yaw;
  const scene = new THREE.Scene();
  const { w, h, fov, cam, look } = STAGE_SHOT;
  const camera = new THREE.PerspectiveCamera(fov, w / h, 0.1, 900);
  camera.position.set(cam[0], cam[1], cam[2]);
  camera.lookAt(look[0], look[1], look[2]);
  const eye = camera.position.clone();

  // Lit as the picture is: measured standing, with every part on.
  walker.rotation.y = yaw;
  scene.add(walker);
  walker.updateMatrixWorld(true);
  const box = new THREE.Box3();
  walker.traverse((part: THREE.Object3D) => {
    if (!(part instanceof THREE.Mesh)) return;
    const b = new THREE.Box3().setFromObject(part);
    if (Number.isFinite(b.min.length() + b.max.length())) box.union(b);
  });
  const mid = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3()).length();
  const far = eye.distanceTo(mid);
  camera.near = Math.max(0.1, far - size * 1.5);
  camera.far = far + size * 3;
  camera.updateProjectionMatrix();

  const tall = walker.scale.y;
  walker.rotation.y = 0;
  walker.updateMatrixWorld(true);
  const rig = rigWalker(walker);
  walker.userData.yaw = yaw;
  const paint = paintModel(walker, { faction, neon, kind: "walker" });
  const baked = bakeJoints(walker);
  addLamp(scene, mid, size, eye.clone().sub(mid).normalize(), {
    up: 0.7,
    front: 0.95,
    mapSize: 1024,
  });
  const walls = buildHall(scene, { style: "splat", faction, neon });
  const toFoe = isRight ? -1 : 1;

  return {
    ...side,
    ctx,
    scene,
    camera,
    faction: id,
    neon,
    depth: size * 0.05,
    fx: makeWakeFx(id, neon, bleedOf(neon)),
    from: side.wakesAt,
    joined: 0,
    hasMoved: false,
    pose(t) {
      const { joined } = this;
      let p: Pose = wakePose(id, Math.max(0, t));
      if (joined > 0 && t < joined + 0.4)
        p = mixPose(wakePose(id, 0), p, Math.max(0, (t - joined - 0.1) / 0.3));
      strike(
        rig,
        {
          ...p,
          twist: p.twist * toFoe,
          look: p.look * toFoe,
          roll: p.roll * toFoe,
        },
        Math.max(0, t)
      );
      // Asleep it sags, as in its picture.
      const up = Math.min(1, Math.max(0, t / 0.5));
      walker.scale.y = tall * (0.965 + 0.035 * up);
      walker.rotation.x = 0.05 * (1 - up);
      paint.wave.value = joined > 0 ? 1000 : waveAt(t);
      paint.wind.value.set(Math.max(0, t), up);
      // Its move shakes whoever is watching.
      const jolt =
        t < MOVE_AT || id === "quiet" ? 0 : 0.32 * Math.exp(-(t - MOVE_AT) * 7);
      camera.position.set(
        eye.x + jolt * Math.sin(t * 71),
        eye.y + jolt * Math.cos(t * 83),
        eye.z
      );
    },
    dispose() {
      baked.dispose();
      paint.materials.forEach((m: THREE.Material) => m.dispose());
      for (const k of walls) {
        k.geometry.dispose();
        k.material.dispose();
      }
    },
  };
}

/** Throws when the browser has no WebGL: the pictures are still there. */
export function openWake({
  sides,
  startedAt,
  onMove,
  onLost,
}: WakeOptions): () => void {
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
  });
  const canvas = renderer.domElement;
  const painter = makePainter(renderer);
  const live: Live[] = [];
  let isDisposed = false;
  let raf = 0;
  let turn = 0;
  let last = 0;
  let slowness = 16;
  let quality = 1;
  let w = 0;
  let h = 0;

  const resize = () => {
    const tall = Math.max(...sides.map((s) => s.canvas.clientHeight), 200);
    h = Math.round(
      Math.min(MAX_TALL, tall * Math.min(2, window.devicePixelRatio || 1)) *
        quality
    );
    w = Math.round((h * STAGE_SHOT.w) / STAGE_SHOT.h);
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    painter.setSize(w, h);
    for (const s of sides) {
      // Setting a size clears it, so only when it changes.
      if (s.canvas.width !== w) s.canvas.width = w;
      if (s.canvas.height !== h) s.canvas.height = h;
    }
  };

  const draw = (side: Live, now: number) => {
    const t = (now - startedAt) / 1000 - side.from;
    side.pose(t);
    painter.render(side.scene, side.camera, {
      neon: side.neon,
      unit: h / STAGE_SHOT.design,
      depth: side.depth,
      // The room is darker while it sleeps.
      expose: side.joined > 0 ? 1.5 : 0.75 + 0.75 * roomAt(t),
      glow: side.joined > 0 ? glowAt(Math.max(t, EYES_AT + 0.2)) : glowAt(t),
    });
    const { ctx } = side;
    ctx.drawImage(canvas, 0, 0, w, h);
    side.fx(ctx, w, h, t);
    fadeEdges(ctx, w, h);
    if (!side.hasMoved && t >= MOVE_AT) {
      side.hasMoved = true;
      onMove(side.faction);
    }
  };

  const frame = (now: number) => {
    raf = window.requestAnimationFrame(frame);
    if (!live.length) return;
    turn = (turn + 1) % live.length;
    draw(live[turn], now);
    const ms = last ? Math.min(200, now - last) : 16;
    last = now;
    slowness += (ms - slowness) * 0.06;
    if (slowness > SLOW_FRAME_MS && quality > 0.5) {
      quality *= 0.75;
      slowness = 16;
      resize();
      live.forEach((side) => draw(side, now));
    }
  };

  const dispose = () => {
    if (isDisposed) return;
    isDisposed = true;
    window.cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    live.forEach((side) => side.dispose());
    painter.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    if (isDisposed) return;
    dispose();
    onLost();
  });

  const start = async () => {
    resize();
    window.addEventListener("resize", resize);
    raf = window.requestAnimationFrame(frame);
    for (const [i, side] of sides.entries()) {
      await breathe();
      if (isDisposed) return;
      const one = build(side, i === 0);
      one.pose(0);
      await breathe();
      if (isDisposed) return one.dispose();
      await painter.warm(one.scene, one.camera);
      if (isDisposed) return one.dispose();
      const now = performance.now();
      const t = (now - startedAt) / 1000;
      if (t > one.from + LATE) {
        one.from = t - JOIN_AT;
        one.joined = JOIN_AT;
      }
      draw(one, now);
      live.push(one);
      one.onLive();
    }
  };
  start().catch(() => {
    if (isDisposed) return;
    dispose();
    onLost();
  });
  return dispose;
}
