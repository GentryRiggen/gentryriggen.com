import { roadie } from "../testing/roadie";

// Somewhere clear to drive: whoever keeps to the sand road, flat out, runs
// into nothing on it, and can hold its bends.
it("is clear all the way, and its bends can be held flat out", () => {
  for (const seed of [0.31, 0.6, 0.05, 0.88]) {
    const go = roadie(seed, 4);
    console.log(JSON.stringify(go));
    expect(go.onRoad).toBeLessThanOrEqual(0.5);
    expect(go.on).toBeGreaterThan(0.8);
    expect(go.stuck).toBeLessThan(4);
    expect(go.pace).toBeGreaterThan(50);
  }
});

// On turbo she flies further off its ramps and swings wider: still hers.
it("is still a road on turbo", () => {
  const go = roadie(0.31, 4, true);
  console.log(JSON.stringify(go));
  expect(go.onRoad).toBeLessThan(2);
  expect(go.on).toBeGreaterThan(0.6);
});
