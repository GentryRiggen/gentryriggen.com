import { damageLevel } from "../walkerDamage";

describe("damageLevel", () => {
  it.each([
    [20, 20, 0],
    [15, 20, 0],
    [14, 20, 1],
    [9, 20, 2],
    [4, 20, 3],
    [0, 20, 3],
    [14, 14, 0],
    [6, 14, 2],
    [0, 0, 0],
  ])("%i of %i hull looks like level %i", (hull, max, level) => {
    expect(damageLevel(hull, max)).toBe(level);
  });
});
