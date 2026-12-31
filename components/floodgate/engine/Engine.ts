import {
  NeutralToneMapping,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { FLOOR, HALF, isOnMap, N } from "@/lib/floodgate/grid";
import {
  goAgain,
  letItCome,
  newSession,
  putItBack,
  REACH,
  setGate,
  stepSession,
  useTool as applyTool,
} from "@/lib/floodgate/session";
import { heightAt, levelAt, waterAt } from "@/lib/floodgate/sim";
import type {
  Field,
  FindId,
  Gate,
  Mode,
  Session,
  SessionEvent,
  Tool,
  ToyId,
  ValleyId,
} from "@/lib/floodgate/types";
import { Eye } from "./camera";
import { Fx } from "./fx";
import { dress, makeShared, type Shared } from "./glsl";
import { Grass } from "./grass";
import { gridGeometry, Ground } from "./ground";
import { Hands } from "./hands";
import { Land } from "./land";
import { noiseTexture, pebbleTexture, rippleTexture } from "./noise";
import { Post } from "./post";
import { Studio } from "./studio";
import { Things } from "./things";
import { WaterView } from "./water";

/** Draws a `Session`, and turns fingers into digging. */

export interface Host {
  onEvents(events: readonly SessionEvent[], s: Session): void;
  /** Ten times a second, for what is written round the picture. */
  onBeat(s: Session): void;
}

export interface Had {
  goals: readonly string[];
  finds: readonly FindId[];
}

const STEP = 1 / 60;
/** Slower than this and time itself slows, so nothing is ever skipped. */
const MOST_STEPS = 2;
/** How many steps back the water still shows what it did. */
const SKIP_SEEN = 900;
const TOOL_COLORS: Readonly<Record<Tool, number>> = {
  dig: 0xffe2a8,
  pile: 0xffc27a,
  stone: 0xe4e6ea,
  boom: 0xff7a3c,
  toy: 0x8fe0ff,
};

const RAY = new Raycaster();
const V = new Vector2();
const P = new Vector3();

export class Engine {
  tool: Tool = "dig";
  isPaused = false;

  private readonly renderer: WebGLRenderer;
  private readonly u: Shared;
  private readonly scene = new Scene();
  private readonly land: Land;
  private readonly ground: Ground;
  private readonly water: WaterView;
  private readonly grass: Grass;
  private readonly studio: Studio;
  private readonly things: Things;
  private readonly fx: Fx;
  private readonly eye = new Eye();
  private readonly hands: Hands;
  private readonly gone: { dispose(): void }[] = [];
  private post: Post | null;

  private now: Session | null = null;
  private raf = 0;
  private last = 0;
  private owed = 0;
  private t = 0;
  private beat = 0;
  private ratio: number;
  private size = { w: 1, h: 1 };
  private isLost = false;
  private calm = false;
  private show = false;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly host: Host
  ) {
    const r = new WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: "high-performance",
    });
    this.renderer = r;
    r.toneMapping = NeutralToneMapping;
    r.outputColorSpace = SRGBColorSpace;
    r.info.autoReset = false;
    this.post = Post.make(r);
    this.ratio = Math.min(window.devicePixelRatio || 1, this.post ? 1.6 : 2);

    this.u = makeShared();
    const noise = noiseTexture();
    const rip = rippleTexture();
    this.u.tNoise.value = noise;
    this.u.tRip.value = rip;
    const pebble = pebbleTexture();
    this.u.tPebble.value = pebble;
    const grid = gridGeometry();
    this.gone.push(noise, rip, pebble, grid.fine, grid.coarse);
    this.land = new Land(this.u);
    this.ground = new Ground(this.u, grid);
    this.water = new WaterView(this.u, grid);
    this.grass = new Grass(this.u);
    this.studio = new Studio(this.u);
    this.things = new Things(this.u);
    this.fx = new Fx(this.u);
    this.scene.add(
      this.studio.group,
      this.ground.group,
      this.grass.group,
      this.things.group,
      this.water.group,
      this.fx.points
    );
    this.hands = new Hands(canvas, this.reach());
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onBack);
    this.resize();
  }

  // ---- What React asks for

  get session(): Session {
    if (!this.now) throw new Error("No valley is open");
    return this.now;
  }
  get toy(): ToyId {
    return this.nextToy;
  }
  set toy(t: ToyId) {
    this.nextToy = t;
    if (this.now) this.now.toy = t;
  }
  private nextToy: ToyId = "duck";
  /** Reduced motion: less spray, no shake, a still camera. */
  get isCalm(): boolean {
    return this.calm;
  }
  set isCalm(is: boolean) {
    this.calm = is;
    this.eye.isCalm = is;
    this.fx.isCalm = is;
    this.u.uLively.value = is ? 0.15 : 1;
  }
  /** Slow turn round the block, for the title; fingers do nothing. */
  get isShow(): boolean {
    return this.show;
  }
  set isShow(is: boolean) {
    if (this.show && !is) this.eye.lookAll();
    this.show = is;
    if (is) this.hands.drop();
  }

  open(
    valley: ValleyId,
    mode: Mode,
    had: Had,
    land?: ((f: Field) => void) | null
  ): void {
    this.hands.drop();
    this.stroke = null;
    const s = newSession(valley, mode, had);
    land?.(s.field);
    s.toy = this.nextToy;
    this.now = s;
    dress(this.u, s.valley.look);
    this.studio.dress();
    this.fx.dress();
    this.water.setSea(s.valley.sea);
    this.land.open(s.field);
    this.things.open(s);
    const skyline: Vector3[] = [];
    for (let i = 0; i <= 8; i += 1)
      for (let j = 0; j <= 8; j += 1) {
        const x = (i / 4 - 1) * HALF;
        const z = (j / 4 - 1) * HALF;
        // Room for the trees, and for the foot of the block at its corners.
        skyline.push(new Vector3(x, levelAt(s.field, x, z) + 3, z));
        if (i % 8 === 0 && j % 8 === 0)
          skyline.push(new Vector3(x, FLOOR - 1, z));
      }
    // The gate stands on the far edge, taller than any tree.
    const { gate } = s.valley;
    skyline.push(
      new Vector3(gate.x, levelAt(s.field, gate.x, gate.z) + 8, gate.z)
    );
    this.eye.open(s.valley, skyline);
    this.u.uWave.value.w = 0;
    this.u.uRing.value.w = 0;
    this.owed = 0;
    this.host.onBeat(s);
    this.start();
  }

  setGate(g: Gate): void {
    setGate(this.session, g);
  }
  putItBack(): void {
    putItBack(this.session);
    this.land.open(this.session.field);
  }
  letItCome(): void {
    letItCome(this.session);
  }
  goAgain(): void {
    goAgain(this.session);
    this.land.open(this.session.field);
  }
  /** `near`: how much of the block to see: 1 all of it, 0.3 close by. */
  lookAt(x: number, z: number, near?: number): void {
    this.eye.lookAt(x, z, near);
  }
  lookAll(): void {
    this.eye.lookAll();
  }

  // ---- Fingers

  /** The tool at work: where it is, and the ground as it was at the start. */
  private stroke: {
    x: number;
    z: number;
    isNew: boolean;
    isHeld: boolean;
    top: Float32Array;
  } | null = null;
  private isHeld = false;
  private readonly tops = new Float32Array(N * N);

  private reach() {
    return {
      tool: () => this.tool,
      isOn: (x: number, y: number) =>
        !this.show && !this.isPaused && this.pick(x, y) !== null,
      start: (x: number, y: number) => {
        // Against the ground as it was: a hole mustn't pull the finger along.
        this.snap();
        const at = this.pick(x, y);
        if (!at) return;
        const isHeld = this.tool !== "boom" && this.tool !== "toy";
        this.stroke = { ...at, isNew: true, isHeld, top: this.tops };
      },
      move: (x: number, y: number) => {
        const at = this.pick(x, y, this.tops);
        if (at && this.stroke) Object.assign(this.stroke, at);
      },
      act: (x: number, y: number) => {
        const at = this.pick(x, y, this.tops);
        if (at) this.use(at.x, at.z, true);
      },
      end: () => {
        this.stroke = null;
      },
      turn: (dx: number, dy: number) => {
        if (this.show || this.isPaused) return;
        this.isHeld = true;
        const k = 3.4 / Math.min(this.size.w, this.size.h, 900);
        this.eye.turn(-dx * k, dy * k * 0.8);
      },
      pinch: (by: number, twist: number, x: number, y: number) => {
        if (this.show || this.isPaused) return;
        const at = this.pick(x, y);
        this.eye.zoom(by, at?.x, at?.z);
        if (twist) this.eye.turn(twist, 0);
      },
      hover: (x: number, y: number, isIn: boolean) => {
        this.over = isIn && !this.show ? this.pick(x, y) : null;
      },
      letGo: () => {
        this.isHeld = false;
      },
    };
  }
  private over: { x: number; z: number } | null = null;

  /** What a finger touches: the ground, or halfway down to it in water. */
  private snap(): void {
    const { ground, water, lava } = this.session.field;
    for (let i = 0; i < N * N; i += 1)
      this.tops[i] = ground[i] + lava[i] + water[i] * 0.5;
  }

  /** Where a dot on the screen meets the land. */
  private pick(
    px: number,
    py: number,
    tops?: Float32Array
  ): { x: number; z: number } | null {
    if (!this.now) return null;
    const { w, h } = this.size;
    V.set((px / w) * 2 - 1, 1 - (py / h) * 2);
    RAY.setFromCamera(V, this.eye.camera);
    const { origin: o, direction: d } = RAY.ray;
    if (d.y > -0.01) return null;
    const f = this.now.field;
    const top = tops
      ? (x: number, z: number) => {
          const cx = Math.min(
            N - 1,
            Math.max(0, Math.round((x + HALF) * 2 - 0.5))
          );
          const cz = Math.min(
            N - 1,
            Math.max(0, Math.round((z + HALF) * 2 - 0.5))
          );
          return tops[cz * N + cx];
        }
      : (x: number, z: number) => heightAt(f, x, z) + waterAt(f, x, z) * 0.5;
    // From above the highest hill down, half a cell at a time.
    let t = Math.max(0, (60 - o.y) / d.y);
    const end = (-16 - o.y) / d.y;
    const flat = Math.max(0.05, Math.hypot(d.x, d.z));
    const step = Math.min(0.4 / flat, 0.6);
    for (; t < end; t += step) {
      P.copy(d).multiplyScalar(t).add(o);
      if (!isOnMap(P.x, P.z)) continue;
      if (P.y > top(P.x, P.z)) continue;
      // Back up to the skin of it.
      let [a, b] = [t - step, t];
      for (let i = 0; i < 6; i += 1) {
        const m = (a + b) / 2;
        P.copy(d).multiplyScalar(m).add(o);
        if (P.y > top(P.x, P.z)) a = m;
        else b = m;
      }
      P.copy(d).multiplyScalar(b).add(o);
      // In at the side of the block: that is beside it, not on it.
      if (!isOnMap(P.x, P.z) || P.y < top(P.x, P.z) - 1.5) return null;
      return { x: P.x, z: P.z };
    }
    return null;
  }

  private use(x: number, z: number, isStart: boolean): void {
    const s = this.session;
    this.tell(applyTool(s, this.tool, x, z, STEP, isStart));
  }

  // ---- What happens

  private wave = { x: 0, z: 0, t: -1 };

  private tell(events: readonly SessionEvent[]): void {
    if (!events.length) return;
    const s = this.session;
    const f = s.field;
    for (const e of events) {
      switch (e.kind) {
        case "dug":
        case "piled":
          this.fx.dig(f, e.x, e.z, e.kind === "piled");
          break;
        case "boom":
          this.fx.boom(f, e.x, e.z);
          this.eye.jolt(0.6);
          this.land.splat(e.x, e.z, REACH.boom, 0.8);
          break;
        case "burst":
          this.fx.burstDam(f, e.x, e.z, e.size);
          this.land.splat(e.x, e.z, 5 + 5 * e.size, 1);
          if (e.size > 0.45) this.eye.jolt(0.35 + 0.4 * e.size);
          break;
        case "steam":
          this.fx.steam(f, e.x, e.z);
          break;
        case "splash":
        case "afloat":
          this.fx.splash(f, e.x, e.z, e.kind === "splash" ? 1.4 : 0.7);
          this.land.splat(e.x, e.z, 2.2, 0.4);
          break;
        case "goal": {
          const { x, z } = e.goal;
          this.fx.cheer(x, levelAt(f, x, z), z, false);
          this.wave = { x, z, t: 0 };
          break;
        }
        case "awake":
          this.wave.t = 0;
          break;
        case "find":
          this.fx.cheer(
            e.find.x,
            Math.max(e.find.y, levelAt(f, e.find.x, e.find.z)),
            e.find.z,
            true
          );
          break;
      }
    }
    this.host.onEvents(events, s);
  }

  // ---- Time

  start(): void {
    if (this.raf) return;
    this.last = 0;
    const frame = (now: number) => {
      this.raf = requestAnimationFrame(frame);
      const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : STEP;
      this.last = now;
      if (this.isPaused || this.isLost || !this.now) return;
      this.watch(dt);
      this.owed = Math.min(this.owed + dt, STEP * (MOST_STEPS + 0.5));
      let steps = 0;
      while (this.owed >= STEP * 0.98 && steps < MOST_STEPS) {
        this.owed = Math.max(0, this.owed - STEP);
        this.step();
        steps += 1;
      }
      this.draw(dt, steps * STEP);
    };
    this.raf = requestAnimationFrame(frame);
  }
  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private step(): void {
    const s = this.session;
    const { stroke } = this;
    if (stroke?.isHeld) {
      this.use(stroke.x, stroke.z, stroke.isNew);
      stroke.isNew = false;
    }
    this.tell(stepSession(s));
    this.beat += 1;
    if (this.beat % 6 === 0) this.host.onBeat(s);
  }

  /** Runs the rules on without drawing, for tests. */
  skip(seconds: number): void {
    const n = Math.round(seconds / STEP);
    for (let i = 0; i < n; i += 1) {
      this.step();
      // The foam and the mud of the last while go on too.
      if (n - i > SKIP_SEEN || i % 3) continue;
      const { session: s } = this;
      this.land.watch(s);
      this.land.take(s.field);
      this.land.draw(this.renderer, STEP * 3);
    }
  }

  private quick = STEP;
  private slow = 0;
  private rung = 0;
  /** What goes first when the device can't keep up, a rung at a time. */
  private watch(dt: number): void {
    this.quick = this.quick * 0.95 + dt * 0.05;
    this.slow = this.quick > 0.0225 ? this.slow + dt : 0;
    if (this.slow < 1.5) return;
    this.slow = 0;
    this.rung += 1;
    if (this.ratio > 1.3) this.ratio = Math.max(1.3, this.ratio * 0.85);
    else if (this.rung <= 3) this.grass.thin(0.45);
    else if (this.post) {
      this.post.dispose();
      this.post = null;
    } else if (this.ratio > 0.8) this.ratio = Math.max(0.8, this.ratio * 0.85);
    else this.things.setShaded(false);
    this.resize();
  }

  resize(): void {
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    this.size = { w, h };
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.setSize(w, h, false);
    const [pw, ph] = [w, h].map((n) => Math.floor(n * this.ratio));
    this.post?.resize(pw, ph);
    this.u.uPx.value.set(pw, ph);
    this.eye.resize(w, h);
  }

  private draw(dt: number, ran: number): void {
    const s = this.session;
    const f = s.field;
    const { u, eye, renderer: r } = this;
    this.t += dt;
    u.uTime.value = this.t;

    // The ring shows where the tool is before it does anything.
    const at = this.stroke ?? this.over;
    const ring = u.uRing.value;
    const want = at && !this.show ? (this.stroke ? 1 : 0.55) : 0;
    if (at) {
      ring.x = at.x;
      ring.y = at.z;
      const wide = this.tool === "toy" ? 1.8 : REACH[this.tool];
      ring.z = wide;
      u.uRingC.value.set(TOOL_COLORS[this.tool]).multiplyScalar(1.5);
    }
    ring.w = this.stroke ? 1 : ring.w + (want - ring.w) * Math.min(1, dt * 14);

    const { wave } = this;
    if (wave.t >= 0) {
      wave.t += dt;
      const far = wave.t * 34;
      u.uWave.value.set(wave.x, wave.z, far, Math.max(0, 1 - far / 190));
      this.fx.wake(f, wave.x, wave.z, far);
      if (far > 190) wave.t = -1;
    }
    s.goals.forEach((g, i) => {
      if (g.isDone && g.goal.drawn === "fountain")
        this.fx.fountain(g.goal.x, this.things.goalY(i, 2.6), g.goal.z);
    });

    eye.update(dt, this.show, this.isHeld, (x, z) =>
      isOnMap(x, z) ? levelAt(f, x, z) : -99
    );
    const isFar = eye.share > 0.62;
    this.ground.setCoarse(isFar);
    this.water.setCoarse(isFar);
    this.things.update(s, dt, this.calm);
    this.fx.update(ran, f, s.valley.sea, this.land);
    this.land.watch(s);
    this.land.take(f);

    r.info.reset();
    this.land.draw(r, ran);
    this.things.drawShade(r);
    if (this.post) {
      this.post.tilt = this.calm ? 0.5 : 0.85;
      this.post.draw(r, this.scene, eye.camera);
    } else r.render(this.scene, eye.camera);
  }

  private readonly onLost = (e: Event): void => {
    // Without this the browser never gives the picture back.
    e.preventDefault();
    this.isLost = true;
  };
  private readonly onBack = (): void => {
    this.isLost = false;
    if (this.now) this.land.open(this.now.field);
    this.resize();
  };

  // ---- For tests and pictures

  get info() {
    const { calls, triangles } = this.renderer.info.render;
    return { calls, triangles, ratio: this.ratio, frame: this.quick };
  }
  /** One frame, now. */
  render(dt = STEP): void {
    this.draw(dt, dt);
  }
  /** Where a place on the ground is on the screen, in CSS pixels. */
  screenOf(x: number, z: number): { x: number; y: number } {
    P.set(x, levelAt(this.session.field, x, z), z).project(this.eye.camera);
    return {
      x: ((P.x + 1) / 2) * this.size.w,
      y: ((1 - P.y) / 2) * this.size.h,
    };
  }

  dispose(): void {
    this.stop();
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onBack);
    this.hands.dispose();
    this.post?.dispose();
    for (const part of [
      this.land,
      this.ground,
      this.water,
      this.grass,
      this.studio,
      this.things,
      this.fx,
      ...this.gone,
    ])
      part.dispose();
    this.renderer.dispose();
  }
}
