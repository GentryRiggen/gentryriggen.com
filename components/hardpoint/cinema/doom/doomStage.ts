import * as THREE from "three";
import type { SoundName } from "../../audio/sound";
import { addLamp, bleedOf, makePainter } from "../../hangar/models/paint.js";
import { makeFx } from "../fx";
import { clamp, type Light, type Set3D, type Shot } from "../stage";

/**
 * The stage for a Walker's end (0.66.0, the Reset): no hall. The Walker and
 * its fire are drawn on a clear canvas over the landscape it fell in (a
 * picture behind, `ground/Ground.tsx`), so the place stays bright and
 * whole while the camera, the colour and the light tell the end. What
 * the picture behind should do (drain, push in) comes out each frame as
 * `Look`.
 */

export interface Look {
  /** 0 the land in full colour, 1 drained to grey. */
  drain: number;
  /** How far the picture behind is pushed in: 1 is as it is. */
  zoom: number;
}

export interface DoomScript {
  end: number;
  cues: readonly (readonly [at: number, what: SoundName | (() => void)])[];
  step: (t: number, dt: number) => void;
  shot: (t: number) => Shot;
  light?: (t: number) => Partial<Light>;
  pace?: (t: number) => number;
  look: (t: number) => Look;
  /** Where its shadow lies on the ground, if it is standing anywhere. */
  feet?: () => THREE.Vector3 | null;
  dispose: () => void;
}

const FOV = 30;
const MAX_PIXELS = 1_500_000;
const SLOW_FRAME_MS = 38;
const STEP = 1 / 60;
const RUSH_MAX_S = 30;

interface DoomOptions {
  canvas: HTMLCanvasElement;
  faction: string;
  neon: string;
  write: (set: Set3D) => DoomScript;
  onSound: (name: SoundName) => void;
  onLook: (look: Look) => void;
  onLive: () => void;
  onDone: () => void;
  onLost: () => void;
}

export interface DoomControl {
  close: () => void;
  rush: (until: () => boolean) => void;
}

export function openDoom({
  canvas,
  neon,
  write,
  onSound,
  onLook,
  onLive,
  onDone,
  onLost,
}: DoomOptions): DoomControl {
  const out = canvas.getContext("2d");
  if (!out) throw new Error("No canvas");
  const renderer = new THREE.WebGLRenderer({
    antialias: false,
    alpha: true,
    powerPreference: "high-performance",
  });
  const painter = makePainter(renderer, { isAlpha: true });
  const deep = bleedOf(neon);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 1, 220);
  const fx = makeFx(scene, neon, deep);
  const bin: { dispose: () => void }[] = [];
  let script: DoomScript | null = null;
  let isDisposed = false;
  let raf = 0;
  let last = 0;
  let t = 0;
  let cue = 0;
  let knock = 0;
  let quality = 1;
  let slowness = 16;
  let isQuiet = false;
  let rushUntil: (() => boolean) | null = null;
  let w = 1;
  let h = 1;
  const at = new THREE.Vector3();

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
    camera.near = Math.max(0.5, far - 40);
    camera.far = far + 90;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);
  };

  /** A soft shadow on the land under its feet. */
  const shadow = (now: DoomScript) => {
    const feet = now.feet?.();
    if (!feet) return;
    at.copy(feet).project(camera);
    if (at.z > 1) return;
    const sx = (at.x * 0.5 + 0.5) * w;
    const sy = (-at.y * 0.5 + 0.5) * h;
    const r =
      (h / (2 * Math.tan((FOV * Math.PI) / 360))) *
      (7 / camera.position.distanceTo(feet));
    out.save();
    out.translate(sx, sy);
    out.scale(1, 0.22);
    const g = out.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, "rgba(10,14,18,.55)");
    g.addColorStop(0.6, "rgba(10,14,18,.25)");
    g.addColorStop(1, "rgba(10,14,18,0)");
    out.fillStyle = g;
    out.fillRect(-r, -r, r * 2, r * 2);
    out.restore();
  };

  const draw = (now: DoomScript) => {
    aim(now.shot(t));
    fx.show(h / (2 * Math.tan((FOV * Math.PI) / 360)));
    const light = now.light?.(t);
    painter.render(scene, camera, {
      neon,
      unit: Math.min(w, h * 0.75) / 800,
      depth: 1,
      expose: 2.1 * (light?.expose ?? 1),
      glow: light?.glow ?? 1,
    });
    out.clearRect(0, 0, w, h);
    out.globalAlpha = 1;
    out.globalCompositeOperation = "source-over";
    shadow(now);
    out.drawImage(renderer.domElement, 0, 0, w, h);
    fx.overlay(out, w, h, false);
    onLook(now.look(t));
    // Out to the result: the wreck fades as the title comes.
    const dim = clamp((t - now.end + 0.3) / 0.3);
    if (dim > 0) {
      out.globalCompositeOperation = "destination-out";
      out.globalAlpha = dim;
      out.fillRect(0, 0, w, h);
      out.globalCompositeOperation = "source-over";
      out.globalAlpha = 1;
    }
  };

  const advance = (now: DoomScript, seconds: number) => {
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

  const rushOn = (now: DoomScript, until: () => boolean) => {
    rushUntil = null;
    isQuiet = true;
    const limit = Math.min(now.end, t + RUSH_MAX_S);
    while (t < limit && !until()) advance(now, Math.min(STEP * 6, limit - t));
    isQuiet = false;
    knock = 0;
  };

  const start = async () => {
    resize();
    window.addEventListener("resize", resize);
    // Daylight: the sun high to one side, the sky's light on the rest.
    addLamp(scene, new THREE.Vector3(0, 7, 0), 24, new THREE.Vector3(0, 0, 1), {
      up: 0.9,
      front: 0.8,
      mapSize: 1024,
    });
    const sky = new THREE.HemisphereLight("#cfe3ff", "#4a5a3a", 0.9);
    scene.add(sky);
    const made = write({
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
