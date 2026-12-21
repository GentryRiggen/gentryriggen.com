import { SUN } from "../look/goldenHour";
import { HANGAR } from "../hangar/HangarBuilding";
import {
  alongBeam,
  beamLength,
  DOOR_BEAMS,
  dustMotes,
  MOTES,
} from "../hangar/Sunlight";

/** Where a point's line back toward the sun crosses the doors' plane. */
function atDoors(x: number, y: number, z: number): { x: number; y: number } {
  const s = (-HANGAR.halfD - z) / SUN.z;
  return { x: x + SUN.x * s, y: y + SUN.y * s };
}

function inOpening(p: { x: number; y: number }): boolean {
  return Math.abs(p.x) < HANGAR.doorHalf && p.y > 0 && p.y < HANGAR.doorTop;
}

describe("the sun coming in through the hangar doors", () => {
  it("enters through the open doorway and reaches the floor", () => {
    for (const b of DOOR_BEAMS) {
      expect(inOpening({ x: b.x, y: b.y })).toBe(true);
      const [x, y, z] = alongBeam(b, beamLength(b.y));
      expect(y).toBeCloseTo(0, 6);
      expect(Math.abs(x)).toBeLessThan(HANGAR.halfW);
      expect(Math.abs(z)).toBeLessThan(HANGAR.halfD);
    }
  });

  it("hangs every mote of dust inside the hangar, in the sunlight", () => {
    const { positions, colours } = dustMotes();
    expect(positions).toHaveLength(MOTES * 3);
    expect(colours).toHaveLength(MOTES * 3);
    for (let i = 0; i < MOTES; i++) {
      const [x, y, z] = positions.slice(i * 3, i * 3 + 3);
      expect(Math.abs(x)).toBeLessThan(HANGAR.halfW);
      expect(Math.abs(z)).toBeLessThan(HANGAR.halfD);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(HANGAR.doorTop);
      expect(inOpening(atDoors(x, y, z))).toBe(true);
    }
  });

  it("places the dust the same way every time (it never drifts)", () => {
    expect(dustMotes()).toEqual(dustMotes());
  });
});
