import { clumsy } from "../testing/clumsy";

// 2.7.1 was over ten bumps a minute: one every six seconds.
it("is a place to drive about in, not into", () => {
  for (const seed of [0.13, 0.4, 0.77]) {
    const go = clumsy(seed, 9);
    console.log(JSON.stringify(go));
    expect(go.stuck).toBeLessThan(4);
  }
});
