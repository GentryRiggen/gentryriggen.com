import { HEARD_LEVEL, levelOf, openMeter } from "../level";

/** A steady tone this loud, in dB. */
const tone = (db: number) => {
  const peak = Math.SQRT2 * 10 ** (db / 20);
  return Float32Array.from(
    { length: 1024 },
    (_, i) => peak * Math.sin((2 * Math.PI * 16 * i) / 1024)
  );
};

it("tells talking from a quiet room, and stays between 0 and 1", () => {
  expect(levelOf(new Float32Array(1024))).toBe(0);
  expect(levelOf(tone(-52))).toBeLessThan(HEARD_LEVEL);
  expect(levelOf(tone(-35))).toBeGreaterThan(HEARD_LEVEL);
  expect(levelOf(tone(-3))).toBe(1);
});

it("does without where the browser can't listen in", () => {
  expect(openMeter({} as MediaStream)).toBeNull();
});
