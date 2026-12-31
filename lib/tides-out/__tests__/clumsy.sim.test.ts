import { clumsy } from "../testing/clumsy";

// 2.7.1: 10.5 bumps a minute, one every six seconds. 2.8: under two, and
// brought to a stop about once in two minutes.
it("is a place to drive about in, not into", () => {
  for (const seed of [0.13, 0.4, 0.77]) {
    const go = clumsy(seed, 9);
    expect(go.bumps).toBeLessThan(3.5);
    expect(go.stops).toBeLessThan(1.4);
    expect(go.stuck).toBeLessThan(2.5);
    expect(go.smashes).toBeGreaterThan(4);
    expect(go.pace).toBeGreaterThan(66);
  }
});
