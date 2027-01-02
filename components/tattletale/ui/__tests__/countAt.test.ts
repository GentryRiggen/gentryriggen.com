import { countAt } from "../Hud";

describe("where her count is written", () => {
  it("is over her when she is in the picture", () => {
    expect(countAt({ x: 500, y: 400 }, 1133, 744)).toEqual({ x: 500, y: 400 });
  });

  it.each([
    [1133, 744],
    [390, 844],
    [844, 390],
  ])("keeps clear of both top corners at %i by %i", (w, h) => {
    for (const x of [-900, 2000]) {
      const c = countAt({ x, y: -300 }, w, h);
      expect(c.x).toBeGreaterThanOrEqual(150);
      expect(w - c.x).toBeGreaterThanOrEqual(150);
    }
  });

  it("goes right to the edge lower down", () => {
    expect(countAt({ x: -50, y: 500 }, 1133, 744).x).toBe(40);
  });
});
