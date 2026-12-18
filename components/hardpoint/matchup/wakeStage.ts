import * as THREE from "three";
import type { FactionId } from "@/lib/hardpoint/battle/types";
import type { CommanderId } from "@/lib/hardpoint/commander/commanders";
import type { WalkerStageId } from "@/lib/hardpoint/walker/stages";
import type { WalkerWho } from "../art/art";
import { fadeEdges } from "../art/fadeEdges";
import type { SoundName } from "../audio/sound";
import { makeWalker } from "../cinema/actor";
import { ARRIVALS, type Take } from "../cinema/arrivals/scenes";
import { makeFx } from "../cinema/fx";
import { clamp } from "../cinema/stage";
import {
  addLamp,
  bleedOf,
  buildHall,
  makePainter,
  paintModel,
} from "../hangar/models/paint.js";
import { bakeJoints, rigWalker, strike } from "../hangar/models/rig.js";
import { buildWho, STAGE_SHOT } from "../hangar/models/walkers.js";
import type { EntryId } from "./arrivals";
import { type Rushing, rushSome } from "./rush";
import { makeWakeFx, type WakeFx } from "./wakeFx";
import {
  EASY,
  EYES_AT,
  glowAt,
  mixPose,
  MOVE_AT,
  READY_AT,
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
 * Any other way in than the rope (0.54.0, cinema/arrivals) has no pictures
 * under it, so it waits until both sides are built, and runs on its own
 * clock from then.
 *
 * One WebGL canvas, never on the page, draws each side in turn into that
 * side's own 2D canvas.
 */

export interface WakeSide {
  canvas: HTMLCanvasElement;
  who: WalkerWho;
  stage?: WalkerStageId;
  trophy?: CommanderId | null;
  /** How it turns up. */
  entry: EntryId;
  /** How long after both are ready, for any entry but the rope. */
  waits: number;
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
  /** An arrival's own sounds. */
  onSound: (name: SoundName) => void;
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
  /** An arrival's: its clock, and how it is lit. Null is the rope. */
  film: Film | null;
  dispose: () => void;
}

interface Film {
  advance: (seconds: number) => void;
  /** Ready to draw, `h` pixels tall. */
  show: (h: number) => Light;
  overlay: (g: CanvasRenderingContext2D, w: number, h: number) => void;
  isPlaying: () => boolean;
  /** On its mark, and waking. */
  isIn: () => boolean;
  /** The waking's own seconds. */
  wakeT: () => number;
}

interface Light {
  expose: number;
  glow: number;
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
    film: null,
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

/** Nothing moves further than this between two steps. */
const STEP = 1 / 60;
/** From an arrival's last pose into the waking. */
const BLEND = 0.3;

/** A side with an arrival: the same shot, and a film on top of it. */
function buildFilm(
  side: WakeSide,
  isRight: boolean,
  entry: Exclude<EntryId, "rope">,
  onSound: (name: SoundName) => void
): Live {
  const ctx = side.canvas.getContext("2d", { alpha: false });
  if (!ctx) throw new Error("No canvas");
  const isYours = side.who.startsWith("you-");
  const toFoe = isRight ? -1 : 1;
  const walker = makeWalker({
    who: side.who,
    stage: side.stage,
    trophy: side.trophy,
    yaw: isYours ? STAGE_SHOT.yaw : -STAGE_SHOT.yaw,
    isBrittle: entry === "parts",
  });
  const { neon } = walker;
  const id = walker.faction as FactionId;
  const deep = bleedOf(neon);
  const scene = new THREE.Scene();
  const { w, h, fov, cam, look } = STAGE_SHOT;
  const camera = new THREE.PerspectiveCamera(fov, w / h, 4, 110);
  camera.position.set(cam[0], cam[1], cam[2]);
  camera.lookAt(look[0], look[1], look[2]);
  const eye = camera.position.clone();
  scene.add(walker.root);
  const size = 22;
  const lamp = addLamp(
    scene,
    new THREE.Vector3(0, 7, 0),
    size,
    new THREE.Vector3(0, 0, 1),
    { up: 0.7, front: 0.95, mapSize: 1024 }
  );
  const walls = buildHall(scene, { style: "splat", faction: id, neon });
  const fx = makeFx(scene, neon, deep);
  const bin: { dispose: () => void }[] = [walker, fx];
  for (const k of walls) bin.push(k.geometry, k.material);
  let t = 0;
  let cue = 0;
  let knock = 0;
  let take: Take = { pose: EASY };
  const arrival = ARRIVALS[entry](
    {
      scene,
      fx,
      neon,
      deep,
      toFoe,
      lamp,
      walls,
      shake: (strength) => {
        knock = Math.max(knock, strength);
      },
      keep: (thing) => bin.push(thing),
    },
    walker
  );
  const cues = [...arrival.cues].sort((a, b) => a[0] - b[0]);
  const wakeT = () => arrival.joins + t - arrival.lands;

  const strikeIt = () => {
    const isIn = t >= arrival.lands;
    const last: Pose = { ...EASY, ...take.pose };
    const p = isIn
      ? mixPose(last, wakePose(id, wakeT()), clamp((t - arrival.lands) / BLEND))
      : last;
    walker.pose(
      {
        ...p,
        twist: p.twist * toFoe,
        look: p.look * toFoe,
        roll: p.roll * toFoe,
      },
      isIn ? {} : take.stance,
      t
    );
    if (!isIn && take.stride) walker.stride(...take.stride);
    walker.paint.wave.value = isIn
      ? arrival.joins >= EYES_AT
        ? 1000
        : waveAt(wakeT())
      : (take.wave ?? 1000);
    walker.paint.wind.value.set(t, 1);
  };

  const film: Film = {
    wakeT,
    isIn: () => t >= arrival.lands,
    isPlaying: () => t < arrival.lands + 1.5,
    advance(seconds) {
      const until = t + seconds;
      while (t < until - 1e-6) {
        const dt = Math.min(STEP, until - t);
        t += dt;
        knock *= Math.exp(-dt * 5);
        while (cue < cues.length && t >= cues[cue][0]) {
          const what = cues[cue++][1];
          if (typeof what === "string") onSound(what);
          else what();
        }
        if (t < arrival.lands) take = arrival.act(t, dt);
        arrival.props?.(t, dt);
        fx.step(dt);
      }
      strikeIt();
    },
    show(tall) {
      const jolt = knock * 0.5 * (isRight ? 1 : -1);
      const move =
        wakeT() < MOVE_AT || id === "quiet" || t < arrival.lands
          ? 0
          : 0.32 * Math.exp(-(wakeT() - MOVE_AT) * 7);
      camera.position.set(
        eye.x + (jolt + move) * Math.sin(t * 71),
        eye.y + (jolt + move) * Math.cos(t * 83),
        eye.z
      );
      fx.show(tall / (2 * Math.tan((fov * Math.PI) / 360)));
      if (t < arrival.lands)
        return { expose: 1.5 * (take.expose ?? 1), glow: take.glow ?? 1 };
      const at = wakeT();
      return arrival.joins >= EYES_AT
        ? { expose: 1.5, glow: glowAt(at) }
        : { expose: 0.75 + 0.75 * roomAt(at), glow: glowAt(at) };
    },
    overlay: (g, wide, tall) => fx.overlay(g, wide, tall),
  };

  return {
    ...side,
    ctx,
    scene,
    camera,
    faction: id,
    neon,
    depth: size * 0.05,
    fx: makeWakeFx(id, neon, deep),
    from: 0,
    joined: 0,
    hasMoved: false,
    film,
    pose() {
      take = arrival.act(0, 0);
      strikeIt();
      arrival.props?.(0, 0);
    },
    dispose: () => bin.forEach((k) => k.dispose()),
  };
}

/** Both arrivals playing, and what a tap does to them. */
export interface WakeControl {
  close: () => void;
  /**
   * Both Walkers are there, awake and ready, at once and silently (0.64.0:
   * a tap ends the arrivals). Asked before they are built, it happens as
   * each is.
   */
  rush: () => void;
}

/** A rushed side is this far into its waking: standing, ready. */
const RUSHED_TO = READY_AT + 0.1;

/** A side whose film a rush is still playing on. */
interface RushingSide extends Rushing {
  side: Live;
}

/** Throws when the browser has no WebGL: the pictures are still there. */
export function openWake({
  sides,
  startedAt,
  onMove,
  onSound,
  onLost,
}: WakeOptions): WakeControl {
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
  });
  const canvas = renderer.domElement;
  const painter = makePainter(renderer);
  const live: Live[] = [];
  /** Built, and waiting for the other side. */
  const films: Live[] = [];
  let isDisposed = false;
  let raf = 0;
  let turn = 0;
  let last = 0;
  let slowness = 16;
  let quality = 1;
  /** When both sides were built: the arrivals' clock. */
  let readyAt = 0;
  /** Fast enough to draw both sides every frame while they arrive. */
  let isQuick = true;
  /** Seconds the boarding clock was moved on by a rush. */
  let skew = 0;
  let isRushed = false;
  /** Films a rush is still playing on, a slice a frame (rush.ts). */
  let rushing: RushingSide[] = [];
  /** Rushing on: the arrivals' sounds are not heard. */
  let isQuiet = false;
  /** The boarding clock, in seconds. */
  const clock = (now: number) => (now - startedAt) / 1000 + skew;
  const sound = (name: SoundName) => {
    if (!isQuiet) onSound(name);
  };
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

  const drawFilm = (side: Live, film: Film) => {
    painter.render(side.scene, side.camera, {
      neon: side.neon,
      unit: h / STAGE_SHOT.design,
      depth: side.depth,
      ...film.show(h),
    });
    const { ctx } = side;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(canvas, 0, 0, w, h);
    side.fx(ctx, w, h, film.isIn() ? film.wakeT() : -1);
    film.overlay(ctx, w, h);
    fadeEdges(ctx, w, h);
    if (!side.hasMoved && film.wakeT() >= MOVE_AT) {
      side.hasMoved = true;
      onMove(side.faction);
    }
  };

  const draw = (side: Live, now: number) => {
    if (side.film) return drawFilm(side, side.film);
    const t = clock(now) - side.from;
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
    const ms = last ? Math.min(200, now - last) : 16;
    last = now;
    const wasRushing = rushOn();
    // A hidden tab or a stall slows an arrival, and never skips it.
    if (readyAt)
      for (const side of live)
        if (
          now - readyAt >= side.waits * 1000 &&
          !rushing.some((r) => r.side === side)
        )
          side.film?.advance(Math.min(0.06, ms / 1000));
    if (slowness > 23) isQuick = false;
    if (wasRushing || (isQuick && live.some((side) => side.film?.isPlaying())))
      live.forEach((side) => draw(side, now));
    else {
      turn = (turn + 1) % live.length;
      draw(live[turn], now);
    }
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
    new Set([...live, ...films]).forEach((side) => side.dispose());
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
      const one =
        side.entry === "rope"
          ? build(side, i === 0)
          : buildFilm(side, i === 0, side.entry, sound);
      one.pose(0);
      await breathe();
      if (isDisposed) return one.dispose();
      await painter.warm(one.scene, one.camera);
      if (isDisposed) return one.dispose();
      if (one.film) {
        films.push(one);
        continue;
      }
      const now = performance.now();
      const t = clock(now);
      if (t > one.from + LATE) {
        one.from = t - JOIN_AT;
        one.joined = JOIN_AT;
      }
      if (isRushed) settle(one, now);
      draw(one, now);
      live.push(one);
      one.onLive();
    }
    for (const one of films) {
      if (isRushed) settle(one, performance.now());
      draw(one, 0);
      live.push(one);
      one.onLive();
    }
    readyAt = performance.now();
    last = 0;
    slowness = 16;
  };
  /**
   * Puts a side where its arrival ends: awake, ready, quiet. The rope's
   * clock just moves on; a film is played there by `rushOn`, a slice at a
   * time (0.65.3: once up to 900 steps inside the tap).
   */
  const settle = (side: Live, now: number) => {
    side.hasMoved = true;
    const { film } = side;
    if (!film) {
      skew = Math.max(skew, side.from + RUSHED_TO - (now - startedAt) / 1000);
      return;
    }
    if (rushing.some((r) => r.side === side)) return;
    rushing.push({
      side,
      rushed: 0,
      advance: film.advance,
      isThere: () => film.wakeT() >= RUSHED_TO,
    });
  };

  /** One slice of the rush, silently. Whether there was any to play. */
  const rushOn = (): boolean => {
    if (!rushing.length) return false;
    isQuiet = true;
    try {
      rushing = rushSome(rushing);
    } finally {
      isQuiet = false;
    }
    return true;
  };

  start().catch(() => {
    if (isDisposed) return;
    dispose();
    onLost();
  });
  return {
    close: dispose,
    rush() {
      if (isDisposed || isRushed) return;
      isRushed = true;
      const now = performance.now();
      live.forEach((side) => settle(side, now));
      // The first slice in the tap; the frames play the rest.
      rushOn();
      // The rope's clock moved: every side is drawn where it now is.
      live.forEach((side) => draw(side, now));
    },
  };
}
