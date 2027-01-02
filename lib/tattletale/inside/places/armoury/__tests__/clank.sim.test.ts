import { CAREFUL, CARELESS, play, SILLY, type Hands } from "../testing";

const N = Number(process.env.ROUNDS ?? 9);
function many(hands: Hands, level: number) {
  const all = Array.from({ length: N }, (_, i) => play(40 + i, hands, level));
  const mean = (of: (t: (typeof all)[number]) => number) =>
    Math.round((all.reduce((a, t) => a + of(t), 0) / N) * 100) / 100;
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
