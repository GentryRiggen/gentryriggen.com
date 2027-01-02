import * as THREE from "three";
import { REAL } from "@/lib/tattletale/inside/rooms/real";
import type { KindId } from "@/lib/tattletale/types";
import { asScreen } from "../../inside/engine/portraits";
import { standing, type GranPose } from "../../puppets/gran";
import type { RealGran } from "./gran";
import { makeReal, REAL_LOOK, type RealLook } from "./look";
import { Walk } from "./walk";

/**
 * A place to walk about in the room and judge it, on its own page. It does
 * with the look (look.ts) what the game does, and nothing more.
 */

export type CameraName = "doorway" | "lamp" | "shelf" | "outside";
type Vec = [number, number, number];

/** As in room.py: the same four that the bake is judged by. */
const CAMERAS: Record<CameraName, { at: Vec; to: Vec; fov: number }> = {
  doorway: { at: [0.12, 1.45, 2.72], to: [3.9, 0.98, 1.55], fov: 62 },
  lamp: { at: [5.05, 1.45, 4.35], to: [1.9, 0.8, 1.35], fov: 62 },
  shelf: { at: [4.37, 1.315, 0.98], to: [4.685, 1.275, 0.2], fov: 36 },
  outside: { at: [1.9, 8.6, 13.4], to: [1.5, 0.75, 2.3], fov: 29 },
};

export interface Stats {
  draws: number;
  triangles: number;
  fps: number;
  ms: number;
}

export class Stage {
  readonly gl: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(62, 1, 0.03, 24);
  readonly walk: Walk;
  readonly look: RealLook;
  readonly things: THREE.Mesh[] = [];
  gran: RealGran | null = null;
  private raf = 0;
  private last = 0;
  private frames: number[] = [];
  private isGone = false;
  private focus = 3;
  /** Held still, for pictures. */
  frozen = false;
  stats: Stats = { draws: 0, triangles: 0, fps: 0, ms: 0 };

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly isCalm: boolean,
    onProgress: (share: number) => void
  ) {
    this.gl = new THREE.WebGLRenderer({
      canvas,
      powerPreference: "high-performance",
      ...REAL_LOOK.gl,
    });
    this.gl.info.autoReset = false;
    this.walk = new Walk(this.camera, canvas, REAL);
    this.look = makeReal(this.gl, onProgress);
    this.scene.add(this.look.group);
    for (const { kind, pose } of REAL.things) {
      const m = this.look.thing(kind);
      m.position.set(pose.x, pose.y, pose.z);
      m.rotation.y = pose.turn;
      m.name = kind;
      this.things.push(m);
      this.scene.add(m);
    }
  }

  async load(): Promise<void> {
    await this.look.ready;
    if (this.isGone) return;
    this.resize();
    this.goTo("doorway");
  }

  /** Gran, standing there, to look at. */
  stand(x: number, z: number, turn: number, how: Partial<GranPose> = {}): void {
    if (!this.gran) {
      this.gran = this.look.gran();
      this.gran.root.scale.setScalar(1.45 / 1.155);
      this.scene.add(this.gran.root);
    }
    this.gran.root.position.set(x, 0, z);
    this.gran.root.rotation.y = turn;
    this.gran.pose({ ...standing(), yaw: 0, ...how });
  }

  goTo(name: CameraName): void {
    const c = CAMERAS[name];
    const isOutside = name === "outside";
    this.look.open(new Set(isOutside ? ["near", "ceiling"] : []));
    this.walk.place(
      c.at,
      c.to,
      isOutside ? this.wide(c.fov) : c.fov,
      isOutside ? "outside" : name === "shelf" ? "close" : "walk"
    );
    this.focus = Math.hypot(...c.at.map((x, i) => x - c.to[i]));
  }

  /** On a narrow screen the whole house still fits across. */
  private wide(fov: number): number {
    const half = Math.tan((fov * Math.PI) / 360);
    const need = half * Math.max(1, 1.5 / this.camera.aspect);
    return (Math.atan(need) * 360) / Math.PI;
  }

  resize(): void {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.gl.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.gl.setSize(w, h, false);
    const s = this.gl.getDrawingBufferSize(new THREE.Vector2());
    this.look.resize(s.x, s.y);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  start(): void {
    this.last = performance.now();
    const tick = (now: number) => {
      if (this.isGone) return;
      this.raf = requestAnimationFrame(tick);
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      this.frames.push(dt);
      if (this.frames.length === 60) {
        this.stats.fps = 60 / this.frames.reduce((a, b) => a + b, 0);
        this.frames = [];
      }
      this.frame(dt);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
  }

  frame(dt: number): void {
    const t0 = performance.now();
    this.look.update(this.frozen ? 0 : dt, this.isCalm);
    this.walk.step(dt);
    const { info } = this.gl;
    info.reset();
    const { mode } = this.walk;
    this.look.draw(this.gl, this.scene, this.camera, null, {
      as: mode === "walk" ? "eyes" : mode === "close" ? "place" : "house",
      focus: mode === "close" ? this.focus : this.walk.distance,
    });
    this.stats.draws = info.render.calls;
    this.stats.triangles = info.render.triangles;
    this.stats.ms = performance.now() - t0;
  }

  /** A picture of `i` (or of where it was) from a seeker's height, as Gran's camera takes it. */
  snap(
    i: number,
    as: "photo" | "count",
    w: number,
    h: number,
    at = this.things[i].position.clone()
  ): Uint8Array {
    const t = asScreen(new THREE.WebGLRenderTarget(w, h, { samples: 4 }));
    const c = new THREE.PerspectiveCamera(38, w / h, 0.05, 30);
    const { x, y, z } = at;
    const spy = REAL.spies.reduce((a, b) =>
      Math.hypot(a.x - x, a.z - z) < Math.hypot(b.x - x, b.z - z) ? a : b
    );
    c.position.set(spy.x, spy.y, spy.z);
    c.lookAt(x, y + 0.15, z);
    this.look.draw(this.gl, this.scene, c, t, { as, focus: 2 });
    const out = new Uint8Array(w * h * 4);
    this.gl.readRenderTargetPixels(t, 0, 0, w, h, out);
    t.dispose();
    return out;
  }

  /** Takes one of the room's things away, and brings a player's in its place. */
  swap(i: number): void {
    const old = this.things[i];
    const mine = this.look.thing(old.name as KindId);
    mine.name = old.name;
    this.scene.add(mine);
    // By way of the middle of the floor, drawn there, as in a real round.
    mine.position.set(2.9, 0, 1.9);
    mine.rotation.y = old.rotation.y + 2;
    this.snap(i, "count", 64, 64);
    this.scene.remove(old);
    (old.material as THREE.Material).dispose();
    mine.position.copy(old.position);
    mine.rotation.copy(old.rotation);
    this.things[i] = mine;
  }

  dispose(): void {
    this.isGone = true;
    this.stop();
    this.walk.dispose();
    for (const m of this.things) (m.material as THREE.Material).dispose();
    this.gran?.dispose();
    this.look.dispose();
    this.gl.dispose();
  }
}
