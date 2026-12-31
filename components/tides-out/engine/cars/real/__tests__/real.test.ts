import { Color, type BufferGeometry } from "three";
import { PAINT } from "../../kinds";
import { REAL_SPECS } from "../../real";

const paints = Object.values(PAINT).map((x) => new Color(x));
const triangles = (g?: BufferGeometry) => (g ? g.index!.count / 3 : 0);

describe.each(Object.entries(REAL_SPECS))("the %s", (id, spec) => {
  const { body, glow, lamps, brakes, glass } = spec.build();

  it("is sound, and not too heavy", () => {
    expect(spec.id).toBe(id);
    expect(spec.isReal).toBe(true);
    for (const g of [body, glow, lamps, brakes, glass]) {
      if (!g) continue;
      for (const a of Object.values(g.attributes))
        expect(a.array.every(Number.isFinite)).toBe(true);
    }
    expect(triangles(body)).toBeLessThanOrEqual(10500);
    expect(
      triangles(glow) + triangles(lamps) + triangles(brakes) + triangles(glass)
    ).toBeLessThanOrEqual(1500);
  });

  it("wears its paint exactly, or not at all", () => {
    const c = body.getAttribute("color");
    const worn = [0, 0, 0];
    let spoilt = 0;
    for (let i = 0; i < c.count; i += 1)
      paints.forEach((p, k) => {
        const d =
          Math.abs(c.getX(i) - p.r) +
          Math.abs(c.getY(i) - p.g) +
          Math.abs(c.getZ(i) - p.b);
        if (d < 1e-6) worn[k] += 1;
        else if (d < 0.25) spoilt += 1;
      });
    expect(spoilt).toBe(0);
    expect(worn[0]).toBeGreaterThan(300);
    expect(worn[1]).toBeGreaterThan(20);
  });

  it("is the size of a car, with its wheels, off the ground", () => {
    body.computeBoundingBox();
    const { min, max } = body.boundingBox!;
    expect(spec.wheels.length).toBeGreaterThanOrEqual(4);
    expect(max.x - min.x).toBeGreaterThan(8);
    expect(max.x - min.x).toBeLessThan(15.5);
    expect(max.z - min.z).toBeLessThan(8.7);
    expect(min.y).toBeGreaterThan(0.25);
  });

  it("lights up behind when she slows", () => {
    expect(triangles(lamps)).toBeGreaterThan(0);
    expect(triangles(brakes)).toBeGreaterThan(0);
  });
});
