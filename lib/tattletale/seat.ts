import { roomAt } from "./house/space";
import { KINDS } from "./kinds";
import type { House, KindId, Seat, Spot, SpotKind, Surface } from "./types";

/**
 * Where a thing may be put: on the floor, up on a table, tucked behind or
 * under something with a bit of it showing.
 */

/** Small things go up on tables, and a bear in a bed. */
const fitsTop = (kind: KindId, top: Surface): boolean =>
  KINDS[kind].size === "small" || (kind === "teddy" && Boolean(top.isBed));

/** Under a table it has to go under; behind a sofa it has to show. */
export function fitsIn(kind: KindId, spot: Spot): boolean {
  const { tall } = KINDS[kind];
  return tall <= (spot.most ?? 9) && tall >= (spot.least ?? 0);
}

export const surfaceAt = (house: House, f: number, x: number) =>
  house.surfaces.find((s) => s.f === f && x >= s.x0 && x <= s.x1) ?? null;

export const coverAt = (house: House, f: number, x: number) =>
  house.spots.find((s) => s.f === f && Math.abs(s.x - x) <= s.half) ?? null;

/** Within its room, and not in a wall. */
export function keepIn(house: House, f: number, x: number, half: number) {
  const room = roomAt(house, { f, x });
  return Math.max(room.x0 + half + 0.06, Math.min(room.x1 - half - 0.06, x));
}

/** Somewhere behind a curtain is at its edge, so that some of it shows. */
function peep(spot: Spot, x: number, half: number): number {
  if (!spot.isSide) return x;
  const way = x >= spot.x ? 1 : -1;
  return spot.x + way * Math.max(0, spot.half + 0.04 - half * 0.2);
}

/**
 * What putting it here means, `y` up from the floor: on the table or under it,
 * behind the curtain or before it.
 */
export function seatAt(
  house: House,
  kind: KindId,
  f: number,
  at: number,
  y: number
): Seat {
  const { half } = KINDS[kind];
  const x = keepIn(house, f, at, half);
  const top = surfaceAt(house, f, x);
  if (top && fitsTop(kind, top) && y > top.y * 0.55) {
    const in0 = Math.max(top.x0 + half * 0.5, Math.min(top.x1 - half * 0.5, x));
    return { f, x: in0, isUp: true, spot: null };
  }
  const spot = coverAt(house, f, x);
  if (spot && fitsIn(kind, spot) && (spot.isLow || y > 0.14))
    return {
      f,
      x: keepIn(house, f, peep(spot, x, half), half),
      isUp: false,
      spot: spot.id,
    };
  return { f, x, isUp: false, spot: null };
}

/** You yourself, there: behind what is there to get behind, or on the floor. */
export function seatOfYou(house: House, f: number, x: number): Seat {
  const spot = coverAt(house, f, x);
  return spot
    ? { f, x: spot.x, isUp: false, spot: spot.id }
    : { f, x: keepIn(house, f, x, 0.2), isUp: false, spot: null };
}

/** How high off its floor something in that seat stands. */
export const riseOf = (house: House, at: Seat): number =>
  at.isUp ? (surfaceAt(house, at.f, at.x)?.y ?? 0) : 0;

interface Standing extends Seat {
  kind: KindId;
}

/** How far back, and how far forward, there is floor to stand on. */
const DEEP = { back: 0.55, front: -0.25 };
/** With a table, a bed or a curtain behind it there is less. */
const BEFORE = 0.18;
/** And how far back the side of the stairs is. */
const RAILING = 0.31;
/** But these hang flat on the wall. */
const FLAT: ReadonlySet<SpotKind> = new Set([
  "curtain",
  "coats",
  "sail",
  "flags",
]);
const ON_TOP = 0.16;
/** Two of them this far behind each other don't touch. */
const CLEAR = { floor: [0.16, 0.4], top: [0.1, 0.24] } as const;

/**
 * Stairs stand at the back of a room, and where they come up there is a hole
 * with a railing round it. Nobody stands in either.
 */
const isByStairs = (house: House, f: number, x: number, half: number) =>
  house.links.some((l) => {
    if (l.kind === "secret" || (l.a.f !== f && l.b.f !== f)) return false;
    const from = Math.min(l.a.x, l.b.x) - 0.1;
    const to = Math.max(l.a.x, l.b.x) + 0.1;
    return x + half > from && x - half < to;
  });

/** From the nearest to the farthest back it may stand there. */
export function deepest(
  house: House,
  kind: KindId,
  at: Seat
): readonly [number, number] {
  if (at.spot) return [0, 0];
  if (at.isUp) return [-ON_TOP, ON_TOP];
  const { half } = KINDS[kind];
  const isBlocked =
    house.surfaces.some(
      (s) =>
        s.f === at.f && at.x + half * 0.6 > s.x0 && at.x - half * 0.6 < s.x1
    ) ||
    house.spots.some(
      (s) =>
        s.f === at.f &&
        !FLAT.has(s.kind) &&
        Math.abs(s.x - at.x) < s.half + half * 0.6
    );
  const far = isBlocked ? BEFORE : DEEP.back;
  // The railing is nearer than any table, so a big thing has less room yet.
  return isByStairs(house, at.f, at.x, half)
    ? [DEEP.front, Math.min(far, Math.max(0, RAILING - half))]
    : [DEEP.front, far];
}

/** From where to where it may be put, without leaving the table or the room. */
export function standsAlong(
  house: House,
  kind: KindId,
  at: Seat
): readonly [number, number] {
  const { half } = KINDS[kind];
  const top = at.isUp && surfaceAt(house, at.f, at.x);
  if (top) return [top.x0 + half * 0.5, top.x1 - half * 0.5];
  const room = roomAt(house, at);
  return [room.x0 + half + 0.02, room.x1 - half - 0.02];
}

/**
 * How far one of them stands behind the other, for somebody who was put just
 * so: 0 side by side, 1 well clear of it. Below 0 it is the nearer one.
 */
export function behind(t: Seat, o: Seat): number {
  const gap = (t.back ?? 0) - (o.back ?? 0);
  const [a, b] = t.isUp ? CLEAR.top : CLEAR.floor;
  const k = Math.max(0, Math.min(1, (Math.abs(gap) - a) / (b - a)));
  return Math.sign(gap) * k * k * (3 - 2 * k) * (t.fit ?? 0);
}

/** Behind a curtain this much of it shows, at the very least: of a half. */
const SHOWS = 0.5;

/**
 * What a thing comes up against, shuffling that way: the next one's side, the
 * end of the table, or as far behind the curtain as it may go (`isFirm`).
 */
export function limitOf(
  house: House,
  others: readonly Standing[],
  kind: KindId,
  at: Seat,
  way: 1 | -1
): { x: number; isFirm: boolean } | null {
  const { half } = KINDS[kind];
  let x = Infinity * way;
  let isFirm = false;
  const stop = (goal: number, firm = false) => {
    // No farther behind than it is already.
    const to = firm && (goal - at.x) * way < 0 ? at.x : goal;
    if ((to - at.x) * way < -1e-4) return;
    if ((x - to) * way <= 0) return;
    x = to;
    isFirm = firm;
  };
  for (const o of others)
    if (
      o.f === at.f &&
      o.isUp === at.isUp &&
      (o.spot === null) === (at.spot === null) &&
      Math.abs(behind(at, o)) < 0.6
    )
      stop(o.x - way * (KINDS[o.kind].half + half));
  if (at.isUp) {
    const top = surfaceAt(house, at.f, at.x);
    if (top) stop(way > 0 ? top.x1 - half * 0.5 : top.x0 + half * 0.5);
  } else {
    const room = roomAt(house, at);
    stop(way > 0 ? room.x1 - half - 0.02 : room.x0 + half + 0.02);
    const s = at.spot && house.spots.find((o) => o.id === at.spot);
    if (s && s.isSide && (s.x - at.x) * way > 0)
      stop(s.x - way * Math.max(0, s.half - half * SHOWS), true);
  }
  return Number.isFinite(x) ? { x, isFirm } : null;
}

/** The nearest place to that one where it stands in nothing else. */
export function settle(
  house: House,
  others: readonly Standing[],
  kind: KindId,
  seat: Seat
): Seat {
  const { half } = KINDS[kind];
  const level = others.filter(
    (o) =>
      o.f === seat.f &&
      o.isUp === seat.isUp &&
      (o.spot === null) === (seat.spot === null)
  );
  const isFree = (x: number) =>
    level.every(
      (o) =>
        Math.abs(o.x - x) >
        (KINDS[o.kind].half + half) * (seat.isUp ? 0.8 : 0.92)
    );
  const room = roomAt(house, seat);
  const isSame = (x: number) => {
    if (x < room.x0 + half + 0.05 || x > room.x1 - half - 0.05) return false;
    if (seat.isUp) {
      const top = surfaceAt(house, seat.f, seat.x);
      return (
        top !== null && x >= top.x0 + half * 0.4 && x <= top.x1 - half * 0.4
      );
    }
    if (seat.spot) {
      const s = house.spots.find((o) => o.id === seat.spot)!;
      return Math.abs(x - s.x) <= s.half + half;
    }
    return true;
  };
  for (let off = 0; off < 1.3; off += 0.08)
    for (const way of [1, -1]) {
      const x = seat.x + off * way;
      if (isSame(x) && isFree(x)) return { ...seat, x };
    }
  return seat;
}
