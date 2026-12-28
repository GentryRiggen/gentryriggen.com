import { SHIPS, SHIP_IDS } from "@/lib/shipwreck/ships";
import { recipeFor } from "../shipModel";

/**
 * A raked stem has thickness: where a hull's offsets are zero for a metre
 * or two above their own bottom, port and starboard were drawn on the same
 * plane and flickered through each other all down the bow.
 */
describe("a hull's stem", () => {
  it.each(SHIP_IDS)("the %s's sides never lie on each other", (id) => {
    const { hull } = recipeFor(SHIPS[id]);
    const L = hull.xMax - hull.xMin;
    for (let k = 1; k <= 20; k += 1) {
      const x = hull.xMax - (k / 20) * L * 0.08;
      const z0 = hull.zBottom(x);
      const h = hull.zTop(x) - z0;
      for (const u of [0.1, 0.25, 0.5, 0.9])
        expect(hull.halfBreadth(x, z0 + u * h)).toBeGreaterThan(0.002);
      // And still a sharp edge at its foot (a bluff wooden bow of 1710 is
      // a little fuller than any other here).
      const s = hull.section(x);
      expect(hull.halfBreadthU(s, 0)).toBeLessThan(
        L * (id === "revenge" ? 0.035 : 0.03)
      );
    }
  });
});
