import { Vector3 } from "three";
import { mix, smooth } from "./shared";

/**
 * The film: thirteen shots over three minutes. Each has its stretch of the
 * night (seconds after the collision), how long it runs, and where the
 * camera is. Places are from the ship: x toward her bow, y up from the sea,
 * z to starboard, measured from her middle at the surface.
 */

export interface ShotView {
  pos: Vector3;
  look: Vector3;
  fov: number;
  /** How unsteady the hand is (metres). */
  shake: number;
}

export interface ShotInput {
  u: number;
  t: number;
  /** A ship-frame point (x forward, y up, z starboard) in the world. */
  place(x: number, y: number, z: number, part?: "bow" | "stern"): Vector3;
  /** Her middle at the surface. */
  home: Vector3;
  boat(i: number): Vector3;
}

export interface Shot {
  t0: number;
  t1: number;
  dur: number;
  clock: string;
  title: string;
  view(s: ShotInput, out: ShotView): void;
}

const ease = (u: number) => u * u * (3 - 2 * u) * 0.5 + u * 0.5;

/** A straight dolly from one place to another, round her middle. */
function dolly(
  p0: [number, number, number],
  p1: [number, number, number],
  l0: [number, number, number],
  l1: [number, number, number],
  fov = 38,
  shake = 0.05
): Shot["view"] {
  return (s, out) => {
    const u = ease(s.u);
    out.pos.set(
      mix(p0[0], p1[0], u),
      mix(p0[1], p1[1], u),
      mix(p0[2], p1[2], u)
    );
    out.look.set(
      mix(l0[0], l1[0], u),
      mix(l0[1], l1[1], u),
      mix(l0[2], l1[2], u)
    );
    out.pos.x += s.home.x;
    out.pos.z += s.home.z;
    out.look.x += s.home.x;
    out.look.z += s.home.z;
    out.fov = fov;
    out.shake = shake;
  };
}

/** Where the stern stands out of the sea (its highest point, half way up). */
function sternTop(s: ShotInput, out: Vector3): Vector3 {
  const a = s.place(-128, 22, 0, "stern");
  const b = s.place(-60, 14, 0, "stern");
  out.copy(a);
  if (b.y < 0) {
    const k = a.y / Math.max(0.1, a.y - b.y);
    out.lerp(b, Math.min(1, Math.max(0, k)) * 0.5);
  } else out.lerp(b, 0.5);
  return out;
}
const top = new Vector3();

export const SHOTS: readonly Shot[] = [
  {
    t0: 6,
    t1: 40,
    dur: 12,
    clock: "11:40 PM",
    title: "The iceberg slides away astern",
    view: dolly([-142, 8, 84], [-104, 11, 78], [40, 17, 14], [52, 17, 16], 42),
  },
  {
    t0: 1500,
    t1: 1512,
    dur: 9,
    clock: "12:05 AM",
    title: "Steam roars from the funnels",
    view: dolly([-34, 41, -50], [-6, 38, -44], [44, 37, 0], [58, 39, 0], 44),
  },
  {
    t0: 3893,
    t1: 3911,
    dur: 14,
    clock: "12:45 AM",
    title: "The first lifeboat, the first rocket",
    view(s, out) {
      const u = ease(s.u);
      out.pos.set(s.home.x + mix(104, 98, u), 4, s.home.z + mix(98, 108, u));
      const lift = smooth(0.32, 0.55, s.u);
      out.look.set(s.home.x + mix(34, 52, u), mix(17, 80, lift), s.home.z);
      out.fov = mix(38, 66, lift);
      out.shake = 0.12;
    },
  },
  {
    t0: 6500,
    t1: 6512,
    dur: 10,
    clock: "1:28 AM",
    title: "From the lifeboats",
    view(s, out) {
      const b = s.boat(6);
      const u = ease(s.u);
      out.pos.set(b.x + mix(7, 5, u), 2.1, b.z + mix(12.5, 11.5, u));
      out.look.set(s.home.x - 8, 15, s.home.z);
      out.fov = 46;
      out.shake = 0.16;
    },
  },
  {
    t0: 8330,
    t1: 8392,
    dur: 12,
    clock: "1:59 AM",
    title: "The sea reaches the foredeck",
    view: dolly(
      [139, 9, 31],
      [122, 6.5, 25],
      [66, 15, 0],
      [58, 17, 0],
      44,
      0.06
    ),
  },
  {
    t0: 8930,
    t1: 8948,
    dur: 11,
    clock: "2:09 AM",
    title: "Her lights still burn under the sea",
    view: dolly([112, -9, 38], [84, -8, 33], [58, -1, 4], [40, 2, 6], 58, 0.12),
  },
  {
    t0: 9062,
    t1: 9086,
    dur: 12,
    clock: "2:11 AM",
    title: "The bridge goes under",
    view: dolly([92, 15, 50], [80, 11, 44], [48, 8, 0], [40, 10, 0], 46, 0.06),
  },
  {
    t0: 9192,
    t1: 9224,
    dur: 17,
    clock: "2:13 AM",
    title: "Her lights flicker; a funnel falls",
    view: dolly([118, 7, 146], [100, 6, 128], [-4, 21, 0], [6, 20, 0], 40, 0.1),
  },
  {
    t0: 9234,
    t1: 9254,
    dur: 20,
    clock: "2:14 AM",
    title: "She breaks in two",
    view: dolly([4, 11, 84], [-4, 8, 62], [-27, 19, 0], [-28, 13, 0], 48, 0.18),
  },
  {
    t0: 9254,
    t1: 9296,
    dur: 22,
    clock: "2:14 AM",
    title: "The stern settles back, then rises",
    view(s, out) {
      sternTop(s, top);
      const u = ease(s.u);
      out.pos.set(top.x + mix(88, 62, u), 7, top.z + mix(128, 112, u));
      out.look.set(top.x + mix(16, 4, u), Math.max(10, top.y * 0.9), top.z);
      out.fov = 42;
      out.shake = 0.12;
    },
  },
  {
    t0: 9296,
    t1: 9356,
    dur: 30,
    clock: "2:15 AM",
    title: "She stands on end, and goes",
    view(s, out) {
      sternTop(s, top);
      const u = ease(s.u);
      const h = smooth(9343, 9354, s.t);
      const x = mix(top.x, s.place(0, 0, 0, "stern").x, h);
      out.pos.set(x + mix(46, 20, u), 4.2, top.z + mix(104, 84, u));
      out.look.set(x, mix(Math.max(11, top.y), 3, h), top.z);
      out.fov = mix(48, 40, u);
      out.shake = 0.12;
    },
  },
  {
    t0: 9356,
    t1: 9359,
    dur: 11,
    clock: "2:20 AM",
    title: "A flat calm, and the stars",
    view: dolly(
      [-20, 5, 104],
      [-26, 11, 124],
      [0, 9, 0],
      [-14, 58, -80],
      52,
      0.05
    ),
  },
  {
    t0: 9377,
    t1: 9396,
    dur: 17,
    clock: "12,460 ft down",
    title: "The bow comes to rest",
    view(s, out) {
      const u = ease(s.u);
      const b = s.place(48, 14, 0, "bow");
      out.pos.set(
        b.x + mix(84, 96, u),
        Math.max(-3786, b.y + mix(30, 16, u)),
        b.z + mix(104, 82, u)
      );
      out.look.set(b.x - 6, b.y - 2, b.z);
      out.fov = 50;
      out.shake = 0.1;
    },
  },
];

export const FILM_S = SHOTS.reduce((s, x) => s + x.dur, 0);

export interface FilmMoment {
  index: number;
  shot: Shot;
  /** 0..1 through the shot. */
  u: number;
  /** Seconds into the shot, and the night's time. */
  into: number;
  t: number;
}

export function filmAt(film: number): FilmMoment {
  let left = Math.max(0, Math.min(FILM_S - 1e-3, film));
  let index = 0;
  while (index < SHOTS.length - 1 && left >= SHOTS[index].dur) {
    left -= SHOTS[index].dur;
    index += 1;
  }
  const shot = SHOTS[index];
  const u = left / shot.dur;
  return { index, shot, u, into: left, t: mix(shot.t0, shot.t1, u) };
}

export function shotStart(index: number): number {
  let s = 0;
  for (let i = 0; i < index; i += 1) s += SHOTS[i].dur;
  return s;
}
