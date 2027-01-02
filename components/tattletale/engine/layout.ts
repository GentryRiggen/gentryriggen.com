import { linkOf } from "@/lib/tattletale/house/space";
import { seatNow } from "@/lib/tattletale/kid";
import { riseOf } from "@/lib/tattletale/seat";
import type {
  Body,
  House,
  Link,
  Round,
  Seat,
  Spot,
  SpotKind,
} from "@/lib/tattletale/types";

/** Where the engine's floors and x's are in the picture. */

export const STOREY = 2.8;
/** From floor to ceiling. */
export const TALL = 2.58;
export const BACK = -1.55;
export const FRONT = 1.15;
/** How far the front part of a room goes, once you are in it. */
export const END = 4.4;
/** Furniture along the wall, loose things, and everybody walking. */
export const Z_WALL = -1.02;
export const Z_THING = -0.12;
export const Z_WALK = 0.56;
const Z_STAIR = -0.98;

export interface Vec {
  x: number;
  y: number;
  z: number;
}

export const floorY = (f: number): number => f * STOREY;

const ease = (k: number): number => k * k * (3 - 2 * k);

/** A point on a stair, a slide or the secret way, 0 at a and 1 at b. */
export function linkPoint(link: Link, t: number, out: Vec): Vec {
  const k = Math.max(0, Math.min(1, t));
  const edge = ease(Math.min(1, Math.min(k, 1 - k) / 0.13));
  const along = Math.max(0, Math.min(1, (k - 0.1) / 0.8));
  const y0 = floorY(link.a.f);
  const y1 = floorY(link.b.f);
  out.x = link.a.x + (link.b.x - link.a.x) * k;
  out.z = Z_WALK + (Z_STAIR - Z_WALK) * edge;
  if (link.kind === "slide") {
    // Steep at first, and level at the end.
    const dip = along < 0.06 ? 0 : 1 - Math.pow(1 - (along - 0.06) / 0.94, 1.7);
    out.y = y0 + (y1 - y0) * dip + (1 - dip) * 0.05;
  } else out.y = y0 + (y1 - y0) * along;
  return out;
}

export function bodyPoint(house: House, at: Body, out: Vec): Vec {
  if (at.link) return linkPoint(linkOf(house, at.link), at.t, out);
  out.x = at.x;
  out.y = floorY(at.f);
  out.z = Z_WALK;
  return out;
}

/** How far back something is when it is tucked behind or under that. */
const TUCKED: Readonly<Record<SpotKind, number>> = {
  curtain: -1.32,
  understairs: -0.92,
  coats: -1.34,
  sofa: -1.4,
  screen: -0.98,
  bath: -0.98,
  sacks: -1.16,
  armchair: -1.14,
  den: -0.98,
  theatre: -1.1,
  table: Z_WALL,
  bunk: Z_WALL,
  counter: -1.14,
  sail: -1.24,
  flags: -1.24,
};

/** Where a thing stands: on the floor, up on a table, or behind something. */
export function thingPoint(house: House, at: Seat, out: Vec): Vec {
  out.x = at.x;
  out.y = floorY(at.f) + riseOf(house, at);
  const spot = at.spot && house.spots.find((s) => s.id === at.spot);
  out.z = spot
    ? TUCKED[spot.kind]
    : (at.isUp ? Z_WALL + 0.12 : Z_THING) - (at.back ?? 0);
  return out;
}

/** As yourself, a bit to one side: along, and up. */
const ASIDE: Partial<Record<SpotKind, readonly [number, number]>> = {
  curtain: [0.18, 0],
  understairs: [0.2, 0],
  coats: [0.06, 0],
  sofa: [-0.28, 0.1],
  screen: [0.42, 0],
  bath: [-0.5, 0.16],
  sacks: [-0.1, 0],
  armchair: [0.16, 0.1],
  den: [0.02, 0],
  theatre: [0.02, 0.08],
  counter: [-0.42, 0.02],
  sail: [-0.5, 0],
  flags: [0.16, 0],
};

/** You yourself, behind or under that. */
export function youPoint(spot: Spot, out: Vec): Vec {
  const [dx, dy] = ASIDE[spot.kind] ?? [0, 0];
  out.x = spot.x + dx;
  out.y = floorY(spot.f) + dy;
  out.z = TUCKED[spot.kind];
  return out;
}

/** And you, as yourself or as one of them. */
export function kidPoint(r: Round, out: Vec): Vec {
  const { kid, house } = r;
  const spot = !kid.as && house.spots.find((s) => s.id === kid.spot);
  if (spot) return youPoint(spot, out);
  if (!kid.as || kid.at.link) return bodyPoint(house, kid.at, out);
  return thingPoint(house, seatNow(r), out);
}
