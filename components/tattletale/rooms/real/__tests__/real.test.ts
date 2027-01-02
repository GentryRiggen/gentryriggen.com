import { INDOORS } from "@/lib/tattletale/inside/sizes";
import { isFree, surfaceOf } from "@/lib/tattletale/inside/place";
import { partsOf } from "@/lib/tattletale/inside/solid";
import { REAL, REAL_BODIES } from "@/lib/tattletale/inside/rooms/real";
import { canStand, wayTo } from "@/lib/tattletale/inside/way";

// The rules with the real models' own shapes.
jest.mock("@/lib/tattletale/inside/bodies.json", () => {
  const real = jest.requireActual("@/lib/tattletale/inside/rooms/real");
  return { __esModule: true, default: real.REAL_BODIES };
});

const crowd = (but: number) =>
  REAL.things.flatMap((t, i) => (i === but ? [] : partsOf(t.kind, t.pose)));

test("every kind has a shape, and its base is at 0", () => {
  for (const k of INDOORS) {
    expect(REAL_BODIES[k].length).toBeGreaterThan(0);
    expect(REAL_BODIES[k][0][0]).toBe(0);
  }
});

test("everything stands on something, and in nothing", () => {
  const wrong = REAL.things.flatMap((t, i) => {
    const s = surfaceOf(REAL, t.pose.on);
    const low = partsOf(t.kind, t.pose)[0];
    const isOn =
      s.id === t.pose.on &&
      s.y === t.pose.y &&
      low.x > s.x0 &&
      low.x < s.x1 &&
      low.z > s.z0 &&
      low.z < s.z1;
    return isOn && isFree(REAL, crowd(i), t.kind, t.pose)
      ? []
      : [`${t.kind} on ${t.pose.on} at ${t.pose.x}, ${t.pose.z}`];
  });
  expect(wrong).toEqual([]);
});

test("Gran can walk to every place she looks from, and you can begin", () => {
  for (const s of REAL.stops) {
    expect([s.id, canStand(REAL, s)]).toEqual([s.id, true]);
    expect([s.id, wayTo(REAL, REAL.door, s) !== null]).toEqual([s.id, true]);
  }
  for (const k of INDOORS)
    expect([k, isFree(REAL, crowd(-1), k, REAL.start)]).toEqual([k, true]);
});

test("nothing she looks from is inside anything", () => {
  const inside = REAL.spies.filter((p) =>
    REAL.solids.some(
      (b) =>
        p.x > b.x0 - 0.05 &&
        p.x < b.x1 + 0.05 &&
        p.y > b.y0 - 0.05 &&
        p.y < b.y1 + 0.05 &&
        p.z > b.z0 - 0.05 &&
        p.z < b.z1 + 0.05
    )
  );
  expect(inside.map((p) => p.id)).toEqual([]);
});
