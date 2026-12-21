import { layout, surfaceOf } from "../build/layout";
import { newDesign, placePart, type PlaneDesign } from "../build/design";
import { massProps } from "../sim/mass";
import {
  AIR,
  aeroLoads,
  bodyDrag,
  centreOfLift,
  engineThrust,
  liftCoefficient,
  surfaceForce,
} from "../sim/aero";
import { PARTS } from "../parts/catalog";
import { len, v3 } from "../math";

let serial = 0;
const opts = (mirror: boolean) => ({
  mirror,
  uid: () => `a${++serial}`,
  now: 1,
});
function must(r: ReturnType<typeof placePart>): PlaneDesign {
  if (!r.ok) throw new Error(r.reason);
  return r.design;
}
const D = Math.PI / 180;
/** Plane moving at v m/s with its nose pitched up by `deg`. */
const flying = (v: number, deg: number) =>
  v3(v * Math.cos(deg * D), -v * Math.sin(deg * D), 0);
/** The air, as the part sees it, when the plane moves with `vel`. */
const airOf = (vel: ReturnType<typeof v3>) => v3(-vel.x, -vel.y, -vel.z);

describe("liftCoefficient", () => {
  it("rises to the stall, peaks around 14 degrees", () => {
    let prev = 0;
    for (let a = 1; a <= 12; a++) {
      const c = liftCoefficient(a * D, 3);
      expect(c).toBeGreaterThan(prev);
      prev = c;
    }
    const peak = Math.max(
      ...[10, 12, 14, 16, 18, 20].map((a) => liftCoefficient(a * D, 3))
    );
    const at14 = liftCoefficient(14 * D, 3);
    expect(at14).toBeGreaterThan(0.9 * peak);
    expect(liftCoefficient(30 * D, 3)).toBeGreaterThanOrEqual(0.5 * peak);
    expect(liftCoefficient(30 * D, 3)).toBeLessThan(peak);
  });
  it("a delta wing stalls later", () => {
    const delta = (deg: number) => liftCoefficient(deg * D, 1.6, 26 * D);
    // Still rising at 20 degrees, where a plain wing has stalled.
    expect(delta(20)).toBeGreaterThan(delta(14));
    expect(delta(26)).toBeGreaterThan(delta(20));
    expect(liftCoefficient(20 * D, 1.6)).toBeLessThan(
      liftCoefficient(14 * D, 1.6)
    );
    // Past 26 degrees it falls, softly.
    expect(delta(30)).toBeLessThan(delta(26));
    expect(delta(30)).toBeGreaterThan(0.9 * delta(26));
    expect(delta(40)).toBeLessThan(delta(30));
    // The stall angle defaults to 14 degrees.
    expect(liftCoefficient(20 * D, 3, 14 * D)).toBe(liftCoefficient(20 * D, 3));
  });
  it("is odd", () => {
    for (const a of [3, 10, 20, 40, 100]) {
      expect(liftCoefficient(-a * D, 2.5)).toBeCloseTo(
        -liftCoefficient(a * D, 2.5),
        9
      );
    }
    expect(liftCoefficient(0, 2.5)).toBe(0);
  });
});

describe("surfaceForce", () => {
  const wingDesign = must(
    placePart(
      newDesign("a", "a", 1),
      "wing-small",
      "root",
      "wing-r",
      opts(true)
    )
  );
  const parts = layout(wingDesign.parts);
  const right = parts.find((p) => p.def.id === "wing-small" && !p.mirrored)!;
  const s = right.def.surface!;

  it("level wing at +5 degrees lifts upward", () => {
    const f = surfaceForce(s, right, airOf(flying(40, 5)));
    expect(f.y).toBeGreaterThan(0);
  });
  it("makes nothing in still air", () => {
    expect(surfaceForce(s, right, v3(0, 0, 0))).toEqual(v3(0, 0, 0));
  });
  it("scales with speed squared", () => {
    const a = surfaceForce(s, right, airOf(flying(20, 5)));
    const b = surfaceForce(s, right, airOf(flying(40, 5)));
    expect(len(b) / len(a)).toBeGreaterThan(3.8);
    expect(len(b) / len(a)).toBeLessThan(4.2);
  });
  it("lift is roughly 0.5 rho V^2 S CL when small-angle", () => {
    const f = surfaceForce(s, right, airOf(flying(40, 5)));
    const incidence = Math.asin(-s.normal.x); // wings are set slightly nose up
    const expected =
      0.5 * AIR * 1600 * s.area * liftCoefficient(5 * D + incidence, s.aspect);
    expect(f.y).toBeGreaterThan(0.9 * expected);
    expect(f.y).toBeLessThan(1.1 * expected);
    // Drag goes with the air; lift is square to it.
    const air = airOf(flying(40, 5));
    const along = (f.x * air.x + f.y * air.y + f.z * air.z) / len(air);
    expect(along).toBeGreaterThan(0);
    expect(along).toBeLessThan(0.2 * f.y);
  });
  it("nose down gives negative lift; the left (mirrored) wing agrees", () => {
    expect(surfaceForce(s, right, airOf(flying(40, -5))).y).toBeLessThan(0);
    const left = parts.find((p) => p.mirrored)!;
    const fl = surfaceForce(left.def.surface!, left, airOf(flying(40, 5)));
    const fr = surfaceForce(s, right, airOf(flying(40, 5)));
    expect(fl.y).toBeCloseTo(fr.y, 6);
    expect(fl.x).toBeCloseTo(fr.x, 6);
    expect(fl.z).toBeCloseTo(-fr.z, 6);
  });
  it("air from behind (170 degrees) still pushes an underside up", () => {
    // Air moving forward (+x) and up: strikes the underside from behind.
    const f = surfaceForce(
      s,
      right,
      v3(40 * Math.cos(10 * D), 40 * Math.sin(10 * D), 0)
    );
    expect(f.y).toBeGreaterThan(0);
  });
  it("wings built facing backward still lift at 5 degrees nose up", () => {
    let d = must(
      placePart(newDesign("a", "a", 1), "fuselage", "root", "nose", opts(false))
    );
    const fus = d.parts[d.parts.length - 1].uid;
    d = must(placePart(d, "wing-small", fus, "right", opts(true)));
    const parts = layout(d.parts);
    const mp = massProps(parts, 0, 0);
    const wing = parts.find((p) => p.def.surface && !p.mirrored)!;
    expect(surfaceOf(wing)!.chord.x).toBeLessThan(0);
    const l = aeroLoads(parts, mp, flying(40, 5), v3(0, 0, 0), 0, true);
    expect(l.force.y).toBeGreaterThan(0);
  });
  it("a surface's own stall angle is the one it stalls at", () => {
    const late = { ...s, stallDeg: 26 };
    const air = airOf(flying(40, 20));
    expect(surfaceForce(late, right, air).y).toBeGreaterThan(
      surfaceForce(s, right, air).y
    );
    // Not stalled, so no stall drag: less drag than the plain wing.
    expect(surfaceForce(late, right, air).x).toBeGreaterThan(
      surfaceForce(s, right, air).x
    );
  });

  it("a stalled or broadside surface still brakes", () => {
    const f = surfaceForce(s, right, v3(0, 30, 0)); // straight onto the underside
    expect(f.y).toBeGreaterThan(0);
  });
  it("a fin pushes sideways when yawed", () => {
    const d = must(
      placePart(newDesign("a", "a", 1), "tail-fin", "root", "top", opts(false))
    );
    const fin = layout(d.parts).find((p) => p.def.id === "tail-fin")!;
    // Nose swung to the right: plane velocity has -z in its own body frame.
    const vel = v3(40 * Math.cos(5 * D), 0, -40 * Math.sin(5 * D));
    const f = surfaceForce(fin.def.surface!, fin, airOf(vel));
    expect(f.z).toBeGreaterThan(0);
    expect(Math.abs(f.y)).toBeLessThan(1e-6);
  });
});

describe("bodyDrag and engineThrust", () => {
  it("body drag opposes the plane's motion", () => {
    const parts = layout(newDesign("a", "a", 1).parts);
    const f = bodyDrag(parts, v3(-40, 0, 0));
    expect(f.x).toBeCloseTo(-0.5 * AIR * 1600 * PARTS.cockpit.dragArea, 6);
  });
  it("prop at 70 m/s makes 35% of static; throttle scales; jets flat", () => {
    const d = must(
      placePart(
        newDesign("a", "a", 1),
        "propeller",
        "root",
        "nose",
        opts(false)
      )
    );
    const p = layout(d.parts).find((r) => r.def.engine)!;
    const e = p.def.engine!;
    const st = engineThrust(e, p, 0, 1);
    expect(st.x).toBeCloseTo(e.thrust, 6);
    expect(engineThrust(e, p, 70, 1).x).toBeCloseTo(0.35 * e.thrust, 6);
    expect(engineThrust(e, p, 0, 0.5).x).toBeCloseTo(0.5 * e.thrust, 6);
    const jet = { ...e, kind: "jet" as const };
    expect(engineThrust(jet, p, 70, 1).x).toBeCloseTo(e.thrust, 6);
  });
});

describe("aeroLoads", () => {
  function plane(side: "both" | "right") {
    let d = must(
      placePart(
        newDesign("a", "a", 1),
        "wing-small",
        "root",
        "wing-r",
        opts(side === "both")
      )
    );
    d = must(placePart(d, "fuselage", "root", "tail", opts(false)));
    return layout(d.parts);
  }

  it("a symmetric plane in level flow has no roll or yaw torque", () => {
    const parts = plane("both");
    const mp = massProps(parts, 0, 0);
    const vel = flying(40, 4);
    const l = aeroLoads(parts, mp, vel, v3(0, 0, 0), 1, true);
    expect(Math.abs(l.torque.x)).toBeLessThan(1e-6);
    expect(Math.abs(l.torque.y)).toBeLessThan(1e-6);
    expect(Math.abs(l.force.z)).toBeLessThan(1e-6);
    expect(l.force.y).toBeGreaterThan(0);
  });

  it("one wing only rolls the plane away from it (left wing down)", () => {
    const parts = plane("right");
    const mp = massProps(parts, 0, 0);
    const l = aeroLoads(parts, mp, flying(40, 4), v3(0, 0, 0), 0, true);
    // +x torque lowers the right wing; the right wing lifts, so it must be < 0.
    expect(l.torque.x).toBeLessThan(0);
  });

  it("a tailplane behind the com pitches the nose down when it is up", () => {
    let d = must(
      placePart(newDesign("a", "a", 1), "fuselage", "root", "tail", opts(false))
    );
    const fus = d.parts[d.parts.length - 1].uid;
    d = must(placePart(d, "tail-cone", fus, "back", opts(false)));
    const cone = d.parts[d.parts.length - 1].uid;
    d = must(placePart(d, "tailplane", cone, "plane-r", opts(true)));
    const parts = layout(d.parts);
    const mp = massProps(parts, 0, 0);
    const tp = parts.find((p) => p.def.id === "tailplane")!;
    expect(tp.pos.x).toBeLessThan(mp.com.x);
    const l = aeroLoads(parts, mp, flying(40, 6), v3(0, 0, 0), 0, true);
    expect(l.torque.z).toBeLessThan(0);
    const down = aeroLoads(parts, mp, flying(40, -6), v3(0, 0, 0), 0, true);
    expect(down.torque.z).toBeGreaterThan(0);
  });

  it("pitching up at a rate is damped by the tail", () => {
    const parts = plane("both");
    const mp = massProps(parts, 0, 0);
    const calm = aeroLoads(parts, mp, v3(40, 0, 0), v3(0, 0, 0), 0, true);
    const pitching = aeroLoads(parts, mp, v3(40, 0, 0), v3(0, 0, 0.5), 0, true);
    expect(pitching.torque.z).toBeLessThan(calm.torque.z);
  });

  it("no fuel means no thrust", () => {
    let d = must(
      placePart(
        newDesign("a", "a", 1),
        "propeller",
        "root",
        "nose",
        opts(false)
      )
    );
    d = must(placePart(d, "wing-small", "root", "wing-r", opts(true)));
    const parts = layout(d.parts);
    const mp = massProps(parts, 0, 0);
    const on = aeroLoads(parts, mp, v3(0, 0, 0), v3(0, 0, 0), 1, true);
    const off = aeroLoads(parts, mp, v3(0, 0, 0), v3(0, 0, 0), 1, false);
    expect(on.force.x).toBeGreaterThan(0.9 * PARTS.propeller.engine!.thrust);
    expect(off.force.x).toBeCloseTo(0, 6);
  });
});

describe("centreOfLift", () => {
  it("is null with no horizontal surface", () => {
    expect(centreOfLift(layout(newDesign("a", "a", 1).parts))).toBeNull();
  });
  it("sits at the quarter chord of the wings", () => {
    const d = must(
      placePart(
        newDesign("a", "a", 1),
        "wing-small",
        "root",
        "wing-r",
        opts(true)
      )
    );
    const parts = layout(d.parts);
    const c = centreOfLift(parts)!;
    const w = parts.find((p) => p.def.surface)!;
    const chord = surfaceOf(w)!.chord;
    expect(c.x).toBeCloseTo(w.pos.x + 0.25 * w.def.size.x * chord.x, 6);
    expect(c.z).toBeCloseTo(0, 6);
  });
});
