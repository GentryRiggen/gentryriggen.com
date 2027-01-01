import type { Tool } from "@/lib/floodgate/types";
import type { Dot } from "./camera";

/**
 * Fingers on the picture. One on the land is the tool, one beside it turns the
 * block, two hold the land as they would a map. They only remember where they
 * have been; `flush` hands it on once a picture, so what is drawn is where the
 * fingers are now.
 */

/** A second finger this soon means the first was never the tool, in ms. */
const WAIT = 80;
/** So does one a little later, if the first hasn't got far. */
const LATE = 220;
const NOT_FAR = 30;
/** How far a finger moves before it means it, in CSS pixels. */
const MEANT = 5;
/** Waking up a picture that moves by itself takes a real swipe. */
const MEANT_MORE = 12;
/** Two fingers turn the land from here on, in radians: it has to be meant, as
 * spreading them always turns a bit. */
const TWIST = 0.24;
/** With a boom or a toy, a finger off at once moves the land; one that waits
 * first is taking aim. In ms, and CSS pixels. */
const AIMS = 260;
const OFF = 14;
/** A tap that only moves the land: this short, and this still. */
const TAP_MS = 320;
const STILL = 9;

export interface Reach {
  tool(): Tool;
  /** The hand is open: one finger moves the land, and nothing is worked. */
  isLooking(): boolean;
  /** A tap with the open hand. */
  poke(at: Dot): void;
  isOn(at: Dot): boolean;
  /** Something there can be picked up and put elsewhere: it has it now. */
  take(at: Dot): boolean;
  /** Where the finger carries it. */
  carry(at: Dot): void;
  /** Let go of. `hasMoved`: it was more than a tap. */
  putDown(hasMoved: boolean): void;
  /**
   * A finger is down with a tool: nothing is done yet. True: it stopped a
   * picture that was moving by itself, or is on a pin; only a swipe works.
   */
  touch(at: Dot): boolean;
  /** Where it has been since the last time, oldest first; none: it is still. */
  work(path: readonly Dot[]): void;
  /** Where it is, while it hasn't done anything. */
  aim(at: Dot): void;
  /** Up. `isDone`: a boom or a toy goes off where it was. */
  end(isDone: boolean): void;
  /** It only touched, where `touch` said it was no work: up again. */
  tap(): void;
  /** It was never meant: whatever it did is taken back. */
  cancel(): void;
  turn(dx: number, dy: number): void;
  grab(at: readonly Dot[]): void;
  drag(at: readonly Dot[], canTurn: boolean): void;
  /** Off the land, or the block. */
  letGo(): void;
  zoom(at: Dot, by: number): void;
  /** Two fingers on a trackpad: so many pixels. */
  scroll(at: Dot, dx: number, dy: number): void;
  /** A mouse or a pencil over the picture; null: gone. */
  hover(at: Dot | null): void;
}

interface Finger {
  at: Dot;
  /** Where it came down, and when. */
  readonly from: Dot;
  readonly t: number;
}

type Mode = "none" | "aim" | "work" | "turn" | "map" | "carry";

const far = (a: Dot, b: Dot) => Math.hypot(a.x - b.x, a.y - b.y);
const way = ([a, b]: readonly Dot[]) => Math.atan2(b.y - a.y, b.x - a.x);
/** Tools that do one big thing where the finger goes up. */
const isOnce = (tool: Tool) => tool === "boom" || tool === "toy";

export class Hands {
  private readonly down = new Map<number, Finger>();
  private mode: Mode = "none";
  private path: Dot[] = [];
  private turned: Dot = { x: 0, y: 0 };
  /** Which way two fingers lay as they took hold. */
  private lay = 0;
  private canTurn = false;
  private isWaking = false;
  private isSpace = false;
  /** It may still turn out to be a tap of the open hand. */
  private mayPoke = false;
  private hasCarried = false;
  private isPad = false;
  private wheeled = 0;
  private spread = 1;
  private readonly off: (() => void)[] = [];

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly reach: Reach
  ) {
    const on = (
      to: HTMLElement | Window,
      name: string,
      f: (e: never) => void,
      options?: AddEventListenerOptions
    ) => {
      to.addEventListener(name, f as EventListener, options);
      this.off.push(() =>
        to.removeEventListener(name, f as EventListener, options)
      );
    };
    const eats = { passive: false };
    canvas.style.touchAction = "none";
    on(canvas, "pointerdown", (e: PointerEvent) => this.press(e));
    on(canvas, "pointermove", (e: PointerEvent) => this.move(e));
    on(canvas, "pointerup", (e: PointerEvent) => this.lift(e, true));
    on(canvas, "pointercancel", (e: PointerEvent) => this.lift(e, false));
    on(canvas, "lostpointercapture", (e: PointerEvent) => this.lift(e, false));
    on(canvas, "pointerleave", (e: PointerEvent) => {
      if (e.pointerType !== "touch") this.reach.hover(null);
    });
    on(canvas, "contextmenu", (e: Event) => e.preventDefault());
    on(canvas, "wheel", (e: WheelEvent) => this.wheel(e), eats);
    // A trackpad's pinch in Safari on a Mac.
    on(
      window,
      "gesturestart",
      (e: Event) => {
        // Also with one finger elsewhere: the page itself is never zoomed.
        e.preventDefault();
        this.spread = 1;
      },
      eats
    );
    on(
      canvas,
      "gesturechange",
      (e: MouseEvent & { scale: number }) => {
        e.preventDefault();
        if (this.down.size || !(e.scale > 0)) return;
        this.reach.zoom(this.spot(e), this.spread / e.scale);
        this.spread = e.scale;
      },
      eats
    );
    on(window, "keydown", (e: KeyboardEvent) => {
      if (e.code === "Space") this.isSpace = true;
    });
    on(window, "keyup", (e: KeyboardEvent) => {
      if (e.code === "Space") this.isSpace = false;
    });
    on(window, "blur", () => {
      this.isSpace = false;
    });
  }

  /** Is a hand on the picture? */
  get isOn(): boolean {
    return this.down.size > 0;
  }

  /** Between two fingers that hold the land; null: there are no two. */
  get middle(): Dot | null {
    const { dots } = this;
    if (this.mode !== "map" || dots.length < 2) return null;
    const [a, b] = dots;
    return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  }

  private box = { x: 0, y: 0 };
  private spot(e: MouseEvent): Dot {
    return { x: e.clientX - this.box.x, y: e.clientY - this.box.y };
  }
  private measure(): void {
    const r = this.canvas.getBoundingClientRect();
    this.box = { x: r.left, y: r.top };
  }
  private get dots(): Dot[] {
    return Array.from(this.down.values(), (f) => f.at).slice(0, 2);
  }

  private press(e: PointerEvent): void {
    // What is held elsewhere on the page keeps its finger.
    if (e.pointerType === "mouse" && this.down.size) return;
    e.preventDefault();
    this.measure();
    const at = this.spot(e);
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Already up again.
    }
    const [first] = Array.from(this.down.values());
    this.down.set(e.pointerId, { at, from: at, t: e.timeStamp });
    this.reach.hover(null);
    this.mayPoke = false;
    if (first) {
      const age = e.timeStamp - first.t;
      const isStray =
        age < WAIT || (age < LATE && far(first.at, first.from) < NOT_FAR);
      if (this.mode === "aim" || (this.mode === "work" && isStray))
        this.reach.cancel();
      else if (this.mode === "work") this.finish(true);
      else if (this.mode === "carry") this.reach.putDown(this.hasCarried);
      this.hold();
      return;
    }
    const isMouse = e.pointerType === "mouse";
    if (isMouse && (e.button === 1 || (e.button === 0 && this.isSpace))) {
      this.hold();
      return;
    }
    if (e.button === 2 || (isMouse && e.ctrlKey) || !this.reach.isOn(at)) {
      this.mode = "turn";
      this.turned = at;
      this.reach.turn(0, 0);
      return;
    }
    if (this.reach.take(at)) {
      this.mode = "carry";
      this.hasCarried = false;
      return;
    }
    if (this.reach.isLooking()) {
      this.mayPoke = true;
      this.hold();
      return;
    }
    this.mode = "aim";
    this.path = [at];
    this.isWaking = this.reach.touch(at);
    // A mouse has no second finger to wait for.
    if (isMouse && !this.isWaking && !isOnce(this.reach.tool())) this.begin();
  }

  /** From here on it does something. */
  private begin(): void {
    this.mode = "work";
    this.work();
  }
  private work(): void {
    const { path } = this;
    this.path = [];
    this.reach.work(path);
  }

  /** The fingers that are down take the land as it lies. */
  private hold(): void {
    this.mode = "map";
    this.path = [];
    const { dots } = this;
    this.canTurn = false;
    if (dots.length === 2) this.lay = way(dots);
    this.reach.grab(dots);
  }

  private move(e: PointerEvent): void {
    const f = this.down.get(e.pointerId);
    if (!f) {
      if (e.pointerType === "touch") return;
      this.measure();
      this.reach.hover(this.spot(e));
      return;
    }
    if (this.mode === "aim" || this.mode === "work") {
      const all = e.getCoalescedEvents?.() ?? [];
      for (const one of all.length ? all : [e]) this.path.push(this.spot(one));
    }
    f.at = this.spot(e);
  }

  /** Once a picture, before it is drawn. */
  flush(now: number): void {
    const [f] = Array.from(this.down.values());
    if (!f) return;
    const { reach } = this;
    if (this.mode === "aim") {
      if (isOnce(reach.tool()) && now - f.t < AIMS && far(f.at, f.from) > OFF) {
        reach.cancel();
        this.hold();
        return;
      }
      const isMeant =
        far(f.at, f.from) > (this.isWaking ? MEANT_MORE : MEANT) ||
        (!this.isWaking && now - f.t > WAIT);
      if (isMeant && !isOnce(reach.tool())) this.begin();
      else reach.aim(f.at);
    } else if (this.mode === "work") this.work();
    else if (this.mode === "carry") {
      this.hasCarried ||= far(f.at, f.from) > STILL;
      if (this.hasCarried) reach.carry(f.at);
    } else if (this.mode === "turn") {
      reach.turn(f.at.x - this.turned.x, f.at.y - this.turned.y);
      this.turned = f.at;
    } else if (this.mode === "map") {
      const { dots } = this;
      if (dots.length === 2 && !this.canTurn && far(dots[0], dots[1]) > 60) {
        const turn = way(dots) - this.lay;
        const least = turn - Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
        this.canTurn = Math.abs(least) > TWIST;
      }
      reach.drag(dots, this.canTurn);
    }
  }

  private finish(isDone: boolean): void {
    if (this.mode === "work") this.work();
    this.mode = "none";
    this.reach.end(isDone);
  }

  private lift(e: PointerEvent, isDone: boolean): void {
    const f = this.down.get(e.pointerId);
    if (!f) return;
    if (this.mode === "aim") {
      this.reach.aim(f.at);
      if (isDone && (!this.isWaking || far(f.at, f.from) > MEANT_MORE)) {
        if (!isOnce(this.reach.tool())) this.begin();
        this.finish(true);
      } else {
        this.mode = "none";
        if (isDone) this.reach.tap();
        else this.reach.cancel();
      }
    } else if (this.mode === "work") {
      // Taken by the system, for a swipe of its own: it was never ours.
      if (!isDone && e.timeStamp - f.t < 400) {
        this.mode = "none";
        this.reach.cancel();
      } else this.finish(true);
    } else if (this.mode === "carry") {
      this.hasCarried ||= far(f.at, f.from) > STILL;
      if (this.hasCarried) this.reach.carry(f.at);
      this.mode = "none";
      this.reach.putDown(this.hasCarried);
    }
    this.down.delete(e.pointerId);
    if (this.mode === "map" && this.down.size) {
      // The one that is left goes on holding the land; it never digs.
      this.hold();
      return;
    }
    if (this.mode === "map" || this.mode === "turn") this.reach.letGo();
    if (
      this.mayPoke &&
      isDone &&
      e.timeStamp - f.t < TAP_MS &&
      far(f.at, f.from) < STILL
    )
      this.reach.poke(f.at);
    this.mayPoke = false;
    if (!this.down.size) this.mode = "none";
  }

  private wheel(e: WheelEvent): void {
    e.preventDefault();
    if (this.down.size) return;
    this.measure();
    const at = this.spot(e);
    const step = e.deltaMode === 1 ? 24 : 1;
    if (e.ctrlKey) {
      // A trackpad's pinch.
      const much = Math.max(-60, Math.min(60, e.deltaY * step));
      this.reach.zoom(at, Math.exp(much * 0.01));
      return;
    }
    // A trackpad scrolls by the pixel, a wheel by the notch: told by the first
    // of a row of them.
    if (e.timeStamp - this.wheeled > 250) {
      const { wheelDeltaY: notch } = e as WheelEvent & { wheelDeltaY?: number };
      this.isPad =
        e.deltaMode === 0 &&
        (e.deltaX !== 0 ||
          (Math.abs(e.deltaY) < 50 && notch === -3 * e.deltaY));
    }
    this.wheeled = e.timeStamp;
    if (this.isPad) this.reach.scroll(at, -e.deltaX, -e.deltaY);
    else {
      const much = Math.max(-120, Math.min(120, e.deltaY * step));
      this.reach.zoom(at, Math.exp(much * 0.0022));
    }
  }

  /** Forgets every finger, as when a card comes up. */
  drop(): void {
    if (this.mode === "aim") this.reach.cancel();
    else if (this.mode === "work") this.reach.end(false);
    else if (this.mode === "carry") this.reach.putDown(this.hasCarried);
    else if (this.mode !== "none") this.reach.letGo();
    this.mode = "none";
    this.path = [];
    this.down.clear();
  }

  dispose(): void {
    this.drop();
    for (const f of this.off) f();
  }
}
