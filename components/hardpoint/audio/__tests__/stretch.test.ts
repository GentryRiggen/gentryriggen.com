import { stretchSamples } from "../stretch";

const RATE = 24000;
const tone = (hz: number, seconds: number) =>
  Float32Array.from({ length: RATE * seconds }, (_, i) =>
    Math.sin((2 * Math.PI * hz * i) / RATE)
  );
/** How often it crosses zero on the way up, a second. */
const pitch = (samples: Float32Array) => {
  let ups = 0;
  for (let i = 1; i < samples.length; i += 1)
    if (samples[i - 1] < 0 && samples[i] >= 0) ups += 1;
  return ups / (samples.length / RATE);
};

describe("a voice said faster", () => {
  it.each([1.5, 2])("is shorter at %sx, at the same pitch", (speed) => {
    const said = tone(180, 2);
    const fast = stretchSamples(said, RATE, speed);
    expect(fast.length / RATE).toBeCloseTo(2 / speed, 1);
    expect(Math.abs(pitch(fast) - 180)).toBeLessThan(6);
    expect(Math.max(...fast)).toBeLessThan(1.05);
  });

  it("leaves it alone at 1x, or when it is tiny", () => {
    const said = tone(180, 1);
    expect(stretchSamples(said, RATE, 1)).toBe(said);
    const blip = new Float32Array(100);
    expect(stretchSamples(blip, RATE, 2)).toBe(blip);
  });
});
