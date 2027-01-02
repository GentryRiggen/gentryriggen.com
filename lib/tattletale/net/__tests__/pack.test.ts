import { next, type Rng } from "../../rng";
import { diff, heard, inputsOf, patched, runsOf, slim } from "../pack";
import type { Json } from "../types";

const r: Rng = { s: 7 };
const roll = (n: number) => Math.floor(next(r) * n);

function some(depth: number): Json {
  const kind = roll(depth > 0 ? 7 : 4);
  if (kind === 0) return null;
  if (kind === 1) return roll(2) === 1;
  if (kind === 2) return roll(4);
  if (kind === 3) return ["a", "", "__proto__"][roll(3)];
  if (kind === 4) return Array.from({ length: roll(4) }, () => some(depth - 1));
  return Object.fromEntries(
    ["x", "y", "0", "toString"]
      .filter(() => roll(2))
      .map((k) => [k, some(depth - 1)])
  );
}

it("says the difference between any two things, over a wire", () => {
  for (let i = 0; i < 4000; i += 1) {
    const [a, b] = [some(3), some(3)];
    const d = diff(a, b);
    const sent = d === undefined ? undefined : JSON.parse(JSON.stringify(d));
    expect(patched(a, sent)).toEqual(b);
  }
});

it("says next to nothing when next to nothing changed", () => {
  const room = {
    things: Array.from({ length: 30 }, (_, id) => ({ id, x: id, z: 2 })),
  };
  const moved = slim(room);
  moved.things[4].x = 9;
  expect(diff(room, slim(room))).toBeUndefined();
  expect(JSON.stringify(diff(room, moved))).toBe('{"things":{"4":{"x":[9]}}}');
});

it("refuses what it couldn't have said itself", () => {
  const evil = JSON.parse('{"__proto__":{"isAdmin":[true]}}') as Json;
  for (const by of [evil, [1, 2], { a: { b: [1] } }, 5, null])
    expect(() => patched({ a: 1 }, by)).toThrow();
  expect(() => patched([1], { 7: [1] })).toThrow();
  expect(() => patched([1], { length: [99999999] })).toThrow();
  expect(({} as { isAdmin?: boolean }).isAdmin).toBeUndefined();
});

it("counts what was done again and again, and never more than it may", () => {
  const inputs: Json[] = [{ f: 1 }, { f: 1 }, { f: 0 }, { f: 1 }];
  expect(runsOf(inputs)).toEqual([
    [2, { f: 1 }],
    [1, { f: 0 }],
    [1, { f: 1 }],
  ]);
  expect(inputsOf(runsOf(inputs), 99)).toEqual(inputs);
  expect(inputsOf([[1e9, 1]], 60)).toHaveLength(60);
  for (const junk of [null, 5, [5], [[0.5, 1]], [["a", 1]], [[-3, 1]]])
    expect(inputsOf(junk, 60)).toEqual([]);
});

it("hears words and nothing else", () => {
  expect(heard('{"t":"hi"}')).toEqual({ t: "hi" });
  for (const junk of ["", "{", "5", "null", "[1]", '"hi"'])
    expect(heard(junk)).toBeNull();
});
