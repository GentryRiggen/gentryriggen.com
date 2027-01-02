import { lookedAt, standBy } from "../beside";
import { PLACES } from "../places";
import { isFree } from "../place";
import { inSight, middleOf, shownFrom } from "../sight";
import { newState } from "../session";
import { reachOf, tallOf } from "../solid";
import type { KindId, Room } from "../types";
import { armTo, canStand, wayTo, type Spot } from "../way";

const size = (room: Room, kind: KindId) =>
  reachOf(room, kind).hx * tallOf(room, kind);

describe.each(Object.values(PLACES))("$id", ({ id, room, kinds }) => {
  // The smallest there is gets in the furthest.
  const names = Object.keys(kinds).sort(
    (a, c) => size(room, a) - size(room, c)
  );
  const s = newState({
    room: id,
    seed: 3,
    how: "seek",
    roles: ["hide", "seek"],
  });

  test("tap a thing and you stand before it, and it is what you poke", () => {
    const missed: string[] = [];
    let all = 0;
    for (const from of room.stops.slice(0, 4))
      for (const t of s.things) {
        const eye = { x: from.x, y: 1.1, z: from.z, turn: 0, tilt: 0 };
        const to = standBy(room, eye, s.things, t);
        const way = to && wayTo(room, eye, to);
        all += 1;
        if (!to || !way) {
          missed.push(`${t.kind} on ${t.pose.on}: nowhere`);
          continue;
        }
        // They stop a little short of it.
        const last = way[way.length - 2] ?? eye;
        const far = Math.hypot(last.x - to.x, last.z - to.z);
        const k = Math.min(0.11, far) / (far || 1);
        const at = {
          x: to.x + (last.x - to.x) * k,
          z: to.z + (last.z - to.z) * k,
        };
        const mid = middleOf(room, t);
        const gap = Math.hypot(mid.x - at.x, mid.z - at.z);
        const there = {
          ...at,
          y: 1.1,
          turn: Math.atan2(mid.x - at.x, mid.z - at.z),
          tilt: Math.max(-1.1, Math.atan2(mid.y - 1.1, Math.max(0.3, gap))),
        };
        const lit = inSight(room, s.things, there).map((o) => o.thing.key);
        const it = lookedAt(room, there, s.things, lit);
        if (it !== t)
          missed.push(`${t.kind} on ${t.pose.on}: ${it?.kind ?? "nothing"}`);
      }
    // One behind another: now and then you have to go round.
    expect(missed.length / all < 0.05 ? [] : missed).toEqual([]);
  });

  test("nobody is where nobody can reach", () => {
    const { bounds: b } = room;
    const spots: Spot[] = [];
    for (let x = b.x0; x < b.x1; x += 0.15)
      for (let z = b.z0; z < b.z1; z += 0.15)
        if (canStand(room, { x, z }) && wayTo(room, room.stops[0], { x, z }))
          spots.push({ x, z });
    const kind = names[0];
    const lost: string[] = [];
    for (const on of room.shelves)
      for (let x = on.x0 + 0.05; x < on.x1; x += 0.15)
        for (let z = on.z0 + 0.05; z < on.z1; z += 0.15) {
          const pose = { x, y: on.y, z, turn: 0, on: on.id };
          if (!isFree(room, [], kind, pose)) continue;
          const arm = armTo(room, pose);
          const isReached = spots.some(
            (at) =>
              Math.hypot(at.x - x, at.z - z) < arm &&
              shownFrom(room, { ...at, y: 1.1 }, kind, pose) > 0.1
          );
          if (!isReached) lost.push(`${on.id} ${x.toFixed(2)} ${z.toFixed(2)}`);
        }
    expect(lost).toEqual([]);
  });
});
