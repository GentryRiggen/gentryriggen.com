import { deal } from "../deal";
import { GRANS_HOUSE } from "../house/gran";
import { roomAt, route, TIPTOE } from "../house/space";
import { KIND_IDS, KINDS, suits } from "../kinds";
import { learn, newMemory } from "../memory";
import { newRound, step } from "../round";
import { marksOf, tell } from "../story";
import { play, swapper, tidy } from "../testing/bots";
import type { Command, KindId, Round } from "../types";

const open = (night = 2, seed = 5) =>
  newRound(GRANS_HOUSE, night, seed, newMemory());

function run(r: Round, secs: number, ...first: Command[]): Round {
  step(r, first);
  for (let i = 0; i < secs * 30; i += 1) step(r);
  return r;
}

test("every thing there is stands somewhere it belongs, in every deal", () => {
  for (let seed = 0; seed < 60; seed += 1) {
    const things = deal(GRANS_HOUSE, { s: seed });
    for (const kind of KIND_IDS)
      expect(things.some((t) => t.kind === kind)).toBe(true);
    for (const t of things)
      expect(suits(t.kind, roomAt(GRANS_HOUSE, t).id)).toBe(true);
  }
});

test("nothing a child shouldn't climb into can be copied or hidden in", () => {
  const no =
    /fridge|freezer|oven|washer|washing|dryer|chest|trunk|chute|dumb|window|roof|balcony|bag|rug/i;
  for (const k of KIND_IDS) expect(k).not.toMatch(no);
  for (const s of GRANS_HOUSE.spots)
    expect(`${s.id} ${s.kind}`).not.toMatch(no);
  for (const l of GRANS_HOUSE.links)
    expect(`${l.id} ${l.kind}`).not.toMatch(no);
});

test("every room can be left two ways", () => {
  const from = { f: 2, x: 4, link: null, t: 0, face: 1 as const };
  for (const shut of GRANS_HOUSE.links.filter((l) => l.kind !== "secret"))
    for (const room of GRANS_HOUSE.rooms)
      expect(
        route(
          GRANS_HOUSE,
          from,
          { f: room.f, x: (room.x0 + room.x1) / 2 },
          (l) => l !== shut && l.kind !== "secret",
          TIPTOE
        )
      ).not.toBeNull();
});

test("a tap on a thing walks over and becomes it", () => {
  const r = open();
  const t = r.things.find((o) => o.kind === "pumpkin")!;
  run(r, 14, { do: "become", key: t.key, isRun: false });
  expect(r.kid.as).toBe("pumpkin");
  expect(roomAt(r.house, r.kid.at).id).toBe(roomAt(r.house, t).id);
  run(r, 1, { do: "self" });
  expect(r.kid.as).toBeNull();
});

test("running leaves doors open and prints behind; tiptoe does neither", () => {
  for (const isRun of [true, false]) {
    const r = run(open(), 12, { do: "go", f: 0, x: 1.2, isRun });
    expect(r.doors.filter((d) => d.isOpen).length).toBe(isRun ? 2 : 0);
    expect(r.prints.length > 0).toBe(isRun);
  }
});

test("shoving a lamp pulls its plug", () => {
  const r = open();
  const lamp = r.things.find((t) => t.kind === "lamp")!;
  run(r, 20, { do: "shove", key: lamp.key, x: lamp.x + (lamp.x > 9 ? -1 : 1) });
  expect(lamp.isLit).toBe(false);
  expect(lamp.isTouched).toBe(true);
});

/** What stands nearest to where you start. */
const near = (r: Round) =>
  r.things
    .filter((t) => t.f === 0)
    .sort((a, b) => Math.abs(a.x - 9.4) - Math.abs(b.x - 9.4))[0];

test("she skips a few once you are hidden and still", () => {
  const a = open();
  run(a, 13, { do: "become", key: near(a).key, isRun: false });
  expect(a.phase).toBe("hunt");
  expect(run(open(), 13).phase).toBe("count");
});

test("a giggle held in costs breath, and one let out brings her", () => {
  let out = 0;
  for (let seed = 0; seed < 30; seed += 1) {
    const r = open(6, seed);
    step(r, [{ do: "become", key: near(r).key, isRun: false }]);
    while (r.phase !== "over") step(r);
    if (r.log.some((l) => l.event.is === "giggle")) out += 1;
  }
  expect(out).toBeGreaterThan(3);
});

test("home counts once the clock is lit, and not before", () => {
  const r = open(1, 8);
  run(r, 3, { do: "go", f: 0, x: 11, isRun: false });
  const t = r.things.find((o) => o.kind === "broom")!;
  step(r, [{ do: "become", key: t.key, isRun: false }]);
  while (!r.isClockLit && r.phase !== "over") step(r);
  expect(r.phase).toBe("hunt");
  step(r, [{ do: "home", isRun: true }]);
  while (r.phase !== "over") step(r);
  expect(["home", "caught"]).toContain(r.ending);
});

test("the same guise again and again is remembered, then fades", () => {
  let memory = newMemory();
  for (let n = 0; n < 3; n += 1)
    memory = learn(play(swapper("chair"), 3, n + 1, memory));
  expect(memory.been.chair).toBeGreaterThan(1.3);
  for (let n = 0; n < 5; n += 1)
    memory = learn(play(swapper("teapot"), 3, n + 1, memory));
  expect(memory.been.chair ?? 0).toBeLessThan(0.4);
});

test("the house always has something to tell, four things at most", () => {
  const seen = new Set<string>();
  for (let seed = 0; seed < 40; seed += 1)
    for (const bot of [tidy, swapper()]) {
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
