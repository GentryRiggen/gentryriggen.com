import { wrap } from "@/lib/tattletale/inside/place";
import { standBy } from "@/lib/tattletale/inside/beside";
import { middleOf } from "@/lib/tattletale/inside/sight";
import { into, reachOf, tallOf, type Ray } from "@/lib/tattletale/inside/solid";
import type { Gaze, Input, Room, Thing } from "@/lib/tattletale/inside/types";
import { wayTo, type Spot } from "@/lib/tattletale/inside/way";

/**
 * A seeker's legs and neck. A tap says where to go, a finger that moves looks
 * round, and the two go on at once. What comes of it is the round's business:
 * this only makes an `Input`.
 */

const TURN = 3.4;

export class Walker {
  /** As it is drawn: the neck at once, and the feet as smooth as the picture. */
  readonly eye: Gaze = { x: 0, y: 1.1, z: 0, turn: 0, tilt: 0 };
  input: Input = {};
  private way: Spot[] = [];
  /** What they look at on the way there, until they look round themselves. */
  private at: { x: number; y: number; z: number } | null = null;
  private stick = { side: 0, ahead: 0 };
  private stuck = 0;
  private was: Spot = { x: 0, z: 0 };

  constructor(private readonly room: Room) {}

  stand(eye: Gaze): void {
    Object.assign(this.eye, eye);
    this.way = [];
    this.at = null;
    this.input = {};
  }

  look(turn: number, tilt: number): void {
    const { eye } = this;
    eye.turn = wrap(eye.turn + turn);
    eye.tilt = Math.max(-1.25, Math.min(0.95, eye.tilt + tilt));
    this.at = null;
  }

  /** Keys, or a stick. */
  push(side: number, ahead: number): void {
    this.stick = { side, ahead };
    if (side || ahead) {
      this.way = [];
      this.at = null;
    }
  }

  get isGoing(): boolean {
    return this.way.length > 0;
  }

  /** What a tap points at: a thing, or a place on the floor. False: nowhere. */
  goTo(
    ray: Ray,
    things: readonly Thing[],
    gone: ReadonlySet<string> | null,
    lit: readonly number[] | null
  ): boolean {
    let best = Infinity;
    let thing: Thing | null = null;
    // Seen past the edge of something, which is boxier here than it looks.
    let past: { thing: Thing; t: number } | null = null;
    for (const s of this.room.solids) {
      if (gone?.has(s.id)) continue;
      const h = into(ray, s);
      if (h && h.t < best) best = h.t;
    }
    for (const t of things) {
      // A finger is wide: a little round it counts too.
      const { hx, hz } = reachOf(this.room, t.kind);
      const half = Math.max(hx, hz) + 0.03;
      const h = into(ray, {
        x0: t.pose.x - half,
        x1: t.pose.x + half,
        y0: t.pose.y,
        y1: t.pose.y + tallOf(this.room, t.kind) + 0.03,
        z0: t.pose.z - half,
        z1: t.pose.z + half,
      });
      if (h && h.t < best + 0.05) {
        best = h.t;
        thing = t;
      } else if (h && h.t < (past?.t ?? Infinity) && lit?.includes(t.key))
        past = { thing: t, t: h.t };
    }
    const floor = ray.dy < -0.01 ? -ray.y / ray.dy : Infinity;
    if (floor < best) {
      best = floor;
      thing = null;
    } else if (!thing && past) thing = past.thing;
    if (!Number.isFinite(best)) return false;
    const mid = thing
      ? middleOf(this.room, thing)
      : { x: ray.x + ray.dx * best, y: 0, z: ray.z + ray.dz * best };
    const to = standBy(this.room, this.eye, things, thing ?? mid);
    const way = to && wayTo(this.room, this.eye, to);
    if (!way) return false;
    this.way = way;
    this.at = thing ? mid : null;
    this.stuck = 0;
    return true;
  }

  /** True while anything of it moves. `real` is where the round has them. */
  update(dt: number, real: Gaze): boolean {
    const { eye, stick } = this;
    const k = 1 - Math.exp(-dt * 20);
    const dx = real.x - eye.x;
    const dz = real.z - eye.z;
    eye.x += dx * k;
    eye.z += dz * k;
    eye.y = real.y;
    while (
      this.way.length &&
      Math.hypot(this.way[0].x - real.x, this.way[0].z - real.z) < 0.12
    )
      this.way.shift();
    let to: number | null = null;
    let walk: [number, number] = [stick.ahead, stick.side];
    if (this.way.length) {
      const moved = Math.hypot(real.x - this.was.x, real.z - this.was.z);
      this.stuck = moved > 0.002 ? 0 : this.stuck + dt;
      this.was = { x: real.x, z: real.z };
      if (this.stuck > 1.2) this.way = [];
      else {
        const [next] = this.way;
        const way = Math.atan2(next.x - real.x, next.z - real.z);
        // Feet go where they were sent, wherever you look.
        const off = wrap(way - eye.turn);
        walk = [Math.cos(off), Math.sin(-off)];
        if (this.at) to = way;
      }
    }
    // Once there, they look at what they came for.
    if (this.at && this.way.length < 2) {
      const gap = Math.hypot(this.at.x - real.x, this.at.z - real.z);
      to = Math.atan2(this.at.x - real.x, this.at.z - real.z);
      const up = Math.atan2(this.at.y - real.y, Math.max(0.3, gap));
      eye.tilt += (Math.max(-1.1, up) - eye.tilt) * (1 - Math.exp(-dt * 5));
    }
    if (to !== null) {
      const off = wrap(to - eye.turn);
      eye.turn = wrap(
        eye.turn + Math.sign(off) * Math.min(Math.abs(off) * 6, TURN) * dt
      );
      if (!this.way.length && Math.abs(off) < 0.01) this.at = null;
    }
    const isStill = walk[0] === 0 && walk[1] === 0;
    this.input = {
      look: [eye.turn, eye.tilt],
      walk: isStill ? undefined : walk,
    };
    return !isStill || to !== null || Math.abs(dx) + Math.abs(dz) > 0.0005;
  }
}
