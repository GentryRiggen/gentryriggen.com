/** The one canvas and its loop. A mode is whatever is on it now. */
import * as THREE from "three";

export interface PointerInfo {
  x: number;
  y: number;
  id: number;
}

export interface Mode {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  exposure: number;
  update: (dt: number, t: number) => void;
  resize: (width: number, height: number) => void;
  down?: (p: PointerInfo) => void;
  move?: (p: PointerInfo) => void;
  up?: (p: PointerInfo) => void;
  wheel?: (delta: number) => void;
  dispose: () => void;
}

export interface Stage {
  renderer: THREE.WebGLRenderer;
  /** 1 on a fast device, less where fewer blades of grass are kinder. */
  quality: number;
  /** Shows a mode. With `keep`, the one before waits for `restore`. */
  setMode: (make: ((stage: Stage) => Mode) | null, keep?: boolean) => void;
  /** Back to the mode kept waiting; false if there is none. */
  restore: () => boolean;
  setPaused: (isPaused: boolean) => void;
  info: () => { calls: number; triangles: number };
  size: () => { width: number; height: number };
  /** What is on the canvas this very moment. */
  photo: () => HTMLCanvasElement;
  /** Runs the world ahead without waiting (tests and pictures). */
  skip: (seconds: number) => void;
  dispose: () => void;
}

const MAX_STEP = 1 / 20;

export function createStage(canvas: HTMLCanvasElement): Stage {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  let mode: Mode | null = null;
  let waiting: Mode | null = null;
  let isPaused = false;
  let frame = 0;
  let last = 0;
  let t = 0;
  let slow = 0;
  let ratio = Math.min(window.devicePixelRatio || 1, 2);
  let width = 1;
  let height = 1;

  const fit = () => {
    width = Math.max(1, canvas.clientWidth);
    height = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(ratio);
    renderer.setSize(width, height, false);
    mode?.resize(width, height);
  };

  const loop = (now: number) => {
    frame = requestAnimationFrame(loop);
    if (isPaused || !mode) {
      last = now;
      return;
    }
    const raw = (now - last) / 1000;
    last = now;
    // A device that can't keep up gets softer pixels, not a slower world.
    if (raw > 0.028 && raw < 0.2) slow += 1;
    else slow = Math.max(0, slow - 0.5);
    if (slow > 50 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.35);
      slow = 0;
      fit();
    }
    const dt = Math.min(MAX_STEP, Math.max(0, raw));
    t += dt;
    mode.update(dt, t);
    renderer.toneMappingExposure = mode.exposure;
    renderer.render(mode.scene, mode.camera);
  };

  const at = (e: PointerEvent): PointerInfo => {
    const box = canvas.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top, id: e.pointerId };
  };
  const onDown = (e: PointerEvent) => {
    canvas.setPointerCapture?.(e.pointerId);
    mode?.down?.(at(e));
  };
  const onMove = (e: PointerEvent) => mode?.move?.(at(e));
  const onUp = (e: PointerEvent) => mode?.up?.(at(e));
  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    mode?.wheel?.(e.deltaY);
  };
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  canvas.addEventListener("wheel", onWheel, { passive: false });
  const observer =
    typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit);
  observer?.observe(canvas);
  fit();
  frame = requestAnimationFrame(loop);

  const stage: Stage = {
    renderer,
    quality: Math.min(window.innerWidth, window.innerHeight) < 500 ? 0.6 : 1,
    setMode(make, keep = false) {
      if (keep && mode && !waiting) waiting = mode;
      else mode?.dispose();
      if (!keep) {
        waiting?.dispose();
        waiting = null;
      }
      mode = null;
      if (!make) return;
      mode = make(stage);
      mode.resize(width, height);
    },
    restore() {
      if (!waiting) return false;
      mode?.dispose();
      mode = waiting;
      waiting = null;
      mode.resize(width, height);
      return true;
    },
    setPaused(value) {
      isPaused = value;
    },
    info: () => ({
      calls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
    }),
    size: () => ({ width, height }),
    photo() {
      // Read straight after drawing, before the browser clears it.
      if (mode) renderer.render(mode.scene, mode.camera);
      const copy = document.createElement("canvas");
      copy.width = canvas.width;
      copy.height = canvas.height;
      copy.getContext("2d")?.drawImage(canvas, 0, 0);
      return copy;
    },
    skip(seconds) {
      for (let left = seconds; left > 0; left -= MAX_STEP) {
        t += MAX_STEP;
        mode?.update(MAX_STEP, t);
      }
    },
    dispose() {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onUp);
      canvas.removeEventListener("wheel", onWheel);
      mode?.dispose();
      waiting?.dispose();
      mode = null;
      waiting = null;
      renderer.dispose();
    },
  };
  return stage;
}
