import { judge } from "./eye";
import { roomAt } from "./house/space";
import { KINDS, kindsIn, suits } from "./kinds";
import { between, next, shuffled, type Rng } from "./rng";
import type { Anchor, House, KindId, Known, Round, Thing } from "./types";

/** Sets the house out for a round: every thing somewhere it belongs. */
export function deal(house: House, rng: Rng): Thing[] {
  const wants: KindId[] = [];
  for (const kind of Object.keys(house.owns) as KindId[])
    for (let i = 0; i < (house.owns[kind] ?? 0); i += 1) wants.push(kind);
  const free = shuffled(rng, house.anchors);
  const fits = (kind: KindId, a: Anchor) =>
    suits(kind, roomAt(house, a).id) &&
    (!a.isTop || KINDS[kind].size === "small");
  // The fussiest first, or there is no room left for them.
  const order = shuffled(rng, wants)
    .map((kind) => ({
      kind,
      room: house.anchors.filter((a) => fits(kind, a)).length,
    }))
    .sort((p, q) => p.room - q.room);
  const things: Thing[] = [];
  for (const { kind } of order) {
    const fit = free.filter((a) => fits(kind, a));
    if (fit.length === 0) continue;
    // Small things like a table, and two of a kind like a room each.
    const score = (a: Anchor) => {
      const room = roomAt(house, a).id;
      const same = things.some(
        (t) => t.kind === kind && roomAt(house, t).id === room
      );
      const isUp = Boolean(a.isTop);
      const full = things.filter((t) => roomAt(house, t).id === room).length;
      return (
        (KINDS[kind].size === "small" && a.isTop ? 1.2 : 0) -
        (same ? 2 : 0) -
        full * 0.3 -
        // Nothing of hers stands where she would say a thing looks odd.
        4 * judge(house, things, { kind, ...a, isUp, spot: null }).score +
        next(rng)
      );
    };
    let best = fit[0];
    let most = -Infinity;
    for (const a of fit) {
      const s = score(a);
      if (s > most) {
        most = s;
        best = a;
      }
    }
    free.splice(free.indexOf(best), 1);
    things.push({
      key: things.length,
      kind,
      f: best.f,
      x: best.x + between(rng, -0.08, 0.08),
      isUp: Boolean(best.isTop),
      spot: null,
      isLit: Boolean(KINDS[kind].isLight),
      isTouched: false,
    });
  }
  // Keys say nothing about kinds.
  return shuffled(rng, things).map((t, key) => ({ ...t, key }));
}

/**
 * Nobody puts every chair down quite the same: two of a kind in one room are
 * turned alike, and another room's another way. Only somebody in the room can
 * do the same (`Seat.fit`). Off dice of its own.
 */
export function stood(
  house: House,
  things: readonly Thing[],
  seed: number
): Thing[] {
  const rng: Rng = { s: (seed ^ 0x2f6e2b1) | 0 };
  const ways = new Map<string, { back: number; turn: number }>();
  return things.map((t) => {
    const at = `${roomAt(house, t).id} ${t.kind}`;
    const way = ways.get(at) ?? {
      back: between(rng, -0.13, 0.08),
      turn: between(rng, 0.14, 0.55) * (next(rng) < 0.5 ? -1 : 1),
    };
    ways.set(at, way);
    return {
      ...t,
      back: way.back + between(rng, -0.02, 0.02),
      turn: way.turn + between(rng, -0.04, 0.04),
    };
  });
}

/** What she remembers of a thing. */
export const knownOf = (t: Known): Known => ({
  key: t.key,
  kind: t.kind,
  f: t.f,
  x: t.x,
  isUp: t.isUp,
  spot: t.spot,
  back: t.back,
  turn: t.turn,
  fit: t.fit ?? 0,
  isLit: t.isLit,
});

/** How many of each size there are in a pocket of ten. */
const HAND = { small: 4, middle: 3, big: 3 } as const;
/** At most this many may be the same as last time. */
const SAME = 4;

/** Ten things to be, out of all there are, and not last time's. */
export function dealPocket(
  house: House,
  rng: Rng,
  last: readonly KindId[]
): Round["pocket"] {
  const out: KindId[] = [];
  let same = 0;
  for (const size of ["small", "middle", "big"] as const) {
    const all = shuffled(
      rng,
      kindsIn(house).filter((k) => KINDS[k].size === size)
    );
    const fresh = all.filter((k) => !last.includes(k));
    const old = all.filter((k) => last.includes(k));
    // A few again, and the rest new; where new ones run out, old ones.
    const mix =
      same < SAME ? shuffled(rng, [...fresh, ...old.slice(0, 1)]) : fresh;
    const hand = [...mix, ...old.filter((k) => !mix.includes(k)), ...fresh]
      .filter((k, i, a) => a.indexOf(k) === i)
      .slice(0, HAND[size]);
    same += hand.filter((k) => last.includes(k)).length;
    out.push(...hand);
  }
  return out.map((kind) => ({ kind, isUsed: false }));
}
