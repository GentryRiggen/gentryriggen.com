import { goesBy, goesOn, goTogether, hasFront, isSameColor } from "./belong";
import { roomAt } from "./house/space";
import { KINDS, suits } from "./kinds";
import { behind, coverAt, surfaceAt } from "./seat";
import type {
  House,
  KindId,
  Known,
  Odd,
  Place,
  Room,
  Seat,
  SpotKind,
  Why,
} from "./types";

/**
 * How a thing looks where it stands: the plain rules that Gran judges by, and
 * that anybody can work out by looking. They say nothing of who it is.
 *
 * All of it is smooth: a hand's breadth nearer to the others looks a little
 * better, and a hand's breadth out of line a little worse. What counts, the
 * most first: what it stands by (its own kind, what it is used with, something
 * as tall or of the same colour), how close, and as evenly as the others; how
 * much of it is behind something; the lamp; and what she sees first from the
 * door.
 */

interface Standing extends Seat {
  kind: KindId;
  isLit?: boolean;
}

const DOOR = 0.5;
const STAIR = 0.38;

export interface Judged {
  /** Doesn't live in this room at all. */
  isWrong: boolean;
  odd: Odd | null;
  /** 0 for a place where it might always have been, to about 1.5. */
  score: number;
  /** How well it goes with what is round it, 0 to 1. */
  blend: number;
  /** All of that in one: how much it stands out. 0.1 is hardly at all. */
  stands: number;
  /**
   * How much it seems to have stood there for years, 0 to 1: put just so by
   * hand, in line with what it goes with or well behind it.
   */
  settled: number;
  /** What speaks for the place, and against it, the most first. */
  good: Why | null;
  bad: Why | null;
}

const WRONG = 0.9;
/** With everything else right, standing by nothing is worth this. */
const BARE = 0.6;
/** Put just so beside what it goes with, this much of the rest is forgiven. */
const NEAT = 0.5;

const clamp = (v: number): number => Math.max(0, Math.min(1, v));
/** 0 up to a, 1 from b on, and smooth between. */
const ramp = (a: number, b: number, v: number): number => {
  const k = clamp((v - a) / (b - a));
  return k * k * (3 - 2 * k);
};

/** 1 where somebody would have to walk round it. */
function inTheWay(house: House, t: Standing): number {
  const { half } = KINDS[t.kind];
  let most = 0;
  const at = (x: number, reach: number) => {
    most = Math.max(
      most,
      1 - ramp(reach * 0.75, reach * 1.1, Math.abs(x - t.x))
    );
  };
  for (const d of house.doors) if (d.f === t.f) at(d.x, DOOR + half * 0.5);
  for (const l of house.links)
    if (l.kind !== "secret")
      for (const p of [l.a, l.b]) if (p.f === t.f) at(p.x, STAIR + half * 0.25);
  return most;
}

/** Something it stands by, edge to edge that far off. */
interface Near {
  gap: number;
  /** How well the two go together, 0 to 1. */
  goes: number;
  why: Why;
  x0: number;
  x1: number;
  isThing: boolean;
  /** How much they are side by side, and not one behind the other. */
  level: number;
  /** How well the two are lined up, 0 to 1. */
  line: number;
}

/** How well these two look side by side. */
function pair(a: KindId, b: KindId): Pick<Near, "goes" | "why"> {
  if (a === b) return { goes: 1, why: { is: "kin", by: b } };
  if (goTogether(a, b)) return { goes: 0.78, why: { is: "friends", by: b } };
  const size = 1 - clamp(Math.abs(KINDS[a].tall - KINDS[b].tall) / 0.55);
  const color = isSameColor(a, b);
  return {
    goes: 0.16 + size * 0.22 + (color ? 0.22 : 0),
    why: { is: color ? "color" : size > 0.6 ? "size" : "company", by: b },
  };
}

function around(
  house: House,
  others: readonly Standing[],
  t: Standing,
  room: Room
): Near[] {
  const { half } = KINDS[t.kind];
  const out: Near[] = [];
  const add = (
    x0: number,
    x1: number,
    goes: number,
    why: Why,
    o: Standing | null = null
  ) => {
    const gap = Math.max(x0 - (t.x + half), t.x - half - x1);
    if (gap < 1.2)
      out.push({
        gap,
        goes,
        why,
        x0,
        x1,
        isThing: o !== null,
        level: o ? 1 - Math.abs(behind(t, o)) : 1,
        line: o ? lineOf(t, o) : 0,
      });
  };
  const top = t.isUp ? surfaceAt(house, t.f, t.x) : null;
  for (const o of others) {
    if (o === t || o.f !== t.f || o.isUp !== t.isUp) continue;
    if (top ? o.x < top.x0 || o.x > top.x1 : roomAt(house, o).id !== room.id)
      continue;
    const { half: wide } = KINDS[o.kind];
    const { goes, why } = pair(t.kind, o.kind);
    add(o.x - wide, o.x + wide, goes, why, o);
  }
  if (top) {
    const goes = goesOn(t.kind, Boolean(top.isBed)) ? 0.42 : 0.18;
    out.push({
      gap: 0,
      goes,
      why: { is: "table" },
      x0: top.x0,
      x1: top.x1,
      isThing: false,
      level: 1,
      line: 0,
    });
    return out;
  }
  const isDoor = (x: number) =>
    house.doors.some((d) => d.f === t.f && d.x === x);
  if (!isDoor(room.x0)) add(room.x0 - 1, room.x0, 0.22, { is: "wall" });
  if (!isDoor(room.x1)) add(room.x1, room.x1 + 1, 0.22, { is: "wall" });
  for (const s of house.surfaces)
    if (s.f === t.f)
      add(s.x0, s.x1, goesBy(t.kind, "table") ? 0.58 : 0.2, {
        is: "by",
        by: "table",
      });
  for (const s of house.spots)
    if (s.f === t.f && !s.isLow)
      add(s.x - s.half, s.x + s.half, goesBy(t.kind, s.kind) ? 0.62 : 0.2, {
        is: "by",
        by: s.kind,
      });
  return out;
}

/** As near as things stand that were put down together. */
const SNUG = 0.13;

/**
 * 1 for side by side; less for every bit between them. Where the others stand
 * a little apart from each other, just as far apart is right as well.
 */
function closeness(n: Near, all: readonly Near[], t: Standing): number {
  const gap = Math.max(0, n.gap);
  let best = 1 - ramp(SNUG, 0.7, gap);
  if (!n.isThing || gap > 0.9) return best;
  const isRight = n.x0 > t.x;
  for (const o of all) {
    if (o === n || !o.isThing) continue;
    // The next one along, or the one on its other side.
    const apart = isRight
      ? o.x0 > n.x0
        ? o.x0 - n.x1
        : t.x - KINDS[t.kind].half - o.x1
      : o.x1 < n.x1
        ? n.x0 - o.x1
        : o.x0 - (t.x + KINDS[t.kind].half);
    if (apart < 0 || apart > 0.9) continue;
    best = Math.max(best, 0.94 * (1 - ramp(0.04, 0.34, Math.abs(apart - gap))));
  }
  return best;
}

/** How far from facing that way, 0 to half a turn. */
const angle = (a: number): number =>
  Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));

/**
 * In one line, and turned the same way: 1 for as if one hand had put them
 * both there.
 */
function lineOf(t: Standing, o: Standing): number {
  const off = Math.abs((t.back ?? 0) - (o.back ?? 0));
  const turned =
    hasFront(t.kind) && hasFront(o.kind)
      ? angle((t.turn ?? 0) - (o.turn ?? 0))
      : 0;
  return (1 - ramp(0.1, 0.85, turned)) * (1 - ramp(0.05, 0.36, off));
}

/** How much of it one of her things stands before, 0 to about 1. */
function hiddenBy(
  others: readonly Standing[],
  t: Standing
): { much: number; by: KindId } | null {
  if (!t.fit || t.spot) return null;
  const { half, tall } = KINDS[t.kind];
  let best: { much: number; by: KindId } | null = null;
  for (const o of others) {
    if (o === t || o.f !== t.f || o.isUp !== t.isUp || o.spot) continue;
    const deep = behind(t, o);
    if (deep <= 0) continue;
    const { half: wide, tall: high } = KINDS[o.kind];
    const both =
      Math.min(t.x + half, o.x + wide) - Math.max(t.x - half, o.x - wide);
    const much =
      clamp(both / (half * 2)) * Math.min(1, high / tall) * deep * 0.85;
    if (much > (best?.much ?? 0)) best = { much, by: o.kind };
  }
  return best;
}

/** How much of it is behind what it is tucked behind, 0 to 1. */
function coveredBy(
  house: House,
  t: Standing
): { much: number; by: SpotKind } | null {
  const s = t.spot && house.spots.find((o) => o.id === t.spot);
  if (!s) return null;
  const { half, tall } = KINDS[t.kind];
  const inside =
    Math.min(t.x + half, s.x + s.half) - Math.max(t.x - half, s.x - s.half);
  const wide = clamp(inside / (half * 2));
  // Over the back of a sofa only the top of it shows.
  const high = s.least ? clamp(1.1 - (tall - s.least)) : 1;
  return { much: wide * (s.isLow ? 0.75 : high), by: s.kind };
}

/** How bright it is there: right under a lamp, or next to one. */
function litAt(
  house: House,
  others: readonly Standing[],
  t: Standing,
  room: Room
): number {
  let most = 0;
  const from = (p: Place, far: number) => {
    if (p.f === t.f && p.x >= room.x0 && p.x <= room.x1)
      most = Math.max(most, 1 - ramp(0.2, far, Math.abs(p.x - t.x)));
  };
  for (const lamp of house.lamps) from(lamp, 2.2);
  for (const o of others) if (o !== t && o.isLit) from(o, 1.5);
  return most;
}

/** What she sees first as she comes in, with nothing bigger before it. */
function exposed(
  house: House,
  others: readonly Standing[],
  t: Standing,
  room: Room
): number {
  const { tall } = KINDS[t.kind];
  let most = 0;
  const from = (x: number) => {
    const [a, b] = x < t.x ? [x, t.x] : [t.x, x];
    const isScreened = others.some(
      (o) =>
        o !== t &&
        o.f === t.f &&
        o.x > a &&
        o.x < b &&
        KINDS[o.kind].tall > tall * 0.8
    );
    const open = 1 - ramp(0.7, 2.6, b - a);
    most = Math.max(most, open * (isScreened ? 0.35 : 1));
  };
  for (const d of house.doors)
    if (d.f === t.f && (d.x === room.x0 || d.x === room.x1)) from(d.x);
  for (const l of house.links)
    if (l.kind !== "secret")
      for (const p of [l.a, l.b])
        if (p.f === t.f && p.x > room.x0 && p.x < room.x1) from(p.x);
  return most;
}

/** What is wrong with it, each 0 to about 1. */
function faults(
  house: House,
  t: Standing,
  all: readonly Near[],
  isBehind: boolean
): readonly { is: Why["is"]; much: number; odd: Odd | null }[] {
  const { half, isTable } = KINDS[t.kind];
  if (t.isUp) {
    const top = surfaceAt(house, t.f, t.x);
    const over = top
      ? Math.max(0, t.x + half - top.x1, top.x0 - (t.x - half)) / half
      : 1;
    return [
      { is: "edge", much: 0.34 * ramp(0.2, 0.9, over), odd: null },
      { is: "squash", much: 0.55 * squash(all, half * 0.45), odd: null },
    ];
  }
  if (isBehind) return [];
  const gap = Math.min(...all.map((n) => n.gap), 2);
  const before = coverAt(house, t.f, t.x);
  // Before a curtain, or on its own in the middle of a floor.
  const front = before?.isSide
    ? 1 - ramp(before.half - 0.1, before.half + 0.06, Math.abs(before.x - t.x))
    : 0;
  const lone = Math.max(ramp(0.2, 0.75, gap), front);
  // Up against the wall there is room to walk past.
  const fit = t.fit ?? 0;
  const way =
    inTheWay(house, t) * (1 - 0.45 * fit * ramp(0.05, 0.5, t.back ?? 0));
  return [
    { is: "way", much: 0.62 * way, odd: way > 0.5 ? "way" : null },
    { is: "floor", much: isTable ? 0.5 : 0, odd: isTable ? "floor" : null },
    { is: "alone", much: 0.38 * lone, odd: lone > 0.5 ? "alone" : null },
    { is: "squash", much: 0.55 * squash(all, half * 0.3), odd: null },
  ];
}

/** Standing in the middle of something else. */
const squash = (all: readonly Near[], slack: number): number =>
  Math.max(
    0,
    ...all
      .filter((n) => n.isThing)
      .map((n) => n.level * ramp(slack, slack + 0.16, -n.gap))
  );

export function judge(
  house: House,
  others: readonly Standing[],
  t: Standing
): Judged {
  const room = roomAt(house, t);
  const isWrong = !suits(t.kind, room.id);
  const all = around(house, others, t, room);
  const cover = coveredBy(house, t);
  const before = hiddenBy(others, t);
  const hidden = Math.max(cover?.much ?? 0, before?.much ?? 0);
  const wrongs = [
    { is: "wrong" as const, much: isWrong ? WRONG : 0, odd: null },
    ...faults(house, t, all, (cover?.much ?? 0) > 0.1),
  ].sort((a, b) => b.much - a.much);
  const score =
    wrongs[0].much + wrongs.slice(1).reduce((sum, w) => sum + w.much, 0) * 0.3;
  // The one she would name: never what she hardly minds.
  const odd = wrongs.find((w) => w.odd)?.odd ?? null;

  // What it stands by: each of them makes it a little less of a stranger.
  let apart = 1;
  let best = 0;
  let close: Near | null = null;
  let things = 0;
  // Lined up with what it goes with best, or all crooked beside it.
  let neat = 0;
  let most = 0;
  for (const n of all) {
    const much = n.goes * closeness(n, all, t);
    if (n.isThing && much > most) {
      most = much;
      neat = much * n.line - 0.3 * much * (1 - n.line);
    }
    apart *= 1 - much;
    if (n.isThing && n.gap < 0.6) things += 1;
    if (much > best) {
      best = much;
      close = n;
    }
  }
  const company = 1 - apart;
  const fit = t.fit ?? 0;
  // Further back it is darker, and not what she sees first.
  const deep = 1 - 0.35 * fit * ramp(0.05, 0.5, t.back ?? 0);
  const lit = litAt(house, others, t, room) * (1 - hidden * 0.6) * deep;
  const open = exposed(house, others, t, room) * (1 - hidden * 0.6) * deep;
  const blend = clamp(
    0.7 * (1 - (1 - company) * (1 - hidden * 0.95)) +
      0.12 * (1 - lit) +
      0.12 * (1 - open) +
      0.06 * (things > 2 ? 1 : 0)
  );
  // With its face to the wall it says that somebody turned it.
  const away = hasFront(t.kind)
    ? 0.1 * fit * ramp(1.2, 2.6, angle(t.turn ?? 0))
    : 0;
  const stands = (score + BARE * (1 - blend)) * (1 - NEAT * fit * neat) + away;

  const fors: { why: Why; much: number }[] = [
    ...(close ? [{ why: close.why, much: best }] : []),
    { why: { is: "crowd" }, much: things > 2 ? 0.74 : 0 },
    ...(before
      ? [
          {
            why: { is: "cover", by: before.by } as Why,
            much: before.much * 1.5,
          },
        ]
      : []),
    ...(cover
      ? [{ why: { is: "cover", by: cover.by } as Why, much: hidden * 1.5 }]
      : []),
    { why: { is: "dim" }, much: 0.3 * (1 - lit) },
  ];
  const against: { why: Why; much: number }[] = [
    ...wrongs.map(({ is, much }) => ({ why: { is } as Why, much })),
    // Near something, and not near enough.
    {
      why: { is: "gap", ...(close?.why.by ? { by: close.why.by } : {}) },
      much: hidden > 0.3 ? 0 : BARE * 0.7 * (1 - company),
    },
    { why: { is: "lamp" }, much: BARE * 0.24 * lit },
    { why: { is: "first" }, much: BARE * 0.24 * open },
  ];
  const top = (of: typeof fors) =>
    of.reduce((a, b) => (b.much > a.much ? b : a));
  const good = top(fors);
  const bad = top(against);
  return {
    isWrong,
    odd,
    score,
    blend,
    stands,
    settled:
      fit *
      clamp(
        1 -
          (1 - clamp(neat / 0.62)) *
            (1 - clamp((before?.much ?? 0) * 1.4)) *
            (1 - 0.5 * ramp(0.05, 0.45, t.back ?? 0))
      ),
    good: good.much > 0.2 ? good.why : null,
    bad: bad.much > 0.05 ? bad.why : null,
  };
}

/** You, as a thing, where you are: as anybody would judge it. */
export const looksOf = (
  house: House,
  things: readonly Known[],
  key: number
): Judged | null => {
  const t = things.find((o) => o.key === key);
  return t ? judge(house, things, t) : null;
};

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
