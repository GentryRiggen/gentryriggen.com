import { TOYS } from "@/lib/tides-out/toys";
import { FUN_IDS, TOY_IDS } from "@/lib/tides-out/cars";
import type { BufferGeometry } from "three";
import { buildFun, buildToy, type ToyModel } from "..";

/** Only what the game draws (`shine` where there is bare metal), all of it a
 *  number. */
function check(g: BufferGeometry): number {
  expect(
    Object.keys(g.attributes)
      .filter((n) => n !== "shine")
      .sort()
  ).toEqual(["color", "normal", "position"]);
  for (const name of Object.keys(g.attributes))
    expect(g.getAttribute(name).array.every(Number.isFinite)).toBe(true);
  g.computeBoundingBox();
  return g.index!.count / 3;
}
const weigh = (m: ToyModel) => check(m.body) + (m.glow ? check(m.glow) : 0);

describe("the toys", () => {
  it.each(TOY_IDS)("%s fills its box, and is light to draw", (id) => {
    const m = buildToy[id]();
    // Dozens of each are drawn at once.
    expect(weigh(m)).toBeLessThanOrEqual(1100);
    const { min, max } = m.body.boundingBox!;
    const { long, high, wide } = TOYS[id];
    for (const [axis, size] of [
      ["x", long],
      ["y", high],
      ["z", wide],
    ] as const) {
      expect(Math.abs(max[axis] - min[axis] - size)).toBeLessThan(size * 0.03);
      expect(Math.abs(max[axis] + min[axis])).toBeLessThan(size * 0.03);
    }
  });
});

describe("the stunt things", () => {
  /** The ones that hang in the air have their middle at 0, 0, 0. */
  const HUNG = ["hoop", "box", "ufo"];
  it.each(FUN_IDS)("%s is sound and not too heavy", (id) => {
    const m = buildFun[id]();
    expect(weigh(m)).toBeLessThanOrEqual(3500);
    const { min } = m.body.boundingBox!;
    if (HUNG.includes(id)) expect(min.y).toBeLessThan(-1);
    else expect(Math.abs(min.y)).toBeLessThan(0.6);
  });
});
