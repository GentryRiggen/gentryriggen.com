import { Color } from "three";
import { PAINT } from "../kinds";
import { WILD_CARS } from "../wild";

const paints = Object.values(PAINT).map((x) => new Color(x));

describe.each(Object.entries(WILD_CARS))("the %s", (id, spec) => {
  const { body, glow } = spec.build();

  it("is sound, the right size and not too heavy", () => {
    expect(spec.id).toBe(id);
    for (const g of glow ? [body, glow] : [body]) {
      expect(
        Object.keys(g.attributes)
          .filter((n) => n !== "shine")
          .sort()
      ).toEqual(["color", "normal", "position"]);
      for (const a of Object.values(g.attributes))
        expect(a.array.every(Number.isFinite)).toBe(true);
    }
    expect(body.index!.count / 3).toBeLessThanOrEqual(9500);
    body.computeBoundingBox();
    const { min, max } = body.boundingBox!;
    const long = max.x - min.x;
    expect(long).toBeGreaterThan(8.5);
    expect(long).toBeLessThanOrEqual(13);
    const wide = Math.max(
      max.z,
      -min.z,
      ...spec.wheels.map((w) => Math.abs(w.z) + w.w / 2)
    );
    expect(wide * 2).toBeGreaterThan(6.4);
    expect(wide * 2).toBeLessThanOrEqual(9.1);
    expect(min.y).toBeGreaterThan(spec.wheels.length ? 0.3 : 1.5);
  });

  it("wears its paint exactly, or not at all", () => {
    const c = body.getAttribute("color");
    const worn = [0, 0, 0];
    const off: number[][] = [];
    for (let i = 0; i < c.count; i += 1)
      paints.forEach((p, k) => {
        const d =
          Math.abs(c.getX(i) - p.r) +
          Math.abs(c.getY(i) - p.g) +
          Math.abs(c.getZ(i) - p.b);
        if (d < 1e-6) worn[k] += 1;
        else if (d < 0.25) off.push([i, d]);
      });
    expect(off).toEqual([]);
    expect(worn[0]).toBeGreaterThan(300);
    expect(worn[1]).toBeGreaterThan(100);
  });
});
