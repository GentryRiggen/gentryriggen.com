import { CAREFUL, CARELESS, play, SILLY, type Hands } from "../testing";

const N = Number(process.env.ROUNDS ?? 9);
function many(hands: Hands, level: number, n = N) {
  const all = Array.from({ length: n }, (_, i) => play(40 + i, hands, level));
  const mean = (of: (t: (typeof all)[number]) => number) =>
    Math.round((all.reduce((a, t) => a + of(t), 0) / n) * 100) / 100;
  return {
    found: mean((t) => (t.isFound ? 1 : 0)),
    secs: mean((t) => t.secs),
    wrong: mean((t) => t.wrong),
    rows: mean((t) => t.rows),
    salutes: mean((t) => t.salutes),
    out: mean((t) => t.out),
  };
}

test("a steady hand gets away with it far more often than a quick one", () => {
  const said = [0, 3].map((level) => ({
    level,
    careful: many(CAREFUL, level),
    careless: many(CARELESS, level),
    silly: many(SILLY, level),
  }));
  if (process.env.ROUNDS) console.log(JSON.stringify(said, null, 1));
  for (const { careful, careless, silly } of said) {
    expect(careful.found).toBeLessThan(0.35);
    expect(careless.found).toBeGreaterThan(careful.found + 0.25);
    expect(silly.found).toBeGreaterThan(0.8);
  }
});

test("once you are good, even a steady hand is caught now and then", () => {
  for (const level of [2, 3]) {
    const { found } = many(CAREFUL, level, 30);
    expect(found).toBeGreaterThanOrEqual(0.06);
    expect(found).toBeLessThanOrEqual(0.4);
  }
  expect(many(CAREFUL, 0, 12).found).toBe(0);
});
