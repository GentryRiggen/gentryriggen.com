import { planeMeshGeometry } from "../../scene/planeMesh";
import { LEX_PLANE_TYPES } from "../lexingtonRecipe";
import { planeMarks, planeParts, type PlaneKind } from "../planeShapes";

/** How far the plane's parts reach to the side (m, half its span). */
function halfSpan(kind: PlaneKind, folded = false): number {
  const { prisms } = planeParts(kind, { folded });
  let most = 0;
  for (const p of prisms)
    for (const [a, b] of p.pts)
      most = Math.max(most, Math.abs(p.o[1] + a * p.u[1] + b * p.v[1]));
  return most;
}

describe("the planes' shapes (planeShapes.ts)", () => {
  it("spans each type's real wing span, the Devastator's folded much less", () => {
    for (const kind of ["F4F", "SBD", "TBD"] as const) {
      const span = LEX_PLANE_TYPES[kind].span;
      expect(Math.abs(2 * halfSpan(kind) - span)).toBeLessThan(0.6);
    }
    expect(2 * halfSpan("TBD", true)).toBeLessThan(9);
  });

  it("puts each wing star on the wing's upper surface", () => {
    for (const kind of ["F4F", "SBD"] as const) {
      const m = planeMarks(kind);
      const { prisms } = planeParts(kind);
      // The left wing (outline out along +y).
      const wing = prisms.find(
        (p) => p.v[1] > 0.9 && p.depth === 0.2 && p.o[1] === 0
      )!;
      const top =
        wing.o[2] +
        m.wing.at[1] * (wing.v[2] / wing.v[1]) +
        wing.depth / 2 / Math.hypot(1, wing.v[2] / wing.v[1]);
      expect(Math.abs(m.wing.at[2] - top)).toBeLessThan(0.05);
    }
  });

  it("makes light, well-formed meshes (the raids' instanced planes, the dive's)", () => {
    for (const kind of ["F4F", "SBD", "TBD", "raider"] as const) {
      const g = planeMeshGeometry(kind, { airborne: kind === "raider" });
      const n = g.getAttribute("normal");
      const tris = g.getAttribute("position").count / 3;
      expect(tris).toBeGreaterThan(100);
      expect(tris).toBeLessThan(kind === "raider" ? 400 : 700);
      for (let i = 0; i < n.count; i += 1)
        expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeCloseTo(1, 3);
      g.dispose();
    }
  });
});
