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
  FINEST,
  goAgain,
  letItCome,
  letItRun,
  newSession,
  newYears,
  dawn,
  rewind,
  clearYear,
  goOn,
  growAt,
  putItBack,
  REACH,
  setGate,
  stepSession,
  endTool,
  takeBack,
  bridgeOf,
  carryBridge,
  dropBridge,
  undo,
  otherWish,
  useTool as applyTool,
} from "@/lib/floodgate/session";
import type { YearsHad } from "@/lib/floodgate/years/run";
import { heightAt, levelAt, waterAt } from "@/lib/floodgate/sim";
import { KINDS } from "@/lib/floodgate/things";
import type {
  DareId,
  Field,
  FindId,
  Gate,
  Mode,
  Session,
  SessionEvent,
  Tool,
  ToyId,
  ThingId,
  TownHad,
  ValleyId,
} from "@/lib/floodgate/types";
import { Ahead } from "./ahead";
import type { Pose } from "./beasts";
import { Eye, type Dot, type Spot3 } from "./camera";
import { Director } from "./director";
import { Folk } from "./folk";
import { Fx } from "./fx";
import { dress, makeShared, type Shared } from "./glsl";
import { Grass } from "./grass";
import { gridGeometry, Ground, type Grid } from "./ground";
import { Hands, type Reach } from "./hands";
import { Land } from "./land";
import { Life } from "./life";
import { noiseTexture, pebbleTexture, rippleTexture } from "./noise";
import { Pace } from "./pace";
import { Post } from "./post";
import { Ring } from "./ring";
import { Studio } from "./studio";
import { Things } from "./things";
import { WaterView } from "./water";

/** Draws a `Session`, and turns fingers into digging. */

export interface Host {
  onEvents(events: readonly SessionEvent[], s: Session): void;
  /** Ten times a second, for what is written round the picture. */
  onBeat(s: Session): void;
  /**
   * A finger comes down at these CSS pixels: is there something of yours, and
   * what does a tap on it do? A swipe from there is the tool's all the same.
   */
  tapAt?(x: number, y: number): (() => void) | null;
  /** The bridge was only tapped, and not moved. */
  onBridge?(): void;
  /** Each time the picture has been drawn, for what hangs in it as HTML. */
  onFrame?(dt: number): void;
}

export interface Had {
  goals: readonly string[];
  finds: readonly FindId[];
  town?: TownHad;
}

const STEP = 1 / 60;
/** Slower than this and time itself slows, so nothing is ever skipped. */
const MOST_STEPS = 2;
/** Milliseconds of a picture's sixteen that may be worked through. */
const SPARE = 9;
/** How many steps back the water still shows what it did. */
const SKIP_SEEN = 900;
/** Time holds its breath as something big lands, in seconds. */
const STILL = 0.05;
/** A swipe this near the edge takes the view along, in CSS pixels. */
const EDGE = { side: 52, end: 40 };
/** How fast the depths spread over the land: units a second, and growing. */
const SPREADS = 34;
/** Past every corner from anywhere on the block. */
const ALL_OVER = HALF * 3.2;
/** Screens a second at the very edge. */
const DRIFT = 0.4;
/** How far the line may lag behind the finger, in CSS pixels. */
const STRING = 8;
/** Two taps of the open hand, this close together: in ms and CSS pixels. */
const TWICE = { ms: 380, far: 40 };

/** What a slow device does without; each rung keeps what the last one took. */
interface Rung {
  readonly life?: number;
  readonly dust?: number;
  readonly grass?: number;
  /** Drawn again every so many pictures; 0: none. */
  readonly shadows?: number;
  /** No soft focus and no glow. */
  readonly isPlain?: true;
  /** Nor the grading: the colours change, so only when all else is gone. */
  readonly isBare?: true;
  /** Dots drawn for each CSS pixel, at most. */
  readonly sharp?: number;
}
/** In the order the eye misses them least. */
const RUNGS: readonly Rung[] = [
  { shadows: 4, dust: 0.5, life: 0.7 },
  { grass: 0.65 },
  { sharp: 1.4 },
  { grass: 0.4, life: 0.5, dust: 0.25 },
  { sharp: 1.2 },
  { isPlain: true, shadows: 8 },
  { sharp: 1 },
  { grass: 0.15, life: 0.25, dust: 0 },
  { shadows: 0, sharp: 0.8, isBare: true },
];
/** A small screen has few dots to save, and is held close to the eyes. */
const RUNGS_SMALL: readonly Rung[] = [
  { shadows: 4, dust: 0.5, life: 0.7 },
  { grass: 0.65 },
  { grass: 0.4, life: 0.5, dust: 0.25 },
  { isPlain: true, shadows: 8 },
  { sharp: 1.4 },
  { grass: 0.15, life: 0.25, dust: 0 },
  { sharp: 1.2 },
  { shadows: 0, sharp: 1, isBare: true },
];

/** A finger this near the middle of the bridge has hold of it, in CSS pixels;
 * close by, all of its deck is to be taken hold of. */
const NEAR_BRIDGE = 30;
const ON_BRIDGE = 2.6;
/** A tap this near somebody is meant for them, in CSS pixels. */
const NEAR_FOLK = 30;

const RAY = new Raycaster();
const V = new Vector2();
const P = new Vector3();

export class Engine {
  tool: Tool = "dig";
  /** The open hand: one finger moves the land, a tap twice goes in or out. */
  isLooking = false;
  isPaused = false;

  private readonly renderer: WebGLRenderer;
  private readonly u: Shared;
  private readonly scene = new Scene();
  private readonly land: Land;
  private readonly grid: Grid;
  private readonly ground: Ground;
  private readonly water: WaterView;
  private readonly grass: Grass;
  private readonly studio: Studio;
  private readonly things: Things;
  private readonly life: Life;
  private readonly folk: Folk;
  private readonly fx: Fx;
  private readonly ring: Ring;
  private readonly eye = new Eye();
  private readonly director = new Director(this.eye);
  private readonly hands: Hands;
  private ahead: Ahead | null = null;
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
  private isTitle = false;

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
    this.grid = grid;
    this.ground = new Ground(this.u, grid);
    this.water = new WaterView(this.u, grid);
    this.grass = new Grass(this.u);
    this.studio = new Studio(this.u);
    this.things = new Things(this.u);
    this.life = new Life(this.u);
    this.folk = new Folk(this.u);
    this.fx = new Fx(this.u);
    this.ring = new Ring(this.u);
    this.scene.add(
      this.studio.group,
      this.ground.group,
      this.grass.group,
      this.things.group,
      this.life.group,
      this.folk.group,
      this.water.group,
      this.fx.points,
      this.ring.group
    );
    this.hands = new Hands(canvas, this.reach());
    window.addEventListener("pointerdown", this.onTouch, true);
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
    this.director.isCalm = is;
    this.fx.isCalm = is;
    this.u.uLively.value = is ? 0.15 : 1;
  }
  /** The valley in its heights and depths, for as long as it is on. */
  get isDepths(): boolean {
    return this.u.uDepths.value.w > 0.5;
  }
  set isDepths(is: boolean) {
    if (is === this.isDepths) return;
    const { uDepths } = this.u;
    // From the middle of the picture outwards; turned round halfway, all at once.
    const { x, z } = this.eye.pose;
    uDepths.value.set(
      x,
      z,
      this.calm || this.isTitle ? ALL_OVER : 0,
      is ? 1 : 0
    );
  }
  private spread(dt: number): void {
    const at = this.u.uDepths.value;
    if (at.z >= ALL_OVER) return;
    at.z = Math.min(ALL_OVER, at.z + (SPREADS + at.z * 2.4) * dt);
  }
  /** Slow turn round the block, for the title; fingers do nothing. */
  get isShow(): boolean {
    return this.isTitle;
  }
  set isShow(is: boolean) {
    const wasShow = this.isTitle;
    this.isTitle = is;
    if (wasShow && !is && this.now) this.director.arrive(this.now);
    if (is) this.hands.drop();
  }

  open(
    valley: ValleyId,
    mode: Mode,
    had: Had,
    land?: ((f: Field) => void) | null,
    dare?: DareId
  ): void {
    const s = newSession(valley, mode, had, dare);
    land?.(s.field);
    this.show(s);
  }

  /** The flood years. `land`: as it lies now, and as this year began. */
  openYears(
    had: YearsHad,
    land: {
      now: ((f: Field) => void) | null;
      dawn: ((f: Field) => void) | null;
    },
    isTitle: boolean
  ): void {
    const s = newYears(had);
    land.dawn?.(s.field);
    dawn(s);
    land.now?.(s.field);
    if (isTitle) letItRun(s);
    this.show(s);
  }

  private show(s: Session): void {
    this.hands.drop();
    this.finger = null;
    this.speed = 1;
    s.toy = this.nextToy;
    this.now = s;
    dress(this.u, s.valley.look);
    this.studio.dress(s.valley);
    this.fx.dress();
    this.water.setSea(s.valley.sea);
    this.land.open(s.field);
    this.grid.fit(s.field.ground);
    this.things.open(s);
    this.life.open(s);
    this.folk.open(s);
    this.soon = [];
    this.u.uSpan.value.copy(spanOf(s.field.first));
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
    this.eye.open(s.valley, skyline, (x, z) =>
      isOnMap(x, z) ? levelAt(s.field, x, z) : -99
    );
    this.director.clear();
    if (!this.isTitle) this.director.arrive(s);
    this.ahead ??= new Ahead(s.valley.id);
    this.u.uWave.value.w = 0;
    this.owed = 0;
    this.pace.open();
    this.host.onBeat(s);
    this.start();
  }

  setGate(g: Gate): void {
    setGate(this.session, g);
  }
  putItBack(): void {
    putItBack(this.session);
    this.land.open(this.session.field);
    this.grass.open();
  }
  letItCome(): void {
    letItCome(this.session);
  }
  goAgain(): void {
    goAgain(this.session);
    this.fresh();
  }
  /** The water is gone all at once: nothing of it may linger in the picture. */
  private fresh(): void {
    this.speed = 1;
    this.director.clear();
    this.land.open(this.session.field);
    this.grass.open();
  }

  // ---- The flood years

  /** How fast the time goes: 1, or more while there is only to watch. */
  private speed = 1;
  hurry(speed: number): void {
    this.speed = speed;
  }
  rewind(): void {
    if (rewind(this.session)) this.fresh();
  }
  clearYear(): void {
    if (clearYear(this.session)) this.fresh();
  }
  goOn(): void {
    if (goOn(this.session)) this.lookAll();
  }
  growAt(n: number): void {
    if (growAt(this.session, n)) this.fresh();
  }
  /** For the ear (audio/ear.ts). */
  animals(): { drink: number; float: number; folkAfloat: number } {
    return { ...this.life.count(), folkAfloat: this.folk.afloat };
  }
  undo(): void {
    undo(this.session);
  }
  /** The town asks for something else instead. */
  otherWish(): void {
    otherWish(this.session);
  }
  /** Somebody stands at these CSS pixels: they wave, and say this. */
  tapFolk(x: number, y: number): string | null {
    const who = this.folkAt(x, y);
    return who && this.now && this.folk.greet(this.now, who);
  }
  /** Only looks: nobody waves. */
  isFolkAt(x: number, y: number): boolean {
    return this.folkAt(x, y) !== null;
  }
  private folkAt(x: number, y: number): Readonly<Pose> | null {
    if (!this.now || this.isTitle) return null;
    const { w, h } = this.size;
    let best = NEAR_FOLK;
    let who: Readonly<Pose> | null = null;
    for (const p of this.folk.shown) {
      P.set(p.x, p.y + p.size * 0.5, p.z).project(this.eye.camera);
      if (P.z > 1) continue;
      const far = Math.hypot(((P.x + 1) * w) / 2 - x, ((1 - P.y) * h) / 2 - y);
      if (far >= best) continue;
      best = far;
      who = p;
    }
    return who;
  }
  /** `near`: how much of the block to see: 1 all of it, 0.3 close by. */
  lookAt(x: number, z: number, near?: number): void {
    this.director.end();
    this.eye.lookAt(x, z, near);
  }
  lookAll(): void {
    this.director.end();
    this.eye.lookAll();
  }

  /**
   * One valley off, the next one on: `way` 1 goes on to the right. `open` is
   * called while there is nothing in the picture. Called again meanwhile, only
   * the newest counts.
   */
  swap(way: 1 | -1, open: () => void): void {
    if (!this.raf || this.isPaused || this.isLost) {
      this.swapping = null;
      this.eye.side = 0;
      open();
      return;
    }
    this.swapping = { way, open, t: 0, from: this.eye.side, v: 0 };
  }
  private swapping: {
    way: 1 | -1;
    /** Null once the next one is there. */
    open: (() => void) | null;
    t: number;
    from: number;
    v: number;
  } | null = null;

  private slide(dt: number): void {
    const s = this.swapping;
    if (!s) return;
    const { eye, renderer } = this;
    // The next valley takes a moment to make: that is no part of the way.
    s.t += Math.min(dt, 1 / 30);
    if (s.open) {
      const k = Math.min(1, s.t / (this.calm ? 0.12 : 0.11));
      if (this.calm) renderer.toneMappingExposure = 1 - k;
      else eye.side = s.from + (-1.05 * s.way - s.from) * k * k;
      if (k < 1) return;
      const { open } = s;
      s.open = null;
      s.t = 0;
      if (!this.calm) eye.side = 0.8 * s.way;
      open();
      return;
    }
    if (this.calm) {
      renderer.toneMappingExposure = Math.min(1, s.t / 0.16);
      if (s.t >= 0.16) this.swapping = null;
      return;
    }
    // A short spring, with the least of an overshoot.
    const step = Math.min(dt, 1 / 30);
    for (let i = 0; i < 4; i += 1) {
      s.v += (-eye.side * 190 - s.v * 23) * (step / 4);
      eye.side += s.v * (step / 4);
    }
    if (Math.abs(eye.side) + Math.abs(s.v) > 0.002) return;
    eye.side = 0;
    this.swapping = null;
  }

  // ---- Fingers

  /** The one with the tool. */
  private finger: {
    /** On the screen: where it is, and came down. */
    at: Dot;
    from: Dot;
    /** Where the line is drawn: a little behind it. */
    drawn: Dot;
    /** How fine the hand was as it came down. */
    size: number;
    /** On the land; null: beside it. */
    land: { x: number; z: number } | null;
    /** The two places before, for a line with no corners in it. */
    was: { x: number; z: number } | null;
    hasWorked: boolean;
  } | null = null;
  /** From the finger to the middle of the bridge in it, in CSS pixels. */
  private hold: Dot = { x: 0, y: 0 };
  private readonly tops = new Float32Array(N * N);
  /** Seconds the picture being made now stands for. */
  private frame = STEP;
  /** The mouse, over the picture with nothing pressed. */
  private over: Dot | null = null;
  /** A touch that only stopped a picture moving by itself. */
  private isWoken = false;
  private pin: (() => void) | null = null;
  private readonly onTouch = (): void => {
    this.isWoken = this.director.isShowing;
    this.director.end();
  };

  private reach(): Reach {
    const land = (at: Dot): Spot3 | null => {
      const p = this.pick(at.x, at.y);
      return p && { ...p, y: levelAt(this.session.field, p.x, p.z) };
    };
    const isFree = () => !this.isTitle && !this.isPaused && this.now !== null;
    return {
      tool: () => this.tool,
      isLooking: () => this.isLooking && isFree(),
      poke: (at) => this.poke(at, land),
      isOn: (at) => isFree() && this.touchOf(at) !== null,
      take: (at) => {
        if (!isFree()) return false;
        const it = bridgeOf(this.session);
        const on = it && this.screenOf(it.x, it.z, 1);
        if (!on || on.isBehind) return false;
        const off = Math.hypot(on.x - at.x, on.y - at.y);
        if (off > NEAR_BRIDGE) {
          const spot = this.pick(at.x, at.y);
          if (!spot || Math.hypot(spot.x - it.x, spot.z - it.z) > ON_BRIDGE)
            return false;
        }
        this.eye.halt();
        this.snap();
        // By the place it was taken hold of, so it doesn't jump.
        this.hold = { x: on.x - at.x, y: on.y - at.y };
        return true;
      },
      carry: ({ x, y }) => {
        const spot = this.touchOf(
          { x: x + this.hold.x, y: y + this.hold.y },
          this.tops
        );
        if (spot) carryBridge(this.session, spot.x, spot.z);
      },
      putDown: (hasMoved) => {
        if (hasMoved) dropBridge(this.session);
        else this.host.onBridge?.();
      },
      touch: (at) => {
        this.eye.halt();
        // Against the ground as it was: a hole mustn't pull the finger along.
        this.snap();
        this.finger = {
          at,
          from: at,
          drawn: at,
          size: this.hand,
          land: this.touchOf(at, this.tops),
          was: null,
          hasWorked: false,
        };
        this.pin = this.host.tapAt?.(at.x, at.y) ?? null;
        return this.isWoken || this.pin !== null;
      },
      aim: (at) => {
        const { finger } = this;
        if (!finger) return;
        finger.at = at;
        finger.land = this.touchOf(at, this.tops);
      },
      work: (path) => {
        const { finger } = this;
        if (!finger || !this.now) return;
        // Still, it goes on where it is; the view may have moved under it.
        const all = path.length ? path : [finger.at];
        for (const at of all) {
          const { drawn } = finger;
          // The line follows on a short string: a shaky finger draws a calm
          // ditch. Held still, it stays where it is.
          const far = Math.hypot(at.x - drawn.x, at.y - drawn.y);
          const k = far > STRING ? 1 - STRING / far : 0;
          finger.drawn = {
            x: drawn.x + (at.x - drawn.x) * k,
            y: drawn.y + (at.y - drawn.y) * k,
          };
          this.swipe(finger.drawn, this.frame / all.length);
          finger.at = at;
        }
      },
      end: (isDone) => {
        const { finger } = this;
        const isOnce = this.tool === "boom" || this.tool === "toy";
        this.finger = null;
        if (isDone && isOnce && finger?.land)
          this.use(finger.land.x, finger.land.z, STEP, true, finger.size);
        if (isOnce || !finger?.hasWorked) return;
        // To where it went up, and from there to what it was meant to reach.
        this.finger = finger;
        if (isDone) this.swipe(finger.at, 0);
        this.finger = null;
        if (isDone) this.tell(endTool(this.session, this.tool));
      },
      tap: () => {
        this.finger = null;
        this.pin?.();
      },
      cancel: () => {
        const { finger } = this;
        this.finger = null;
        // Nobody has to hear that it was taken back.
        if (finger?.hasWorked && takeBack(this.session)) this.isHushed = true;
      },
      turn: (dx, dy) => {
        if (!isFree()) return;
        const k = 3.4 / Math.min(this.size.w, this.size.h, 900);
        this.eye.turn(-dx * k, dy * k * 0.7);
      },
      grab: (at) => {
        if (isFree()) this.eye.grab(at, land);
      },
      drag: (at, canTurn) => {
        if (isFree()) this.eye.drag(at, canTurn);
      },
      letGo: () => this.eye.letGo(),
      zoom: (at, by) => {
        if (!isFree()) return;
        this.director.end();
        this.eye.zoomAt(at, by, land);
      },
      scroll: (at, dx, dy) => {
        if (!isFree()) return;
        this.director.end();
        this.eye.grab([at], land);
        this.eye.drag([{ x: at.x + dx, y: at.y + dy }], false);
        // The trackpad has a glide of its own.
        this.eye.halt();
      },
      hover: (at) => {
        this.over = isFree() ? at : null;
      },
    };
  }

  private poked = { x: 0, y: 0, t: -1e9 };
  /** The open hand taps: what hangs there, or twice: in close, and out again. */
  private poke(at: Dot, land: (at: Dot) => Spot3 | null): void {
    const press = this.host.tapAt?.(at.x, at.y);
    if (press) return press();
    const now = performance.now();
    const { x, y, t } = this.poked;
    const isTwice =
      now - t < TWICE.ms && Math.hypot(at.x - x, at.y - y) < TWICE.far;
    this.poked = { ...at, t: isTwice ? -1e9 : now };
    if (!isTwice) return;
    const spot = land(at);
    if (this.eye.share < 0.45 || !spot) this.lookAll();
    else this.lookAt(spot.x, spot.z, 0.34);
  }

  /** On to there, round the bend rather than across it. */
  private swipe(at: Dot, dt: number): void {
    const finger = this.finger!;
    finger.at = at;
    const to = this.touchOf(at, this.tops);
    const { land: from, was, size } = finger;
    if (!to) {
      // Off the block: where it comes back on is a new place.
      if (from) this.use(HALF * 9, HALF * 9, dt, false, size);
      finger.land = null;
      finger.was = null;
      return;
    }
    const isStart = !finger.hasWorked;
    finger.hasWorked = true;
    finger.land = to;
    finger.was = from;
    const [dx, dz] = from ? [to.x - from.x, to.z - from.z] : [0, 0];
    const far = Math.hypot(dx, dz);
    const [px, pz] = from && was ? [from.x - was.x, from.z - was.z] : [0, 0];
    // Straight on, or a sharp corner: that is meant.
    const isBend = dx * px + dz * pz > 0.3 * far * Math.hypot(px, pz);
    const n = isStart || !isBend ? 1 : Math.min(8, Math.ceil(far / 1.2));
    for (let i = 1; i <= n; i += 1) {
      const k = i / n;
      if (!from || n === 1) {
        this.use(to.x, to.z, dt, isStart, size);
        continue;
      }
      // Leaves the last place the way it went through it, and arrives at will.
      const lean = Math.min(1, far / Math.max(0.01, Math.hypot(px, pz)));
      const h = k * (1 - k) * (1 - k);
      const ax = ((dx + px * lean) / 2 - dx) * h;
      const az = ((dz + pz * lean) / 2 - dz) * h;
      this.use(from.x + dx * k + ax, from.z + dz * k + az, dt / n, false, size);
    }
  }

  /** The land comes along with a swipe that nears the edge. */
  private drift(dt: number): void {
    const { finger, size } = this;
    if (!finger?.land || this.eye.share > 0.9) return;
    const { at, from } = finger;
    // Only right at the edge: anywhere else the land has to stay put.
    const { isSmall } = this.eye;
    const side = isSmall ? size.w * 0.08 : EDGE.side;
    const end = isSmall ? size.h * 0.06 : EDGE.end;
    // Only towards an edge it has been moved to, not one it began at.
    const pull = (now: number, was: number, zone: number, all: number) => {
      const near = now < all / 2 ? -1 : 1;
      const left = near < 0 ? now : all - now;
      if (left > zone || (now - was) * near < 24) return 0;
      return near * Math.min(1, 1 - left / zone) ** 1.4;
    };
    const x = pull(at.x, from.x, side, size.w);
    const y = pull(at.y, from.y, end, size.h);
    if (x || y) this.eye.drift(x * DRIFT, -y * DRIFT, dt);
  }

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

  /** The same for a finger, which is fat: just beside the block is on it. */
  private touchOf(
    at: Dot,
    tops?: Float32Array
  ): { x: number; z: number } | null {
    const spot = this.pick(at.x, at.y, tops);
    if (spot) return spot;
    const slop = this.eye.isSmall ? 16 : 9;
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 4) * Math.PI;
      const x = at.x + Math.cos(a) * slop;
      const near = this.pick(x, at.y + Math.sin(a) * slop, tops);
      if (near) return near;
    }
    return null;
  }

  private use(
    x: number,
    z: number,
    dt: number,
    isStart: boolean,
    size: number
  ): void {
    this.tell(applyTool(this.session, this.tool, x, z, dt, isStart, size));
  }

  /** How fine the hand is: finer close by, and where everything is small. */
  private get hand(): number {
    return Math.max(FINEST, this.eye.fine * (this.now?.valley.scale ?? 1));
  }

  // ---- What happens

  private wave = { x: 0, z: 0, t: -1 };
  /** Seconds that time still stands still. */
  private still = 0;
  private isHushed = false;

  private tell(all: readonly SessionEvent[]): void {
    if (!all.length) return;
    let events = all;
    if (this.isHushed && all.some((e) => e.kind === "undone")) {
      this.isHushed = false;
      events = all.filter((e) => e.kind !== "undone");
    }
    const s = this.session;
    const f = s.field;
    this.life.hear(events);
    if (s.town) this.folk.hear(events, s);
    for (const e of events) {
      if (!this.isTitle) this.director.hear(e, s);
      switch (e.kind) {
        case "dug":
        case "piled":
          this.fx.dig(f, e.x, e.z, e.kind === "piled", e.size);
          break;
        case "boom":
          this.fx.boom(f, e.x, e.z, e.size);
          this.eye.jolt(0.6 * e.size);
          this.still = STILL * e.size;
          this.land.splat(e.x, e.z, REACH.boom * e.size, 0.8);
          break;
        case "burst":
          this.fx.burstDam(f, e.x, e.z, e.size);
          this.land.splat(e.x, e.z, 5 + 5 * e.size, 1);
          if (e.size > 0.45) this.eye.jolt(0.35 + 0.4 * e.size);
          if (e.size > 0.6) this.still = STILL;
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
        case "bridge-put":
          this.fx.rise(f, e.x, e.z, 2);
          break;
        case "built":
          this.goesUp(e.x, e.z, KINDS[e.thing].r, e.thing);
          break;
        case "granted": {
          const { x, z } = e.wish.wants.at;
          this.fx.cheer(x, levelAt(f, x, z), z, true);
          this.wave = { x, z, t: 0 };
          break;
        }
        case "rank":
          this.fireworks(e.rank);
          break;
        case "find":
          this.fx.cheer(
            e.find.x,
            Math.max(e.find.y, levelAt(f, e.find.x, e.find.z)),
            e.find.z,
            true
          );
          // The earth it shakes off.
          for (let i = 0; i < 4; i += 1)
            this.fx.dig(
              f,
              e.find.x + Math.sin(i * 1.6) * e.find.r * 0.6,
              e.find.z + Math.cos(i * 1.6) * e.find.r * 0.6,
              false
            );
          break;
      }
    }
    this.host.onEvents(events, s);
  }

  /** What is still to be seen of something that has happened. */
  private soon: { at: number; do: () => void }[] = [];
  private later(seconds: number, work: () => void): void {
    this.soon.push({ at: this.t + seconds, do: work });
  }
  private doSoon(): void {
    if (!this.soon.some((one) => this.t >= one.at)) return;
    const due = this.soon.filter((one) => this.t >= one.at);
    this.soon = this.soon.filter((one) => this.t < one.at);
    for (const one of due) one.do();
  }

  /** Dust as it comes out of the ground, which may be a while yet. */
  private goesUp(x: number, z: number, r: number, kind: ThingId): void {
    const s = this.session;
    const it = s.things.find(
      (t) => t.kind === kind && Math.hypot(t.x - x, t.z - z) < 1
    );
    this.later(Math.max(0, (it?.bornAt ?? s.t) - s.t), () =>
      this.fx.rise(s.field, x, z, r)
    );
  }

  /** Over the town, as what is new in it goes up; more for a bigger one. */
  private fireworks(rank: number): void {
    const s = this.session;
    if (!s.town) return;
    const { x, z, r } = s.town.plan.at;
    const n = this.calm ? 2 : 3 + rank * 2;
    for (let i = 0; i < n; i += 1) {
      const a = i * 2.4;
      const px = x + Math.sin(a) * r * 0.7;
      const pz = z + Math.cos(a) * r * 0.7;
      const up = 13 + (i % 3) * 2.5;
      this.later(1.8 + i * 0.38, () =>
        this.fx.firework(px, levelAt(s.field, x, z) + up, pz)
      );
    }
  }

  // ---- Time

  start(): void {
    if (this.raf) return;
    this.last = 0;
    const frame = (now: number) => {
      this.raf = requestAnimationFrame(frame);
      const dt = this.last ? Math.min(0.1, (now - this.last) / 1000) : STEP;
      this.last = now;
      const began = performance.now();
      if (this.isPaused || this.isLost || !this.now) {
        this.hands.drop();
        return;
      }
      this.frame = dt;
      this.watch(dt);
      this.slide(dt);
      // Hurried on, the picture has to keep up with the water.
      this.director.update(dt * this.speed, this.hands.isOn);
      // First what the fingers did, so it is in this picture already.
      this.hands.flush(performance.now());
      this.drift(dt);
      if (this.still > 0) this.still -= dt;
      const most = MOST_STEPS * this.speed;
      if (this.still <= 0)
        this.owed = Math.min(this.owed + dt * this.speed, STEP * (most + 0.5));
      let steps = 0;
      // Faster only as far as the device can.
      while (
        this.owed >= STEP * 0.98 &&
        steps < most &&
        (steps < MOST_STEPS || performance.now() - began < SPARE)
      ) {
        this.owed = Math.max(0, this.owed - STEP);
        this.step();
        steps += 1;
      }
      if (this.pace.isProbing) return;
      this.draw(dt, steps * STEP);
      const took = performance.now() - began;
      if (this.isTitle || !this.hands.isOn)
        this.ahead?.step(SPARE - took, this.isTitle);
    };
    this.raf = requestAnimationFrame(frame);
  }
  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private step(): void {
    const s = this.session;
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
      this.land.take(s.field, true);
      this.land.draw(this.renderer, STEP * 3);
    }
  }

  private quick = STEP;
  private readonly pace = new Pace();
  private rung = 0;
  /** What goes first when the device can't keep up, a rung at a time. */
  private watch(dt: number): void {
    this.quick = this.quick * 0.95 + dt * 0.05;
    for (let n = this.pace.frame(dt); n > 0; n -= 1) this.stepDown();
  }

  private stepDown(): void {
    const rungs = this.eye.isSmall ? RUNGS_SMALL : RUNGS;
    const next = rungs[this.rung];
    if (!next) return;
    this.rung += 1;
    if (next.life !== undefined) {
      this.life.thin(next.life);
      this.folk.thin(next.life);
    }
    if (next.dust !== undefined) this.studio.thin(next.dust);
    if (next.grass !== undefined) this.grass.thin(next.grass);
    if (next.shadows !== undefined) this.things.shadeEvery(next.shadows);
    if (next.isPlain) this.post?.goPlain();
    if (next.isBare) {
      this.post?.dispose();
      this.post = null;
    }
    if (next.sharp === undefined || next.sharp >= this.ratio) return;
    this.ratio = next.sharp;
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
    // A new size wipes the picture, and under a sheet nobody draws the next.
    if (this.isPaused && this.now) this.draw(0, 0);
  }

  private draw(dt: number, ran: number): void {
    const s = this.session;
    const f = s.field;
    const { u, eye, renderer: r } = this;
    this.t += dt;
    u.uTime.value = this.t;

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

    eye.update(dt, this.isTitle);
    this.spread(dt);
    this.showRing(dt);
    const isFar = eye.share > 0.62;
    this.ground.setCoarse(isFar);
    this.water.setCoarse(isFar);
    this.studio.update(s, dt, this.isTitle);
    this.things.update(s, dt, this.calm);
    this.life.update(s, dt, this.calm, this.u.uDawn.value);
    this.folk.update(s, dt, this.calm);
    this.doSoon();
    this.water.watch(s);
    this.fx.update(ran, s, this.land);
    this.land.watch(s);
    this.land.wake(s, dt);
    this.land.take(f);
    this.grass.update(f, this.land.matter, this.land.isWaking);

    r.info.reset();
    this.land.draw(r, ran);
    this.things.drawShade(r);
    if (this.post) {
      // Where a hand is at work, it is all to be seen.
      const isMap = this.isDepths;
      const far = (this.eye.fine - FINEST) / (1 - FINEST);
      const rest = (this.calm ? 0.5 : 0.85) * far;
      const most = isMap ? 0 : this.finger ? 0.25 * far : rest;
      const soft = this.post.isPlain ? 0 : most;
      this.post.tilt += (soft - this.post.tilt) * (1 - Math.exp(-dt * 6));
      // No dust over the depths: they are there to be read.
      this.clear += ((isMap ? 1 : 0) - this.clear) * (1 - Math.exp(-dt * 6));
      const { value: dawn } = this.studio.dawn;
      this.post.air(dawn + (1 - dawn) * this.clear, this.studio.haze);
      this.post.draw(r, this.scene, eye.camera);
    } else r.render(this.scene, eye.camera);
    this.host.onFrame?.(dt);
  }

  private clear = 0;

  /** What the tool will do, where it is; gone as soon as the finger is up. */
  private showRing(dt: number): void {
    const { finger, over, size } = this;
    const fine = finger ? finger.size : this.hand;
    // Two fingers that come closer see between them how fine the hand gets.
    const middle = this.eye.fine < 0.99 ? this.hands.middle : null;
    const held = this.hands.isOn ? middle : over;
    const at = finger
      ? finger.land
      : held &&
        !this.isTitle &&
        !this.director.isShowing &&
        !(this.isLooking && !middle) &&
        this.pick(held.x, held.y);
    const aim = at
      ? {
          x: at.x,
          z: at.z,
          tool: this.tool,
          toy: this.nextToy,
          size: fine,
          top: finger ? this.tops : null,
          isDown: finger !== null,
        }
      : null;
    const { field } = this.session;
    const { pixel } = this.eye;
    this.ring.update(aim, field, dt, pixel, size.w, size.h, this.calm);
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
    const { fine } = this.eye;
    return { calls, triangles, ratio: this.ratio, frame: this.quick, fine };
  }
  /** One frame, now. */
  render(dt = STEP): void {
    this.draw(dt, dt);
  }
  /**
   * Where a place on the ground (or `up` over it) is on the screen, in CSS
   * pixels. Behind the eye, both are turned round.
   */
  screenOf(
    x: number,
    z: number,
    up = 0
  ): { x: number; y: number; isBehind: boolean } {
    P.set(x, levelAt(this.session.field, x, z) + up, z);
    P.applyMatrix4(this.eye.camera.matrixWorldInverse);
    const isBehind = P.z > -1;
    P.applyMatrix4(this.eye.camera.projectionMatrix);
    return {
      x: ((P.x + 1) / 2) * this.size.w,
      y: ((1 - P.y) / 2) * this.size.h,
      isBehind,
    };
  }

  dispose(): void {
    this.stop();
    window.removeEventListener("pointerdown", this.onTouch, true);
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
      this.life,
      this.folk,
      this.fx,
      this.ring,
      ...this.gone,
    ])
      part.dispose();
    this.renderer.dispose();
  }
}

/**
 * From the lowest ground to the highest, but for the odd hole and peak, and
 * the height half of it lies under: the low land, where the digging is, gets
 * half of the colours however tall the cliffs are.
 */
function spanOf(ground: Float32Array): Vector3 {
  const some = Float32Array.from({ length: 4096 }, (_, i) => ground[i * 16]);
  some.sort();
  const low = Math.floor(some[Math.floor(some.length * 0.02)]) - 1;
  const top = Math.max(low + 4, some[Math.floor(some.length * 0.97)]);
  const half = some[some.length / 2];
  return new Vector3(low, Math.min(top - 1, Math.max(low + 2, half)), top);
}
