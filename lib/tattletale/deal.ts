import { roomAt } from "./house/space";
import { KINDS, suits } from "./kinds";
import { between, next, shuffled, type Rng } from "./rng";
import type { Anchor, House, KindId, Thing } from "./types";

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
      const full = things.filter((t) => roomAt(house, t).id === room).length;
      return (
        (KINDS[kind].size === "small" && a.isTop ? 1.2 : 0) -
        (same ? 2 : 0) -
        full * 0.3 +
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
      x: best.x + between(rng, -0.12, 0.12),
      isLit: Boolean(KINDS[kind].isLight),
      isTouched: false,
    });
  }
  // Keys say nothing about kinds.
  return shuffled(rng, things).map((t, key) => ({ ...t, key }));
}
