import * as THREE from "three";
import { fadeEdges } from "../art/fadeEdges";
import type { SoundName } from "../audio/sound";
import {
  addLamp,
  bleedOf,
  buildHall,
  makePainter,
} from "../hangar/models/paint.js";
import { type Fx, makeFx } from "./fx";

/**
 * A small film set (0.53.0): a hall, a lamp, a camera and a clock, drawn to
 * one canvas. What happens on it is a `Script`: the same steps every time,
 * so a scene plays alike on every device. Its own chunk, with three.js.
 */

export interface Shot {
  /** What the camera looks at. */
  at: readonly [number, number, number];
  /** How much must fit, in the Walker's units (it is about 14 tall). */
  tall: number;
  wide: number;
  /** Where it stands: round it, and above (or below) it, in radians. */
  yaw: number;
  pitch: number;
}

export interface Light {
  /** The room, 1 is normal. */
  expose: number;
  glow: number;
}

export interface Script {
  /** When it is over, in seconds. */
  end: number;
  /** Sounds and one-off things, each at its own moment. */
  cues: readonly (readonly [at: number, what: SoundName | (() => void)])[];
  /** Everything that moves, `dt` after the last time. */
  step: (t: number, dt: number) => void;
  shot: (t: number) => Shot;
  light?: (t: number) => Partial<Light>;
  /** How fast the fire burns: under 1 is slow motion. */
  pace?: (t: number) => number;
  dispose: () => void;
}

export interface Set3D {
  scene: THREE.Scene;
  fx: Fx;
  neon: string;
  deep: string;
  /** Shakes the camera: 1 is a Walker hitting the ground. */
  shake: (strength: number) => void;
  /** Cleared away with the scene. */
  keep: (thing: { dispose: () => void }) => void;
}

/** Where a camera takes over from the last one, eased. */
export const mix = (a: number, b: number, n: number) => a + (b - a) * n;
export const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** 0 to 1 between two moments, eased at both ends. */
export const ease = (t: number, from: number, to: number) => {
  const n = clamp((t - from) / (to - from));
  return n * n * (3 - 2 * n);
};
/** 0 to 1 between two moments, faster and faster. */
export const drop = (t: number, from: number, to: number) =>
  clamp((t - from) / (to - from)) ** 2.2;
export const pulse = (t: number, at: number, fade: number) =>
  t < at ? 0 : Math.exp(-(t - at) * fade);

export function mixShot(a: Shot, b: Shot, n: number): Shot {
  return {
    at: [
      mix(a.at[0], b.at[0], n),
      mix(a.at[1], b.at[1], n),
      mix(a.at[2], b.at[2], n),
    ],
    tall: mix(a.tall, b.tall, n),
    wide: mix(a.wide, b.wide, n),
    yaw: mix(a.yaw, b.yaw, n),
    pitch: mix(a.pitch, b.pitch, n),
  };
}

const FOV = 28;
/** The most pixels a frame may have: an old iPad's share. */
const MAX_PIXELS = 1_500_000;
/** A frame slower than this, on average, drops the resolution. */
const SLOW_FRAME_MS = 38;
/** Nothing moves further than this between two steps. */
const STEP = 1 / 60;

interface StageOptions {
  canvas: HTMLCanvasElement;
  faction: string;
  neon: string;
  /** Its edges fade to black, as a Walker's picture does. */
  isFaded?: boolean;
  /** Puts everyone in their places. */
  write: (set: Set3D) => Script | Promise<Script>;
  onSound: (name: SoundName) => void;
  /** The first frame is drawn. */
  onLive: () => void;
  onDone: () => void;
  /** It can't be shown: no WebGL, or the browser took it back. */
  onLost: () => void;
}

/** A film running, and what a tap does to it. */
export interface StageControl {
  close: () => void;
  /**
   * Plays it on at once, silently, until `until` says so or it is over
   * (0.64.0: a tap ends the part playing). Asked before it is ready, it
   * happens as soon as it is.
   */
  rush: (until: () => boolean) => void;
}

/** The longest a rush plays through: a film that never ends stops there. */
const RUSH_MAX_S = 30;

export function openStage({
  canvas,
  faction,
  neon,
  isFaded = false,
  write,
  onSound,
  onLive,
  onDone,
  onLost,
}: StageOptions): StageControl {
  const out = canvas.getContext("2d", { alpha: false });
  if (!out) throw new Error("No canvas");
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: "high-performance",
  });
  const painter = makePainter(renderer);
  const deep = bleedOf(neon);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 160);
  const fx = makeFx(scene, neon, deep);
  const bin: { dispose: () => void }[] = [];
  let script: Script | null = null;
  let isDisposed = false;
  let raf = 0;
  let last = 0;
  let t = 0;
  let cue = 0;
  let knock = 0;
  let quality = 1;
  let slowness = 16;
  /** Rushing on: its sounds are not heard. */
  let isQuiet = false;
  /** A rush asked for before there was a film. */
  let rushUntil: (() => boolean) | null = null;
  let w = 1;
  let h = 1;

  const resize = () => {
    const cssW = Math.max(1, canvas.clientWidth);
    const cssH = Math.max(1, canvas.clientHeight);
    const ratio =
      Math.min(
        window.devicePixelRatio || 1,
        2,
        Math.sqrt(MAX_PIXELS / (cssW * cssH))
      ) * quality;
    w = Math.max(1, Math.round(cssW * ratio));
    h = Math.max(1, Math.round(cssH * ratio));
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    painter.setSize(w, h);
    canvas.width = w;
    canvas.height = h;
    camera.aspect = w / h;
  };

  const aim = (shot: Shot) => {
    const slope = Math.tan((FOV * Math.PI) / 360);
    const far = Math.max(
      shot.tall / 2 / slope,
      shot.wide / 2 / (slope * camera.aspect)
    );
    const [x, y, z] = shot.at;
    const flat = Math.cos(shot.pitch) * far;
    camera.position.set(
      x + Math.sin(shot.yaw) * flat,
      Math.max(0.4, y + Math.sin(shot.pitch) * far),
      z + Math.cos(shot.yaw) * flat
    );
    camera.lookAt(x, y, z);
    const jolt = knock * far * 0.012;
    camera.position.x += Math.sin(t * 71) * jolt;
    camera.position.y += Math.sin(t * 93 + 1) * jolt;
    camera.near = Math.max(0.5, far - 34);
    camera.far = far + 70;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  };

  const draw = (now: Script) => {
    aim(now.shot(t));
    fx.show(h / (2 * Math.tan((FOV * Math.PI) / 360)));
    const light = now.light?.(t);
    painter.render(scene, camera, {
      neon,
      unit: Math.min(w, h * 0.75) / 800,
      depth: 1,
      expose: 1.5 * (light?.expose ?? 1),
      glow: light?.glow ?? 1,
    });
    out.globalAlpha = 1;
    out.globalCompositeOperation = "source-over";
    out.drawImage(renderer.domElement, 0, 0, w, h);
    fx.overlay(out, w, h, isFaded);
    if (isFaded) fadeEdges(out, w, h);
    // Out to black, where the result begins.
    const dim = clamp((t - now.end + 0.25) / 0.25);
    if (dim > 0) {
      out.globalAlpha = dim;
      out.fillStyle = "#000";
      out.fillRect(0, 0, w, h);
    }
  };

  const advance = (now: Script, seconds: number) => {
    const until = t + seconds;
    while (t < until - 1e-6) {
      const dt = Math.min(STEP, until - t);
      t += dt;
      knock *= Math.exp(-dt * 5);
      while (cue < now.cues.length && t >= now.cues[cue][0]) {
        const what = now.cues[cue++][1];
        if (typeof what === "string") {
          if (!isQuiet) onSound(what);
        } else what();
      }
      now.step(t, dt);
      fx.step(dt * (now.pace?.(t) ?? 1));
    }
  };

  const dispose = () => {
    if (isDisposed) return;
    isDisposed = true;
    window.cancelAnimationFrame(raf);
    window.removeEventListener("resize", resize);
    script?.dispose();
    fx.dispose();
    bin.forEach((k) => k.dispose());
    painter.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  };

  const frame = (now: number) => {
    if (isDisposed || !script) return;
    raf = window.requestAnimationFrame(frame);
    const ms = last ? Math.min(200, now - last) : 16;
    last = now;
    // A hidden tab or a stall slows it, and never jumps to the end.
    advance(script, Math.min(0.06, ms / 1000));
    draw(script);
    if (t >= script.end) {
      dispose();
      onDone();
      return;
    }
    slowness += (ms - slowness) * 0.08;
    if (slowness > SLOW_FRAME_MS && quality > 0.5) {
      quality *= 0.75;
      slowness = 16;
      resize();
    }
  };

  renderer.domElement.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    if (isDisposed) return;
    dispose();
    onLost();
  });

  const start = async () => {
    resize();
    window.addEventListener("resize", resize);
    for (const wall of buildHall(scene, { style: "splat", faction, neon }))
      bin.push(wall.geometry, wall.material);
    addLamp(scene, new THREE.Vector3(0, 6, 0), 22, new THREE.Vector3(0, 0, 1), {
      up: 0.75,
      front: 0.95,
      mapSize: 1024,
    });
    const made = await write({
      scene,
      fx,
      neon,
      deep,
      shake: (strength) => {
        knock = Math.max(knock, strength);
      },
      keep: (thing) => bin.push(thing),
    });
    if (isDisposed) return made.dispose();
    script = { ...made, cues: [...made.cues].sort((a, b) => a[0] - b[0]) };
    script.step(0, 0);
    aim(script.shot(0));
    await painter.warm(scene, camera);
    if (isDisposed) return;
    if (rushUntil) rushOn(script, rushUntil);
    draw(script);
    onLive();
    raf = window.requestAnimationFrame(frame);
  };

  const rushOn = (now: Script, until: () => boolean) => {
    rushUntil = null;
    isQuiet = true;
    const limit = Math.min(now.end, t + RUSH_MAX_S);
    while (t < limit && !until()) advance(now, Math.min(STEP * 6, limit - t));
    isQuiet = false;
    knock = 0;
  };

  start().catch(() => {
    if (isDisposed) return;
    dispose();
    onLost();
  });
  return {
    close: dispose,
    rush(until) {
      if (isDisposed) return;
      if (!script) {
        rushUntil = until;
        return;
      }
      rushOn(script, until);
      draw(script);
    },
  };
}
