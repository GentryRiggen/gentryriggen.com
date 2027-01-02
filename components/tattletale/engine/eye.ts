import { PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from "three";
import { STOREY, Z_WALK } from "./layout";

/** The camera: the whole house where it fits, and after you where it doesn't. */

export const HOUSE = { x0: -0.35, x1: 18.55, y0: -0.75, y1: 10.1 };
const FOV = 19;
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

  resize(w: number, h: number, bar = 0): void {
    this.w = w;
    this.h = h;
    this.bar = bar;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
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
    // A little above, looking a little down, as at a doll's house on a table.
    this.camera.position.set(
      x + Math.sin(jolt * 90) * jolt * 0.1,
      y + d * 0.06,
      d + 1.15 - d * 0.004
    );
    this.camera.up.set(-Math.sin(this.lean), Math.cos(this.lean), 0);
    this.camera.lookAt(x, y, 0.2);
    this.camera.updateMatrixWorld();
  }

  get shot(): Readonly<Shot> {
    return this.now;
  }

  /** A point in the picture, in CSS pixels. */
  toScreen(x: number, y: number, z: number): { x: number; y: number } {
    this.v.set(x, y, z).project(this.camera);
    return {
      x: ((this.v.x + 1) / 2) * this.w,
      y: ((1 - this.v.y) / 2) * this.h,
    };
  }

  /** What floor and x a tap is at. */
  toHouse(px: number, py: number): { f: number; x: number; y: number } {
    this.ray.setFromCamera(
      new Vector2((px / this.w) * 2 - 1, 1 - (py / this.h) * 2),
      this.camera
    );
    this.ray.ray.intersectPlane(this.flat, this.v);
    const f = Math.max(0, Math.min(2, Math.floor((this.v.y + 0.12) / STOREY)));
    return { f, x: this.v.x, y: this.v.y };
  }

  /** CSS pixels to a unit, about where people walk. */
  get scale(): number {
    return this.h / this.now.tall;
  }
}
