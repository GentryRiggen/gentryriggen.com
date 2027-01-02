import type { House, Room } from "@/lib/tattletale/types";
import { END, floorY, FRONT, TALL, type Vec, Z_WALK } from "./layout";

/**
 * Inside a room, with you in the middle of the picture. The camera goes round
 * you on a string, and stays inside the walls. The room has a front part then,
 * with a wall to it (models/fourth.ts), so there is no wrong way to look.
 */

export interface Pose {
  from: Vec;
  to: Vec;
  /** Top to bottom, in radians. */
  fov: number;
}

/** Nearer than this she never gets: she is big, and nobody wants her nose in the picture. */
const CLEAR = 1.75;
/** How high up she looks from. */
const EYES = 1.45;
/** Never nearer to a wall than this. */
const WALL = 0.3;

export const YAW = 1.32;
const TILT = { least: -0.04, most: 0.82, first: 0.24 };
export const FAR = { least: 1.7, most: 5.6, first: 4.2 };
/** And no nearer than this while she is there too. */
const WITH_HER = 4.4;
/** Pinched this much past the farthest: out. */
const OUT = 1.16;
/** To the door, or back, in seconds. */
const GLANCE = 0.45;
/** After a finger the picture is left alone for as long as this. */
const ALONE = 2.6;

const clamp = (v: number, a: number, b: number): number =>
  a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v));
const mix = (a: number, b: number, k: number): number => a + (b - a) * k;

/**
 * How much of the room, top to bottom, for each step the camera is away: half
 * of it. All of its height, or less of it on a screen that is very wide; and
 * more on a narrow one, or there would be no room beside you.
 */
export const lensFor = (aspect: number): number =>
  Math.max(0.23 / aspect, Math.min(0.31, 0.5 / aspect));

/** From round there, that far off: or as far as the walls allow. */
export function poseAt(
  to: Vec,
  yaw: number,
  tilt: number,
  far: number,
  aspect: number,
  room: Room
): Pose {
  const low = floorY(room.f);
  const from = {
    x: clamp(
      to.x + Math.sin(yaw) * Math.cos(tilt) * far,
      room.x0 + WALL,
      room.x1 - WALL
    ),
    y: clamp(to.y + Math.sin(tilt) * far, low + 0.3, low + TALL - 0.24),
    z: clamp(to.z + Math.cos(yaw) * Math.cos(tilt) * far, FRONT, END - WALL),
  };
  // With less room to stand back it takes a wider lens: you stay as big.
  const off = Math.hypot(from.x - to.x, from.y - to.y, from.z - to.z);
  const fov = clamp(2 * Math.atan((far * lensFor(aspect)) / off), 0.5, 1.06);
  return { from, to, fov };
}

/** From the door of it, as somebody would who came in. */
export function peekAt(house: House, room: Room, you: Vec, near: number): Pose {
  const low = floorY(room.f);
  // The door she is nearest to; or the stairs, where there is none.
  const ways = [
    ...house.doors.filter((d) => d.f === room.f).map((d) => d.x),
  ].filter((x) => x === room.x0 || x === room.x1);
  const stairs = house.links
    .flatMap((l) => (l.kind === "secret" ? [] : [l.a, l.b]))
    .filter((p) => p.f === room.f && p.x > room.x0 && p.x < room.x1)
    .map((p) => p.x);
  const all = ways.length > 0 ? ways : stairs;
  const x = all.reduce(
    (a, b) => (Math.abs(b - near) < Math.abs(a - near) ? b : a),
    all[0] ?? room.x0
  );
  const mid = (room.x0 + room.x1) / 2;
  const from = {
    x: clamp(x, room.x0 + 0.42, room.x1 - 0.42),
    y: low + EYES,
    z: Z_WALK + 0.5,
  };
  // Into the room, with you in it somewhere: never straight at you.
  const aim = mix(mid, you.x, 0.5);
  const ahead =
    from.x > mid ? Math.min(aim, from.x - 1.2) : Math.max(aim, from.x + 1.2);
  return { from, to: { x: ahead, y: low + 0.75, z: -0.35 }, fov: 0.98 };
}

/** Somebody else who matters: Gran, when she is in there with you. */
export type Guest = Readonly<Vec> | null;

export class Nook {
  private yaw = 0;
  private tilt = TILT.first;
  private far = FAR.first;
  private readonly want = { yaw: 0, tilt: TILT.first, far: FAR.first };
  private readonly you: Vec = { x: 0, y: 0, z: 0 };
  /** Gran's part in the picture, 0 to 1, and where she was last. */
  private both = 0;
  private readonly her: Vec = { x: 0, y: 0, z: 0 };
  private touched = -99;
  private time = 0;
  private guest: Guest = null;
  private looked = 0;
  /** Where it means to be, when nobody else says. */
  private aside = 0;
  private aspect = 1.5;
  /** What she would see, and how far the picture has gone there. */
  private door: Pose | null = null;
  private peeked = 0;
  isPeeking = false;
  /** How much of the picture the words and the buttons are over, at its foot. */
  low = 0.15;
  room: Room;

  constructor(room: Room) {
    this.room = room;
  }

  /** Come in, over whichever shoulder shows more of the room. */
  open(room: Room, you: Vec, guest: Guest, aspect: number): void {
    this.room = room;
    this.aspect = aspect;
    this.guest = guest;
    Object.assign(this.you, you);
    if (guest) Object.assign(this.her, guest);
    this.both = guest ? 1 : 0;
    this.touched = -99;
    this.peek(null);
    this.peeked = 0;
    this.middle();
    this.aside = this.want.yaw;
    Object.assign(this, this.want);
  }

  /** As it was to begin with: you, and the room behind you. */
  middle(): void {
    const { guest } = this;
    Object.assign(this.want, { tilt: TILT.first, far: FAR.first });
    this.want.yaw = this.best(guest);
  }

  /** From where there is most to see: all of you, the room, and her in it. */
  private best(guest: Guest): number {
    let best = 0;
    let most = -Infinity;
    for (let i = -10; i <= 10; i += 1) {
      const yaw = i * 0.1;
      const is = this.worth(yaw, guest);
      if (is <= most) continue;
      most = is;
      best = yaw;
    }
    return best;
  }

  private worth(yaw: number, guest: Guest): number {
    const { room, you, aspect } = this;
    const to = this.middleOf(guest, guest ? 1 : 0, 1);
    const { from } = poseAt(to, yaw, TILT.first, FAR.first, aspect, room);
    const far = Math.hypot(from.x - you.x, from.z - you.z);
    const mid = (room.x0 + room.x1) / 2;
    // Round to one side a little, and towards more of the room.
    let is = Math.min(0, far - 3.4) - Math.abs(Math.abs(yaw) - 0.6) * 1.6;
    is -= Math.sign(yaw) * (mid - you.x) * 0.06;
    if (guest) {
      const gap = Math.hypot(from.x - guest.x, from.z - guest.z);
      is -= Math.max(0, 2.5 - gap) * 1.6;
    }
    return is;
  }

  /** Nobody walks into the camera: it stops short of her, as at a wall. */
  private clear(yaw: number): number {
    const { guest, want, room, aspect } = this;
    if (!guest) return yaw;
    const to = this.middleOf(guest, 1, 1);
    const gapAt = (a: number): number => {
      const far = Math.max(want.far, WITH_HER);
      const { from } = poseAt(to, a, want.tilt, far, aspect, room);
      return Math.hypot(from.x - guest.x, from.z - guest.z);
    };
    if (gapAt(yaw) > CLEAR) return yaw;
    const home = this.best(guest);
    for (let i = 1; i < 12; i += 1) {
      const a = mix(yaw, home, i / 12);
      if (gapAt(a) > CLEAR) return a;
    }
    return home;
  }

  /** A finger that went that far, in parts of the picture. */
  turn(dx: number, dy: number): void {
    const { want } = this;
    want.yaw = this.clear(clamp(want.yaw - dx * 2.6, -YAW, YAW));
    want.tilt = clamp(want.tilt + dy * 1.5, TILT.least, TILT.most);
    this.touched = this.time;
  }

  /** Two fingers; true when they have pinched their way out. */
  pinch(k: number): boolean {
    const { want } = this;
    want.far = Math.max(FAR.least, want.far * k);
    this.touched = this.time;
    if (want.far > FAR.most * OUT) return true;
    return false;
  }

  /** Nobody is pinching any more: it springs back from past the end. */
  settle(): void {
    this.want.far = Math.min(this.want.far, FAR.most);
  }

  /** Round to where that is behind you, and not behind the camera. */
  face(x: number): void {
    this.want.yaw = (x > this.you.x ? -1 : 1) * 0.85;
    this.touched = this.time;
  }

  /** To the door and back; the picture stays yours. */
  peek(door: Pose | null): void {
    this.isPeeking = door !== null;
    if (door) this.door = door;
  }

  step(you: Vec | null, guest: Guest, dt: number, isCalm: boolean): void {
    this.time += dt;
    const way = (this.isPeeking ? dt : -dt) / GLANCE;
    this.peeked = isCalm
      ? Number(this.isPeeking)
      : clamp(this.peeked + way, 0, 1);
    this.guest = guest;
    const near = (speed: number) => 1 - Math.exp(-dt * speed);
    const k = near(7);
    if (you)
      for (const a of ["x", "y", "z"] as const)
        this.you[a] += (you[a] - this.you[a]) * k;
    else this.touched = this.time;
    if (guest) {
      if (this.both < 0.01) Object.assign(this.her, guest);
      const g = near(5);
      for (const a of ["x", "y", "z"] as const)
        this.her[a] += (guest[a] - this.her[a]) * g;
    }
    this.both += ((guest ? 1 : 0) - this.both) * near(1.6);
    const { want } = this;
    // She comes from behind you, and never from behind the camera; slowly.
    if (guest && !isCalm && this.time - this.touched > ALONE) {
      if (this.time - this.looked > 0.4) {
        this.looked = this.time;
        const to = this.best(guest);
        const gain = this.worth(to, guest) - this.worth(this.aside, guest);
        if (gain > 0.35) this.aside = to;
      }
      want.yaw += (this.aside - want.yaw) * near(1.1);
    }
    if (guest) want.yaw += (this.clear(want.yaw) - want.yaw) * near(4);
    const t = near(16);
    this.yaw += (want.yaw - this.yaw) * t;
    this.tilt += (want.tilt - this.tilt) * t;
    this.far += (want.far - this.far) * near(12);
  }

  pose(aspect: number): Pose {
    this.aspect = aspect;
    const { both, room } = this;
    // From close by it is all you; from further off the room counts too.
    const far = Math.max(this.far, mix(this.far, WITH_HER, both));
    const wide = clamp((far - 1.8) / 1.8, 0, 1);
    const to = this.middleOf(this.her, both, wide);
    const own = poseAt(to, this.yaw, this.tilt, far, aspect, room);
    const { door, peeked } = this;
    if (!door || peeked <= 0) return own;
    const k = peeked * peeked * (3 - 2 * peeked);
    const go = (a: Vec, b: Vec): Vec => ({
      x: mix(a.x, b.x, k),
      y: mix(a.y, b.y, k),
      z: mix(a.z, b.z, k),
    });
    // As wide as she sees, and on a narrow screen as tall as it has to be.
    const fov =
      2 * Math.atan(Math.tan(door.fov / 2) * Math.max(1, 1.1 / aspect));
    return {
      from: go(own.from, door.from),
      to: go(own.to, door.to),
      fov: mix(own.fov, Math.min(1.5, fov), k),
    };
  }

  /** What the picture is of: you, and her as well when she is there. */
  private middleOf(her: Guest, both: number, wide: number): Vec {
    const { you, room } = this;
    const mid = (room.x0 + room.x1) / 2;
    // You always stay well in the picture: all of it is this tall and wide.
    const tall = 2 * FAR.first * lensFor(this.aspect);
    const aside = tall * this.aspect * 0.2;
    const to = {
      x: you.x + clamp((mid - you.x) * 0.25, -aside, aside) * wide,
      y: you.y + mix(0.45, Math.min(1.15, tall * (0.5 - this.low)), wide),
      z: you.z * (1 - 0.35 * wide),
    };
    const b = her ? both * wide : 0;
    if (her)
      to.x = mix(
        to.x,
        you.x + clamp((her.x - you.x) * 0.42, -aside * 1.2, aside * 1.2),
        b
      );
    to.y += b * 0.05;
    return to;
  }
}
