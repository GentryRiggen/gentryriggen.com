import { BufferAttribute, BufferGeometry } from "three";
import { repairZeroNormals } from "../geoBuffer";

function geometry(pos: number[], idx: number[]): BufferGeometry {
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

describe("repairZeroNormals", () => {
  it("leaves good normals alone", () => {
    const g = geometry([0, 0, 0, 1, 0, 0, 0, 0, -1], [0, 1, 2]);
    expect(repairZeroNormals(g)).toBe(0);
  });

  it("mends a vertex whose only face has no area (straight up)", () => {
    // A triangular sail's corner: vertex 3 sits on vertex 0, so the one
    // face it is on has no area.
    const g = geometry(
      [0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0],
      [0, 1, 2, 3, 0, 1]
    );
    expect(repairZeroNormals(g)).toBe(1);
    const n = g.getAttribute("normal");
    expect([n.getX(3), n.getY(3), n.getZ(3)]).toEqual([0, 1, 0]);
  });

  it("mends a point where two faces cancel", () => {
    // Back to back: the same triangle wound both ways.
    const g = geometry([0, 0, 0, 1, 0, 0, 0, 0, -1], [0, 1, 2, 0, 2, 1]);
    expect(repairZeroNormals(g)).toBe(3);
    const n = g.getAttribute("normal");
    for (let i = 0; i < 3; i += 1)
      expect(Math.hypot(n.getX(i), n.getY(i), n.getZ(i))).toBeCloseTo(1);
  });
});
