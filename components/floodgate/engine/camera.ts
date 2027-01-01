import { MathUtils, PerspectiveCamera, Vector3 } from "three";
import { HALF } from "@/lib/floodgate/grid";
import { FINEST } from "@/lib/floodgate/session";
import type { Valley } from "@/lib/floodgate/types";

/**
 * The eye on the block. Fingers hold the land itself: whatever they touched
 * stays under them while they move, spread and turn. Let go, and it glides on;
 * past its limits it gives a little and springs back. Everything else (a tap on
 * a pin, a moment worth seeing) is a soft move that any hand can stop.
 */

/** A long lens makes it look small and near, like a model. */
const FOV = 26;
/** Any nearer and the ground is only its pattern. */
const NEAREST = 40;
/** Of the whole block's distance: as far off as fingers can put it. */
const FURTHEST = 1.1;
/** How steeply it looks down, close by. From afar the valley says. */
const LOW_TILT = 0.4;
const LEAST_TILT = 0.22;
const MOST_TILT = 1.4;
/** No ray flatter than this: the land would fly off under the finger. */
const FLATTEST = -0.05;
const TURN = Math.PI * 2;
/** Where a valley is worked in from, if it doesn't say; nearer on a phone. */
const WORK = { big: 0.6, small: 0.48 };

/**
 * How fine the hand is from so far off: 1 from `full` and further, so nothing
 * changes until you come in, and the finest at the nearest there is. On the
 * screen the tool stays about as big as a finger; the land grows under it.
 */
export function fineFrom(far: number, full: number): number {
  const from = Math.max(full, NEAREST * 1.25);
  const k = Math.log(from / far) / Math.log(from / NEAREST);
  return FINEST ** MathUtils.clamp(k, 0, 1);
}

const V = new Vector3();
const D = new Vector3();

export interface Dot {
  readonly x: number;
  readonly y: number;
}
export interface Spot3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}
export interface Pose {
  yaw: number;
  pitch: number;
  /** From the eye to the place it looks at. */
  far: number;
  x: number;
  y: number;
  z: number;
}

const newPose = (): Pose => ({
  yaw: 0,
  pitch: 0.8,
  far: 200,
  x: 0,
  y: 2,
  z: 0,
});

/** Past `most` it gives less and less. */
export function give(over: number, soft: number): number {
  return soft * (1 - 1 / ((over * 0.55) / soft + 1));
}
const within = (n: number, middle: number, free: number, soft: number) => {
  const off = n - middle;
  const over = Math.abs(off) - free;
  return over <= 0 ? n : middle + Math.sign(off) * (free + give(over, soft));
};

interface Seen {
  t: number;
  x: number;
  z: number;
  yaw: number;
  size: number;
}

export class Eye {
  readonly camera = new PerspectiveCamera(FOV, 1, 2, 2400);
  isCalm = false;
  /** The share of the whole block's distance it was last set to work from. */
  work = WORK.big;
  /** Slides the whole picture sideways, in screens: one valley for another. */
  side = 0;

  private readonly now = newPose();
  private readonly want = newPose();
  private readonly home = newPose();
  /** What the fingers ask for, before the limits soften it. */
  private readonly raw = newPose();
  /** Tilt the player added to what the distance gives. */
  private lean = 0;
  /**
   * held: the hand has it. free: it glides out and settles. go: on its way to
   * `want`. zoom: the wheel's, round the pointer.
   */
  private mode: "held" | "free" | "go" | "zoom" = "free";
  private readonly speed = { yaw: 0, pitch: 0, size: 0, x: 0, y: 0, z: 0 };
  private ease = 0.3;
  private anchors: Spot3[] = [];
  /** Radians two fingers have turned and the land hasn't yet. */
  private slack = 0;
  private took = 0;
  private wheel = { x: 0, y: 0, far: 0 };
  private seen: Seen[] = [];

  private w = 1;
  private h = 1;
  private skyline: readonly Vector3[] = [];
  private top: (x: number, z: number) => number = () => 0;
  private slide = 0;
  private tiltHome = 0.8;
  private lift = 0;
  private shake = 0;
  private rumble = 0;
  private show = 0;
  private t = 0;

  /**
   * `skyline`: places on top of the block that have to be in the picture.
   * `top`: how high the land stands, far below where there is none.
   */
  open(
    v: Valley,
    skyline: readonly Vector3[],
    top: (x: number, z: number) => number
  ): void {
    this.skyline = skyline;
    this.top = top;
    Object.assign(this.home, v.view, { y: 2 });
    this.tiltHome = v.view.pitch;
    this.lean = 0;
    this.lift = 0;
    this.shake = 0;
    this.rumble = 0;
    this.fit();
    Object.assign(this.now, this.home);
    this.halt();
  }

  resize(w: number, h: number): void {
    if (w === this.w && h === this.h) return;
    const share = this.now.far / this.home.far;
    this.w = w;
    this.h = h;
    this.camera.aspect = w / h;
    this.fit();
    this.now.far = this.home.far * share;
    if (this.mode !== "go") this.halt();
  }

  /**
   * The block fills the screen: its height on a wide one, its width on a tall
   * one, a little over, as nothing round it needs room any more.
   */
  private fit(): void {
    const { w, h, home, camera: c } = this;
    const shape = w / h;
    const tall = h < 480 ? 0.985 : 0.95;
    const isUpright = shape < 0.8;
    const wide = isUpright ? 1.14 : 1.04;
    // An upright picture has room above: seen from higher up it is filled.
    home.pitch = this.tiltHome + (isUpright ? 0.3 : 0);
    const see = (far: number) => {
      this.place({ ...home, far }, 0);
      let [l, r, t, b] = [1, -1, -1, 1];
      for (const p of this.skyline) {
        V.copy(p).project(c);
        l = Math.min(l, V.x);
        r = Math.max(r, V.x);
        b = Math.min(b, V.y);
        t = Math.max(t, V.y);
      }
      return { l, r, t, b };
    };
    // Measured where it will stand, also while it is still sliding in.
    const { side, show } = this;
    this.side = 0;
    this.show = 0;
    this.slide = 0;
    let [near, off] = [60, 900];
    for (let i = 0; i < 22; i += 1) {
      const mid = (near + off) / 2;
      const { l, r, t, b } = see(mid);
      if (Math.max(-l, r) < wide && t - b < 2 * tall) off = mid;
      else near = mid;
    }
    home.far = off;
    const { t, b } = see(off);
    this.slide = -(t + b) / 2;
    this.side = side;
    this.show = show;
  }

  /** Puts the camera there; `lift` holds it up over a hill in its way. */
  private place(p: Pose, lift = this.lift): void {
    const c = this.camera;
    const flat = Math.cos(p.pitch) * p.far;
    c.position.set(
      p.x + Math.sin(p.yaw) * flat,
      p.y + Math.sin(p.pitch) * p.far + lift,
      p.z + Math.cos(p.yaw) * flat
    );
    c.up.set(0, 1, 0);
    c.lookAt(p.x, p.y, p.z);
    c.updateMatrixWorld();
    // Slides the picture up or down without turning the eye.
    c.updateProjectionMatrix();
    const k = MathUtils.clamp((p.far - 40) / (this.home.far - 40), 0, 1);
    c.projectionMatrix.elements[8] = -this.side * 2;
    c.projectionMatrix.elements[9] = -(this.slide + this.show * 0.1) * k;
    c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
  }

  /** Where a dot on the screen meets the level `y`. */
  private onLevel(at: Dot, y: number): Spot3 {
    const { camera: c, w, h } = this;
    V.set((at.x / w) * 2 - 1, 1 - (at.y / h) * 2, 0.5).unproject(c);
    D.copy(V).sub(c.position).normalize();
    const t = (y - c.position.y) / Math.min(D.y, FLATTEST);
    return { x: c.position.x + D.x * t, y, z: c.position.z + D.z * t };
  }

  /** The nearer, the lower it looks. */
  private tilt(far: number): number {
    const k =
      Math.log(Math.max(far, 1) / NEAREST) / Math.log(this.home.far / NEAREST);
    const base = MathUtils.lerp(
      LOW_TILT,
      this.home.pitch,
      MathUtils.clamp(k, 0, 1.15)
    );
    return MathUtils.clamp(base + this.lean, LEAST_TILT, MOST_TILT);
  }

  /** How far from the middle it may look, so there is always land to see. */
  private free(far: number): number {
    const tall = Math.tan(MathUtils.degToRad(FOV / 2)) * far;
    const seen = Math.min(tall * this.camera.aspect, tall / 0.72);
    const free = Math.max(HALF * 0.1, HALF * 1.04 - seen * 0.55);
    if (!this.isSmall) return free;
    // Thumbs hide the corners of a phone: any place can be brought to the
    // middle, past the edge of the block if need be.
    const k = MathUtils.clamp((1.02 - far / this.home.far) * 5, 0, 1);
    return MathUtils.lerp(free, HALF * 1.02, k);
  }
  private get least(): number {
    return NEAREST;
  }
  private get most(): number {
    return this.home.far * FURTHEST;
  }

  /** The limits, softly: what the fingers ask for, and what they get. */
  private soften(raw: Pose, out: Pose): void {
    const { least, most, home } = this;
    const size = Math.log(raw.far);
    const [lo, hi] = [Math.log(least), Math.log(most)];
    const far = Math.exp(
      size > hi
        ? hi + give(size - hi, 0.22)
        : size < lo
          ? lo - give(lo - size, 0.3)
          : size
    );
    const free = this.free(far);
    const soft = far * 0.12;
    out.yaw = raw.yaw;
    out.far = far;
    out.pitch = this.tilt(far);
    out.x = within(raw.x, home.x, free, soft);
    out.z = within(raw.z, home.z, free, soft);
    out.y = raw.y;
  }

  /**
   * Looks at the land it really looks at, and not at a place under or over it,
   * without moving: then near is near, and turning goes round what is seen.
   */
  private settle(): void {
    this.halt();
    const { now } = this;
    const up = Math.sin(now.pitch);
    const flat = Math.cos(now.pitch);
    for (let i = 0; i < 4; i += 1) {
      const y = this.high(now.x, now.z, now.far);
      const s = MathUtils.clamp((y - now.y) / up, -now.far, now.far * 0.5);
      now.x += Math.sin(now.yaw) * flat * s;
      now.z += Math.cos(now.yaw) * flat * s;
      now.y += up * s;
      now.far -= s;
    }
    this.halt();
  }

  /** The land about a place, evened out; from afar, the middle of it all. */
  private high(x: number, z: number, far: number): number {
    let sum = 0;
    let n = 0;
    for (const [a, b] of [
      [0, 0],
      [4, 0],
      [-4, 0],
      [0, 4],
      [0, -4],
    ]) {
      const y = this.top(x + a, z + b);
      if (y < -50) continue;
      sum += y;
      n += 1;
    }
    const near = MathUtils.clamp(1.25 - (far / this.home.far) * 1.25, 0, 1);
    return (n ? sum / n : 2) * near + 2 * (1 - near);
  }

  // ---- The hand

  /** Stays where it is, whatever it was doing. */
  halt(): void {
    this.mode = "free";
    Object.assign(this.want, this.now);
    Object.assign(this.speed, { yaw: 0, pitch: 0, size: 0, x: 0, y: 0, z: 0 });
    this.seen = [];
    // However it is tilted now is how it stays.
    const { now } = this;
    this.lean = 0;
    this.lean = MathUtils.clamp(now.pitch - this.tilt(now.far), -0.5, 0.7);
  }

  /** Fingers take hold: `land` is what is under each, if there is any. */
  grab(at: readonly Dot[], land: (at: Dot) => Spot3 | null): void {
    if (this.mode !== "held") {
      this.settle();
    }
    this.mode = "held";
    this.place(this.now);
    this.slack = 0;
    this.took = this.t;
    this.anchors = at.map((d) => land(d) ?? this.onLevel(d, this.now.y));
    Object.assign(this.raw, this.now);
  }

  /** The same fingers, somewhere else: the land goes with them. */
  drag(at: readonly Dot[], canTurn: boolean): void {
    const { raw, now, anchors } = this;
    if (this.mode !== "held" || at.length !== anchors.length) return;
    if (at.length === 2) {
      // Once they do turn, the bit they had turned already is caught up with.
      this.slack *= Math.exp(-(this.t - this.took) * 12);
      this.took = this.t;
      const [a, b] = anchors;
      const [wx, wz] = [b.x - a.x, b.z - a.z];
      const wide = Math.hypot(wx, wz);
      for (let i = 0; i < 6 && wide > 0.01; i += 1) {
        raw.pitch = this.tilt(raw.far);
        this.place(raw);
        const p = this.onLevel(at[0], a.y);
        const q = this.onLevel(at[1], b.y);
        const [gx, gz] = [q.x - p.x, q.z - p.z];
        const by = wide / Math.max(0.01, Math.hypot(gx, gz));
        raw.far = MathUtils.clamp(
          raw.far * MathUtils.clamp(by, 0.6, 1.7),
          this.least * 0.25,
          this.most * 4
        );
        const round = Math.atan2(wx, wz) - Math.atan2(gx, gz);
        const turn = round - Math.round(round / TURN) * TURN;
        if (!canTurn) {
          this.slack = turn;
          continue;
        }
        raw.yaw += turn - this.slack;
      }
    }
    // Once for what is asked, once more for what the limits leave of it.
    this.follow(raw, at, anchors);
    this.soften(raw, now);
    if (now.far !== raw.far) {
      const held = { ...raw, far: now.far };
      this.follow(held, at, anchors);
      this.soften(held, now);
    }
    this.note();
  }

  /** Moves a pose over the land until the anchors are under the fingers. */
  private follow(p: Pose, at: readonly Dot[], anchors: readonly Spot3[]): void {
    p.pitch = this.tilt(p.far);
    this.place(p);
    let [dx, dz] = [0, 0];
    at.forEach((d, i) => {
      const hit = this.onLevel(d, anchors[i].y);
      dx += (anchors[i].x - hit.x) / at.length;
      dz += (anchors[i].z - hit.z) / at.length;
    });
    p.x += dx;
    p.z += dz;
  }

  /** One finger beside the block, or the right button. Radians. */
  turn(yaw: number, pitch: number): void {
    if (this.mode !== "held") {
      this.settle();
    }
    this.mode = "held";
    const { now } = this;
    now.yaw += yaw;
    const was = this.tilt(now.far);
    this.lean += pitch;
    now.pitch = this.tilt(now.far);
    if (now.pitch === was) this.lean -= pitch;
    this.note();
  }

  private note(): void {
    const { now, t } = this;
    this.seen.push({
      t,
      x: now.x,
      z: now.z,
      yaw: now.yaw,
      size: Math.log(now.far),
    });
    if (this.seen.length > 12) this.seen.shift();
  }

  /** The hand is off: on with the speed it had. */
  letGo(): void {
    if (this.mode !== "held") return;
    const { seen, speed, now } = this;
    const last = seen[seen.length - 1];
    const first = seen.find((s) => last.t - s.t < 0.09);
    this.halt();
    if (this.isCalm || !last || !first) return;
    const dt = last.t - first.t;
    if (dt < 0.012 || this.t - last.t > 0.05) return;
    const most = now.far * 2.4;
    const [vx, vz] = [(last.x - first.x) / dt, (last.z - first.z) / dt];
    const k = Math.min(1, most / Math.max(1e-6, Math.hypot(vx, vz)));
    speed.x = vx * k;
    speed.z = vz * k;
    speed.yaw = MathUtils.clamp((last.yaw - first.yaw) / dt, -5, 5);
    speed.size = MathUtils.clamp((last.size - first.size) / dt, -2.5, 2.5);
  }

  /** The wheel: `by` under 1 comes nearer, and what is at the pointer stays. */
  zoomAt(at: Dot, by: number, land: (at: Dot) => Spot3 | null): void {
    if (this.mode !== "zoom") {
      this.settle();
      this.wheel.far = this.now.far;
    }
    const { wheel } = this;
    if (
      this.mode !== "zoom" ||
      Math.hypot(at.x - wheel.x, at.y - wheel.y) > 2
    ) {
      this.place(this.now);
      this.anchors = [land(at) ?? this.onLevel(at, this.now.y)];
      wheel.x = at.x;
      wheel.y = at.y;
    }
    this.mode = "zoom";
    wheel.far = MathUtils.clamp(wheel.far * by, this.least, this.most);
  }

  /** Along with a swipe near the edge: screens a second, right and up. */
  drift(right: number, up: number, dt: number): void {
    const { now, home } = this;
    if (this.mode === "go") return;
    if (this.mode !== "free") this.halt();
    const k = Math.tan(MathUtils.degToRad(FOV / 2)) * 2 * now.far * dt;
    const [s, c] = [Math.sin(now.yaw), Math.cos(now.yaw)];
    const free = this.free(now.far);
    const x = now.x + (c * right - s * up) * k;
    const z = now.z + (-s * right - c * up) * k;
    // Never further out than it is already.
    const keep = (to: number, was: number, middle: number) => {
      const most = Math.max(free, Math.abs(was - middle));
      return MathUtils.clamp(to, middle - most, middle + most);
    };
    now.x = keep(x, now.x, home.x);
    now.z = keep(z, now.z, home.z);
  }

  // ---- Moves of its own

  /** Off to there in about so many seconds; softly at both ends. */
  go(to: Partial<Pose>, seconds: number): void {
    if (this.mode !== "go") {
      const { x, z } = this.speed;
      this.halt();
      // A glide goes over into it without a jerk.
      Object.assign(this.speed, { x, z });
    }
    this.mode = "go";
    this.ease = Math.max(0.05, seconds * 0.34);
    Object.assign(this.want, to);
  }
  /** The pose that shows a place; `near`: 1 all of the block, 0.3 close by. */
  poseOf(x: number, z: number, near = 0.42): Pose {
    const far = Math.max(NEAREST, this.home.far * near);
    const free = this.free(far);
    const { home } = this;
    this.lean = 0;
    const at = {
      x: MathUtils.clamp(x, home.x - free, home.x + free),
      z: MathUtils.clamp(z, home.z - free, home.z + free),
    };
    return {
      ...at,
      y: this.high(at.x, at.z, far),
      far,
      yaw: this.now.yaw,
      pitch: this.tilt(far),
    };
  }
  /** The whole block, the short way round. */
  homePose(): Pose {
    const turns = Math.round((this.now.yaw - this.home.yaw) / TURN);
    return { ...this.home, yaw: this.home.yaw + turns * TURN };
  }
  get pose(): Pose {
    return { ...this.now };
  }
  lookAt(x: number, z: number, near?: number, seconds = 0.9): void {
    this.go(this.poseOf(x, z, near), seconds);
  }
  lookAll(seconds = 0.9): void {
    this.go(this.homePose(), seconds);
  }
  /** There at once. */
  cut(to: Partial<Pose>): void {
    Object.assign(this.now, to);
    this.halt();
    this.place(this.now);
  }

  jolt(much: number): void {
    if (!this.isCalm) this.shake = Math.min(1, Math.max(this.shake, much));
  }
  /** A trembling that goes on as long as it is asked for. */
  tremble(much: number): void {
    if (!this.isCalm) this.rumble = Math.max(this.rumble, much);
  }

  update(dt: number, isShow: boolean): void {
    this.t += dt;
    this.show += ((isShow ? 1 : 0) - this.show) * (1 - Math.exp(-dt * 4));
    const { now, want, home } = this;
    if (isShow) {
      if (this.show < 0.5) this.show = 1;
      now.yaw += dt * (this.isCalm ? 0.02 : 0.05);
      // The title's valley fills the picture and runs out of it at the sides;
      // a tall one would else be half table.
      const near = MathUtils.clamp(0.44 + 0.6 * (this.w / this.h), 0.7, 0.92);
      Object.assign(now, { x: 0, z: 0, y: 2, far: home.far * near });
      now.pitch = home.pitch * 0.94;
      this.mode = "free";
    } else if (this.mode === "go") {
      const T = this.ease;
      for (const key of ["yaw", "pitch", "x", "y", "z"] as const)
        now[key] = this.damp(key, now[key], want[key], T, dt);
      now.far = Math.exp(
        this.damp("size", Math.log(now.far), Math.log(want.far), T, dt)
      );
    } else if (this.mode === "zoom") {
      const { wheel } = this;
      now.far *= (wheel.far / now.far) ** (1 - Math.exp(-dt * 20));
      this.follow(now, [wheel], this.anchors);
      const free = this.free(now.far);
      now.x = MathUtils.clamp(now.x, home.x - free, home.x + free);
      now.z = MathUtils.clamp(now.z, home.z - free, home.z + free);
      if (Math.abs(now.far / wheel.far - 1) < 0.0005) this.halt();
    } else if (this.mode === "free") this.coast(dt);
    this.hold(dt);
    this.quake(dt);
  }

  /** After the hand: the last of its speed, and back inside the limits. */
  private coast(dt: number): void {
    const { now, speed, home } = this;
    const { least, most } = this;
    const fade = Math.exp(-dt * 3.4);
    now.x += speed.x * dt;
    now.z += speed.z * dt;
    now.yaw += speed.yaw * dt;
    now.far *= Math.exp(speed.size * dt);
    speed.x *= fade;
    speed.z *= fade;
    speed.yaw *= fade;
    speed.size *= Math.exp(-dt * 8);
    const back = 1 - Math.exp(-dt * 9);
    const stop = Math.exp(-dt * 14);
    const far = MathUtils.clamp(now.far, least, most);
    if (far !== now.far) {
      now.far *= (far / now.far) ** back;
      speed.size *= stop;
    }
    const free = this.free(now.far);
    for (const key of ["x", "z"] as const) {
      const in1 = MathUtils.clamp(now[key], home[key] - free, home[key] + free);
      if (in1 === now[key]) continue;
      now[key] += (in1 - now[key]) * back;
      speed[key] *= stop;
    }
    now.pitch = this.tilt(now.far);
  }

  /** A spring with no swing to it: soft away, soft home. */
  private damp(
    key: keyof Eye["speed"],
    from: number,
    to: number,
    time: number,
    dt: number
  ): number {
    const { speed } = this;
    const o = 2 / time;
    const e = Math.exp(-o * dt);
    const off = from - to;
    const v = (speed[key] + o * off) * dt;
    speed[key] = (speed[key] - o * v) * e;
    return to + (off + v) * e;
  }

  /** Over the hills, never through them. */
  private hold(dt: number): void {
    const { now, top } = this;
    this.place(now, 0);
    const { position: c } = this.camera;
    const [s, k] = [Math.sin(now.yaw), Math.cos(now.yaw)];
    const floor = Math.max(
      top(c.x, c.z),
      top(c.x - s * 4, c.z - k * 4),
      top(c.x - s * 9, c.z - k * 9) - 1.5
    );
    const need = Math.max(0, floor + 2.6 - c.y);
    const rate = need > this.lift ? 26 : 4;
    this.lift += (need - this.lift) * (1 - Math.exp(-dt * rate));
    if (this.lift < 0.001) this.lift = 0;
    this.place(now);
  }

  private quake(dt: number): void {
    this.shake *= Math.exp(-dt * 5);
    this.rumble *= Math.exp(-dt * 3);
    const much = this.shake * this.shake + this.rumble * 0.12;
    if (much < 0.0001) return;
    const c = this.camera;
    const s = much * this.now.far * 0.006;
    c.position.x += Math.sin(this.t * 71) * s;
    c.position.y += Math.sin(this.t * 83 + 1) * s;
    c.updateMatrixWorld();
  }

  // ---- What others ask

  /** A phone, either way up: everything is small on it. */
  get isSmall(): boolean {
    return Math.min(this.w, this.h) < 480;
  }
  /** How far off it is, 1 for the whole block. */
  get share(): number {
    return this.now.far / this.home.far;
  }
  /** How fine the hand is from here: 1, or less the closer it is. */
  get fine(): number {
    const most = this.isSmall ? WORK.small : WORK.big;
    // A little nearer than that is still the same.
    const full = this.home.far * Math.min(this.work, most) * 0.94;
    return fineFrom(this.now.far, full);
  }
  /** World units one CSS pixel covers, a unit away from the eye. */
  get pixel(): number {
    return (2 * Math.tan(MathUtils.degToRad(FOV / 2))) / this.h;
  }
  /** Would a place be seen from there, with no hill in the way? */
  isClear(from: Pose, x: number, y: number, z: number): boolean {
    const flat = Math.cos(from.pitch) * from.far;
    const dx = from.x + Math.sin(from.yaw) * flat - x;
    const dy = from.y + Math.sin(from.pitch) * from.far - y;
    const dz = from.z + Math.cos(from.yaw) * flat - z;
    for (let k = 0.04; k < 0.9; k += 0.02)
      if (this.top(x + dx * k, z + dz * k) > y + dy * k) return false;
    return true;
  }
  /** Is it in the picture, and not right at its edge? */
  sees(x: number, y: number, z: number, within = 0.86): boolean {
    V.set(x, y, z).project(this.camera);
    return V.z < 1 && Math.abs(V.x) < within && Math.abs(V.y) < within;
  }
}
