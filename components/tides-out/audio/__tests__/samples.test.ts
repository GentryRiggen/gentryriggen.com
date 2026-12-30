import { bangsFor, gearFor, IDLE, REDLINE, renderExhaust } from "../motor";
import {
  DRUMS,
  hz,
  renderDrum,
  renderSpring,
  renderVoice,
  TONE_RATE,
  VOICES,
} from "../samples";

const peak = (data: Float32Array) =>
  data.reduce((top, v) => Math.max(top, Math.abs(v)), 0);

/** The pitch, by how well the sound lines up with itself a period later. */
function pitchOf(data: Float32Array, near: number): number {
  const from = Math.floor(TONE_RATE * 0.25);
  const size = 4000;
  let best = 0;
  let bestScore = -Infinity;
  const scores: number[] = [];
  const low = Math.floor((TONE_RATE / near) * 0.94) - 1;
  const high = Math.ceil((TONE_RATE / near) * 1.06) + 1;
  for (let lag = low; lag <= high; lag += 1) {
    let sum = 0;
    for (let n = 0; n < size; n += 1)
      sum += data[from + n] * data[from + n + lag];
    scores.push(sum);
    if (sum > bestScore) {
      bestScore = sum;
      best = lag - low;
    }
  }
  const [a, b, c] = [
    scores[best - 1] ?? 0,
    scores[best],
    scores[best + 1] ?? 0,
  ];
  return TONE_RATE / (low + best + (a - c) / (2 * (a - 2 * b + c)));
}

describe("the instruments", () => {
  it.each(VOICES.filter((v) => v !== "chug" && v !== "bells"))(
    "%s is in tune",
    (voice) => {
      for (const midi of voice === "bass" ? [36, 45, 54] : [48, 60, 72]) {
        const cents =
          1200 *
          Math.log2(pitchOf(renderVoice(voice, midi), hz(midi)) / hz(midi));
        expect(Math.abs(cents)).toBeLessThan(18);
      }
    }
  );

  it("starts and stops at nothing, and never clips", () => {
    const all = [
      ...VOICES.map((v) => renderVoice(v, 60)),
      ...DRUMS.map(renderDrum),
    ];
    for (const data of all) {
      expect(peak(data)).toBeLessThanOrEqual(0.901);
      expect(peak(data)).toBeGreaterThan(0.3);
      expect(Math.abs(data[0])).toBeLessThan(0.01);
      expect(Math.abs(data[data.length - 1])).toBeLessThan(0.01);
      expect(data.every(Number.isFinite)).toBe(true);
    }
  });

  it("drips, and dies away", () => {
    const spring = renderSpring(24000, 0);
    const energy = (from: number, to: number) =>
      spring.subarray(from, to).reduce((sum, v) => sum + v * v, 0);
    expect(energy(0, 24000 * 0.03)).toBe(0);
    expect(energy(0, 12000)).toBeGreaterThan(10 * energy(24000, 36000));
  });
});

describe("the motor", () => {
  it("goes up through four gears and doesn't hunt between two", () => {
    let gear = 0;
    let last = 0;
    let changes = 0;
    for (let pace = 0; pace <= 1.4; pace += 0.01) {
      gear = gearFor(pace, gear);
      const bangs = bangsFor(pace, gear, false, false);
      if (bangs < last) changes += 1;
      last = bangs;
      expect(bangs).toBeGreaterThanOrEqual(IDLE);
      expect(bangs).toBeLessThanOrEqual(REDLINE);
    }
    expect(gear).toBe(3);
    expect(changes).toBe(3);
    expect(gearFor(0.53, gearFor(0.56, 1))).toBe(2);
    expect(gearFor(0, 3)).toBe(0);
  });

  it("revs in the air", () => {
    expect(bangsFor(0.5, 1, true, false)).toBeGreaterThan(
      bangsFor(0.5, 1, false, false)
    );
  });

  it("loops without a seam", () => {
    const data = renderExhaust(52);
    let step = 0;
    for (let n = 1; n < data.length; n += 1)
      step = Math.max(step, Math.abs(data[n] - data[n - 1]));
    expect(Math.abs(data[0] - data[data.length - 1])).toBeLessThanOrEqual(step);
  });
});
