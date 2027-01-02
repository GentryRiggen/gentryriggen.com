import { LONGEST_PAUSE_S, pieces, trimmed } from "../cut";

const RATE = 24_000;
/** Sound (1) and quiet (0) by turns, each so many seconds. */
const spoken = (...seconds: number[]) =>
  Float32Array.from(
    seconds.flatMap((each, i) =>
      Array.from({ length: Math.round(each * RATE) }, (_, k) =>
        i % 2 === 0 ? 0.001 * Math.sin(k / 9) : 0.5 * Math.sin(k / 9)
      )
    )
  );
const long = (samples: Float32Array) => samples.length / RATE;

describe("cutting Gran's recordings", () => {
  it("takes off the empty ends and no more", () => {
    expect(long(trimmed(spoken(1, 2, 1), RATE))).toBeCloseTo(2.11, 1);
  });

  it("shortens a long wait, and leaves a short one alone", () => {
    const short = long(trimmed(spoken(0.2, 1, 0.3, 1, 0.2), RATE));
    const waited = long(trimmed(spoken(0.2, 1, 2, 1, 0.2), RATE));
    expect(waited - short).toBeCloseTo(LONGEST_PAUSE_S - 0.3, 1);
  });

  it("cuts a count at its longest pauses, and loses nothing", () => {
    const count = spoken(0, 0.4, 0.5, 0.2, 0.1, 0.2, 0.5, 0.6);
    const parts = pieces(count, RATE, 3)!;
    expect(parts.map(long).map((s) => s.toFixed(1))).toEqual([
      "0.9",
      "1.0",
      "0.6",
    ]);
    expect(parts.reduce((n, part) => n + part.length, 0)).toBe(count.length);
  });

  it("says so if she ran the numbers together", () => {
    expect(pieces(spoken(0, 0.4, 0.5, 0.4), RATE, 3)).toBeNull();
  });
});
