import { newMemory } from "../../memory";
import { GRANS_HOUSE } from "../../house/gran";
import { BOAT_NIGHTS, GRANS_NIGHTS } from "../../nights";
import { next } from "../../rng";
import { newRound, step } from "../../round";
import { type Call, Counting, GAP } from "../counting";
import { LINES, lineFor } from "../lines";
import { SCRIPT } from "../script";

const randomOf = (seed: number) => {
  const rng = { s: seed };
  return () => next(rng);
};

interface Said {
  call: Call;
  at: number;
}

/** A whole count, a number a second. */
function listen(from: number, seed: number): Said[] {
  const counting = new Counting(randomOf(seed));
  const said: Said[] = [];
  for (let t = 0; t < from; t += 1 / 30) {
    const call = counting.hear(Math.ceil(from - t), t);
    if (call !== null) said.push({ call, at: t });
  }
  return said;
}
const seeds = Array.from({ length: 40 }, (_, i) => i + 1);

describe("Gran, counting", () => {
  it("speaks seldom: an opening, a remark or two, and the last five", () => {
    for (const { count } of [...GRANS_NIGHTS, ...BOAT_NIGHTS])
      for (const seed of seeds) {
        const said = listen(count, seed);
        const words = said.filter(({ call }) => typeof call === "string");
        expect(words[0].call).toBe("hello");
        expect(words.length).toBeLessThanOrEqual(3);
        expect(said.slice(-5).map(({ call }) => call)).toEqual([5, 4, 3, 2, 1]);
        expect(said).toHaveLength(words.length + 5);
        for (let i = 1; i < words.length; i += 1)
          expect(words[i].at - words[i - 1].at).toBeGreaterThan(GAP - 0.1);
        // And quiet before she counts out loud.
        expect(said[words.length].at - words.at(-1)!.at).toBeGreaterThan(3.9);
      }
  });

  it("isn't the same every time", () => {
    const ways = new Set(
      seeds.map((seed) =>
        listen(30, seed)
          .map(({ at }) => at.toFixed(0))
          .join()
      )
    );
    expect(ways.size).toBeGreaterThanOrEqual(4);
  });

  it("has no time for remarks in a very short count", () => {
    expect(listen(3, 1).map(({ call }) => call)).toEqual([3, 2, 1]);
    expect(listen(7, 1).map(({ call }) => call)).toEqual([5, 4, 3, 2, 1]);
  });

  it("begins again with the next round", () => {
    const counting = new Counting(randomOf(1));
    expect(counting.hear(30, 0)).toBe("hello");
    expect(counting.hear(30, 0.1)).toBeNull();
    counting.open();
    expect(counting.hear(30, 0.2)).toBe("hello");
  });

  it("keeps her thoughts to herself while you hurry her", () => {
    const r = newRound(GRANS_HOUSE, 1, 1, newMemory());
    const counting = new Counting(randomOf(3));
    const said: Call[] = [];
    for (let t = 0; r.phase === "count"; t += 1 / 30) {
      const call = counting.hear(Math.ceil(r.toCount), t, r.isHurried);
      if (call !== null) said.push(call);
      step(r, t > 2 ? [{ do: "hurry", isOn: true }] : []);
    }
    expect(said).toEqual(["hello", 5, 4, 3, 2, 1]);
  });
});

describe("the lines", () => {
  it("counts out loud from five, and no remark has a number in it", () => {
    expect(Object.keys(LINES).filter((id) => id.startsWith("count-"))).toEqual([
      "count-1",
      "count-2",
      "count-3",
      "count-4",
      "count-5",
    ]);
    expect([...SCRIPT.aside, ...SCRIPT.hello].join(" ")).not.toMatch(
      /\b(one|two|three|four|five|six|seven|eight|nine|ten|\w+teen|\w+ty)\b/i
    );
  });

  it("calls you dear only now and then, and always has another way", () => {
    const isFond = (say: string) => /\b(dear|love|sweetie)\b/i.test(say);
    const hers = Object.values(LINES).filter(({ who }) => who === "gran");
    const fond = hers.filter(({ say }) => isFond(say));
    expect(fond.length / hers.length).toBeLessThan(0.1);
    for (const says of Object.values(SCRIPT))
      if (says.some(isFond))
        expect(says.filter((say) => !isFond(say)).length).toBeGreaterThan(0);
  });

  it("gives all the versions of a line before any comes again", () => {
    const heard = new Map<string, number>();
    const four = [1, 2, 3, 4].map((t) => {
      const id = lineFor("hello", heard, () => 0.7);
      heard.set(id, t);
      return id;
    });
    expect(new Set(four).size).toBe(4);
    expect(lineFor("hello", heard, () => 0.7)).toBe(four[0]);
  });
});
