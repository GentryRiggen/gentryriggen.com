import { newSessionOf } from "../session";
import { FILLS_IN } from "../tank";
import { HAD, madeUp } from "./fixtures";
import { CELL, indexAt } from "../grid";
import { VALLEYS } from "../valleys";
import { Player, playIn } from "./player";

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

test("a full tank comes as a wide wall, and never as a spike", () => {
  const p = playIn("creek").wait(FILLS_IN + 1);
  const { x, z } = VALLEYS.creek.gate;
  const { water } = p.s.field;
  p.pull(2);
  let deepest = 0;
  let widest = 0;
  for (let i = 0; i < 16; i++) {
    p.wait(0.25);
    let wide = 0;
    for (let row = -2; row < 14; row += 0.5) {
      let cells = 0;
      for (let off = -10; off <= 10; off += 0.5) {
        const deep = water[indexAt(x + off, z + row)];
        deepest = Math.max(deepest, deep);
        if (deep > 2) cells++;
      }
      wide = Math.max(wide, cells * CELL);
    }
    widest = Math.max(widest, wide);
  }
  expect(deepest).toBeLessThan(7.5);
  expect(deepest).toBeGreaterThan(3.5);
  expect(widest).toBeGreaterThan(9);
});

test("flood after flood, the valley keeps its shape", () => {
  const p = playIn("creek");
  const { ground, first } = p.s.field;
  for (let n = 0; n < 5; n++)
    p.pull(0)
      .wait(FILLS_IN + 1)
      .pull(2)
      .wait(10);
  let most = 0;
  for (let i = 0; i < ground.length; i++)
    most = Math.max(most, first[i] - ground[i]);
  expect(most).toBeLessThan(2.1);
});
