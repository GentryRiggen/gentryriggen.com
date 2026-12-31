import { STEP, type Drive } from "../../drive";
import { ease, turnTo } from "../../math";
import type { Cam, LandRun, LandWorld, LevelId } from "../types";

/** What the Arcade's levels share: glowing boxes, and a car that is moved
 *  as things in an arcade machine are, and not by her wheels. */

/** Something square with a bright rim: a wall, a kerb, a platform. */
export interface Box {
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y0: number;
  y1: number;
  /** Its rim; and its sides, dark if left out. */
  hue: number;
  body?: number;
  /** Which edges of the top are lit: -x, +x, -z, +z. All, if left out. */
  rim?: readonly [boolean, boolean, boolean, boolean];
  /** Drawn by itself, because it moves: the walls of the maze. */
  part?: "walls";
}
/** Flat on the ground: a road, a lawn. */
export interface Mat {
  x: number;
  z: number;
  long: number;
  wide: number;
  kind: "road" | "lawn" | "grid";
  hue: number;
}
export interface ArcadeWorld extends LandWorld {
  /** Which level it is; or the place. */
  show: LevelId | "place";
  boxes: readonly Box[];
  mats: readonly Mat[];
}

export const HUE = {
  cyan: 0x23dcff,
  pink: 0xff3d9a,
  yellow: 0xffcf2e,
  green: 0x46f08a,
  orange: 0xff8424,
  violet: 0x8f6bff,
  white: 0xeaf6ff,
} as const;

/** Nothing gets her unstuck here: she is never stuck, and never hops out. */
export const held = (x: number, z: number) => ({ x, z });

export interface Me {
  x: number;
  z: number;
  vx: number;
  vz: number;
}
/** Where the stick says, at `top`. */
export const wanted = ({ input }: LandRun, top: number) => ({
  x: Math.cos(input.yaw) * input.gas * top,
  z: Math.sin(input.yaw) * input.gas * top,
});
/** On she slides, whichever way she is pointing. */
export function glide(
  { q: { n }, d }: LandRun,
  to: { x: number; z: number },
  quick: number
): Me {
  if (!n.isGliding || Math.hypot(d.x - n.gx, d.z - n.gz) > 6)
    Object.assign(n, {
      isGliding: 1,
      gx: d.x,
      gz: d.z,
      gvx: 0,
      gvz: 0,
      gyaw: d.yaw,
    });
  const k = ease(quick, STEP);
  const vx = n.gvx + (to.x - n.gvx) * k;
  const vz = n.gvz + (to.z - n.gvz) * k;
  return { x: n.gx + vx * STEP, z: n.gz + vz * STEP, vx, vz };
}
/** And that is where she is now. */
export function stand(
  { q: { n }, d }: LandRun,
  me: Me,
  y: number,
  yaw: number,
  quick = 12
): void {
  Object.assign(n, { gx: me.x, gz: me.z, gvx: me.vx, gvz: me.vz });
  n.gyaw += turnTo(n.gyaw, yaw) * ease(quick, STEP);
  Object.assign(d, {
    ...me,
    y,
    vy: 0,
    yaw: n.gyaw,
    isAir: false,
    air: 0,
    turn: 0,
    turnV: 0,
    slide: 0,
    drift: 0,
    push: 0,
  });
}
/** Out of a box, if she is in it: `r` is how round she is. */
export function outOf(
  me: Me,
  b: { x0: number; x1: number; z0: number; z1: number },
  r: number
): boolean {
  const px = Math.min(b.x1, Math.max(b.x0, me.x));
  const pz = Math.min(b.z1, Math.max(b.z0, me.z));
  let dx = me.x - px;
  let dz = me.z - pz;
  let far = Math.hypot(dx, dz);
  if (far >= r) return false;
  if (far < 1e-6) {
    // Right inside: the short way out.
    const ways = [me.x - b.x0, b.x1 - me.x, me.z - b.z0, b.z1 - me.z];
    const i = ways.indexOf(Math.min(...ways));
    me.x = i === 0 ? b.x0 - r : i === 1 ? b.x1 + r : me.x;
    me.z = i === 2 ? b.z0 - r : i === 3 ? b.z1 + r : me.z;
    if (i < 2) me.vx = 0;
    else me.vz = 0;
    return true;
  }
  dx /= far;
  dz /= far;
  far = r;
  me.x = px + dx * far;
  me.z = pz + dz * far;
  const into = me.vx * dx + me.vz * dz;
  if (into < 0) {
    me.vx -= into * dx;
    me.vz -= into * dz;
  }
  return true;
}

/** Straight down, a little from behind: further up on a tall screen. */
export function above(
  x: number,
  z: number,
  high: number,
  tall: number,
  { lean = 0.2, more = 0.6, fov = 50 } = {}
): Cam {
  const y = high * (1 + tall * more);
  return { eye: [x - y * lean, y, z], at: [x, 0, z], fov, quick: 7 };
}

/** Thrown up and back, dizzy, and none the worse for it. */
export function fling(d: Drive, vx: number, vy: number, vz: number): void {
  Object.assign(d, { vx, vz, vy });
  d.y += 0.5;
  d.isAir = true;
  d.air = 0;
}

/** The flag goes from where it is to somewhere else, over and over. Give it
 *  `n.flyT = STEP` and `n.toX`, `n.toY`, `n.toZ`; true once it is there. */
export function flagFlies(r: LandRun, seconds: number, high: number): boolean {
  const { flag, n } = r.q;
  if (!flag || !n.flyT) return false;
  if (n.flyT === STEP)
    Object.assign(n, { offX: flag.x, offY: flag.y, offZ: flag.z });
  if (n.flyT >= seconds) return true;
  n.flyT += STEP;
  const u = Math.min(1, n.flyT / seconds);
  flag.x = n.offX + (n.toX - n.offX) * u;
  flag.z = n.offZ + (n.toZ - n.offZ) * u;
  flag.y = n.offY + (n.toY - n.offY) * u + high * 4 * u * (1 - u);
  flag.yaw = u < 1 ? u * Math.PI * 4 : 0;
  return u >= 1;
}

/** One nobody sees, of something another turns into later on: the scene only
 *  gets ready to draw what a world has in it at the start. Put these last. */
export const spare = (id: string, n = 1) =>
  Array.from({ length: n }, () => ({ id, x: 0, y: 0, z: 0, isHidden: true }));
