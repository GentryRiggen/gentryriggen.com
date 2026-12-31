import { Color, type BufferGeometry } from "three";
import { BACK_IDS, NOSE_IDS, WHEEL_IDS, WHO_IDS } from "@/lib/tides-out/cars";
import { PAINT } from "../../cars/kinds";
import { buildBack, buildNose, buildWheel, buildWho, type PartModel } from "..";

const triangles = (g?: BufferGeometry) => (g ? g.index!.count / 3 : 0);
const coats = Object.values(PAINT).map((x) => new Color(x));

type Row = [id: string, build: () => PartModel, most: number];
const rows = (
  kind: string,
  of: Record<string, () => PartModel>,
  most: number
) =>
  Object.entries(of).map(([id, build]): Row => [`${kind}:${id}`, build, most]);

// The first four drivers are models/drivers.ts's, with their own test.
const { shark, robot, spaceman, dino } = buildWho;

it("has every part the garage offers", () => {
  const some = (ids: readonly string[]) => ids.filter((x) => x !== "none");
  expect(Object.keys(buildWheel)).toEqual(some(WHEEL_IDS));
  expect(Object.keys(buildBack)).toEqual(some(BACK_IDS));
  expect(Object.keys(buildNose)).toEqual(some(NOSE_IDS));
  expect(Object.keys(buildWho)).toEqual(some(WHO_IDS));
});

it.each([
  // The one she comes with has a chrome rim and cap, and is the most seen.
  ...rows("wheel", buildWheel, 1600).map(([id, build, most]): Row => [
    id,
    build,
    id === "wheel:beach" ? 2500 : most,
  ]),
  ...rows("back", buildBack, 5200),
  ...rows("nose", buildNose, 5200),
  ...rows("who", { shark, robot, spaceman, dino }, 4000),
])(
  "%s is sound, not too heavy, and wears its paint plain",
  (_id, build, most) => {
    const m = build();
    expect(
      triangles(m.body) + triangles(m.spin?.body) + triangles(m.glow)
    ).toBeLessThanOrEqual(most);
    for (const g of [m.body, m.glow, m.spin?.body]) {
      if (!g) continue;
      expect(
        Object.keys(g.attributes)
          .filter((n) => n !== "shine")
          .sort()
      ).toEqual(["color", "normal", "position"]);
      for (const name of Object.keys(g.attributes))
        expect(g.getAttribute(name).array.every(Number.isFinite)).toBe(true);
      // Anything near a paint colour (none of one light in it) is exactly it.
      const c = g.getAttribute("color");
      for (let i = 0; i < c.count; i += 1) {
        const [r, gr, b] = [c.getX(i), c.getY(i), c.getZ(i)];
        if (b === 0 || (r > 0 && gr > 0)) continue;
        expect(coats.some((p) => p.r === r && p.g === gr && p.b === b)).toBe(
          true
        );
      }
    }
  }
);

it.each(WHEEL_IDS.filter((x) => x !== "square"))(
  "a %s wheel is 1 in radius and 1 wide",
  (id) => {
    const p = buildWheel[id]().body.getAttribute("position");
    let [far, wide] = [0, 0];
    for (let i = 0; i < p.count; i += 1) {
      far = Math.max(far, Math.hypot(p.getX(i), p.getY(i)));
      wide = Math.max(wide, Math.abs(p.getZ(i)));
    }
    expect(far).toBeCloseTo(1, 2);
    expect(wide).toBeGreaterThan(0.46);
    expect(wide).toBeLessThan(0.53);
  }
);

it("the square wheel is 1.7 across its flats", () => {
  const g = buildWheel.square().body;
  g.computeBoundingBox();
  const { min, max } = g.boundingBox!;
  expect(max.x - min.x).toBeCloseTo(1.7, 2);
  expect(max.y - min.y).toBeCloseTo(1.7, 2);
});
