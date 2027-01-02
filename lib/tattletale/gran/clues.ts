import { roomAt, roomBy } from "../house/space";
import { judge, oftenAt } from "../eye";
import { KINDS, suits } from "../kinds";
import { next, type Rng } from "../rng";
import { beyondSea } from "../swell";
import type {
  Clue,
  ClueKind,
  KindId,
  Known,
  Place,
  Target,
  Wonder,
} from "../types";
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

/** How much it stands out to her, looking as sharply as she does just now. */
const standsOut = (v: GranView, t: Known): number =>
  judge(v.house, v.things, t).stands * v.mind.care;

/** A teapot on the floor, a cello in the doorway. */
const place: Row = (v) =>
  strange(v).flatMap((t) => {
    const { isWrong, odd } = judge(v.house, v.things, t);
    const much = standsOut(v, t);
    if (isWrong || much < v.night.eye) return [];
    return [
      {
        kind: "place" as const,
        at: { f: t.f, x: t.x },
        room: v.room,
        targets: [{ target: t.key, weight: 1 }],
        strength: Math.min(0.85, 0.5 + much * 0.3),
        thing: t.kind,
        ...(odd ? { odd } : {}),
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

/**
 * What is new in here and may well have always been: she gives each a look of
 * its own, the nearest first. Where one doesn't quite go with the rest she
 * looks twice.
 */
export const wonders = (v: GranView): Wonder[] =>
  strange(v)
    .filter((t) => suits(t.kind, v.room))
    .map((t) => ({ t, much: standsOut(v, t) }))
    .filter(({ much }) => much < v.night.eye)
    .sort((a, b) => Math.abs(a.t.x - v.at.x) - Math.abs(b.t.x - v.at.x))
    .map(({ t, much }) => ({ key: t.key, isTwice: much >= v.night.twice }))
    .slice(0, 2);

/** What stands as most things do. */
const USUAL = 0.36;
/** The same again, in a crowd of them: this odd, it takes most of her eye. */
const pull = (v: GranView, t: Known): number =>
  Math.min(8, Math.pow(standsOut(v, t) / USUAL, 2.2));

const guess = (v: GranView, t: Known): Draft => ({
  kind: "hunch",
  at: { f: t.f, x: t.x },
  room: v.room,
  targets: [{ target: t.key, weight: 1 }],
  strength: 0.75,
  thing: t.kind,
});

function drawn(
  of: readonly { t: Known; w: number }[],
  dice: number,
  none = 0
): Known | null {
  let left = dice * of.reduce((sum, o) => sum + o.w, none);
  for (const { t, w } of of) {
    left -= w;
    if (left <= 0) return t;
  }
  return null;
}

/** So near to each other, one look takes in all of them. */
const BUNCH = 1.15;

/**
 * She has looked twice. Something about there isn't right, and she pokes at
 * what looks the least right: that one, or the one beside it. Or it was
 * nothing.
 */
export function weigh(v: GranView, key: number, rng: Rng): Draft | null {
  const it = v.things.find((t) => t.key === key);
  const dice = next(rng);
  if (!it || standsOut(v, it) < (v.night.twice * 2 + v.night.eye) / 3)
    return null;
  const t = drawn(
    v.things
      .filter((o) => Math.abs(o.x - it.x) < BUNCH && !isCleared(v, o.key))
      .map((o) => ({ t: o, w: pull(v, o) })),
    dice
  );
  return t && guess(v, t);
}

/** What she doesn't remember seeing there draws her a little, however good. */
const NEW = 1;
/** What nothing in the room is worth, so that she may just go on. */
const SHRUG = 1.5;

/** Put just so, she would swear that it had always been there. */
const news = (v: GranView, t: Known): number =>
  NEW * v.night.recall * (1 - judge(v.house, v.things, t).settled);

/**
 * No reason she could name: she pokes at what looks the least right in here,
 * most of the time, or what she can't remember, or where you have been before.
 * What stands just as it should she hardly ever does.
 */
export function hunch(v: GranView, rng: Rng, isKeen: boolean): Draft | null {
  const chance = isKeen ? 1 : v.night.hunch;
  const roll = next(rng);
  const dice = next(rng);
  if (roll > chance) return null;
  const t = drawn(
    v.things
      .filter((o) => canSee(v, o) && !isCleared(v, o.key))
      .map((o) => ({
        t: o,
        w:
          (pull(v, o) + (v.mind.odd.includes(o.key) ? news(v, o) : 0)) *
          (1 + 1.3 * oftenAt(v.mind.memory.hid, o)),
      })),
    dice,
    isKeen ? 0 : SHRUG
  );
  return t && guess(v, t);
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
