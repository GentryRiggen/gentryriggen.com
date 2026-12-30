import type { Random, Sum } from "./facts";

// The two wrong ledges carry what a child really might say: one off, the fact
// next door, a ten forgotten, the wrong sign. Never silly numbers.

/** The likely ones first. */
function mistakes({ a, op, b, answer, isGap, total }: Sum): number[] {
  if (isGap) {
    // "27 + _ = 30": one off, or a ten too many.
    return [answer - 1, answer + 1, answer + 10, answer + 2, answer - 2];
  }
  const near = [answer - 1, answer + 1, answer - 2, answer + 2];
  const isBig = a > 20 || (op !== "×" && op !== "÷" && b > 10);
  switch (op) {
    case "+":
      // The ten that was carried left out, or put in when there was none.
      return isBig
        ? [answer - 10, answer + 10, ...near]
        : [...near, answer + 10, Math.abs(a - b)];
    case "−": {
      if (!isBig) return [...near, a + b, answer + 10];
      // The smaller digit from the bigger one, whichever way round they are.
      const flipped =
        (Math.floor(a / 10) - Math.floor(b / 10)) * 10 +
        Math.abs((a % 10) - (b % 10));
      return [flipped, answer + 10, answer - 10, ...near];
    }
    case "×":
      return [
        a * (b - 1),
        a * (b + 1),
        (a - 1) * b,
        (a + 1) * b,
        a + b,
        a * (b + 2),
      ];
    case "÷":
      return [answer - 1, answer + 1, answer + 2, answer - 2, b, total + b];
  }
}

/**
 * What stands on the three ledges, with the right one at `slot`. It is as often
 * the smallest as the middle or the biggest, or that alone would tell.
 */
export function choicesFor(
  sum: Sum,
  slot: number,
  random: Random
): [number, number, number] {
  const { answer } = sum;
  const likely = [...new Set(mistakes(sum))].filter(
    (n) => n > 0 && n !== answer
  );
  const below = likely.filter((n) => n < answer);
  const above = likely.filter((n) => n > answer);
  const wanted = Math.floor(random() * 3);
  const under = Math.min(wanted, below.length);
  const wrong = [
    ...pick(below, under, random),
    ...pick(above, 2 - under, random),
  ];
  if (random() < 0.5) wrong.reverse();
  wrong.splice(slot, 0, answer);
  return wrong as [number, number, number];
}

/** Likelier from the front, and never the same two every time. */
function pick(from: number[], count: number, random: Random): number[] {
  const left = [...from];
  return Array.from({ length: count }, () => {
    const at = Math.floor(random() * random() * left.length);
    return left.splice(at, 1)[0];
  });
}
