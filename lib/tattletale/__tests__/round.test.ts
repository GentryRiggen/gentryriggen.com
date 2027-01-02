import { deal } from "../deal";
import { HOUSE_IDS, HOUSES } from "../house";
import { GRANS_HOUSE } from "../house/gran";
import { roomAt, route, TIPTOE } from "../house/space";
import { KIND_IDS, KINDS, kindsIn, suits } from "../kinds";
import { learn, newMemory } from "../memory";
import { newRound, step } from "../round";
import { looksLike, seesKid } from "../gran/view";
import { marksOf, tell } from "../story";
import {
  clever,
  dumper,
  giggler,
  hider,
  isNatural,
  nooksFor,
  play,
  swapper,
} from "../testing/bots";
import type { Command, KindId, Link, Round } from "../types";

const open = (night = 2, seed = 5) =>
  newRound(GRANS_HOUSE, night, seed, newMemory());

function run(r: Round, secs: number, ...first: Command[]): Round {
  step(r, first);
  for (let i = 0; i < secs * 30; i += 1) step(r);
  return r;
}

test.each(HOUSE_IDS)(
  "%s: every thing there is stands somewhere it belongs, in every deal",
  (id) => {
    const house = HOUSES[id];
    for (let seed = 0; seed < 60; seed += 1) {
      const things = deal(house, { s: seed });
      for (const kind of kindsIn(house))
        expect(things.some((t) => t.kind === kind)).toBe(true);
      for (const t of things)
        expect(suits(t.kind, roomAt(house, t).id)).toBe(true);
    }
  }
);

test("nothing a child shouldn't climb into can be copied or hidden in", () => {
  const no =
    /fridge|freezer|oven|washer|washing|dryer|locker|hatch|lifeboat|porthole|rail|engine|chest|trunk|chute|dumb|window|roof|balcony|bag|rug/i;
  for (const k of KIND_IDS) expect(k).not.toMatch(no);
  for (const { spots, links } of Object.values(HOUSES))
    for (const o of [...spots, ...links])
      expect(`${o.id} ${o.kind}`).not.toMatch(no);
});

test.each(HOUSE_IDS)("%s: every room can be left two ways", (id) => {
  const house = HOUSES[id];
  const isOpen = (shut: unknown) => (l: Link) =>
    l !== shut && l.kind !== "secret";
  for (const shut of house.links.filter((l) => l.kind !== "secret"))
    for (const room of house.rooms) {
      const from = { f: room.f, x: (room.x0 + room.x1) / 2 };
      const at = { ...from, link: null, t: 0, face: 1 as const };
      const out = route(house, at, house.clock, isOpen(shut), TIPTOE);
      expect([shut.id, room.id, out !== null]).toEqual([
        shut.id,
        room.id,
        true,
      ]);
    }
});

/** Something in the pocket of that size. */
const has = (r: Round, size: string): KindId =>
  r.pocket.find((o) => KINDS[o.kind].size === size)!.kind;

test("you can be what is in your pocket, and nothing else", () => {
  const r = open();
  const not = KIND_IDS.find((k) => r.pocket.every((o) => o.kind !== k))!;
  run(r, 1, { do: "be", kind: not });
  expect(r.kid.as).toBeNull();
  const kind = has(r, "big");
  run(r, 1, { do: "be", kind });
  // Right where you stand.
  expect(r.kid.as).toBe(kind);
  expect(r.kid.at.x).toBeCloseTo(9.4, 0);
  run(r, 1, { do: "self" });
  expect(r.kid.as).toBeNull();
});

test("behind every cover there is room for you yourself", () => {
  for (const spot of GRANS_HOUSE.spots) {
    const r = open();
    r.toCount = 60;
    run(r, 20, { do: "hide", spot: spot.id });
    expect([r.kid.as, r.kid.spot]).toEqual([null, spot.id]);
    // She sees nobody there, and nothing that would say so.
    expect(seesKid(r)).toBe(false);
    expect(looksLike(r)).toHaveLength(r.things.length);
    run(r, 1, { do: "self" });
    expect(r.kid.spot).toBeNull();
  }
});

test("she looks behind things, and there you are; nothing is used up", () => {
  let found = 0;
  let clean = 0;
  for (let seed = 1; seed < 40; seed += 1) {
    const r = play(hider, 4, seed);
    if (r.foundBy === "spot") found += 1;
    if (!r.wasFound) clean += 1;
    expect(r.pocket.every((o) => !o.isUsed)).toBe(true);
    for (const b of tell(r)) expect(b.t).toBeLessThanOrEqual(r.tick / 30);
  }
  expect(found).toBeGreaterThan(5);
  expect(clean).toBeGreaterThan(8);
});

test("somewhere else is a walk, and small things go up on the table", () => {
  const r = open();
  const kind = has(r, "small");
  run(r, 9, { do: "be", kind, at: { f: 0, x: 5.3, y: 0.9 }, isRun: false });
  expect(r.kid.as).toBe(kind);
  expect(r.kid.isUp).toBe(true);
  expect(roomAt(r.house, r.kid.at).id).toBe("kitchen");
});

test("running leaves doors open and prints behind; tiptoe does neither", () => {
  for (const isRun of [true, false]) {
    const r = run(open(), 12, { do: "go", f: 0, x: 1.2, isRun });
    expect(r.doors.filter((d) => d.isOpen).length).toBe(isRun ? 2 : 0);
    expect(r.prints.length > 0).toBe(isRun);
  }
});

test("the real chair can go in the pantry, and you where it stood", () => {
  const r = open(1);
  const chair = r.things.find((t) => t.kind === "chair")!;
  const stood = { f: chair.f, x: chair.x };
  run(r, 14, { do: "lift", key: chair.key, isRun: true });
  expect(r.kid.carrying).toBe(chair.key);
  // In your arms it is nowhere that she could see it.
  expect(looksLike(r).some((t) => t.key === chair.key)).toBe(false);
  while (r.kid.at.f !== 0 || r.kid.carrying !== null) {
    expect(r.phase).not.toBe("over");
    step(
      r,
      r.kid.errand.do === "put" ? [] : [{ do: "put", f: 0, x: 2, y: 0.1 }]
    );
  }
  expect(roomAt(r.house, chair).id).toBe("pantry");
  // That it isn't in the pocket every time is the luck of the draw.
  r.pocket[0] = { kind: "chair", isUsed: false };
  const at = { ...stood, y: 0.1 };
  step(r, [{ do: "be", kind: "chair", at, isRun: true }]);
  while (!r.kid.as && r.phase !== "over") step(r);
  expect(r.kid.as).toBe("chair");
  expect(r.kid.at.f).toBe(stood.f);
  expect(r.kid.at.x).toBeCloseTo(stood.x, 1);
});

test("picking up a lamp pulls its plug; nothing is put in a doorway", () => {
  const r = open();
  const lamp = r.things.find((t) => t.kind === "lamp")!;
  run(r, 20, { do: "lift", key: lamp.key, isRun: true });
  expect(lamp.isLit).toBe(false);
  expect(lamp.isTouched).toBe(true);
  const door = r.house.doors.find((d) => d.f === lamp.f)!;
  run(r, 20, { do: "put", f: door.f, x: door.x, y: 0.1 });
  expect(r.kid.carrying).toBeNull();
  expect(Math.abs(lamp.x - door.x)).toBeGreaterThan(0.3);
});

test("with your arms full, being something puts it down first", () => {
  const r = open(1, 7);
  const [a] = r.things.filter((t) => t.f === 0);
  run(r, 10, { do: "lift", key: a.key, isRun: true });
  expect(r.kid.carrying).toBe(a.key);
  const kind = has(r, "big");
  run(r, 3, { do: "be", kind });
  expect(r.kid.carrying).toBeNull();
  expect(r.kid.as).toBe(kind);
});

test("you are quicker on the stairs than she is", () => {
  const r = open();
  step(r, [{ do: "go", f: 0, x: 0, isRun: false, link: "main" }]);
  let on = 0;
  for (let i = 0; i < 300 && (on === 0 || r.kid.at.link); i += 1) {
    step(r);
    if (r.kid.at.link) on += 1;
  }
  const { secs } = r.house.links.find((l) => l.id === "main")!;
  expect(r.kid.at.f).toBe(1);
  expect(on / 30).toBeLessThan(secs * 0.65);
});

/** The numbers over her head, one after the other. */
const numbers = (r: Round): number[] => {
  const seen = [Math.ceil(r.toCount)];
  while (r.phase === "count") {
    step(r);
    const n = Math.ceil(r.toCount);
    if (n > 0 && n !== seen.at(-1)) seen.push(n);
  }
  return seen;
};
const down = (from: number) => Array.from({ length: from }, (_, i) => from - i);

test("she counts every number, hidden or not", () => {
  expect(numbers(open(1))).toEqual(down(30));
  const a = open();
  run(a, 6, { do: "be", kind: has(a, "big") });
  expect(a.kid.as).not.toBeNull();
  expect(numbers(a)).toEqual(down(Math.ceil(a.night.count - 6)));
});

test("she counts faster when you ask, and still every number", () => {
  const plain = open();
  const r = open();
  run(r, 2);
  step(r, [{ do: "hurry", isOn: true }]);
  expect(r.events).toContainEqual({ is: "hurry" });
  const from = Math.ceil(r.toCount);
  expect(numbers(r)).toEqual(down(from));
  numbers(plain);
  expect(r.tick).toBeLessThan(plain.tick / 2);
});

test("she slows down again when you ask, and for the last five", () => {
  const r = open();
  step(r, [{ do: "hurry", isOn: true }]);
  run(r, 1);
  const at = r.toCount;
  step(r, [{ do: "hurry", isOn: false }]);
  run(r, 2);
  expect(at - r.toCount).toBeCloseTo(2, 0);
  step(r, [{ do: "hurry", isOn: true }]);
  while (r.toCount > 5) step(r);
  const began = r.tick;
  while (r.phase === "count") step(r);
  expect((r.tick - began) / 30).toBeGreaterThan(4.7);
  // Nor can the last five be hurried, or the next round begin that way.
  expect(r.isHurried).toBe(false);
  expect(open().isHurried).toBe(false);
});

test("a giggle held in costs breath, and one let out brings her", () => {
  let out = 0;
  for (let seed = 0; seed < 30; seed += 1) {
    const r = play(giggler, 6, seed);
    if (r.log.some((l) => l.event.is === "giggle")) out += 1;
  }
  expect(out).toBeGreaterThan(3);
});

test("home counts once the clock is lit, and not before", () => {
  const r = open(1, 8);
  run(r, 3, { do: "go", f: 0, x: 11, isRun: false });
  const n = r.pocket
    .flatMap((o) => nooksFor(r.house, r.things, o.kind))
    .find((o) => o.seat.f === 1 && o.seat.x > 13 && isNatural(r, o))!;
  step(r, [{ do: "be", kind: n.kind, at: { ...n.seat, y: n.y } }]);
  while (!r.isClockLit && r.phase !== "over") step(r);
  expect(r.phase).toBe("hunt");
  step(r, [{ do: "home", isRun: true }]);
  while (r.phase !== "over") step(r);
  expect(["home", "caught"]).toContain(r.ending);
});

test("found isn't over: that thing is used up, and there are nine more", () => {
  let again = 0;
  for (let seed = 1; seed < 30; seed += 1) {
    const r = play(dumper, 3, seed);
    expect(r.finds).toBeLessThanOrEqual(r.night.finds);
    expect(r.ending === "caught").toBe(r.finds === r.night.finds);
    const used = r.pocket.filter((o) => o.isUsed).length;
    expect(used).toBeLessThanOrEqual(r.finds);
    if (r.finds > 0 && r.ending !== "caught") again += 1;
  }
  expect(again).toBeGreaterThan(2);
});

test("where you were and what you were are remembered, then fade", () => {
  let memory = newMemory();
  const r = play(clever, 3, 1, memory);
  memory = learn(r);
  const [kind] = Object.keys(memory.been) as KindId[];
  const [nook] = Object.keys(memory.hid);
  expect(memory.been[kind]).toBe(1);
  expect(memory.hid[nook]).toBe(1);
  for (let n = 0; n < 4; n += 1) {
    const q = newRound(GRANS_HOUSE, 3, n + 2, memory);
    memory = learn(q);
  }
  expect(memory.been[kind]).toBeUndefined();
  expect(memory.hid[nook]).toBeUndefined();
});

test("the house always has something to tell, four things at most", () => {
  const seen = new Set<string>();
  for (let seed = 0; seed < 40; seed += 1)
    for (const bot of [clever, dumper, swapper()]) {
      const r = play(bot, 4, seed);
      const beats = tell(r);
      expect(beats.length).toBeLessThanOrEqual(4);
      if (r.wasFound)
        expect(beats.some((b) => b.verdict === "told")).toBe(true);
      for (const b of beats) {
        seen.add(b.verdict);
        expect(b.t).toBeLessThanOrEqual(r.tick / 30);
        if (b.thing) expect(KINDS[b.thing as KindId]).toBeDefined();
      }
      expect(marksOf(r).never).toBe(r.ending !== "caught" && !r.wasFound);
    }
  for (const v of ["told", "lied", "used"]) expect(seen).toContain(v);
});
