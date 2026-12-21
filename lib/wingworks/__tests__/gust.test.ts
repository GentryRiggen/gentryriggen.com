import { len, v3 } from "../math";
import { gust } from "../sim/gust";

describe("gust", () => {
  it("is the same every time for the same place and moment", () => {
    expect(gust(12.5, v3(300, 40, -80))).toEqual(gust(12.5, v3(300, 40, -80)));
  });

  it("is gentle: never more than 2 m/s", () => {
    let most = 0;
    for (let t = 0; t < 120; t += 0.37)
      for (let x = -2000; x <= 2000; x += 410)
        most = Math.max(most, len(gust(t, v3(x, 50, x * 0.7 - 300))));
    expect(most).toBeLessThanOrEqual(2);
    expect(most).toBeGreaterThan(0.5);
  });

  it("changes with time and from place to place", () => {
    const here = gust(10, v3(0, 50, 0));
    expect(gust(11, v3(0, 50, 0))).not.toEqual(here);
    expect(gust(10, v3(150, 50, 0))).not.toEqual(here);
  });
});
