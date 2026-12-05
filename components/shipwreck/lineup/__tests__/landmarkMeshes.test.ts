import { Box3 } from "three";
import { landmark } from "@/lib/shipwreck/lineup/landmarks";
import { buildLandmark, disposeLandmark } from "../landmarkMeshes";

function extent(id: Parameters<typeof buildLandmark>[0]) {
  const mesh = buildLandmark(id);
  const b = new Box3().setFromObject(mesh);
  disposeLandmark(mesh);
  return b;
}

describe("buildLandmark", () => {
  it("builds the Empire State Building to the tip of its mast", () => {
    const b = extent("esb");
    expect(b.max.y).toBeCloseTo(443.18, 1);
    expect(b.min.y).toBeCloseTo(0, 6);
    expect(b.max.x - b.min.x).toBeCloseTo(129, 0);
  });

  it("builds the school bus at its true length and height", () => {
    const b = extent("bus");
    expect(b.max.x - b.min.x).toBeCloseTo(landmark("bus").lengthM, 2);
    expect(b.max.y).toBeCloseTo(landmark("bus").heightM, 2);
    expect(b.min.y).toBeCloseTo(0, 6);
  });

  it("builds the football field end line to end line", () => {
    const b = extent("field");
    expect(b.max.x - b.min.x).toBeCloseTo(landmark("field").lengthM, 0);
    // The uprights' tops: 10 ft + 35 ft.
    expect(b.max.y).toBeCloseTo(45 * 0.3048, 2);
  });

  it("builds the whale nose to tail", () => {
    const b = extent("whale");
    expect(b.max.x - b.min.x).toBeCloseTo(30, 1);
    expect(b.max.y).toBeLessThanOrEqual(landmark("whale").heightM + 0.01);
  });

  it("is one mesh with one material each (one draw call)", () => {
    for (const id of ["esb", "field", "bus", "whale"] as const) {
      const mesh = buildLandmark(id);
      expect(Array.isArray(mesh.material)).toBe(false);
      expect(mesh.geometry.groups.length).toBeLessThanOrEqual(1);
      disposeLandmark(mesh);
    }
  });
});
