import { roomAt, roomBy } from "../house/space";
import { KINDS, suits } from "../kinds";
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

/** How far a thing stands from where one of its kind should. */
function off(v: GranView, thing: Known): number {
  let least = Infinity;
  for (const k of inRoom(v, v.mind.known, thing.kind))
    least = Math.min(least, Math.abs(k.x - thing.x));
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

const wrong: Row = (v) =>
  v.things
    .filter(
      (t) =>
        !suits(t.kind, v.room) &&
        inRoom(v, v.mind.known, t.kind).length === 0 &&
        !isCleared(v, t.key)
    )
    .map((t) => ({
      kind: "wrong",
      at: { f: t.f, x: t.x },
      room: v.room,
      targets: [{ target: t.key, weight: 1 }],
      strength: 0.85,
      thing: t.kind,
    }));

const many: Row = (v) => {
  const out: Draft[] = [];
  for (const kind of new Set(v.things.map((t) => t.kind))) {
    if (!suits(kind, v.room)) continue;
    const here = v.things.filter((t) => t.kind === kind);
    const knows = inRoom(v, v.mind.known, kind).length;
    if (here.length <= knows) continue;
    const canPlace = v.night.clues.includes("moved") && knows > 0;
    const left = here.filter((t) => !isCleared(v, t.key));
    if (left.length === 0) continue;
    out.push({
      kind: "many",
      at: { f: left[0].f, x: left[0].x },
      room: v.room,
      // Once she minds where things stood, the one out of place is the one.
      targets: left.map((t) => ({
        target: t.key,
        weight:
          left.length === 1
            ? 1
            : canPlace
              ? off(v, t) > v.night.sharp
                ? 0.95
                : 0.5
              : 0.72,
      })),
      strength: 0.8,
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
    if (gap < 0.9 || gap > 90 || isCleared(v, t.key)) return [];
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
  return out;
};

const dark: Row = (v) => {
  const out = v.things.filter(
    (t) => KINDS[t.kind].isLight && !t.isLit && !isCleared(v, t.key)
  );
  if (out.length === 0) return [];
  return [
    {
      kind: "dark",
      at: { f: out[0].f, x: out[0].x },
      room: v.room,
      targets: out.map((t) => ({
        target: t.key,
        weight: out.length === 1 ? 1 : 0.8,
      })),
      strength: 0.75,
      thing: out[0].kind,
      count: out.length,
    },
  ];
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
  dark,
  many,
  wrong,
  moved,
  again,
};

/** What she makes of the room she has just looked round. */
export const stock = (v: GranView): Draft[] =>
  (Object.keys(ROWS) as ClueKind[]).flatMap((kind) =>
    v.night.clues.includes(kind) ? ROWS[kind]!(v) : []
  );
