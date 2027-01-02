import { begin, play, PLACES } from "../testing";

const many = (place: string, n: number) => {
  const all = Array.from({ length: n }, (_, i) => play(begin(place, 100 + i)));
  const found = all.filter((a) => a.isFound);
  return {
    place,
    found: found.length / n,
    secs: found.map((f) => f.secs).sort((a, b) => a - b)[found.length >> 1],
    looks: all.reduce((a, b) => a + b.looks, 0) / n,
  };
};

test("the better you hide, the seldomer she finds you", () => {
  const n = Number(process.env.ROUNDS ?? 6);
  const all = Object.keys(PLACES).map((p) => many(p, n));
  if (process.env.ROUNDS) console.log(JSON.stringify(all, null, 1));
  const [awful, silly, soso, , clever, plant] = all;
  expect(awful.found).toBeGreaterThan(0.85);
  expect(awful.secs).toBeLessThan(30);
  expect(silly.found).toBeGreaterThan(0.7);
  expect(soso.found).toBeGreaterThan(clever.found);
  expect(clever.found).toBeLessThan(0.4);
  expect(plant.found).toBeLessThan(0.4);
});
