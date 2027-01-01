import type { Body, House, Leg, Link, Place, Room, RoomId } from "../types";

export const TIPTOE = 1.7;
export const RUN = 3.4;

export function roomAt(house: House, at: Place): Room {
  let last: Room | null = null;
  for (const room of house.rooms) {
    if (room.f !== at.f) continue;
    if (at.x >= room.x0 && at.x < room.x1) return room;
    if (!last || Math.abs(at.x - room.x0) < Math.abs(at.x - last.x0))
      last = room;
  }
  return last!;
}

/** The room somebody can be seen in: none inside the secret way. */
export function roomOf(house: House, at: Body): RoomId | null {
  if (at.link && linkOf(house, at.link).kind === "secret") return null;
  return roomAt(house, at).id;
}

export const roomBy = (house: House, id: RoomId): Room =>
  house.rooms.find((r) => r.id === id)!;

export const middle = (room: Room): Place => ({
  f: room.f,
  x: (room.x0 + room.x1) / 2,
});

export const linkOf = (house: House, id: string): Link =>
  house.links.find((l) => l.id === id)!;

export function floorEnds(house: House, f: number): [number, number] {
  let a = Infinity;
  let b = -Infinity;
  for (const r of house.rooms)
    if (r.f === f) {
      a = Math.min(a, r.x0);
      b = Math.max(b, r.x1);
    }
  return [a + 0.3, b - 0.3];
}

export function inside(house: House, at: Place): Place {
  const [a, b] = floorEnds(house, at.f);
  return { f: at.f, x: Math.max(a, Math.min(b, at.x)) };
}

/** How long a link takes at a speed. A slide goes as fast as it goes. */
export const linkSecs = (link: Link, speed: number, climb = 1): number =>
  link.kind === "slide" ? link.secs : (link.secs * TIPTOE) / (speed * climb);

interface Stop {
  at: Place;
  cost: number;
  legs: Leg[];
}

/** The quickest way from here to there, as walks and links; null if none. */
export function route(
  house: House,
  from: Body,
  to: Place,
  canUse: (link: Link) => boolean = () => true,
  speed = TIPTOE,
  climb = 1
): Leg[] | null {
  const open: Stop[] = [];
  if (from.link) {
    const link = linkOf(house, from.link);
    const secs = linkSecs(link, speed, climb);
    open.push({
      at: link.b,
      cost: (1 - from.t) * secs,
      legs: [{ link: link.id, isUp: true }],
    });
    if (!link.isOneWay)
      open.push({
        at: link.a,
        cost: from.t * secs,
        legs: [{ link: link.id, isUp: false }],
      });
  } else open.push({ at: { f: from.f, x: from.x }, cost: 0, legs: [] });
  const done = new Map<string, number>();
  let best: Stop | null = null;
  while (open.length > 0) {
    let i = 0;
    for (let j = 1; j < open.length; j += 1)
      if (open[j].cost < open[i].cost) i = j;
    const [stop] = open.splice(i, 1);
    if (best && stop.cost >= best.cost) break;
    const key = `${stop.at.f}:${stop.at.x}`;
    if ((done.get(key) ?? Infinity) <= stop.cost) continue;
    done.set(key, stop.cost);
    if (stop.at.f === to.f) {
      const cost = stop.cost + Math.abs(stop.at.x - to.x) / speed;
      if (!best || cost < best.cost)
        best = { at: to, cost, legs: [...stop.legs, { walk: to.x }] };
    }
    for (const link of house.links) {
      if (!canUse(link)) continue;
      for (const isUp of [true, false]) {
        if (!isUp && link.isOneWay) continue;
        const [a, b] = isUp ? [link.a, link.b] : [link.b, link.a];
        if (a.f !== stop.at.f) continue;
        open.push({
          at: b,
          cost:
            stop.cost +
            Math.abs(a.x - stop.at.x) / speed +
            linkSecs(link, speed, climb),
          legs: [...stop.legs, { walk: a.x }, { link: link.id, isUp }],
        });
      }
    }
  }
  return best ? best.legs : null;
}

export function routeSecs(
  house: House,
  from: Body,
  legs: readonly Leg[],
  speed: number
): number {
  let x = from.x;
  let sum = 0;
  legs.forEach((leg, i) => {
    if ("walk" in leg) {
      sum += Math.abs(leg.walk - x) / speed;
      x = leg.walk;
    } else {
      const link = linkOf(house, leg.link);
      const part =
        i === 0 && from.link === leg.link
          ? leg.isUp
            ? 1 - from.t
            : from.t
          : 1;
      sum += part * linkSecs(link, speed);
      x = leg.isUp ? link.b.x : link.a.x;
    }
  });
  return sum;
}

export interface Crossed {
  /** Doors gone through, by index. */
  door: number | null;
  /** The link just stepped onto. */
  took: Link | null;
  /** Nothing left to do. */
  isThere: boolean;
  moved: number;
}

/** Moves a body along its legs for one step. Takes legs off as they are done. */
export function advance(
  house: House,
  at: Body,
  legs: Leg[],
  speed: number,
  dt: number,
  climb = 1
): Crossed {
  const out: Crossed = { door: null, took: null, isThere: false, moved: 0 };
  const leg = legs[0];
  if (!leg) {
    out.isThere = true;
    return out;
  }
  if ("walk" in leg) {
    const gap = leg.walk - at.x;
    const go = Math.min(Math.abs(gap), speed * dt);
    if (go > 1e-6) at.face = gap > 0 ? 1 : -1;
    const was = at.x;
    at.x += Math.sign(gap) * go;
    out.moved = go;
    out.door = crossed(house, at.f, was, at.x);
    if (Math.abs(leg.walk - at.x) < 1e-6) legs.shift();
  } else {
    const link = linkOf(house, leg.link);
    if (at.link !== link.id) {
      at.link = link.id;
      at.t = leg.isUp ? 0 : 1;
      out.took = link;
    }
    ride(link, at, leg.isUp, linkSecs(link, speed, climb), dt);
    out.moved = speed * dt;
    if (!at.link) legs.shift();
  }
  out.isThere = legs.length === 0;
  return out;
}

/** One step along a link, and off its end. */
export function ride(
  link: Link,
  at: Body,
  isUp: boolean,
  secs: number,
  dt: number
): void {
  at.t += ((isUp ? 1 : -1) * dt) / secs;
  const way = Math.sign(link.b.x - link.a.x) || 1;
  at.face = ((isUp ? 1 : -1) * way) as 1 | -1;
  if (at.t >= 1 || at.t <= 0) {
    const end = at.t >= 1 ? link.b : link.a;
    at.f = end.f;
    at.x = end.x;
    at.link = null;
    at.t = 0;
    return;
  }
  at.f = at.t < 0.5 ? link.a.f : link.b.f;
  at.x = link.a.x + (link.b.x - link.a.x) * at.t;
}

export function crossed(
  house: House,
  f: number,
  was: number,
  now: number
): number | null {
  for (let i = 0; i < house.doors.length; i += 1) {
    const d = house.doors[i];
    if (d.f === f && was < d.x !== now < d.x) return i;
  }
  return null;
}

/** How high small things stand here: on a table, or 0. */
export function topAt(house: House, at: Place): number {
  for (const s of house.surfaces)
    if (s.f === at.f && at.x >= s.x0 && at.x <= s.x1) return s.y;
  return 0;
}
