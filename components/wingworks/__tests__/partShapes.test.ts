import { Box3 } from "three";
import { PARTS, PART_IDS } from "@/lib/wingworks/parts/catalog";
import type { PartId } from "@/lib/wingworks/parts/types";
import { partPieces } from "../look/partShapes";

/** The merged bounding box of a part's pieces, in its own frame. */
function boxOf(id: PartId): Box3 {
  const box = new Box3();
  for (const p of partPieces(id)) {
    p.geometry.computeBoundingBox();
    box.union(p.geometry.boundingBox!);
  }
  return box;
}

const AXES = ["x", "y", "z"] as const;

/**
 * How far a model may stray from its catalog box on one axis: 15% of the
 * box on that axis, but never under 10 cm, so a wing's thickness (set at
 * its 3 degree incidence) or a tailplane's is not held to a few millimetres.
 */
const slack = (size: number) => Math.max(0.15 * size, 0.1);

describe("part models", () => {
  it.each(PART_IDS.map((id) => [id]))(
    "%s has a model that fits its box",
    (id) => {
      const pieces = partPieces(id);
      expect(pieces.length).toBeGreaterThan(0);
      const box = boxOf(id);
      const size = PARTS[id].size;
      for (const a of AXES) {
        const half = size[a] / 2;
        const tol = slack(size[a]);
        const where = `${id} ${a}: ${box.min[a].toFixed(3)}..${box.max[a].toFixed(3)} for a box of ${size[a]}`;
        // Never pokes far out of its box...
        expect({ where, ok: box.max[a] <= half + tol }).toEqual({
          where,
          ok: true,
        });
        expect({ where, ok: box.min[a] >= -half - tol }).toEqual({
          where,
          ok: true,
        });
        // ...and fills it (not a token stand-in).
        expect({
          where,
          ok: box.max[a] - box.min[a] >= size[a] - 2 * tol,
        }).toEqual({ where, ok: true });
      }
    }
  );

  it("is more than a plain box for every everyday part", () => {
    const placeholders: PartId[] = [
      "balloon",
      "booster",
      "parachute",
      "floats",
    ];
    for (const id of PART_IDS) {
      if (placeholders.includes(id)) continue;
      expect({ id, pieces: partPieces(id).length > 1 }).toEqual({
        id,
        pieces: true,
      });
    }
  });

  it("the jet has a glow piece in its nozzle", () => {
    const glow = partPieces("jet").filter((p) => p.glow);
    expect(glow.length).toBe(1);
    expect(glow[0].paint).toBe("glow");
    glow[0].geometry.computeBoundingBox();
    // Inside the back half, where the exhaust leaves.
    expect(glow[0].geometry.boundingBox!.max.x).toBeLessThan(0);
  });

  it("only the jet glows", () => {
    for (const id of PART_IDS) {
      if (id === "jet") continue;
      expect({ id, glow: partPieces(id).some((p) => p.glow) }).toEqual({
        id,
        glow: false,
      });
    }
  });

  it("the twin prop's two propellers turn opposite ways, with a blur disc", () => {
    const pieces = partPieces("twin-prop");
    expect(pieces.some((p) => p.spins)).toBe(true);
    expect(pieces.some((p) => p.spinsBack)).toBe(true);
    expect(pieces.some((p) => p.spins && p.spinsBack)).toBe(false);
    expect(pieces.filter((p) => p.blur)).toHaveLength(1);
  });
});
