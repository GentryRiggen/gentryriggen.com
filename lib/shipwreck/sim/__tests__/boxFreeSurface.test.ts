import { normandie } from "../../ships";
import { BOX_PERMEABILITY } from "../constants";
import { cellBounds, makeCell, solveLevel } from "../flooding";
import { boxSlice, buildHull, hullSlice } from "../geometry";
import { upInShip } from "../hydrostatics";

/**
 * The free-surface physics the Normandie's capsize rests on (spec R6):
 * water in a box (and in a room of one, and a tween-deck room) lies with
 * a level earth surface, so heeled it sits on the low side. Geometry
 * only: the fast lane.
 */

const DEG = Math.PI / 180;

describe("water in a box lies level (the free-surface effect, R6)", () => {
  const hull = buildHull(normandie);
  const box = normandie.superstructure.find((b) => b.id === "promenade")!;
  const port20 = upInShip(0, -20 * DEG);

  it("a box's water heeled 20° to port has its centre on the low side", () => {
    const c = makeCell(
      boxSlice(hull, normandie.sheerZ, box.fromX, box.toX, box.topZ),
      -1,
      true,
      0,
      0,
      false,
      false,
      BOX_PERMEABILITY,
      0,
      0
    );
    c.water = c.cap * 0.05;
    cellBounds(c, port20[0], port20[1], port20[2], 0);
    solveLevel(c, port20[0], port20[1], port20[2], 0, false);
    expect(c.wy).toBeGreaterThan(8);
    // Upright it lies on the centre line.
    cellBounds(c, 0, 0, 1, 0);
    c.level = c.zMin;
    solveLevel(c, 0, 0, 1, 0, false);
    expect(Math.abs(c.wy)).toBeLessThan(1e-6);
  });

  it("a room holds its water inside its walls, on the low side", () => {
    const room = makeCell(
      boxSlice(
        hull,
        normandie.sheerZ,
        box.fromX,
        box.toX,
        box.topZ,
        undefined,
        undefined,
        0,
        [-3, 0]
      ),
      -1,
      true,
      0,
      0,
      false,
      false,
      BOX_PERMEABILITY,
      0,
      0
    );
    room.water = room.cap * 0.05;
    cellBounds(room, port20[0], port20[1], port20[2], 0);
    solveLevel(room, port20[0], port20[1], port20[2], 0, false);
    expect(room.wy).toBeGreaterThan(-1.5);
    expect(room.wy).toBeLessThan(0);
  });

  it("a tween-deck room and the space under it add up to the hull", () => {
    const whole = hullSlice(hull, -44, -20);
    const under = hullSlice(hull, -44, -20, undefined, { zHi: 11.2 });
    const port = hullSlice(hull, -44, -20, undefined, {
      zLo: 11.2,
      band: [0, Infinity],
    });
    const stbd = hullSlice(hull, -44, -20, undefined, {
      zLo: 11.2,
      band: [-Infinity, 0],
    });
    expect(under.capacity + port.capacity + stbd.capacity).toBeCloseTo(
      whole.capacity,
      -1
    );
    expect(port.cy).toBeGreaterThan(5);
    expect(stbd.cy).toBeCloseTo(-port.cy, 6);
  });
});
