import { Color } from "three";
import { ROAD_CARS } from "../../road";
import { PAINT } from "../../kinds";

describe.each(Object.entries(ROAD_CARS))("%s", (id, spec) => {
  const { body, glow } = spec.build();
  body.computeBoundingBox();
  const box = body.boundingBox!;

  it("is sound, and not too heavy", () => {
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
    expect(body.index!.count / 3).toBeLessThanOrEqual(10500);
  });

  it("wears both the garage's colours, untouched", () => {
    const c = body.getAttribute("color");
    const count = { main: 0, trim: 0, glass: 0, spoilt: 0 };
    const paints = (["main", "trim", "glass"] as const).map(
      (k) => [k, new Color(PAINT[k]).toArray()] as const
    );
    for (let i = 0; i < c.count; i += 1) {
      const at = [c.getX(i), c.getY(i), c.getZ(i)];
      for (const [k, p] of paints)
        if (at.every((x, j) => x === p[j])) count[k] += 1;
      // Close to a paint, but not it: something shaded it.
      const [r, g, b] = at;
      if (b > 0.4 && b < 1 && (r === 0 || g === 0)) count.spoilt += 1;
    }
    expect(count.main).toBeGreaterThan(300);
    expect(count.trim).toBeGreaterThan(100);
    expect(count.spoilt).toBe(0);
  });

  it("is the size a car is, with its wheels on the ground", () => {
    expect(spec.wheels.length).toBe(4);
    let [x0, x1, z1] = [box.min.x, box.max.x, box.max.z];
    for (const w of spec.wheels) {
      x0 = Math.min(x0, w.x - w.r);
      x1 = Math.max(x1, w.x + w.r);
      z1 = Math.max(z1, Math.abs(w.z) + w.w / 2);
    }
    expect(x1 - x0).toBeGreaterThan(8.5);
    expect(x1 - x0).toBeLessThan(14);
    expect(z1 * 2).toBeGreaterThan(6.5);
    expect(z1 * 2).toBeLessThan(8.7);
    // Nothing drags in the sand.
    expect(box.min.y).toBeGreaterThan(0.25);
  });
});
