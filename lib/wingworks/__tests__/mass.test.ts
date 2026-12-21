import { layout, type PlacedPart, type ResolvedPart } from "../build/layout";
import { newDesign, placePart, type PlaneDesign } from "../build/design";
import { cargoCapacity, massProps } from "../sim/mass";
import {
  GEAR,
  NOSE_PROP,
  WINGS,
  buildPlane,
  starterPlane,
  type BuildStep,
} from "../starter";
import { PARTS } from "../parts/catalog";
import { v3 } from "../math";

let serial = 0;
const opts = (mirror: boolean) => ({
  mirror,
  uid: () => `m${++serial}`,
  now: 1,
});
function must(r: ReturnType<typeof placePart>): PlaneDesign {
  if (!r.ok) throw new Error(r.reason);
  return r.design;
}
const build = (d: PlaneDesign) => layout(d.parts);

describe("massProps", () => {
  it("a lone cockpit: com at the origin, box inertia", () => {
    const parts = build(newDesign("a", "a", 1));
    const mp = massProps(parts, 0, 0);
    const m = PARTS.cockpit.mass;
    expect(mp.mass).toBeCloseTo(m, 6);
    expect(mp.com).toEqual(v3(0, 0, 0));
    const { x: bx, y: by, z: bz } = PARTS.cockpit.size;
    expect(mp.inertia[0]).toBeCloseTo((m / 12) * (by * by + bz * bz), 6);
    expect(mp.inertia[4]).toBeCloseTo((m / 12) * (bx * bx + bz * bz), 6);
    expect(mp.inertia[8]).toBeCloseTo((m / 12) * (bx * bx + by * by), 6);
    expect(mp.inertia[1]).toBeCloseTo(0, 9);
    expect(mp.invInertia[0] * mp.inertia[0]).toBeCloseTo(1, 6);
  });

  it("two equal masses at +-z put com.z at 0", () => {
    const d = must(
      placePart(
        newDesign("a", "a", 1),
        "wing-small",
        "root",
        "wing-r",
        opts(true)
      )
    );
    const mp = massProps(build(d), 0, 0);
    expect(mp.com.z).toBeCloseTo(0, 6);
    // Wing mass sits far out in z, so roll inertia dwarfs yaw-free box value.
    expect(mp.inertia[0]).toBeGreaterThan(100);
  });

  it("inverse inertia really inverts it", () => {
    let d = must(
      placePart(
        newDesign("a", "a", 1),
        "wing-small",
        "root",
        "wing-r",
        opts(true)
      )
    );
    d = must(placePart(d, "fuselage", "root", "tail", opts(false)));
    const mp = massProps(build(d), 0, 0);
    const I = mp.inertia;
    const J = mp.invInertia;
    for (let i = 0; i < 3; i++) {
      for (let j = 0; j < 3; j++) {
        let s = 0;
        for (let k = 0; k < 3; k++) s += I[i * 3 + k] * J[k * 3 + j];
        expect(s).toBeCloseTo(i === j ? 1 : 0, 6);
      }
    }
  });

  it("fuel moves the com toward the tanks and adds 0.8 kg per litre", () => {
    let d = must(
      placePart(newDesign("a", "a", 1), "fuselage", "root", "tail", opts(false))
    );
    const fus = d.parts[d.parts.length - 1].uid;
    d = must(placePart(d, "tank-small", fus, "left", opts(false)));
    const parts = build(d);
    const dry = massProps(parts, 0, 0);
    const wet = massProps(parts, 40, 0);
    expect(wet.mass - dry.mass).toBeCloseTo(32, 6);
    const tank = parts.find((p) => p.def.fuel)!;
    expect(Math.sign(wet.com.x - dry.com.x)).toBe(
      Math.sign(tank.pos.x - dry.com.x)
    );
    expect(wet.com.z).not.toBeCloseTo(dry.com.z, 3);
  });

  it("fuel beyond the tanks' capacity is not counted", () => {
    const parts = build(newDesign("a", "a", 1));
    expect(massProps(parts, 100, 0).mass).toBeCloseTo(PARTS.cockpit.mass, 6);
  });

  it("cargo spreads over holds by units (cockpit holds one)", () => {
    const d = must(
      placePart(newDesign("a", "a", 1), "cargo-box", "root", "top", opts(false))
    );
    const parts: ResolvedPart[] = build(d);
    const mp = massProps(parts, 0, 30);
    const dry = massProps(parts, 0, 0);
    expect(mp.mass - dry.mass).toBeCloseTo(30, 6);
    const box = parts.find((p) => p.def.id === "cargo-box")!;
    const cock = parts.find((p) => p.def.id === "cockpit")!;
    const expected =
      (cock.pos.y * (PARTS.cockpit.mass + 10) +
        box.pos.y * (PARTS["cargo-box"].mass + 20)) /
      (PARTS.cockpit.mass + PARTS["cargo-box"].mass + 30);
    expect(mp.com.y).toBeCloseTo(expected, 6);
  });

  it("an empty list is harmless", () => {
    const mp = massProps([] as PlacedPart[] as unknown as ResolvedPart[], 0, 0);
    expect(mp.mass).toBe(0);
  });
});

describe("cargoCapacity", () => {
  it("counts the cockpit and every hold", () => {
    const aft: BuildStep = {
      part: "fuselage",
      on: "cockpit",
      socket: "tail",
      key: "aft",
    };
    const box: BuildStep = { part: "cargo-box", on: "aft", socket: "top" };
    expect(cargoCapacity(build(starterPlane("s", 1)))).toBe(1);
    const loaded = buildPlane("l", "L", 1, [NOSE_PROP, WINGS, aft, box, GEAR]);
    expect(cargoCapacity(build(loaded))).toBe(3);
  });
});
