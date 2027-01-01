import { PCFShadowMap, WebGLRenderer } from "three";
import { GRANS_HOUSE } from "@/lib/tattletale/house/gran";
import { newRound, step, TICKS } from "@/lib/tattletale/round";
import type { Command, Memory, Round, RoundEvent } from "@/lib/tattletale/types";
import { Eye, type Shot } from "./eye";
import { Look } from "./look";
import { Pace } from "./pace";
import { Post } from "./post";
import { Hands } from "./hands";
import { bodyPoint, thingPoint } from "./layout";

export interface Host {
  onEvents(events: readonly RoundEvent[], r: Round): void;
  onFrame(r: Round, eye: Eye, hands: Hands): void;
}

export interface Input {
  t: number;
  c: Command;
}

/** The loop: fingers in, steps of the round, a picture out. */
export class Game {
  readonly eye = new Eye();
  readonly hands: Hands;
  readonly look = new Look(GRANS_HOUSE);
  private readonly post: Post | null;
  private readonly pace = new Pace();
  private rung = 0;
  round: Round | null = null;
  inputs: Input[] = [];
  private queue: Command[] = [];
  private readonly gl: WebGLRenderer;
  private raf = 0;
  private last = 0;
  private over = 0;
  private time = 0;
  isPaused = false;
  /** Where to look, when it isn't after you. */
  watch: Shot | null = null;
  /** For tests and for looking: how fast time goes. */
  speed = 1;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly host: Host
  ) {
    this.gl = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = PCFShadowMap;
    this.gl.shadowMap.autoUpdate = false;
    this.post = Post.make(this.gl);
    this.hands = new Hands(this.eye, () => this.round, (c) => this.queue.push(c));
    this.resize();
    this.raf = requestAnimationFrame(this.frame);
  }

  start(n: number, seed: number, memory: Memory): void {
    this.round = newRound(GRANS_HOUSE, n, seed, memory);
    this.inputs = [];
    this.queue = [];
    this.over = 0;
    this.look.open(this.round);
  }

  resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (w === 0 || h === 0) return;
    const most = [2, 1.5, 1.25, 1][this.rung] ?? 1;
    this.gl.setPixelRatio(Math.min(most, window.devicePixelRatio));
    this.gl.setSize(w, h, false);
    this.post?.resize(this.canvas.width, this.canvas.height);
    this.look.resize(h, this.gl.getPixelRatio());
    this.eye.resize(w, h);
  }

  private step(): void {
    const r = this.round!;
    const sent = this.queue;
    this.queue = [];
    for (const c of sent) this.inputs.push({ t: r.tick, c });
    step(r, sent);
    if (r.events.length === 0) return;
    this.look.hear(r.events, r);
    this.host.onEvents(r.events, r);
  }

  private readonly frame = (ms: number): void => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.1, (ms - this.last) / 1000);
    this.last = ms;
    const r = this.round;
    if (!r) return;
    this.time += dt;
    if (!this.isPaused) {
      this.hands.tick();
      this.over += dt * this.speed * TICKS;
      while (this.over >= 1) {
        this.over -= 1;
        this.step();
      }
    }
    const isPose = this.look.sync(r, this.time, dt, this.eye);
    const v = { x: 0, y: 0, z: 0 };
    if (r.kid.as) thingPoint(r.house, r.kid.as, r.kid.at, v);
    else bodyPoint(r.house, r.kid.at, v);
    this.eye.go(this.watch ?? this.eye.play(v.x, v.y, 0), dt);
    this.draw(isPose);
    this.host.onFrame(r, this.eye, this.hands);
  };

  private draw(isPose: boolean): void {
    if (isPose) this.gl.shadowMap.needsUpdate = true;
    this.post?.film(0, this.look.frame);
    if (this.post) this.post.draw(this.gl, this.look.scene, this.eye.camera);
    else this.gl.render(this.look.scene, this.eye.camera);
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.gl.dispose();
  }
}
