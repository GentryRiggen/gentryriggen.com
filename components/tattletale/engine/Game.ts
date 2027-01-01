import { PCFShadowMap, WebGLRenderer } from "three";
import { gapTo } from "@/lib/tattletale/gran/view";
import { GRANS_HOUSE } from "@/lib/tattletale/house/gran";
import { newRound, step, TICKS } from "@/lib/tattletale/round";
import { tell, type Beat } from "@/lib/tattletale/story";
import type {
  Command,
  KindId,
  Memory,
  Round,
  RoundEvent,
} from "@/lib/tattletale/types";
import { Eye, type Shot } from "./eye";
import { Hands } from "./hands";
import { bodyPoint, floorY, thingPoint } from "./layout";
import { Look } from "./look";
import { Pace } from "./pace";
import { pictureOf } from "./picture";
import { Post } from "./post";
import { Show } from "./show";
import { Reel, Tale } from "./tale";

export type Mode = "show" | "play" | "end" | "tell" | "rest";

export interface Host {
  /** What just happened in a round that is being played. */
  onEvents(events: readonly RoundEvent[], r: Round): void;
  /** The same, in a round that is being told. */
  onTold(events: readonly RoundEvent[], r: Round): void;
  onFrame(g: Game, dt: number): void;
  onHeld(beat: Beat, index: number): void;
}

/** Dots to a pixel, as a device falls behind. */
const RUNGS = [2, 1.6, 1.3, 1];
/** Seconds that the camera stays with Gran as she begins to count. */
const OPENS = 1.5;

/** The loop: fingers in, steps of the round, a picture out. */
export class Game {
  readonly eye = new Eye();
  readonly hands: Hands;
  readonly look = new Look(GRANS_HOUSE);
  private readonly post: Post | null;
  private readonly pace = new Pace();
  private rung = 0;
  mode: Mode = "show";
  round: Round;
  private show: Show;
  private reel = new Reel(GRANS_HOUSE);
  tale: Tale | null = null;
  /** The round as it ended, while it is told. */
  private ended: Round | null = null;
  private queue: Command[] = [];
  private readonly gl: WebGLRenderer;
  private raf = 0;
  private last = 0;
  private over = 0;
  private opens = 0;
  private closeness = 0;
  private old = 0;
  private isDirty = true;
  time = 0;
  isPaused = false;
  /** Less swinging about of the camera. */
  isCalm = false;
  /** Where to look, for tests and for pictures. */
  watch: Shot | null = null;
  /** For tests: how fast time goes. */
  speed = 1;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly host: Host
  ) {
    this.gl = new WebGLRenderer({
      canvas,
      antialias: false,
      powerPreference: "high-performance",
    });
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = PCFShadowMap;
    this.gl.shadowMap.autoUpdate = false;
    this.post = Post.make(this.gl);
    this.hands = new Hands(
      this.eye,
      () => (this.mode === "play" ? this.round : null),
      (c) => this.queue.push(c)
    );
    this.show = new Show(GRANS_HOUSE, Math.floor(Math.random() * 50));
    this.round = this.show.round;
    this.look.open(this.round);
    this.resize();
    this.eye.cut(this.aim());
    this.raf = requestAnimationFrame(this.frame);
  }

  // ---- What is on

  title(): void {
    this.mode = "show";
    this.tale = null;
    this.ended = null;
    this.look.cast.isTold = false;
    this.round = this.show.round;
    this.look.open(this.round);
    this.over = 0;
  }

  start(n: number, seed: number, memory: Memory): void {
    this.mode = "play";
    this.tale = null;
    this.ended = null;
    this.look.cast.isTold = false;
    this.round = newRound(GRANS_HOUSE, n, seed, memory);
    this.reel = new Reel(GRANS_HOUSE);
    this.queue = [];
    this.over = 0;
    this.opens = OPENS;
    this.look.open(this.round);
    this.pace.open();
  }

  /** The round again. False when there is nothing to tell. */
  tell(): boolean {
    const tale = new Tale(this.reel, tell(this.round), this.round);
    if (!tale.next()) return false;
    this.ended = this.round;
    this.tale = tale;
    this.mode = "tell";
    this.look.cast.isTold = true;
    return true;
  }

  /** The next moment; false when that was the last. */
  tellOn(): boolean {
    if (this.tale?.next()) return true;
    this.rest();
    return false;
  }

  /** As it ended, with nobody's hands on it. */
  rest(): void {
    this.tale = null;
    this.mode = "rest";
    this.look.cast.isTold = false;
    if (!this.ended) return;
    this.round = this.ended;
    this.ended = null;
    this.look.open(this.round);
  }

  /** A little picture of one of her things, for the notebook. */
  picture(kind: KindId): string {
    return pictureOf(this.gl, this.look, kind);
  }

  // ---- Every picture

  resize(): void {
    const { clientWidth: w, clientHeight: h } = this.canvas;
    if (w === 0 || h === 0) return;
    this.gl.setPixelRatio(Math.min(RUNGS[this.rung], window.devicePixelRatio));
    this.gl.setSize(w, h, false);
    this.post?.resize(this.canvas.width, this.canvas.height);
    this.look.resize(h, this.gl.getPixelRatio());
    this.eye.resize(w, h);
    this.isDirty = true;
  }

  private step(): void {
    if (this.mode === "show") {
      const isNew = this.show.step();
      this.round = this.show.round;
      if (isNew) this.look.open(this.round);
      else this.look.hear(this.round.events, this.round);
      return;
    }
    const r = this.round;
    if (this.mode === "rest" || r.phase === "over") return;
    const sent = this.queue;
    this.queue = [];
    this.reel.keep(r, sent);
    step(r, sent);
    if (r.ending) {
      this.mode = "end";
      this.hands.cancel();
    }
    if (r.events.length === 0) return;
    this.look.hear(r.events, r);
    this.host.onEvents(r.events, r);
  }

  /** Two people on one floor, or the one that matters. */
  private both(r: Round, x: number, f: number, tall: number, up = 0.06): Shot {
    const { gran } = r;
    const isNear =
      gran.at.f === f && !gran.at.link && Math.abs(gran.at.x - x) < 6.5;
    const mid = isNear ? (gran.at.x + x) / 2 : x;
    const wide = (isNear ? Math.abs(gran.at.x - x) : 0) + 3.4;
    const size = Math.max(tall, wide / this.eye.aspect);
    // The words go under the picture, so what matters is a little above it.
    const y = floorY(f) + 1.25 - size * up;
    const shot = this.eye.within({ x: mid, y, tall: size });
    // How it went is written over the snow, and whoever it is about above it.
    return this.mode === "rest" ? { ...shot, y } : shot;
  }

  private aim(): Shot {
    const r = this.round;
    const { whole, aspect } = this.eye;
    if (this.mode === "show") {
      const wide = this.eye.play(r.gran.at.x, 0, 0);
      // Held upright there isn't room for the house: after Gran, then.
      if (aspect < 1)
        return {
          x: this.isCalm ? 9.1 : wide.x,
          y: 4.6,
          tall: wide.tall * 1.06,
        };
      const sway = this.isCalm ? 0 : Math.sin(this.time * 0.13);
      const isShort = this.eye.height < 512;
      return {
        x: whole.x + sway * 0.25,
        y: isShort ? 3.9 : 4.55,
        tall: Math.max(isShort ? 15.4 : 14.3, whole.tall * 1.04),
      };
    }
    if (this.mode === "tell" && this.tale?.beat) {
      const t = this.tale;
      if (t.is === "back")
        return this.both(t.round, t.beat!.at.x, t.beat!.at.f, 6.4);
      return this.both(
        t.round,
        t.beat!.at.x,
        t.beat!.at.f,
        t.is === "held" ? 4.3 : 4.9
      );
    }
    if (this.mode === "end" || this.mode === "rest")
      return this.both(
        r,
        r.kid.at.x,
        r.kid.at.f,
        this.mode === "end" ? 4.4 : 5.6,
        this.mode === "end" ? 0.06 : 0.24
      );
    if (this.opens > 0 && !this.isCalm)
      return this.both(r, r.house.clock.x + 0.6, 0, 4.2);
    const v = { x: 0, y: 0, z: 0 };
    if (r.kid.as) thingPoint(r.house, r.kid.as, r.kid.at, v);
    else bodyPoint(r.house, r.kid.at, v);
    return this.eye.play(v.x, v.y, this.isCalm ? 0 : this.closeness);
  }

  private readonly frame = (ms: number): void => {
    this.raf = requestAnimationFrame(this.frame);
    const gone = (ms - this.last) / 1000;
    const dt = Math.min(0.1, gone);
    this.last = ms;
    if (this.isPaused && !this.isDirty) return;
    this.isDirty = false;
    const down = this.pace.frame(gone);
    if (this.pace.isProbing) return;
    if (down > 0) this.ease(down);
    if (!this.isPaused) this.go(dt);
    const r = this.round;
    const isPose = this.look.sync(r, this.time, dt, this.eye);
    const swift =
      this.mode === "show" && this.eye.aspect < 1
        ? 0.7
        : this.mode === "play"
          ? this.opens > 0
            ? 4
            : 2.2
          : this.mode === "tell"
            ? 3.4
            : 1.7;
    this.eye.go(this.watch ?? this.aim(), dt, swift);
    this.draw(isPose, dt);
    this.host.onFrame(this, dt);
  };

  private go(dt: number): void {
    this.time += dt;
    if (this.mode === "tell" && this.tale) {
      const t = this.tale;
      const isHeld = t.frame(dt * this.speed, (events, r) => {
        this.look.hear(events, r);
        this.host.onTold(events, r);
      });
      this.round = t.round;
      if (isHeld) this.host.onHeld(t.beat!, t.index);
      return;
    }
    if (this.mode === "play") {
      this.hands.tick();
      this.opens -= dt;
      const r = this.round;
      const isTense =
        r.phase === "hunt" &&
        (r.kid.as !== null || r.kid.spot !== null) &&
        gapTo(r) < 2.6;
      this.closeness +=
        ((isTense ? 1 : 0) - this.closeness) * (1 - Math.exp(-dt * 1.3));
    }
    this.over += dt * this.speed * TICKS;
    while (this.over >= 1) {
      this.over -= 1;
      this.step();
    }
  }

  /** The device can't keep up: fewer dots, then a plainer finish. */
  private ease(down: number): void {
    if (this.rung >= RUNGS.length - 1) return;
    this.rung = Math.min(RUNGS.length - 1, this.rung + down);
    if (this.rung >= 2) {
      this.post?.goPlain();
      this.look.goPlain();
    }
    this.resize();
  }

  private draw(isPose: boolean, dt: number): void {
    if (isPose) this.gl.shadowMap.needsUpdate = true;
    const { post, tale } = this;
    if (!post) {
      this.gl.render(this.look.scene, this.eye.camera);
      return;
    }
    const isTold = this.mode === "tell";
    this.old +=
      ((isTold ? (tale?.is === "back" ? 1 : 0.62) : 0) - this.old) *
      (1 - Math.exp(-dt * 7));
    // No flicker for somebody who asked for less of that.
    post.film(
      this.old < 0.01 ? 0 : this.old,
      this.isCalm ? 1 : this.look.frame
    );
    post.draw(this.gl, this.look.scene, this.eye.camera);
  }

  /** For tests: that many seconds, now. */
  skip(seconds: number): void {
    for (let i = 0; i < seconds * TICKS && this.mode === "play"; i += 1)
      this.step();
  }

  dispose(): void {
    cancelAnimationFrame(this.raf);
    this.post?.dispose();
    this.look.dispose();
    this.gl.dispose();
  }
}
