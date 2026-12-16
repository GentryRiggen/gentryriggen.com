import { SHIP_IDS, getShip, titanic } from "@/lib/shipwreck/ships";
import { BERG_HALF_BREADTH, icebergPlace } from "../icebergPlace";

describe("icebergPlace", () => {
  it.each(SHIP_IDS.filter((id) => id !== "winterhaven"))(
    "is the Titanic's, by size, for %s",
    (id) => {
      const ship = getShip(id);
      for (const t of [0, 10, 900])
        expect(icebergPlace(ship, t)).toEqual({
          x: 105 * (ship.lbp / titanic.lbp) - t * 0.38,
          z: 46 + (ship.beam - titanic.beam) / 2 + t * 0.06,
        });
    }
  );

  it("stands clear of a boat it would swallow", () => {
    const yacht = getShip("winterhaven");
    for (const t of [0, 60, 600])
      expect(
        icebergPlace(yacht, t).z - yacht.beam / 2 - BERG_HALF_BREADTH * 1.32
      ).toBeGreaterThanOrEqual(4);
  });
});
