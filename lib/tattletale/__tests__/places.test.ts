import { deal, dealPocket } from "../deal";
import { judge } from "../eye";
import { HOUSE_IDS, HOUSES } from "../house";
import { GRANS_HOUSE } from "../house/gran";
import { roomAt } from "../house/space";
import { KIND_IDS, KINDS, kindsIn, suits } from "../kinds";
import { newMemory } from "../memory";
import { newRound } from "../round";
import { seatAt } from "../seat";
import { isClever, isNatural, nooksFor } from "../testing/bots";
import type { House, KindId, Thing } from "../types";

const house = GRANS_HOUSE;
const each = HOUSE_IDS.map((id) => [id, HOUSES[id]] as [string, House]);
const seat = (kind: KindId, f: number, x: number, y = 0.1, at = house) =>
  seatAt(at, kind, f, x, y);
const look = (kind: KindId, f: number, x: number, y = 0.1, all: Thing[] = []) =>
  judge(house, all, { kind, ...seat(kind, f, x, y) });

test.each(each)(
  "%s: every thing has good places in every deal, in more than one room",
  (_, house) => {
    for (let seed = 1; seed < 25; seed += 1) {
      const r = newRound(house, 1, seed * 77, newMemory());
      for (const kind of kindsIn(house)) {
        const good = nooksFor(house, r.things, kind).filter((n) =>
          isNatural(r, n)
        );
        expect(good.length).toBeGreaterThanOrEqual(3);
        const rooms = new Set(good.map((n) => roomAt(house, n.seat).id));
        expect(rooms.size).toBeGreaterThanOrEqual(2);
        // Behind something, or among its own.
        expect(good.some((n) => isClever(r, n))).toBe(true);
      }
    }
  }
);

test.each(each)("%s: no one place is good for everything", (_, house) => {
  const r = newRound(house, 1, 9, newMemory());
  const by = new Map<string, Set<KindId>>();
  for (const kind of kindsIn(house))
    for (const n of nooksFor(house, r.things, kind))
      if (isNatural(r, n)) {
        const at = `${n.seat.f}:${Math.round(n.seat.x)}`;
        by.set(at, (by.get(at) ?? new Set()).add(kind));
      }
  for (const kinds of by.values())
    expect(kinds.size).toBeLessThan(kindsIn(house).length * 0.8);
});

test.each(each)(
  "%s: what Gran owns hardly ever looks odd where it stands",
  (_, house) => {
    let odd = 0;
    let all = 0;
    for (let seed = 0; seed < 60; seed += 1) {
      const things = deal(house, { s: seed });
      for (const t of things) {
        all += 1;
        const j = judge(house, things, t);
        expect(j.isWrong).toBe(false);
        if (j.odd) odd += 1;
      }
    }
    expect(odd / all).toBeLessThan(0.04);
  }
);

test("she judges by plain rules", () => {
  // A teapot goes on the table, and not under your feet.
  expect(look("teapot", 0, 5.2, 0.8)).toMatchObject({ odd: null, score: 0 });
  expect(look("teapot", 0, 7, 0.1).odd).toBe("floor");
  // In the doorway, or at the foot of the stairs.
  expect(look("hatstand", 0, 8).odd).toBe("way");
  expect(look("hatstand", 0, 9.1).odd).toBe("way");
  // All alone in the middle, until something stands beside it.
  const x = 7.3;
  expect(look("plant", 1, x).odd).toBe("alone");
  const beside = { kind: "lamp", f: 1, x: x + 0.5, isUp: false, spot: null };
  expect(look("plant", 1, x, 0.1, [beside as Thing]).odd).toBeNull();
  // The wrong room is wrong, however neatly it stands.
  for (const kind of KIND_IDS)
    for (const room of house.rooms)
      expect(look(kind, room.f, (room.x0 + room.x1) / 2).isWrong).toBe(
        !suits(kind, room.id)
      );
});

test("high up is on the table, and low down is under it", () => {
  expect(seat("duck", 0, 5.2, 0.8)).toMatchObject({ isUp: true, spot: null });
  expect(seat("bin", 0, 5.2, 0.1)).toMatchObject({
    isUp: false,
    spot: "kitchen-table",
  });
  // Too big to go under it, so it stands before it.
  expect(seat("cello", 0, 5.2, 0.1)).toMatchObject({ isUp: false, spot: null });
  // Some of it always shows.
  for (const kind of KIND_IDS)
    for (const s of house.spots.filter((o) => o.isSide)) {
      const at = seat(kind, s.f, s.x + 0.1, 0.6);
      if (at.spot !== s.id || at.isUp) continue;
      const shows = Math.max(
        at.x + KINDS[kind].half - (s.x + s.half),
        s.x - s.half - (at.x - KINDS[kind].half)
      );
      expect(shows).toBeGreaterThan(0.05);
    }
});

test.each(each)(
  "%s: ten things a round: some of each size, and not last round's",
  (_, house) => {
    let last: KindId[] = [];
    for (let seed = 0; seed < 200; seed += 1) {
      const hand = dealPocket(house, { s: seed }, last).map((o) => o.kind);
      expect(new Set(hand).size).toBe(10);
      for (const size of ["small", "middle", "big"] as const)
        expect(
          hand.filter((k) => KINDS[k].size === size).length
        ).toBeGreaterThanOrEqual(3);
      expect(hand.filter((k) => last.includes(k)).length).toBeLessThanOrEqual(
        6
      );
      last = hand;
    }
  }
);
