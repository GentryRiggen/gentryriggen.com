import { roomAt } from "./house/space";
import { KINDS, suits } from "./kinds";
import { coverAt } from "./seat";
import type { House, KindId, Odd, Place, Seat } from "./types";

/**
 * How a thing looks where it stands: the plain rules that Gran judges by, and
 * that anybody can work out. They say nothing of who it is.
 */

interface Standing extends Seat {
  kind: KindId;
}

/** Nearer than this to something and it isn't all alone. */
const COMPANY = 0.45;

const DOOR = 0.5;
const STAIR = 0.38;

export interface Judged {
  /** Doesn't live in this room at all. */
  isWrong: boolean;
  odd: Odd | null;
  /** 0 for a place where it might always have been, to about 1.5. */
  score: number;
}

const ODDS: Record<Odd, number> = { floor: 0.5, way: 0.62, alone: 0.34 };
const WRONG = 0.9;

/** Somebody would have to walk round it. */
function isInTheWay(house: House, t: Standing): boolean {
  const reach = KINDS[t.kind].half * 0.5;
  return (
    house.doors.some(
      (d) => d.f === t.f && Math.abs(d.x - t.x) < DOOR + reach
    ) ||
    house.links.some(
      (l) =>
        l.kind !== "secret" &&
        [l.a, l.b].some(
          (p) => p.f === t.f && Math.abs(p.x - t.x) < STAIR + reach * 0.5
        )
    )
  );
}

/** By a wall, a piece of furniture or another thing. */
export function hasCompany(
  house: House,
  others: readonly Standing[],
  t: Standing
): boolean {
  const { half } = KINDS[t.kind];
  const room = roomAt(house, t);
  const near = (a: number, b: number) =>
    t.x + half + COMPANY > a && t.x - half - COMPANY < b;
  const isDoor = (x: number) =>
    house.doors.some((d) => d.f === t.f && d.x === x);
  return (
    (!isDoor(room.x0) && near(room.x0 - 1, room.x0)) ||
    (!isDoor(room.x1) && near(room.x1, room.x1 + 1)) ||
    house.surfaces.some((s) => s.f === t.f && near(s.x0, s.x1)) ||
    house.spots.some((s) => s.f === t.f && near(s.x - s.half, s.x + s.half)) ||
    others.some(
      (o) =>
        o !== t &&
        o.f === t.f &&
        !o.isUp &&
        roomAt(house, o).id === room.id &&
        near(o.x - KINDS[o.kind].half, o.x + KINDS[o.kind].half)
    )
  );
}

export function judge(
  house: House,
  others: readonly Standing[],
  t: Standing
): Judged {
  const isWrong = !suits(t.kind, roomAt(house, t).id);
  let odd: Odd | null = null;
  if (!t.isUp && t.spot === null) {
    if (isInTheWay(house, t)) odd = "way";
    else if (KINDS[t.kind].isTable) odd = "floor";
    // Before a curtain, or on its own in the middle of a floor.
    else if (coverAt(house, t.f, t.x)?.isSide || !hasCompany(house, others, t))
      odd = "alone";
  }
  const a = isWrong ? WRONG : 0;
  const b = odd ? ODDS[odd] : 0;
  return { isWrong, odd, score: Math.max(a, b) + Math.min(a, b) * 0.3 };
}

/** One of its own beside it: who would count? */
export const hasKin = (
  house: House,
  others: readonly Standing[],
  t: Standing
): boolean =>
  others.some(
    (o) =>
      o !== t &&
      o.kind === t.kind &&
      o.f === t.f &&
      Math.abs(o.x - t.x) < 1.5 &&
      roomAt(house, o).id === roomAt(house, t).id
  );

/** A bit of the house, for remembering where you were. */
export const nookOf = (at: Place): string => `${at.f}:${Math.round(at.x)}`;

/** How often lately you were about here. */
export function oftenAt(hid: Readonly<Record<string, number>>, at: Place) {
  const x = Math.round(at.x);
  return (
    (hid[`${at.f}:${x}`] ?? 0) +
    0.6 * ((hid[`${at.f}:${x - 1}`] ?? 0) + (hid[`${at.f}:${x + 1}`] ?? 0))
  );
}
