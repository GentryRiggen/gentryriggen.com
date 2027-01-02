import type { ToyInput, ToyView } from "@/lib/tattletale/net/toy";
import type { PlayerId } from "@/lib/tattletale/net/types";
import type { Orbit } from "./Stage";

/** Left thumb walks, the right one looks; or the keys and a mouse. */

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Pixels of thumb for a full walk. */
const FULL = 56;
const KEYS: Readonly<Record<string, readonly [number, number]>> = {
  KeyW: [1, 0],
  ArrowUp: [1, 0],
  KeyS: [-1, 0],
  ArrowDown: [-1, 0],
  KeyA: [0, -1],
  ArrowLeft: [0, -1],
  KeyD: [0, 1],
  ArrowRight: [0, 1],
};

interface Thumb {
  id: number;
  isWalking: boolean;
  x0: number;
  y0: number;
  x: number;
  y: number;
}

export class Hands {
  orbit: Orbit = { yaw: 0.5, pitch: 0.62, far: 4.4 };
  private yaw = 0;
  private pitch = 0;
  private f = 0;
  private s = 0;
  private isActing = false;
  private isSeeker = false;
  private readonly thumbs = new Map<number, Thumb>();
  private readonly keys = new Set<string>();

  /** A round begins: facing the way they have put us. */
  begin(view: ToyView, me: PlayerId): void {
    this.isSeeker = me === view.seeker;
    this.yaw = view.bodies[me]?.yaw ?? 0;
    this.pitch = 0;
    this.isActing = false;
    this.let();
    this.orbit = { yaw: 0.5, pitch: 0.62, far: 4.4 };
  }

  act(): void {
    this.isActing = true;
  }

  /** For tests: walk that way. */
  go(f: number, s: number, yaw?: number): void {
    this.f = f;
    this.s = s;
    if (yaw !== undefined) this.yaw = this.orbit.yaw = yaw;
  }

  let(): void {
    this.thumbs.clear();
    this.keys.clear();
    this.f = this.s = 0;
  }

  down(id: number, x: number, y: number, wide: number): void {
    const isWalking =
      x < wide * 0.42 && ![...this.thumbs.values()].some((t) => t.isWalking);
    this.thumbs.set(id, { id, isWalking, x0: x, y0: y, x, y });
  }

  move(id: number, x: number, y: number): void {
    const t = this.thumbs.get(id);
    if (!t) return;
    if (!t.isWalking) {
      const [dx, dy] = [x - t.x, y - t.y];
      if (this.isSeeker) {
        this.yaw -= dx * 0.0055;
        this.pitch = clamp(this.pitch - dy * 0.0045, -1.2, 1);
      } else {
        this.orbit.yaw -= dx * 0.0065;
        this.orbit.pitch = clamp(this.orbit.pitch + dy * 0.005, 0.12, 1.4);
      }
    }
    t.x = x;
    t.y = y;
  }

  up(id: number): void {
    this.thumbs.delete(id);
  }

  zoom(by: number): void {
    this.orbit.far = clamp(this.orbit.far * Math.exp(by * 0.0012), 1.4, 9);
  }

  key(code: string, isDown: boolean): boolean {
    if (!(code in KEYS)) return false;
    if (isDown) this.keys.add(code);
    else this.keys.delete(code);
    return true;
  }

  readonly take = (): ToyInput => {
    let [f, s] = [this.f, this.s];
    for (const code of this.keys) {
      f += KEYS[code][0];
      s += KEYS[code][1];
    }
    for (const t of this.thumbs.values())
      if (t.isWalking) {
        f += (t.y0 - t.y) / FULL;
        s += (t.x - t.x0) / FULL;
      }
    // Whoever hides walks away from the camera, and keeps facing that way.
    if (!this.isSeeker && Math.hypot(f, s) > 0.05) this.yaw = this.orbit.yaw;
    const act = this.isActing;
    this.isActing = false;
    return {
      f: clamp(f, -1, 1),
      s: clamp(s, -1, 1),
      yaw: this.yaw,
      pitch: this.isSeeker ? this.pitch : 0,
      act,
    };
  };
}
