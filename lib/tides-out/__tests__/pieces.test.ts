import {
  EARNED_CARS,
  FREE_CARS,
  PRIZE_CARS,
  REAL_CARS,
  SILLY_CARS,
  anyCar,
} from "../looks";
import { CAR_IDS } from "../cars";
import {
  ALL_PIECES,
  cleanPieces,
  isEarned,
  joinPieces,
  PIECES,
  piecesOf,
  withPiece,
} from "../far/pieces";
import { FAR, FAR_IDS } from "../far/places";
import { dice } from "../math";
import { makeOpen } from "../open";
import { joinProgress, newProgress, statsOf } from "../progress";
import { middleOf, regionAt } from "../regions";
import { parseSave, saveText } from "../save";
import { newSession, stepSession } from "../session";
import { driveAt } from "../session";

const world = makeOpen(0.31);
const { pieces } = world.open!;

test("every car is on one shelf, and only the ones to find or win are kept back", () => {
  expect(
    [...REAL_CARS, ...SILLY_CARS, ...EARNED_CARS, ...PRIZE_CARS].sort()
  ).toEqual([...CAR_IDS].sort());
  expect(FAR_IDS.map((id) => FAR[id].car).sort()).toEqual(
    [...EARNED_CARS].sort()
  );
  const roll = dice(0.4);
  for (let i = 0; i < 400; i += 1) expect(FREE_CARS).toContain(anyCar(roll));
});

test("five pieces of each lie in its own place, where a car can go", () => {
  for (const seed of [0.31, 0.07, 0.77]) {
    const w = seed === 0.31 ? world : makeOpen(seed);
    const all = w.open!.pieces;
    expect(all).toHaveLength(PIECES * FAR_IDS.length);
    for (const p of all) {
      expect(regionAt(p.x, p.z)).toBe(p.place);
      expect(FAR[p.place].car).toBe(p.car);
      expect(
        w
          .solidsNear(p.x, p.z)
          .every((s) => Math.hypot(s.x - p.x, s.z - p.z) > s.r + 5)
      ).toBe(true);
      const m = middleOf(p.place);
      expect(Math.hypot(p.x - m.x, p.z - m.z)).toBeLessThan(520);
    }
  }
});

test("driven into, each is told once; with all five the car is hers", () => {
  const s = newSession(world, statsOf(newProgress()), 0.4, []);
  let got = {};
  for (const [k, p] of pieces.filter((x) => x.car === "nugget").entries()) {
    expect(isEarned(got, "nugget")).toBe(false);
    s.drive = driveAt(world, { x: p.x - 4, z: p.z, yaw: 0 });
    const told = [0, 1, 2, 3, 4, 5]
      .flatMap(() => stepSession(s, { yaw: 0, gas: 1, isTurbo: false }))
      .filter((e) => e.kind === "piece");
    expect(told).toEqual([
      { kind: "piece", car: "nugget", i: p.i, x: p.x, z: p.z },
    ]);
    got = withPiece(got, "nugget", p.i);
    expect(piecesOf(got, "nugget")).toBe(k + 1);
  }
  expect(isEarned(got, "nugget")).toBe(true);
  expect(isEarned(got, "kingcrab")).toBe(false);
  expect(isEarned(got, "buggy")).toBe(true);
});

test("two devices' pieces add up, and nonsense is left out", () => {
  expect(joinPieces({ nugget: 0b10011 }, { nugget: 0b1100 })).toEqual({
    nugget: ALL_PIECES,
  });
  expect(
    cleanPieces({ nugget: 99, kingcrab: "x", buggy: 3, chariot: -1 })
  ).toEqual({ nugget: 99 & ALL_PIECES });
  const a = { ...newProgress(), pieces: { chariot: 1 } };
  const b = { ...newProgress(), pieces: { chariot: 2, jumpjet: 4 } };
  expect(joinProgress(a, b).pieces).toEqual({ chariot: 3, jumpjet: 4 });
});

test("a save keeps them; an old one has none; nobody drives one unearned", () => {
  const p = { ...newProgress(), pieces: { jumpjet: ALL_PIECES, chariot: 5 } };
  const back = parseSave(saveText({ ...p, car: "jumpjet" }))!;
  expect(back.pieces).toEqual(p.pieces);
  expect(back.car).toBe("jumpjet");
  expect(parseSave(saveText({ ...p, car: "chariot" }))!.car).toBe("buggy");
  expect(parseSave('{"schema":4,"car":"taxi"}')).toMatchObject({
    car: "taxi",
    pieces: {},
  });
});
