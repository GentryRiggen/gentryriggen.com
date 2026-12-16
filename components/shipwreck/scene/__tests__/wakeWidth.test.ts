import { SHIP_IDS, getShip } from "@/lib/shipwreck/ships";
import { WAKE_HALF_M, wakeHalfMFor } from "../wakeWidth";

describe("wakeHalfMFor", () => {
  it.each(SHIP_IDS.filter((id) => id !== "winterhaven"))(
    "leaves %s's wake at sea as it was",
    (id) => {
      expect(wakeHalfMFor(getShip(id).beam, false)).toBe(WAKE_HALF_M);
    }
  );

  it("is never wider than the little yacht", () => {
    const { beam } = getShip("winterhaven");
    for (const onLake of [true, false])
      expect(wakeHalfMFor(beam, onLake)).toBeLessThan(beam / 2);
  });
});
