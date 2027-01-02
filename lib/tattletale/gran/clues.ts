import { roomAt, roomBy } from "../house/space";
import { hasKin, judge, oftenAt } from "../eye";
import { KINDS, suits } from "../kinds";
import { next, type Rng } from "../rng";
import { beyondSea } from "../swell";
import type { Clue, ClueKind, KindId, Known, Place, Target } from "../types";
import type { GranView } from "./view";

/**
 * What a room tells her. One row each: a new clue is a new row, and every row
 * works for every thing in every house.
 */

export type Draft = Omit<Clue, "id" | "born">;

type Row = (v: GranView) => Draft[];

const isCleared = (v: GranView, target: Target): boolean =>
  v.mind.cleared.some((c) => c.target === target && v.t - c.at < 60);

const inRoom = (v: GranView, known: readonly Known[], kind: KindId) =>
  known.filter((k) => k.kind === kind && roomAt(v.house, k).id === v.room);

/** How far a thing stands from where one of its kind should, sea and all. */
function off(v: GranView, thing: Known): number {
  let least = Infinity;
  for (const k of inRoom(v, v.mind.known, thing.kind))
    least = Math.min(least, beyondSea(k, thing, v.drift));
  return least;
}

/** What stands, or hides somebody, nearest to here. */
function nearest(v: GranView, at: Place, within: number): Target | null {
  let best: Target | null = null;
  let least = within;
  for (const t of v.things) {
    const gap = Math.abs(t.x - at.x) - KINDS[t.kind].half * 0.5;
    if (gap < least) {
      least = gap;
      best = t.key;
    }
  }
  for (const s of v.house.spots) {
    if (s.f !== at.f || roomAt(v.house, s).id !== v.room) continue;
    const gap = Math.abs(s.x - at.x) + 0.15;
    if (gap < least) {
      least = gap;
      best = s.id;
    }
  }
  return best;
}

/** Where she left one of those: she knows her own house. */
const isHome = (v: GranView, t: Known): boolean =>
  v.mind.known.some(
    (k) => k.kind === t.kind && k.f === t.f && beyondSea(k, t, v.drift) < 0.4
  );

/** What is tucked behind a curtain she only sees from close by. */
const CLOSE = 1.35;
/** But what has no business in the room at all stands out sooner. */
const ODDLY = 2.8;
const canSee = (v: GranView, t: Known): boolean =>
  t.spot === null ||
  Math.abs(t.x - v.at.x) < (suits(t.kind, v.room) ? CLOSE : ODDLY);

const strange = (v: GranView) =>
  v.things.filter((t) => canSee(v, t) && !isHome(v, t) && !isCleared(v, t.key));

const wrong: Row = (v) =>
  strange(v)
    .filter((t) => !suits(t.kind, v.room))
    .map((t) => ({
      kind: "wrong",
      at: { f: t.f, x: t.x },
      room: v.room,
      targets: [{ target: t.key, weight: 1 }],
      strength: 0.85,
      thing: t.kind,
    }));

/** A teapot on the floor, a cello in the doorway. */
const place: Row = (v) =>
  strange(v).flatMap((t) => {
    const { isWrong, odd, score } = judge(v.house, v.things, t);
    // Behind something she minds less.
    if (isWrong || !odd || score < v.night.eye) return [];
    return [
      {
        kind: "place" as const,
        at: { f: t.f, x: t.x },
        room: v.room,
        targets: [{ target: t.key, weight: 1 }],
        strength: 0.55 + score * 0.3,
        thing: t.kind,
        odd,
      },
    ];
  });

const many: Row = (v) => {
  const out: Draft[] = [];
  for (const kind of v.mind.counted) {
    const here = v.things.filter((t) => t.kind === kind && canSee(v, t));
    const knows = inRoom(v, v.mind.known, kind).length;
    if (here.length <= knows) continue;
    const left = here.filter((t) => !isCleared(v, t.key));
    if (left.length === 0) continue;
    out.push({
      kind: "many",
      at: { f: left[0].f, x: left[0].x },
      room: v.room,
      // She minds where things stood: the one out of place is the one.
      targets: left.map((t) => ({
        target: t.key,
        weight: left.length === 1 ? 1 : off(v, t) > v.night.sharp ? 0.95 : 0.5,
      })),
      strength: 0.85,
      thing: kind,
      count: here.length,
    });
  }
  return out;
};

const moved: Row = (v) =>
  v.things.flatMap((t) => {
    const here = v.things.filter((o) => o.kind === t.kind).length;
    if (here > inRoom(v, v.mind.known, t.kind).length) return [];
    const gap = off(v, t);
    if (gap < 0.9 || gap > 90 || isCleared(v, t.key) || !canSee(v, t))
      return [];
    return [
      {
        kind: "moved" as const,
        at: { f: t.f, x: t.x },
        room: v.room,
        targets: [{ target: t.key, weight: 1 }],
        strength: Math.min(0.72, 0.42 + gap * 0.1),
        thing: t.kind,
      },
    ];
  });

const again: Row = (v) => {
  const out: Draft[] = [];
  for (const kind of new Set(v.things.map((t) => t.kind))) {
    const been = v.mind.memory.been[kind] ?? 0;
    if (been < 0.4) continue;
    const left = v.things.filter(
      (t) => t.kind === kind && !isCleared(v, t.key)
    );
    if (left.length === 0) continue;
    out.push({
      kind: "again",
      at: { f: left[0].f, x: left[0].x },
      room: v.room,
      targets: left.map((t) => ({ target: t.key, weight: 1 })),
      strength: Math.min(1, 0.36 * been),
      thing: kind,
    });
  }
  // "You were just about there, the last time."
  for (const t of v.things) {
    const often = oftenAt(v.mind.memory.hid, t);
    if (often < 0.55 || isCleared(v, t.key) || !canSee(v, t)) continue;
    out.push({
      kind: "again",
      at: { f: t.f, x: t.x },
      room: v.room,
      targets: [{ target: t.key, weight: 1 }],
      strength: Math.min(1, 0.7 * often),
      thing: t.kind,
    });
  }
  return out;
};

const dog: Row = (v) => {
  if (!v.dog?.isWagging) return [];
  const at = { f: v.at.f, x: v.dog.x };
  const target = nearest(v, at, 1.3);
  if (target === null || isCleared(v, target)) return [];
  return [
    {
      kind: "dog",
      at,
      room: v.room,
      targets: [{ target, weight: 1 }],
      strength: 0.8,
      thing: v.things.find((t) => t.key === target)?.kind,
    },
  ];
};

/** Follows the newest walk in the room to where it stops, or leaves. */
const prints: Row = (v) => {
  const fresh = v.prints.filter((p) => !v.mind.printsSeen.includes(p.trail));
  if (fresh.length < 2) return [];
  const last = fresh[fresh.length - 1];
  const room = roomBy(v.house, v.room);
  const end = last.face > 0 ? room.x1 : room.x0;
  const door = v.house.doors.find((d) => d.f === last.f && d.x === end);
  const at = { f: last.f, x: last.x + last.face * 0.35 };
  if (door && Math.abs(end - last.x) < 0.75)
    return [
      {
        kind: "prints",
        at: { f: last.f, x: end + last.face * 1.2 },
        room: roomAt(v.house, { f: last.f, x: end + last.face * 0.2 }).id,
        targets: [],
        strength: 0.8,
        spill: last.kind,
      },
    ];
  const target = nearest(v, at, 1.5);
  return [
    {
      kind: "prints",
      at,
      room: v.room,
      targets:
        target === null || isCleared(v, target) ? [] : [{ target, weight: 1 }],
      strength: 0.85,
      spill: last.kind,
      thing: v.things.find((t) => t.key === target)?.kind,
    },
  ];
};

const ROWS: Partial<Record<ClueKind, Row>> = {
  prints,
  dog,
  many,
  wrong,
  place,
  moved,
  again,
};

/** What she makes of the room she has just looked round. */
export const stock = (v: GranView): Draft[] =>
  (Object.keys(ROWS) as ClueKind[]).flatMap((kind) =>
    v.night.clues.includes(kind) ? ROWS[kind]!(v) : []
  );

/** What nothing in the room is worth, so that she may just go on. */
const SHRUG = 0.4;
/** What she doesn't remember seeing there. */
const NEW = 1.5;

/**
 * No reason at all: she pokes at something because she feels like it. Sooner
 * at what looks a little odd or new, or where you have been before; hardly at
 * one of a pair, and behind a curtain only from close by.
 */
export function hunch(v: GranView, rng: Rng, isKeen: boolean): Draft | null {
  const chance = isKeen ? 1 : v.night.hunch;
  const roll = next(rng);
  const pick = next(rng);
  if (roll > chance) return null;
  const all = v.things
    .filter((t) => canSee(v, t) && !isCleared(v, t.key))
    .map((t) => ({
      t,
      w:
        (isHome(v, t)
          ? 0.26 * (1 - v.night.recall)
          : 0.3 + NEW * v.night.recall + judge(v.house, v.things, t).score) *
        (t.spot === null ? 1 : 0.4) *
        (hasKin(v.house, v.things, t) ? 0.5 : 1) *
        (1 + 1.3 * oftenAt(v.mind.memory.hid, t)),
    }));
  let left = pick * all.reduce((sum, o) => sum + o.w, isKeen ? 0 : SHRUG);
  for (const { t, w } of all) {
    left -= w;
    if (left > 0) continue;
    return {
      kind: "hunch",
      at: { f: t.f, x: t.x },
      room: v.room,
      targets: [{ target: t.key, weight: 1 }],
      strength: 0.75,
      thing: t.kind,
    };
  }
  return null;
}

/** What the sea may have moved, or somebody: something of hers, not in place. */
export const adrift = (v: GranView): Known | null =>
  v.things.find((t) => {
    if (!canSee(v, t) || t.isUp || t.spot !== null) return false;
    const gaps = inRoom(v, v.mind.known, t.kind).map((k) =>
      Math.abs(k.x - t.x)
    );
    return Math.min(...gaps) > 0.4 && off(v, t) < 0.2;
  }) ?? null;
