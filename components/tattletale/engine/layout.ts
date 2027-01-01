import { linkOf } from "@/lib/tattletale/house/space";
import { riseOf } from "@/lib/tattletale/seat";
import type {
  Body,
  House,
  Link,
  Round,
  Seat,
  SpotKind,
} from "@/lib/tattletale/types";

/** Where the engine's floors and x's are in the picture. */

export const STOREY = 2.8;
/** From floor to ceiling. */
export const TALL = 2.58;
export const BACK = -1.55;
export const FRONT = 1.15;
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
  table: Z_WALL,
};

/** Where a thing stands: on the floor, up on a table, or behind something. */
export function thingPoint(house: House, at: Seat, out: Vec): Vec {
  out.x = at.x;
  out.y = floorY(at.f) + riseOf(house, at);
  const spot = at.spot && house.spots.find((s) => s.id === at.spot);
  out.z = spot ? TUCKED[spot.kind] : at.isUp ? Z_WALL + 0.12 : Z_THING;
  return out;
}

/** And you, as yourself or as one of them. */
export function kidPoint(r: Round, out: Vec): Vec {
  const { kid, house } = r;
  if (!kid.as || kid.at.link) return bodyPoint(house, kid.at, out);
  return thingPoint(house, { ...kid.at, isUp: kid.isUp, spot: kid.spot }, out);
}
