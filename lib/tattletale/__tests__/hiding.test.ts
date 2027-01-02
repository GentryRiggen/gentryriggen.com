import { GRANS_HOUSE } from "../house/gran";
import { roomAt } from "../house/space";
import { learn, newMemory } from "../memory";
import { hearTitter } from "../gran/act";
import { newQuiet } from "../quiet";
import { newRound, step } from "../round";
import { hider, play } from "../testing/bots";
import { SPOT_NAMES } from "../voice/script";

const house = GRANS_HOUSE;

test("just hiding: nothing to be, and nothing she says she counted", () => {
  const r = newRound(house, 6, 4, newMemory(), "hiding");
  expect(r.pocket).toEqual([]);
  expect(r.gran.mind.counted).toEqual([]);
  // Asking for a thing anyhow does nothing.
  step(r, [{ do: "be", kind: "lamp" }]);
  for (let i = 0; i < 90; i += 1) step(r, []);
  expect(r.kid.as).toBeNull();
});

test("the next normal round still remembers what you had before it", () => {
  const memory = { ...newMemory(), pocket: ["lamp" as const] };
  const r = play(hider, 1, 5, memory, "hiding");
  expect(learn(r).pocket).toEqual(["lamp"]);
});

test("places in every room but one or two, and each has its name", () => {
  const rooms = new Set(house.spots.map((s) => roomAt(house, s).id));
  expect(rooms.size).toBeGreaterThanOrEqual(house.rooms.length - 1);
  for (const s of house.spots) expect(SPOT_NAMES[s.kind]).toBeTruthy();
});

test("no two places in front of one another, and none in a doorway", () => {
  for (const a of house.spots) {
    for (const d of house.doors)
      if (d.f === a.f) expect(Math.abs(d.x - a.x)).toBeGreaterThan(a.half);
    for (const b of house.spots)
      if (a !== b && a.f === b.f)
        expect(Math.abs(a.x - b.x)).toBeGreaterThan(Math.max(a.half, b.half));
  }
});

test("she looks behind more than one of them, and not always the same", () => {
  const looked = new Set<string>();
  for (let seed = 1; seed < 40; seed += 1) {
    const r = play(hider, 4, seed * 31, newMemory(), "hiding");
    for (const { event } of r.log)
      if (event.is === "check") looked.add(event.spot);
  }
  expect(looked.size).toBeGreaterThanOrEqual(6);
});

test("a titter never calls her off a place she is looking behind", () => {
  const r = newRound(house, 6, 4, newMemory(), "hiding");
  const spot = house.spots[0];
  r.kid.at = { ...r.kid.at, f: spot.f, x: spot.x };
  r.gran.at = { ...r.gran.at, f: spot.f, x: spot.x + 1 };
  const goes = { go: "spot" as const, spot: spot.id, at: spot };
  r.gran.doing = { do: "go", legs: [], intent: goes };
  hearTitter(r, () => {});
  expect(r.gran.doing.do).toBe("go");
});

test("back from a pause, the small game waits for your finger", () => {
  const r = newRound(house, 6, 4, newMemory(), "hiding");
  r.kid.spot = house.spots[0].id;
  r.kid.quiet = newQuiet(r.kid.luck, null, 0.5);
  step(r, [{ do: "hold", isOn: false, isAway: true }]);
  const { t: was } = r.kid.quiet;
  for (let i = 0; i < 10; i += 1) step(r, []);
  expect(r.kid.quiet?.t ?? was).toBe(was);
  expect(r.kid.slips).toBe(0);
});
