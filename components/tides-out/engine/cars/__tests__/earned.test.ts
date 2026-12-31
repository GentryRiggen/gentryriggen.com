import { type BufferGeometry, Color } from "three";
import { EARNED_CARS } from "@/lib/tides-out/looks";
import type { Model } from "../../models/kit";
import { EARNED_SPECS } from "../earned";
import { CAR_PIECES } from "../earned/pieces";
import { CAR_SPECS, PAINT } from "../index";

const paints = Object.values(PAINT).map((x) => new Color(x));

function isSound(g: BufferGeometry): void {
  expect(
    Object.keys(g.attributes)
      .filter((n) => n !== "shine")
      .sort()
  ).toEqual(["color", "normal", "position"]);
  for (const a of Object.values(g.attributes))
    expect(a.array.every(Number.isFinite)).toBe(true);
}
function boxOf(g: BufferGeometry) {
  g.computeBoundingBox();
  return g.boundingBox!;
}
/** How far each corner's colour is from each of the paint colours. */
function offPaint(g: BufferGeometry, each: (d: number, paint: number) => void) {
  const c = g.getAttribute("color");
  for (let i = 0; i < c.count; i += 1)
    paints.forEach((p, k) =>
      each(
        Math.abs(c.getX(i) - p.r) +
          Math.abs(c.getY(i) - p.g) +
          Math.abs(c.getZ(i) - p.b),
        k
      )
    );
}

it("has a model and five pieces for every car there is to find", () => {
  const ids = [...EARNED_CARS].sort();
  expect(Object.keys(EARNED_SPECS).sort()).toEqual(ids);
  expect(Object.keys(CAR_PIECES).sort()).toEqual(ids);
  for (const id of EARNED_CARS) {
    expect(CAR_SPECS[id]).toBe(EARNED_SPECS[id]);
    expect(CAR_PIECES[id]).toHaveLength(5);
  }
});

describe.each(EARNED_CARS)("the %s", (id) => {
  const spec = EARNED_SPECS[id];
  const { body, glow, lamps, glass } = spec.build();
  const box = boxOf(body);

  it("is sound, the right size and not too heavy", () => {
    expect(spec.id).toBe(id);
    for (const g of [body, glow, lamps]) if (g) isSound(g);
    // A canopy wears the car's own glass, so it has no colours.
    const pane = glass?.getAttribute("position").array ?? [0];
    expect(pane.every(Number.isFinite)).toBe(true);
    expect(body.index!.count / 3).toBeLessThanOrEqual(11000);
    const { min, max } = box;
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
    expect(min.y).toBeGreaterThan(0.3);
  });

  it("wears its paint exactly, or not at all", () => {
    const worn = [0, 0, 0, 0, 0, 0];
    let nearMisses = 0;
    offPaint(body, (d, k) => {
      if (d < 1e-6) worn[k] += 1;
      else if (d < 0.25) nearMisses += 1;
    });
    expect(nearMisses).toBe(0);
    expect(worn[0]).toBeGreaterThan(300);
    expect(worn[1]).toBeGreaterThan(100);
  });

  it("has somewhere to put a driver, a topper, a back and a nose", () => {
    const { min, max } = box;
    for (const [x, y, z] of [spec.seat.at, spec.roof, spec.back, spec.nose]) {
      expect(x).toBeGreaterThanOrEqual(min.x);
      expect(x).toBeLessThanOrEqual(max.x);
      expect(y).toBeGreaterThan(min.y);
      expect(y).toBeLessThanOrEqual(max.y + 0.5);
      expect(Math.abs(z)).toBeLessThan(max.z);
    }
    expect(spec.back[0]).toBeLessThan(spec.nose[0]);
  });
});

describe.each(EARNED_CARS.flatMap((id) => [0, 1, 2, 3, 4].map((i) => [id, i])))(
  "a piece of the %s, number %i",
  (id, i) => {
    const model: Model = CAR_PIECES[id as keyof typeof CAR_PIECES][i as 0]();

    it("is sound, light, and stands on the ground", () => {
      const all = [model.body, ...(model.glow ? [model.glow] : [])];
      all.forEach(isSound);
      const triangles = all.reduce((n, g) => n + g.index!.count / 3, 0);
      expect(triangles).toBeLessThanOrEqual(2500);
      const { min, max } = boxOf(model.body);
      const across = Math.max(max.x - min.x, max.y - min.y, max.z - min.z);
      expect(across).toBeGreaterThan(6.9);
      expect(across).toBeLessThanOrEqual(9.05);
      expect(min.y).toBeCloseTo(0, 1);
      expect(min.x + max.x).toBeCloseTo(0, 1);
      expect(min.z + max.z).toBeCloseTo(0, 1);
    });

    it("has colours of its own", () => {
      let marks = 0;
      offPaint(model.body, (d) => {
        if (d < 0.02) marks += 1;
      });
      expect(marks).toBe(0);
    });
  }
);
