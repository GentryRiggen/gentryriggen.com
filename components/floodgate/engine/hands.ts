import type { Tool } from "@/lib/floodgate/types";

/**
 * Fingers on the picture. One is the tool, two turn, tilt and zoom, one that
 * comes down beside the block turns it. A tool answers at once, except for
 * the two that do one big thing: they wait a moment, in case a second finger
 * is on its way.
 */

/** A second finger this soon means the first was never the tool, in ms. */
const WAIT = 80;

export interface Reach {
  tool(): Tool;
  isOn(x: number, y: number): boolean;
  start(x: number, y: number): void;
  move(x: number, y: number): void;
  /** Boom and toy: now, where the finger is. */
  act(x: number, y: number): void;
  end(): void;
  turn(dx: number, dy: number): void;
  /** Two fingers: `by` as they spread, `twist` in radians, round a point. */
  pinch(by: number, twist: number, x: number, y: number): void;
  hover(x: number, y: number, isIn: boolean): void;
  letGo(): void;
}

interface Finger {
  x: number;
  y: number;
}

export class Hands {
  private readonly down = new Map<number, Finger>();
  private mode: "none" | "tool" | "wait" | "turn" | "two" = "none";
  private timer = 0;
  private readonly off: (() => void)[] = [];

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly reach: Reach
  ) {
    const on = <K extends keyof HTMLElementEventMap>(
      name: K,
      f: (e: HTMLElementEventMap[K]) => void,
      options?: AddEventListenerOptions
    ) => {
      canvas.addEventListener(name, f, options);
      this.off.push(() => canvas.removeEventListener(name, f, options));
    };
    canvas.style.touchAction = "none";
    on("pointerdown", (e) => this.press(e));
    on("pointermove", (e) => this.move(e));
    on("pointerup", (e) => this.lift(e, true));
    on("pointercancel", (e) => this.lift(e, false));
    on("lostpointercapture", (e) => this.lift(e, false));
    on("pointerleave", (e) => {
      if (e.pointerType === "mouse") this.reach.hover(0, 0, false);
    });
    on("contextmenu", (e) => e.preventDefault());
    on(
      "wheel",
      (e) => {
        e.preventDefault();
        const [x, y] = this.spot(e);
        const step = e.deltaMode === 1 ? 24 : 1;
        const much = Math.max(-120, Math.min(120, e.deltaY * step));
        this.reach.pinch(
          Math.exp(much * (e.ctrlKey ? 0.008 : 0.0018)),
          0,
          x,
          y
        );
      },
      { passive: false }
    );
  }

  private spot(e: MouseEvent): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  private press(e: PointerEvent): void {
    // What is held elsewhere on the page keeps its finger.
    if (e.pointerType === "mouse" && this.down.size) return;
    e.preventDefault();
    const [x, y] = this.spot(e);
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Already up again.
    }
    this.down.set(e.pointerId, { x, y });
    if (this.down.size >= 2) {
      this.stop();
      this.mode = "two";
      return;
    }
    const isTurn =
      e.button === 2 || e.button === 1 || e.ctrlKey || !this.reach.isOn(x, y);
    if (isTurn) {
      this.mode = "turn";
      this.reach.letGo();
      return;
    }
    const tool = this.reach.tool();
    this.reach.start(x, y);
    if (tool !== "boom" && tool !== "toy") {
      this.mode = "tool";
      return;
    }
    this.mode = "wait";
    this.timer = window.setTimeout(() => this.act(), WAIT);
  }

  private act(): void {
    if (this.mode !== "wait") return;
    window.clearTimeout(this.timer);
    this.mode = "none";
    const [f] = Array.from(this.down.values());
    if (f) this.reach.act(f.x, f.y);
    this.reach.end();
  }

  private stop(): void {
    window.clearTimeout(this.timer);
    if (this.mode === "tool" || this.mode === "wait") this.reach.end();
    this.mode = "none";
  }

  private move(e: PointerEvent): void {
    const [x, y] = this.spot(e);
    const f = this.down.get(e.pointerId);
    if (!f) {
      if (e.pointerType === "mouse") this.reach.hover(x, y, true);
      return;
    }
    if (this.mode === "tool" || this.mode === "wait") {
      f.x = x;
      f.y = y;
      this.reach.move(x, y);
    } else if (this.mode === "turn") {
      this.reach.turn(x - f.x, y - f.y);
      f.x = x;
      f.y = y;
    } else if (this.mode === "two" && this.down.size >= 2) {
      const [a, b] = Array.from(this.down.values());
      if (f !== a && f !== b) return;
      const was = {
        x: (a.x + b.x) / 2,
        y: (a.y + b.y) / 2,
        d: Math.hypot(a.x - b.x, a.y - b.y),
        r: Math.atan2(b.y - a.y, b.x - a.x),
      };
      f.x = x;
      f.y = y;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      let twist = Math.atan2(b.y - a.y, b.x - a.x) - was.r;
      if (twist > Math.PI) twist -= Math.PI * 2;
      if (twist < -Math.PI) twist += Math.PI * 2;
      this.reach.turn(mx - was.x, my - was.y);
      this.reach.pinch(
        Math.max(30, was.d) / Math.max(30, d),
        d > 60 ? twist : 0,
        mx,
        my
      );
    }
  }

  private lift(e: PointerEvent, isDone: boolean): void {
    if (!this.down.has(e.pointerId)) return;
    // Up again before the wait was over: it was a tap, and it counts.
    if (this.mode === "wait" && isDone) this.act();
    this.down.delete(e.pointerId);
    if (this.mode === "two") {
      // One finger left after two never starts to dig.
      if (this.down.size === 0) {
        this.mode = "none";
        this.reach.letGo();
      }
      return;
    }
    if (this.mode === "turn") this.reach.letGo();
    this.stop();
  }

  /** Forgets every finger, as when a card comes up. */
  drop(): void {
    this.stop();
    this.down.clear();
  }
  get isBusy(): boolean {
    return this.down.size > 0;
  }

  dispose(): void {
    this.drop();
    for (const f of this.off) f();
  }
}
