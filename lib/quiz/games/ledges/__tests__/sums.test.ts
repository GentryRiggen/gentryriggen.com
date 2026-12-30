import { choicesFor } from "../choices";
import { LADDER, rungOf, sumOf, TOP_RUNG, written, type Sum } from "../facts";
import { seeded } from "../testing/bot";

const random = seeded(7);
const ALL = LADDER.flatMap(({ ids }) => ids);
const worked = ({ a, op, b }: Sum) =>
  ({ "+": a + b, "−": a - b, "×": a * b, "÷": a / b })[op];
const many = (id: string) =>
  Array.from({ length: 40 }, () => sumOf(id, random));

describe("the sums", () => {
  it("are all true, and nothing a child of nine couldn’t be asked", () => {
    for (const id of ALL) {
      for (const sum of many(id)) {
        expect([id, worked(sum)]).toEqual([id, sum.total]);
        expect(sum.answer).toBe(sum.isGap ? sum.b : sum.total);
        expect(Number.isInteger(sum.answer) && sum.answer > 0).toBe(true);
        expect(Math.max(sum.a, sum.b, sum.total)).toBeLessThanOrEqual(100);
        expect(rungOf(id)).toBe(sum.rung);
      }
    }
  });

  it("go up a ladder with nothing on it twice", () => {
    expect(new Set(ALL).size).toBe(ALL.length);
    expect(TOP_RUNG).toBe(12);
    for (const { ids } of LADDER) expect(ids.length).toBeGreaterThanOrEqual(9);
  });

  it("are asked either way round, and big ones with other tens", () => {
    expect(new Set(many("+3,4").map(written))).toEqual(
      new Set(["3 + 4 = 7", "4 + 3 = 7"])
    );
    expect(new Set(many("p7,8").map(written)).size).toBeGreaterThan(8);
  });

  it("carry a ten only on the rung for that", () => {
    const carries = (id: string) =>
      many(id).some(({ a, op, b }) =>
        op === "+" ? (a % 10) + (b % 10) >= 10 : a % 10 < b % 10
      );
    expect(LADDER[5].ids.some(carries)).toBe(false);
    expect(LADDER[6].ids.every(carries)).toBe(true);
  });
});

describe("the three ledges", () => {
  it("carry the right answer where it was put, and two others", () => {
    for (const id of ALL) {
      many(id).forEach((sum, i) => {
        const choices = choicesFor(sum, i % 3, random);
        expect(choices).toHaveLength(3);
        expect(new Set(choices).size).toBe(3);
        expect(choices[i % 3]).toBe(sum.answer);
        expect(choices.every((n) => Number.isInteger(n) && n > 0)).toBe(true);
      });
    }
  });

  it("don’t give it away by its size", () => {
    const places = [0, 0, 0];
    let asked = 0;
    for (const id of ALL) {
      for (const sum of many(id)) {
        // Nothing is smaller than 1.
        if (sum.answer < 3) continue;
        const choices = choicesFor(sum, 0, random);
        places[choices.filter((n) => n < sum.answer).length] += 1;
        asked += 1;
      }
    }
    for (const n of places)
      expect(Math.abs(n / asked - 1 / 3)).toBeLessThan(0.05);
  });

  it("are wrong the way children are", () => {
    const wrongFor = (id: string, sum = sumOf(id, random)) => ({
      sum,
      wrong: new Set(
        Array.from({ length: 200 }, () =>
          choicesFor(sum, 0, random).slice(1)
        ).flat()
      ),
    });
    // The fact next door, and adding instead.
    const times = wrongFor("×6,7");
    for (const near of [36, 35, 48, 49, 13])
      expect(times.wrong).toContain(near);
    // The ten that was carried, forgotten.
    const big = wrongFor("p7,8");
    expect(big.wrong).toContain(big.sum.answer - 10);
    // 43 − 28 as 25: the smaller digit from the bigger one.
    const { sum, wrong } = wrongFor("t3,8");
    const tens = Math.floor(sum.a / 10) - Math.floor(sum.b / 10);
    expect(wrong).toContain(tens * 10 + 5);
    // One off.
    expect(wrongFor("+3,4").wrong).toContain(8);
  });
});
