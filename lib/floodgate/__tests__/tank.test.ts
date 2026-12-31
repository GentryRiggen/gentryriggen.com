import { newSessionOf } from "../session";
import { FILLS_IN } from "../tank";
import { HAD, madeUp } from "./fixtures";
import { Player } from "./player";

const open = () => new Player(newSessionOf(madeUp(), "play", HAD));

test("shut, it fills, and says once that it is full", () => {
  const p = open().wait(FILLS_IN / 2);
  expect(p.s.tank).toBeCloseTo(0.5, 1);
  p.wait(FILLS_IN);
  expect(p.s.tank).toBe(1);
  expect(p.count("tank-full")).toBe(1);
  p.pull(1).wait(2);
  expect(p.s.tank).toBeLessThan(0.95);
  // A river lets it down quietly.
  expect(p.count("surge")).toBe(0);
  p.wait(15);
  expect(p.s.tank).toBe(0);
});

test("a flood with an empty tank is no wave", () => {
  const p = open().pull(1).wait(1).pull(2).wait(2);
  expect(p.count("surge")).toBe(0);
  expect(p.s.surge).toBe(0);
});

test("the more there is in it the higher the wave, and then it is a flood", () => {
  const most = (filled: number) => {
    const p = open().wait(filled);
    p.pull(2);
    let much = 0;
    for (let i = 0; i < 20; i++) {
      p.wait(0.5);
      much = Math.max(
        much,
        p.s.field.water.reduce((a, b) => a + b, 0)
      );
    }
    expect(p.s.tank).toBe(0);
    expect(p.s.surge).toBe(0);
    return much;
  };
  const [none, half, full] = [0, FILLS_IN / 2, FILLS_IN].map(most);
  expect(half).toBeGreaterThan(none * 1.3);
  expect(full).toBeGreaterThan(half * 1.3);
});

test("shut again halfway, what is left stays behind the gate", () => {
  const p = open().wait(FILLS_IN + 1);
  p.pull(2).wait(1.5);
  expect(p.count("surge")).toBe(1);
  expect(p.s.surge).toBeGreaterThan(0.3);
  p.pull(0).wait(0.5);
  expect(p.s.surge).toBe(0);
  expect(p.s.tank).toBeGreaterThan(0.3);
});
