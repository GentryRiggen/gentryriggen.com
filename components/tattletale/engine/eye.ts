import {
  PerspectiveCamera,
  Plane,
  Raycaster,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import type { Room } from "@/lib/tattletale/types";
import { BACK, END, floorY, STOREY, TALL, type Vec, Z_WALK } from "./layout";
import type { Pose } from "./nook";

/** The camera: the whole house where it fits, and after you where it doesn't. */

export const HOUSE = { x0: -0.35, x1: 18.55, y0: -0.75, y1: 10.1 };
const FOV = 19;
const RAD = Math.PI / 180;
/** The clock and the hats, in CSS pixels. */
const TOP = 45;

export interface Shot {
  x: number;
  y: number;
  /** How much of the world is in the picture, top to bottom. */
  tall: number;
}

export class Eye {
  /** What there is to see: the house, and a little round it. */
  view: typeof HOUSE = HOUSE;

  readonly camera = new PerspectiveCamera(FOV, 1, 5, 120);
  private readonly now: Shot = { x: 9.1, y: 4.6, tall: 11 };
  private w = 1;
  private h = 1;
  /** What the phone keeps for itself at the bottom of the screen. */
  private bar = 0;
  shake = 0;
  /** How far the picture leans, in radians: on a boat, in a swell. */
  lean = 0;
  /** Did the picture move, the last time it was put somewhere? */
  isMoving = false;
  private readonly was = { x: 0, y: 0, tall: 1 };
  private readonly ray = new Raycaster();
  private readonly flat = new Plane(new Vector3(0, 0, 1), -Z_WALK);
  private readonly v = new Vector3();
  /** Where it is in the room you are in, and how far on its way there. */
  private pose: Pose | null = null;
  private room: Room | null = null;
  private into = 0;
  private readonly put = { from: new Vector3(), to: new Vector3() };
  private readonly wasAt = new Vector3();
  private readonly wasTo = new Vector3();
  /** Which way is nearer, and how near "at you" is: see craft/stuff.ts. */
  readonly way = new Vector4(0, 0, 1, 0);

  resize(w: number, h: number, bar = 0): void {
    this.w = w;
    this.h = h;
    this.bar = bar;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /** On the way into a room, or there; 0 is the whole house again. */
  enter(pose: Pose | null, room: Room | null, into: number): void {
    this.pose = pose;
    this.room = room;
    this.into = pose ? into : 0;
  }
  /** 0 to 1: how far in. */
  get depth(): number {
    return this.into;
  }
  /** More in than out: what is asked of the picture is asked of the room. */
  get isInside(): boolean {
    return this.into > 0.5;
  }
  /** The one it is in. */
  get inRoom(): Room | null {
    return this.isInside ? this.room : null;
  }
  /** How it is turned, for what has to face it. */
  get turn(): number {
    const { from, to } = this.put;
    return this.into > 0 ? Math.atan2(from.x - to.x, from.z - to.z) : 0;
  }

  get width(): number {
    return this.w;
  }
  get height(): number {
    return this.h;
  }

  get aspect(): number {
    return this.w / this.h;
  }

  /** The widest shot there is a use for. */
  get whole(): Shot {
    const wide = this.view.x1 - this.view.x0;
    const high = this.view.y1 - this.view.y0;
    return {
      x: wide / 2 + this.view.x0,
      y: high / 2 + this.view.y0,
      tall: Math.max(high, wide / this.aspect),
    };
  }

  /** In play: everything if it can be seen well, or as much as helps. */
  play(x: number, y: number, close: number): Shot {
    const { whole } = this;
    const high = this.view.y1 - this.view.y0;
    const isNarrow = this.w < 640 && this.aspect < 1;
    // A phone held upright sees all three floors, and about a room and a half:
    // all of them between what is at the top and the words.
    const three = (3 * STOREY * this.h) / (this.h - this.sill - TOP);
    const most =
      this.aspect < 1
        ? Math.min(
            whole.tall,
            Math.max(high, 7.6 / this.aspect, isNarrow ? three : 0)
          )
        : // The whole house where there is room for it. On a phone on its side
          // it would be too small to touch: a storey or two and a half, then.
          Math.min(whole.tall, high * 1.2, Math.max(7.4, this.h / 58));
    const tall = most * (1 - close * (this.aspect < 1 ? 0.12 : 0.24));
    const shot = this.within({ x, y: y + 0.9, tall });
    // And downstairs there is always room for them, and for what your feet
    // can do (on a phone on its side the words are at the top).
    // (and on a narrow one for two rows of pictures).
    const under = (this.sill * tall) / this.h;
    // Room to spare goes under the house, where the words are; and where there
    // is still more of it, half goes above.
    if (tall > high)
      shot.y =
        this.view.y1 + 0.1 - tall / 2 + Math.max(0, tall - high - under) * 0.6;
    if (y < 1 || isNarrow) shot.y = Math.min(shot.y, tall / 2 - under);
    return shot;
  }

  /** How much of the picture is under buttons and words, of its height. */
  get foot(): number {
    const px = this.h < 500 ? 72 : this.w < 640 ? 236 : 104;
    return (this.bar + px) / this.h;
  }

  /**
   * What the bottom of the screen is needed for, in CSS pixels. On a narrow
   * one: two rows of pictures, and three or four lines of words on them.
   */
  private get sill(): number {
    return this.bar + (this.h < 500 ? 58 : this.w < 640 ? 280 : 128);
  }

  /** As tall as that, with so many pixels of garden under the house. */
  over(tall: number, px: number): { y: number; tall: number } {
    return { y: this.view.y0 + tall / 2 - (px * tall) / this.h, tall };
  }

  /** Right up to you, with what is on either side: to place yourself. */
  near(x: number, y: number): Shot {
    const tall = Math.max(3, Math.min(6.2, 2.9 / this.aspect));
    return this.about({ x, y: y + 0.55, tall });
  }

  /**
   * That, in the middle of what is free of words, pictures and buttons: with
   * as much night over the roof, or snow under the house, as they need.
   */
  about({ x, y, tall }: Shot): Shot {
    const unit = tall / this.h;
    // On a phone on its side the words are at the top.
    const top = (this.h < 500 ? 88 : TOP) * unit;
    const low = this.sill * unit;
    const least = this.view.y0 - low + tall / 2;
    const most = this.view.y1 + top - tall / 2;
    return {
      x: this.within({ x, y, tall }).x,
      y: Math.max(least, Math.min(most, y - (low - top) / 2)),
      tall,
    };
  }

  /** To look round: closer in than that, about there. */
  close(x: number, y: number): Shot {
    const tall = Math.max(5.4, this.play(x, y, 0).tall * 0.62);
    // Downstairs, everybody is over what is written and not behind it.
    const px = this.w < 640 ? 214 + this.bar : this.sill + 4;
    const low = this.over(tall, px).y;
    return this.free({ x, y: y < 2.6 ? Math.min(y, low) : y, tall });
  }

  /** Where a hand may put the picture: anywhere that has some house in it. */
  free(s: Shot): Shot {
    const most = Math.max(this.whole.tall, this.view.y1 - this.view.y0) * 1.03;
    const tall = Math.max(1.9, Math.min(most, s.tall));
    // A little night at the edges, so the end of the house can be felt.
    const keep = (v: number, a: number, b: number, half: number) => {
      const inset = Math.min((b - a) / 2 - 1.2, half * 0.72);
      return Math.max(a + inset, Math.min(b - inset, v));
    };
    return {
      x: keep(s.x, this.view.x0, this.view.x1, (tall * this.aspect) / 2),
      y: keep(
        s.y,
        this.view.y0 - (this.sill * tall) / this.h,
        this.view.y1,
        tall / 2
      ),
      tall,
    };
  }

  within(s: Shot): Shot {
    const halfW = (s.tall * this.aspect) / 2;
    const halfH = s.tall / 2;
    const fit = (v: number, a: number, b: number, half: number) =>
      b - a <= half * 2
        ? (a + b) / 2
        : Math.max(a + half, Math.min(b - half, v));
    return {
      x: fit(s.x, this.view.x0, this.view.x1, halfW),
      y: fit(s.y, this.view.y0, this.view.y1, halfH),
      tall: s.tall,
    };
  }

  go(to: Shot, dt: number, speed = 2.6): void {
    const k = 1 - Math.exp(-dt * speed);
    this.now.x += (to.x - this.now.x) * k;
    this.now.y += (to.y - this.now.y) * k;
    this.now.tall += (to.tall - this.now.tall) * k;
    this.place();
  }

  cut(to: Shot): void {
    Object.assign(this.now, to);
    this.place();
  }

  private place(): void {
    const { x, y, tall } = this.now;
    const d = tall / 2 / Math.tan((FOV * Math.PI) / 360);
    const { was } = this;
    const px = this.h / tall;
    this.isMoving =
      this.shake > 0.01 ||
      (Math.abs(x - was.x) + Math.abs(y - was.y)) * px > 0.12 ||
      Math.abs(tall - was.tall) * px > 0.2;
    Object.assign(was, this.now);
    const jolt = this.shake;
    this.shake *= 0.86;
    const { camera } = this;
    const { from, to } = this.put;
    // A little above, looking a little down, as at a doll's house on a table.
    from.set(
      x + Math.sin(jolt * 90) * jolt * 0.1,
      y + d * 0.06,
      d + 1.15 - d * 0.004
    );
    to.set(x, y, 0.2);
    let lean = this.lean;
    let fov = FOV;
    if (this.pose) {
      fov = this.swoop(this.pose);
      lean *= 1 - this.into * 0.5;
      this.isMoving =
        this.shake > 0.01 ||
        (from.distanceTo(this.wasAt) + to.distanceTo(this.wasTo)) * this.scale >
          0.5;
    } else this.way.set(0, 0, 1, 0);
    this.wasAt.copy(from);
    this.wasTo.copy(to);
    const near = this.pose ? Math.min(5, from.distanceTo(to) * 0.012) : 5;
    if (camera.fov !== fov || camera.near !== near) {
      camera.fov = fov;
      camera.near = near;
      camera.updateProjectionMatrix();
    }
    camera.position.copy(from);
    camera.up.set(-Math.sin(lean), Math.cos(lean), 0);
    camera.lookAt(to);
    camera.updateMatrixWorld();
  }

  /**
   * From the whole house to the room, in one go: everything grows at the same
   * pace all the way, so it never rushes at you, and you stay where you are in
   * the picture.
   */
  private swoop(pose: Pose): number {
    const { into, v } = this;
    const { from, to } = this.put;
    const k = into * into * into * (into * (into * 6 - 15) + 10);
    const mix = (a: number, b: number, t: number) => a + (b - a) * t;
    const out = v.subVectors(from, to).clone();
    const far = out.length();
    out.divideScalar(far);
    const there = new Vector3().subVectors(
      pose.from as Vector3,
      pose.to as Vector3
    );
    const near = there.length();
    there.divideScalar(near);
    const a = 2 * far * Math.tan((FOV * RAD) / 2);
    const b = 2 * near * Math.tan(pose.fov / 2);
    const tall = Math.exp(mix(Math.log(a), Math.log(b), k));
    const t = Math.abs(a - b) > 0.01 ? (a - tall) / (a - b) : k;
    const fov = mix(FOV * RAD, pose.fov, k);
    to.lerp(pose.to as Vector3, t);
    // It turns as it arrives: before that, you are only going nearer.
    out.lerp(there, k * k).normalize();
    from.copy(to).addScaledVector(out, tall / 2 / Math.tan(fov / 2));
    // And nearer is less and less towards the front of the house.
    const n = v.set(0, 0, 1).lerp(out, k).normalize();
    this.way.set(n.x, n.y, n.z, -n.dot(to) * k);
    return fov / RAD;
  }

  get shot(): Readonly<Shot> {
    return this.now;
  }

  /** A point in the picture, in CSS pixels. */
  toScreen(x: number, y: number, z: number): { x: number; y: number } {
    const { v } = this;
    v.set(x, y, z);
    if (this.pose) {
      // Behind you it is still to one side: a long way off on that side.
      v.applyMatrix4(this.camera.matrixWorldInverse);
      const deep = Math.max(0.12, -v.z);
      const k = this.h / 2 / Math.tan((this.camera.fov * RAD) / 2) / deep;
      const far = -v.z < 0.12 ? 4 : 1;
      const on = (c: number, all: number) =>
        Math.max(-3 * all, Math.min(4 * all, all / 2 + c * k * far));
      return { x: on(v.x, this.w), y: on(-v.y, this.h) };
    }
    v.project(this.camera);
    return {
      x: ((v.x + 1) / 2) * this.w,
      y: ((1 - v.y) / 2) * this.h,
    };
  }

  /** Is it before the camera at all? */
  isBefore(x: number, y: number, z: number): boolean {
    this.v.set(x, y, z).applyMatrix4(this.camera.matrixWorldInverse);
    return this.v.z < -0.2;
  }

  /** Was the last tap, in a room, before everything along the wall? */
  isFloor = false;

  /** What floor and x a tap is at. */
  toHouse(px: number, py: number): { f: number; x: number; y: number } {
    this.ray.setFromCamera(
      new Vector2((px / this.w) * 2 - 1, 1 - (py / this.h) * 2),
      this.camera
    );
    const room = this.inRoom;
    if (room) return this.inHere(room);
    this.ray.ray.intersectPlane(this.flat, this.v);
    const f = Math.max(0, Math.min(2, Math.floor((this.v.y + 0.12) / STOREY)));
    return { f, x: this.v.x, y: this.v.y };
  }

  /** In a room: on its floor, or up one of its walls, or through a doorway. */
  private inHere(room: Room): { f: number; x: number; y: number; z: number } {
    const { origin: o, direction: d } = this.ray.ray;
    const low = floorY(room.f);
    let t = Infinity;
    const offer = (at: number) => {
      if (at > 0 && at < t) t = at;
    };
    if (d.y < 0) offer((low - o.y) / d.y);
    if (d.z < 0) offer((BACK + 0.1 - o.z) / d.z);
    else offer((END - o.z) / d.z);
    offer(((d.x < 0 ? room.x0 : room.x1) - o.x) / d.x);
    if (d.y > 0) offer((low + TALL - o.y) / d.y);
    const x = o.x + d.x * t;
    const y = o.y + d.y * t;
    const z = o.z + d.z * t;
    // At a side wall, where people go through: on the other side of it.
    this.isFloor = z > -0.4;
    const isAt = x < room.x0 + 0.05 || x > room.x1 - 0.05;
    const isThrough = isAt && z > 0 && y < low + 2;
    return {
      f: room.f,
      x: isThrough ? x + Math.sign(d.x) * 0.9 : x,
      y,
      z,
    };
  }

  /** CSS pixels to a unit: about where people walk, or where you are. */
  get scale(): number {
    if (!this.pose) return this.h / this.now.tall;
    const { from, to } = this.put;
    return (
      this.h / (2 * from.distanceTo(to) * Math.tan((this.camera.fov * RAD) / 2))
    );
  }

  /** The same, just there. */
  scaleAt({ x, y, z }: Vec): number {
    if (!this.pose) return this.scale;
    this.v.set(x, y, z).applyMatrix4(this.camera.matrixWorldInverse);
    return (
      this.h /
      (2 * Math.max(0.3, -this.v.z) * Math.tan((this.camera.fov * RAD) / 2))
    );
  }

  /** How far to one side something is heard, -1 to 1. */
  side(x: number, y: number, z: number): number {
    if (!this.isInside) {
      const { shot, aspect } = this;
      return (x - shot.x) / Math.max(3, shot.tall * aspect * 0.5);
    }
    this.v.set(x, y, z).applyMatrix4(this.camera.matrixWorldInverse);
    return this.v.x / Math.max(1, this.v.length());
  }
}
