import { WebGLRenderer } from "three";
import { GRANS_HOUSE } from "@/lib/tattletale/house/gran";
import { newRound, step, TICKS } from "@/lib/tattletale/round";
import type { Command, Memory, Round, RoundEvent } from "@/lib/tattletale/types";
import { Eye } from "./eye";
import { Grey } from "./grey";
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
  readonly look = new Grey();
  round: Round | null = null;
  inputs: Input[] = [];
  private queue: Command[] = [];
  private readonly gl: WebGLRenderer;
  private raf = 0;
  private last = 0;
  private over = 0;
  private time = 0;
  isPaused = false;
  /** For tests and for looking: how fast time goes. */
  speed = 1;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly host: Host
  ) {
    this.gl = new WebGLRenderer({ canvas, antialias: true });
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
    this.gl.setPixelRatio(Math.min(2, window.devicePixelRatio));
    this.gl.setSize(w, h, false);
    this.eye.resize(w, h);
  }

  private step(): void {
    const r = this.round!;
    const sent = this.queue;
    this.queue = [];
    for (const c of sent) this.inputs.push({ t: r.tick, c });
    step(r, sent);
    if (r.events.length > 0) this.host.onEvents(r.events, r);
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
    this.look.sync(r, this.time);
    const v = { x: 0, y: 0, z: 0 };
    if (r.kid.as) thingPoint(r.house, r.kid.as, r.kid.at, v);
    else bodyPoint(r.house, r.kid.at, v);
    this.eye.go(this.eye.play(v.x, v.y, 0), dt);
    this.gl.render(this.look.scene, this.eye.camera);
    this.host.onFrame(r, this.eye, this.hands);
  };

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.gl.dispose();
  }
}
